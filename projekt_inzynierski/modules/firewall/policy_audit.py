"""Dokładny audyt BEZSTANOWEJ polityki filtrowania IPv4.

Audyt używa arytmetyki przedziałów adresów/portów, a nie próbkowania pakietów.
Każda reguła opisuje prostokątny obszar w przestrzeni:
źródłowy IPv4 × docelowy IPv4 × (protokół, port docelowy).

WYNIKI dotyczą wyłącznie tego modelu. Nie modelujemy stanu TCP, NAT,
routingu, portu źródłowego ani odpowiedzi zwrotnych.

Przy nadmiernym rozdrobnieniu analizy zwracany jest stan inconclusive,
nigdy nie zgłaszamy na tej podstawie, że konfiguracja jest bezpieczna.
"""
from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Iterable

from projekt_inzynierski.modules.firewall.simulator import FirewallPolicy, Rule

PROTOCOLS = ('TCP', 'UDP', 'ICMP')
ADDRESS_MAX = 2**32 - 1
MAX_FRAGMENTS = 4096
MAX_PAIRS = 1_000_000


class AuditComplexityLimit(Exception):
    """Nie dało się wykonać pełnej analizy w bezpiecznym limicie zasobów."""


@dataclass(frozen=True, slots=True)
class Region:
    protocol: str
    source_from: int
    source_to: int
    destination_from: int
    destination_to: int
    port_from: int
    port_to: int

    def intersect(self, other: 'Region') -> 'Region | None':
        if self.protocol != other.protocol:
            return None
        result = Region(
            self.protocol,
            max(self.source_from, other.source_from), min(self.source_to, other.source_to),
            max(self.destination_from, other.destination_from), min(self.destination_to, other.destination_to),
            max(self.port_from, other.port_from), min(self.port_to, other.port_to),
        )
        if (result.source_from > result.source_to or
                result.destination_from > result.destination_to or
                result.port_from > result.port_to):
            return None
        return result

    def example(self) -> dict[str, Any]:
        from ipaddress import IPv4Address
        return {
            'source': str(IPv4Address(self.source_from)),
            'destination': str(IPv4Address(self.destination_from)),
            'protocol': self.protocol,
            'destination_port': None if self.protocol == 'ICMP' else self.port_from,
        }


def rule_regions(rule: Rule) -> tuple[Region, ...]:
    protocols = PROTOCOLS if rule.protocol == 'ANY' else (rule.protocol,)
    results = []
    for proto in protocols:
        start = 0 if proto == 'ICMP' else (rule.destination_port or 1)
        end = 0 if proto == 'ICMP' else (rule.destination_port or 65535)
        results.append(Region(proto,
            int(rule.source.network_address), int(rule.source.broadcast_address),
            int(rule.destination.network_address), int(rule.destination.broadcast_address),
            start, end))
    return tuple(results)


def universe() -> list[Region]:
    return [Region(p, 0, ADDRESS_MAX, 0, ADDRESS_MAX,
                   0 if p == 'ICMP' else 1, 0 if p == 'ICMP' else 65535)
            for p in PROTOCOLS]


def subtract(region: Region, cover: Region) -> list[Region]:
    """Rozbija A\\B na rozłączne regiony, bez enumerowania adresów."""
    common = region.intersect(cover)
    if common is None:
        return [region]
    result: list[Region] = []
    # Odcinanie wymiarów po kolei daje rozłączne paski.
    if region.source_from < common.source_from:
        result.append(Region(region.protocol, region.source_from, common.source_from - 1,
                             region.destination_from, region.destination_to, region.port_from, region.port_to))
    if common.source_to < region.source_to:
        result.append(Region(region.protocol, common.source_to + 1, region.source_to,
                             region.destination_from, region.destination_to, region.port_from, region.port_to))
    if region.destination_from < common.destination_from:
        result.append(Region(region.protocol, common.source_from, common.source_to,
                             region.destination_from, common.destination_from - 1,
                             region.port_from, region.port_to))
    if common.destination_to < region.destination_to:
        result.append(Region(region.protocol, common.source_from, common.source_to,
                             common.destination_to + 1, region.destination_to,
                             region.port_from, region.port_to))
    if region.port_from < common.port_from:
        result.append(Region(region.protocol, common.source_from, common.source_to,
                             common.destination_from, common.destination_to,
                             region.port_from, common.port_from - 1))
    if common.port_to < region.port_to:
        result.append(Region(region.protocol, common.source_from, common.source_to,
                             common.destination_from, common.destination_to,
                             common.port_to + 1, region.port_to))
    return result


