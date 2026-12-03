"""Deterministyczny symulator BEZSTANOWEJ zapory IPv4.

Nie przechwytuje pakietów, nie konfiguruje systemowej zapory i nie
modeluje routingu/NAT ani automatycznego ruchu odpowiedzi.

Model: pierwsza pasująca reguła (first match), w przeciwnym wypadku
polityka domyślna. Świadomie ograniczamy zestaw parametrów do IPv4,
TCP/UDP/ICMP, adresów źródłowych/docelowych, portu docelowego i akcji.
"""
from __future__ import annotations

from dataclasses import dataclass
from ipaddress import IPv4Address, IPv4Network
from typing import Any, Mapping, Sequence


MAX_RULES = 16
_ACTIONS = frozenset({"ALLOW", "DENY"})
_RULE_PROTOCOLS = frozenset({"ANY", "TCP", "UDP", "ICMP"})
_PACKET_PROTOCOLS = frozenset({"TCP", "UDP", "ICMP"})


class RuleValidationError(ValueError):
    """Błędna konfiguracja; bezpieczny komunikat do przedstawienia użytkownikowi."""


def _enum(value: object, allowed: frozenset[str], field: str) -> str:
    if not isinstance(value, str) or value.strip().upper() not in allowed:
        raise RuleValidationError(f"Nieprawidłowa wartość pola {field}.")
    return value.strip().upper()


def _ipv4(value: object, field: str) -> IPv4Address:
    if not isinstance(value, str) or len(value) > 40:
        raise RuleValidationError(f"Pole {field} wymaga adresu IPv4.")
    try:
        return IPv4Address(value.strip())
    except ValueError as exc:
        raise RuleValidationError(f"Pole {field} wymaga poprawnego adresu IPv4.") from exc


def _network(value: object, field: str) -> IPv4Network:
    if not isinstance(value, str) or len(value) > 45 or value.count('/') != 1:
        raise RuleValidationError(f"Pole {field} wymaga sieci IPv4/CIDR (dla hosta /32).")
    try:
        return IPv4Network(value.strip(), strict=True)
    except ValueError as exc:
        raise RuleValidationError(f"Pole {field} wymaga kanonicznej sieci IPv4/CIDR (np. 10.0.0.0/24).") from exc


def _port(value: object, field: str) -> int | None:
    if value is None or value == '':
        return None
    if isinstance(value, bool) or not (isinstance(value, int) or
                                      isinstance(value, str) and value.isascii() and value.isdigit()):
        raise RuleValidationError(f"Pole {field} musi być liczbą z zakresu 1–65535.")
    port = int(value)
    if not 1 <= port <= 65535:
        raise RuleValidationError(f"Pole {field} musi być liczbą z zakresu 1–65535.")
    return port


@dataclass(frozen=True, slots=True)
class Packet:
    source: IPv4Address
    destination: IPv4Address
    protocol: str
    destination_port: int | None

    @classmethod
    def parse(cls, raw: Mapping[str, Any]) -> Packet:
        if not isinstance(raw, dict):
            raise RuleValidationError("Pakiet powinien być obiektem JSON.")
        protocol = _enum(raw.get('protocol'), _PACKET_PROTOCOLS, 'protocol')
        port = _port(raw.get('destination_port'), 'destination_port')
        if protocol == 'ICMP' and port is not None:
            raise RuleValidationError("Pakiet ICMP nie ma portu docelowego.")
        if protocol in ('TCP', 'UDP') and port is None:
            raise RuleValidationError(f"Dla pakietu {protocol} podaj port docelowy.")
        return cls(_ipv4(raw.get('source'), 'source'),
                   _ipv4(raw.get('destination'), 'destination'), protocol, port)


@dataclass(frozen=True, slots=True)
class Rule:
    source: IPv4Network
    destination: IPv4Network
    protocol: str
    destination_port: int | None
    action: str

    @classmethod
    def parse(cls, raw: Mapping[str, Any], index: int) -> Rule:
        if not isinstance(raw, dict):
            raise RuleValidationError(f"Reguła {index}: oczekiwano obiektu JSON.")
        try:
            protocol = _enum(raw.get('protocol'), _RULE_PROTOCOLS, 'protocol')
            port = _port(raw.get('destination_port'), 'destination_port')
            if protocol in ('ANY', 'ICMP') and port is not None:
                raise RuleValidationError('port docelowy jest dostępny wyłącznie dla TCP/UDP')
            return cls(
                _network(raw.get('source'), 'source'),
                _network(raw.get('destination'), 'destination'),
                protocol, port, _enum(raw.get('action'), _ACTIONS, 'action')
            )
        except RuleValidationError as exc:
            raise RuleValidationError(f"Reguła {index}: {exc}") from exc

    def matches(self, packet: Packet) -> bool:
        return (packet.source in self.source and packet.destination in self.destination
                and (self.protocol == 'ANY' or self.protocol == packet.protocol)
                and (self.destination_port is None or self.destination_port == packet.destination_port))

    def summary(self) -> str:
        port = f'/{self.destination_port}' if self.destination_port else ''
        return f'{self.action}: {self.source} → {self.destination}; {self.protocol}{port}'


@dataclass(frozen=True, slots=True)
class Decision:
    action: str
    matched_rule: int | None  # liczony od 1; None = polityka domyślna
    explanation: str

    def as_dict(self) -> dict[str, Any]:
        return {"action": self.action, "matched_rule": self.matched_rule,
                "explanation": self.explanation}


@dataclass(frozen=True, slots=True)
class FirewallPolicy:
    default_action: str
    rules: tuple[Rule, ...]

    @classmethod
    def parse(cls, raw_rules: object, default_action: str) -> FirewallPolicy:
        action = _enum(default_action, _ACTIONS, 'default_action')
        if not isinstance(raw_rules, list):
            raise RuleValidationError("Pole rules musi być listą reguł.")
        if len(raw_rules) > MAX_RULES:
            raise RuleValidationError(f"Maksymalna liczba reguł to {MAX_RULES}.")
        return cls(action, tuple(Rule.parse(raw, i) for i, raw in enumerate(raw_rules, 1)))

    def decide(self, packet: Packet) -> Decision:
        for i, rule in enumerate(self.rules, 1):
            if rule.matches(packet):
                return Decision(rule.action, i, f"Zastosowano regułę {i}: {rule.summary()}.")
        return Decision(self.default_action, None,
                        f"Brak pasującej reguły — polityka domyślna {self.default_action}.")


def packet(source: str, destination: str, protocol: str, destination_port: int | None = None) -> Packet:
    """Pomocnicza konstrukcja wewnętrznych scenariuszy testowych."""
    return Packet.parse({"source": source, "destination": destination, "protocol": protocol,
                         "destination_port": destination_port})
