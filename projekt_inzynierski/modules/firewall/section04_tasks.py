"""Sekcja S04: konfiguracja i kolejność reguł zapory IPv4.

Scenariusze oceniamy na podstawie zachowania symulowanego firewalla,
a nie dokładnej postaci reguł. Alternatywne polityki mogą uzyskać komplet punktów.
To jest edukacyjny model *bezstanowy*, nie emulacja rzeczywistej sieci.
"""
from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Mapping

from projekt_inzynierski.core.module import Module, Task
from projekt_inzynierski.modules.firewall.section01_tasks import CheckResult, Evaluation
from projekt_inzynierski.modules.firewall.simulator import (
    FirewallPolicy, Packet, RuleValidationError, packet,
)


@dataclass(frozen=True, slots=True)
class Probe:
    name: str
    traffic: Packet
    expected: str


@dataclass(frozen=True, slots=True)
class Criterion:
    identifier: str
    title: str
    points: int
    probes: tuple[Probe, ...]


def p(name: str, src: str, dst: str, proto: str, port: int | None, expected: str) -> Probe:
    return Probe(name, packet(src, dst, proto, port), expected)


class FirewallConfigurationTask(Task[dict[str, Any]]):
    def __init__(self, exercise_id: str, name: str, desc: str, default_action: str,
                 criteria: tuple[Criterion, ...], initial_rules: tuple[dict[str, Any], ...] = ()): 
        super().__init__(name, desc, sum(group.points for group in criteria))
        self.exercise_id = exercise_id
        self.default_action = default_action
        self.criteria = criteria
        self.initial_rules = initial_rules

    def parse_policy(self, response: Mapping[str, Any]) -> FirewallPolicy:
        if not isinstance(response, dict):
            raise RuleValidationError('Prześlij obiekt JSON zawierający rules.')
        # Polityka domyślna jest częścią środowiska zadania, nie odpowiedzi ucznia.
        if 'default_action' in response:
            raise RuleValidationError('Polityka domyślna jest ustalona w scenariuszu.')
        return FirewallPolicy.parse(response.get('rules'), self.default_action)

    def evaluate(self, response: Mapping[str, Any]) -> Evaluation:
        policy = self.parse_policy(response)
        checks = []
        for criterion in self.criteria:
            failures = []
            for probe in criterion.probes:
                decision = policy.decide(probe.traffic)
                if decision.action != probe.expected:
                    failures.append(f'{probe.name}: oczekiwano {probe.expected}, otrzymano {decision.action}. '
                                    + decision.explanation)
            success = not failures
            message = (f'{criterion.title}: wszystkie {len(criterion.probes)} próby zgodne z wymaganiem.'
                       if success else f'{criterion.title}: {len(failures)}/{len(criterion.probes)} prób błędnych. '
                       + failures[0])
            checks.append(CheckResult(criterion.identifier, success,
                                      criterion.points if success else 0,
                                      criterion.points, message))
        return Evaluation(self.exercise_id, tuple(checks))

    def submit(self, response: dict[str, Any]) -> bool:
        return self.evaluate(response).as_dict()['passed']

    def public_definition(self) -> dict[str, Any]:
        return {
            'id': self.exercise_id,
            'title': self.name,
            'max_points': self.points,
            'editor_type': 'firewall_rules',
            'instruction': self.desc,
            'default_action': self.default_action,
            'initial_rules': [dict(rule) for rule in self.initial_rules],
            'limitations': (
                'Uproszczony firewall BEZSTANOWY dla IPv4. Pierwsza pasująca reguła decyduje. '
                'Obsługiwane: TCP/UDP/ICMP, adresy CIDR, port docelowy, ALLOW/DENY. '
                'Bez NAT, routingu, automatycznego ruchu odpowiedzi i analizy stanu połączeń.'
            ),
            'sample_packet': SAMPLES[self.exercise_id],
        }