def subtract_covers(regions: Iterable[Region], covers: Iterable[Region]) -> list[Region]:
    pending = list(regions)
    for cover in covers:
        updated: list[Region] = []
        for region in pending:
            updated.extend(subtract(region, cover))
            if len(updated) > MAX_FRAGMENTS:
                raise AuditComplexityLimit('Przekroczono limit fragmentów przestrzeni ruchu.')
        pending = updated
        if not pending:
            break
    return pending


def _matched_space(region: Region, rule: Rule) -> list[Region]:
    matches = []
    for rule_region in rule_regions(rule):
        part = region.intersect(rule_region)
        if part is not None:
            matches.append(part)
    return matches


def _necessary_by_later(reachable: list[Region], policy: FirewallPolicy, index: int) -> bool:
    """Czy usunięcie tej reguły zmieni choć jedną decyzję w modelu?"""
    remaining = reachable
    original_action = policy.rules[index].action
    for later in policy.rules[index + 1:]:
        for matching_region in rule_regions(later):
            if later.action != original_action and any(
                cell.intersect(matching_region) is not None for cell in remaining
            ):
                return True
            remaining = subtract_covers(remaining, (matching_region,))
            if not remaining:
                return False
    return bool(remaining) and policy.default_action != original_action


def inspect_rules(policy: FirewallPolicy) -> list[dict[str, Any]]:
    seen: list[Region] = []
    findings = []
    for index, rule in enumerate(policy.rules):
        area = rule_regions(rule)
        reachable = subtract_covers(area, seen)
        if not reachable:
            # Bez wcześniejszych reguł żadna część tego warunku nie wystąpi.
            conflicting = [i + 1 for i, earlier in enumerate(policy.rules[:index])
                           if earlier.action != rule.action and
                           any(a.intersect(b) is not None
                               for a in area for b in rule_regions(earlier))]
            findings.append({
                'rule': index + 1,
                'kind': 'shadowed',
                'severity': 'warning' if conflicting else 'info',
                'message': ('Reguła jest całkowicie przesłonięta przez wcześniejsze reguły '
                            'o różnych akcjach.' if conflicting else
                            'Reguła jest całkowicie przesłonięta i nie wpływa na decyzje.'),
                'related_rules': conflicting,
            })
        elif not _necessary_by_later(reachable, policy, index):
            findings.append({
                'rule': index + 1, 'kind': 'redundant', 'severity': 'info',
                'message': 'Usunięcie tej reguły nie zmieni żadnej decyzji w modelu.',
                'related_rules': [],
            })
        else:
            findings.append({
                'rule': index + 1, 'kind': 'active', 'severity': 'ok',
                'message': 'Reguła wpływa na co najmniej jedną decyzję.',
                'related_rules': [],
            })
        seen.extend(area)
    return findings


def partition_decisions(policy: FirewallPolicy) -> list[tuple[Region, str, int | None]]:
    remaining = universe()
    classified: list[tuple[Region, str, int | None]] = []
    for rule_index, rule in enumerate(policy.rules, 1):
        for cover in rule_regions(rule):
            next_remaining: list[Region] = []
            for region in remaining:
                overlap = region.intersect(cover)
                if overlap is not None:
                    classified.append((overlap, rule.action, rule_index))
                next_remaining.extend(subtract(region, cover))
                if len(next_remaining) + len(classified) > MAX_FRAGMENTS:
                    raise AuditComplexityLimit('Przekroczono limit podziału ruchu.')
            remaining = next_remaining
    classified.extend((region, policy.default_action, None) for region in remaining)
    if len(classified) > MAX_FRAGMENTS:
        raise AuditComplexityLimit('Przekroczono limit podziału ruchu.')
    return classified