EMPTY = ()
TASKS_04: dict[str, FirewallConfigurationTask] = {
    's04-e01': FirewallConfigurationTask(
        's04-e01', 'Zablokuj jeden host',
        'W sieci 192.168.10.0/24 wprowadź reguły blokujące cały ruch do serwera '
        '192.168.10.50. Pozostaw dostęp do serwera firmowego 192.168.10.20 i innych hostów. '
        'Domyślna polityka: ALLOW. Dla pojedynczego hosta użyj /32.',
        'ALLOW', (
            Criterion('block_target_tcp', 'Blokada TCP do wskazanego serwera', 5, (
                p('HTTPS z hosta 11', '192.168.10.11', '192.168.10.50', 'TCP', 443, 'DENY'),
                p('SSH z hosta 12', '192.168.10.12', '192.168.10.50', 'TCP', 22, 'DENY'),
            )),
            Criterion('block_target_other', 'Blokada UDP i ICMP do serwera', 5, (
                p('DNS UDP z hosta 11', '192.168.10.11', '192.168.10.50', 'UDP', 53, 'DENY'),
                p('ICMP z hosta 30', '192.168.10.30', '192.168.10.50', 'ICMP', None, 'DENY'),
            )),
            Criterion('keep_services', 'Inny ruch nadal przechodzi', 5, (
                p('HTTPS do serwera firmowego', '192.168.10.11', '192.168.10.20', 'TCP', 443, 'ALLOW'),
                p('DNS UDP do innego hosta', '192.168.10.12', '192.168.10.30', 'UDP', 53, 'ALLOW'),
                p('ICMP do hosta firmowego', '192.168.10.99', '192.168.10.20', 'ICMP', None, 'ALLOW'),
            )),
        )),
    's04-e02': FirewallConfigurationTask(
        's04-e02', 'Napraw kolejność reguł',
        'Zespół 10.10.5.0/24 ma korzystać z HTTPS na serwerze 10.20.0.10, ale istniejąca '
        'reguła DENY dla 10.10.0.0/16 → 10.20.0.0/24 przesłania wyjątek. '
        'Popraw kolejność lub zaproponuj równoważne bezpieczne reguły. '
        'Nie otwieraj SSH ani połączeń innym podsieciom. Domyślna polityka: DENY.',
        'DENY', (
            Criterion('staff_https', 'Wyjątek HTTPS dla uprawnionej podsieci', 5, (
                p('HTTPS z .5.12', '10.10.5.12', '10.20.0.10', 'TCP', 443, 'ALLOW'),
                p('HTTPS z .5.200', '10.10.5.200', '10.20.0.10', 'TCP', 443, 'ALLOW'),
            )),
            Criterion('other_subnets', 'Pozostałe podsieci są zablokowane', 5, (
                p('HTTPS z .6.12', '10.10.6.12', '10.20.0.10', 'TCP', 443, 'DENY'),
                p('HTTPS z .3.22', '10.10.3.22', '10.20.0.10', 'TCP', 443, 'DENY'),
            )),
            Criterion('other_ports', 'Usługi inne niż HTTPS są niedostępne', 5, (
                p('SSH z uprawnionej podsieci', '10.10.5.12', '10.20.0.10', 'TCP', 22, 'DENY'),
                p('HTTP z uprawnionej podsieci', '10.10.5.12', '10.20.0.10', 'TCP', 80, 'DENY'),
                p('DNS UDP z uprawnionej podsieci', '10.10.5.12', '10.20.0.10', 'UDP', 53, 'DENY'),
            )),
            Criterion('other_hosts', 'Wyjątek nie otwiera dodatkowych serwerów', 5, (
                p('HTTPS do innego serwera', '10.10.5.12', '10.20.0.20', 'TCP', 443, 'DENY'),
                p('ICMP do innego serwera', '10.10.5.12', '10.20.0.20', 'ICMP', None, 'DENY'),
            )),
        ), (
            {'source': '10.10.0.0/16', 'destination': '10.20.0.0/24', 'protocol': 'ANY', 'destination_port': None, 'action': 'DENY'},
            {'source': '10.10.5.0/24', 'destination': '10.20.0.10/32', 'protocol': 'TCP', 'destination_port': 443, 'action': 'ALLOW'},
        )),
    's04-e03': FirewallConfigurationTask(
        's04-e03', 'Polityka kilku usług',
        'Pracownicy 10.10.10.0/24 mają mieć HTTPS (TCP/443) do WWW 10.10.100.10 '
        'i DNS (UDP/53 oraz TCP/53) do 10.10.100.53. '
        'SSH (TCP/22) powinno pozostać niedostępne. '
        'Goście 10.10.30.0/24 nie mogą łączyć się z zasobami wewnętrznymi. '
        'Nie otwieraj dodatkowych portów ani serwerów. Domyślna polityka: DENY.',
        'DENY', (
            Criterion('https', 'HTTPS dla uprawnionych pracowników', 5, (
                p('WWW pracownik .11', '10.10.10.11', '10.10.100.10', 'TCP', 443, 'ALLOW'),
                p('WWW pracownik .50', '10.10.10.50', '10.10.100.10', 'TCP', 443, 'ALLOW'),
            )),
            Criterion('dns_udp', 'DNS po UDP dla pracowników', 5, (
                p('DNS/UDP .11', '10.10.10.11', '10.10.100.53', 'UDP', 53, 'ALLOW'),
                p('DNS/UDP .99', '10.10.10.99', '10.10.100.53', 'UDP', 53, 'ALLOW'),
            )),
            Criterion('dns_tcp', 'DNS po TCP dla pracowników', 5, (
                p('DNS/TCP .11', '10.10.10.11', '10.10.100.53', 'TCP', 53, 'ALLOW'),
                p('DNS/TCP .99', '10.10.10.99', '10.10.100.53', 'TCP', 53, 'ALLOW'),
            )),
            Criterion('ssh_closed', 'SSH niedostępne', 5, (
                p('SSH pracownik', '10.10.10.11', '10.10.100.10', 'TCP', 22, 'DENY'),
                p('SSH administracja', '10.10.20.10', '10.10.100.200', 'TCP', 22, 'DENY'),
                p('SSH gość', '10.10.30.11', '10.10.100.200', 'TCP', 22, 'DENY'),
            )),
            Criterion('guests_closed', 'Goście nie mają dostępu do serwerów', 5, (
                p('HTTPS gość', '10.10.30.12', '10.10.100.10', 'TCP', 443, 'DENY'),
                p('DNS gość', '10.10.30.12', '10.10.100.53', 'UDP', 53, 'DENY'),
                p('ICMP gość', '10.10.30.12', '10.10.100.10', 'ICMP', None, 'DENY'),
            )),
            Criterion('no_other_ports', 'Brak zbędnie otwartych portów', 5, (
                p('HTTP TCP/80', '10.10.10.11', '10.10.100.10', 'TCP', 80, 'DENY'),
                p('RDP TCP/3389', '10.10.10.11', '10.10.100.200', 'TCP', 3389, 'DENY'),
                p('DNS nietypowy port', '10.10.10.11', '10.10.100.53', 'UDP', 5353, 'DENY'),
            )),
            Criterion('no_other_hosts', 'Brak dostępu do dodatkowych zasobów', 5, (
                p('HTTPS serwer inny', '10.10.10.11', '10.10.100.20', 'TCP', 443, 'DENY'),
                p('HTTPS spoza puli pracowników', '10.10.40.11', '10.10.100.10', 'TCP', 443, 'DENY'),
            )),
        )),
}

SECTION04_MODULE = Module(
    'Konfiguracja i kolejność reguł',
    'Reguły filtrowania IPv4: host, priorytet i polityka wielu usług',
    list(TASKS_04.values()),
)

SAMPLES: dict[str, dict[str, Any]] = {
    's04-e01': {'source': '192.168.10.11', 'destination': '192.168.10.50', 'protocol': 'TCP', 'destination_port': 443},
    's04-e02': {'source': '10.10.5.12', 'destination': '10.20.0.10', 'protocol': 'TCP', 'destination_port': 443},
    's04-e03': {'source': '10.10.10.11', 'destination': '10.10.100.10', 'protocol': 'TCP', 'destination_port': 443},
}