def reference_policy(exercise_id: str) -> FirewallPolicy:
    """Minimalne wzorcowe zachowanie wynikające z jawnych wymagań ćwiczeń S04."""
    if exercise_id == 's04-e01':
        action = 'DENY'
        conditions = [('0.0.0.0/0', '192.168.10.50/32', 'ANY', None)]
        default_action = 'ALLOW'
    elif exercise_id == 's04-e02':
        action = 'ALLOW'
        conditions = [('10.10.5.0/24', '10.20.0.10/32', 'TCP', 443)]
        default_action = 'DENY'
    elif exercise_id == 's04-e03':
        action = 'ALLOW'
        conditions = [
            ('10.10.10.0/24', '10.10.100.10/32', 'TCP', 443),
            ('10.10.10.0/24', '10.10.100.53/32', 'UDP', 53),
            ('10.10.10.0/24', '10.10.100.53/32', 'TCP', 53),
        ]
        default_action = 'DENY'
    else:
        raise ValueError('Analiza nie jest dostępna dla tego ćwiczenia.')
    raw = [{'source': src, 'destination': dst, 'protocol': proto,
            'destination_port': port, 'action': action}
           for src, dst, proto, port in conditions]
    return FirewallPolicy.parse(raw, default_action)


def compare_policies(actual: FirewallPolicy, expected: FirewallPolicy) -> dict[str, Any]:
    actual_cells = partition_decisions(actual)
    target_cells = partition_decisions(expected)
    if len(actual_cells) * len(target_cells) > MAX_PAIRS:
        raise AuditComplexityLimit('Przekroczono limit porównań polityk.')
    examples = []
    unexpected_allows = unexpected_denies = disagreement_regions = 0
    for actual_region, actual_action, rule_no in actual_cells:
        for required_region, required_action, _ in target_cells:
            if actual_action == required_action:
                continue
            intersection = actual_region.intersect(required_region)
            if intersection is None:
                continue
            disagreement_regions += 1
            if actual_action == 'ALLOW':
                unexpected_allows += 1
            else:
                unexpected_denies += 1
            if len(examples) < 12:
                examples.append({
                    'kind': 'unexpected_allow' if actual_action == 'ALLOW' else 'unexpected_deny',
                    'expected': required_action, 'actual': actual_action,
                    'matched_rule': rule_no,
                    'packet': intersection.example(),
                    'explanation': ('Ruch jest dopuszczony mimo wymaganego blokowania.'
                                    if actual_action == 'ALLOW' else
                                    'Wymagany ruch jest blokowany.'),
                })
    return {
        'equivalent': disagreement_regions == 0,
        'unexpected_allow_regions': unexpected_allows,
        'unexpected_deny_regions': unexpected_denies,
        'difference_regions': disagreement_regions,
        'examples': examples,
    }


def audit_policy(exercise_id: str, actual: FirewallPolicy) -> dict[str, Any]:
    """Audyt pomocniczy, odrębny od punktacji (nadal testy scenariuszowe)."""
    base = {
        'exercise_id': exercise_id,
        'scope': ('Pełna przestrzeń IPv4/TCP/UDP/ICMP w uproszczonym modelu bezstanowym, '
                  'bez NAT, routingu, portu źródłowego i śledzenia połączeń.'),
        'is_grading': False,
    }
    try:
        findings = inspect_rules(actual)
        comparison = compare_policies(actual, reference_policy(exercise_id))
    except AuditComplexityLimit as exc:
        return {
            **base, 'status': 'inconclusive',
            'message': f'Analiza niepełna: {exc} Nie można wyciągnąć wniosku o bezpieczeństwie.',
            'rules': [], 'comparison': None,
        }
    return {
        **base,
        'status': 'ok' if comparison['equivalent'] else 'issues',
        'message': ('Zachowanie odpowiada wymaganiom ćwiczenia w całym modelu.'
                    if comparison['equivalent'] else
                    'Wykryto różnice między konfiguracją a wymaganiami ćwiczenia.'),
        'rules': findings,
        'comparison': comparison,
    }
