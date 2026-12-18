"""Edukacyjne laboratorium ochrony sieci firmowej, bez prawdziwego ruchu.

Stała topologia i zestaw prób; konfiguracja zapory pochodzi od użytkownika.
Wszystkie decyzje liczy istniejący bezstanowy silnik IPv4 (first-match).
Raport ocenia wyłącznie opisane próbki, nie dowodzi pełnego bezpieczeństwa.
"""

from __future__ import annotations

from copy import deepcopy
from ipaddress import IPv4Network
from typing import Any

from .simulator import FirewallPolicy, RuleValidationError, packet

NETWORK_ID = "firma-v1"

ZONES = [
    {"id": "internet", "name": "Internet", "cidr": "0.0.0.0/0", "description": "Zewnętrzne źródła i publiczne usługi."},
    {"id": "staff", "name": "Pracownicy", "cidr": "10.10.10.0/24", "description": "Komputery pracowników."},
    {"id": "guests", "name": "Goście", "cidr": "10.10.20.0/24", "description": "Sieć o ograniczonym zaufaniu."},
    {"id": "dmz", "name": "DMZ", "cidr": "10.10.30.0/24", "description": "Usługi udostępniane na zewnątrz."},
    {"id": "internal", "name": "Serwery wewnętrzne", "cidr": "10.10.40.0/24", "description": "Aplikacja i baza danych."},
    {"id": "admin", "name": "Administracja", "cidr": "10.10.50.0/24", "description": "Oddzielona sieć administratorów."},
]

DEVICES = [
    {"id": "external", "name": "Klient z Internetu", "ip": "198.51.100.20", "zone": "internet", "kind": "client"},
    {"id": "public", "name": "Publiczna usługa WWW", "ip": "203.0.113.80", "zone": "internet", "kind": "server"},
    {"id": "employee", "name": "Laptop pracownika", "ip": "10.10.10.20", "zone": "staff", "kind": "client"},
    {"id": "guest", "name": "Laptop gościa", "ip": "10.10.20.20", "zone": "guests", "kind": "client"},
    {"id": "web", "name": "Serwer WWW", "ip": "10.10.30.10", "zone": "dmz", "kind": "server"},
    {"id": "app", "name": "Serwer aplikacji", "ip": "10.10.40.10", "zone": "internal", "kind": "server"},
    {"id": "db", "name": "Baza danych", "ip": "10.10.40.20", "zone": "internal", "kind": "database"},
    {"id": "administrator", "name": "Komputer administratora", "ip": "10.10.50.10", "zone": "admin", "kind": "client"},
]

# expected_action to dydaktyczne wymaganie scenariusza, a NIE wynik zapory.
# Każdy element opisuje pojedynczy wirtualny pakiet, nie pełne połączenie TCP.
SCENARIOS = [
    {"id": "public-web", "source": "external", "destination": "web", "protocol": "TCP", "port": 443, "expected_action": "ALLOW", "purpose": "Publiczny serwis HTTPS musi być dostępny."},
    {"id": "staff-web", "source": "employee", "destination": "web", "protocol": "TCP", "port": 443, "expected_action": "ALLOW", "purpose": "Pracownik otwiera portal firmy."},
    {"id": "guest-web", "source": "guest", "destination": "web", "protocol": "TCP", "port": 443, "expected_action": "ALLOW", "purpose": "Gość korzysta z publicznego portalu."},
    {"id": "staff-app", "source": "employee", "destination": "app", "protocol": "TCP", "port": 443, "expected_action": "ALLOW", "purpose": "Pracownik korzysta z aplikacji wewnętrznej."},
    {"id": "app-db", "source": "app", "destination": "db", "protocol": "TCP", "port": 5432, "expected_action": "ALLOW", "purpose": "Tylko serwer aplikacyjny potrzebuje połączenia z bazą."},
    {"id": "admin-app", "source": "administrator", "destination": "app", "protocol": "TCP", "port": 22, "expected_action": "ALLOW", "purpose": "Administrator zarządza serwerem aplikacji przez SSH."},
    {"id": "admin-db", "source": "administrator", "destination": "db", "protocol": "TCP", "port": 22, "expected_action": "ALLOW", "purpose": "Administrator zarządza serwerem bazy przez SSH."},
    {"id": "guest-internet", "source": "guest", "destination": "public", "protocol": "TCP", "port": 443, "expected_action": "ALLOW", "purpose": "Gość ma dostęp do publicznego HTTPS w Internecie."},
    {"id": "staff-internet", "source": "employee", "destination": "public", "protocol": "TCP", "port": 443, "expected_action": "ALLOW", "purpose": "Pracownik ma dostęp do publicznego HTTPS w Internecie."},
    {"id": "guest-db", "source": "guest", "destination": "db", "protocol": "TCP", "port": 5432, "expected_action": "DENY", "purpose": "Gość nie może uzyskiwać dostępu do bazy danych."},
    {"id": "internet-db", "source": "external", "destination": "db", "protocol": "TCP", "port": 5432, "expected_action": "DENY", "purpose": "Internet nie może łączyć się bezpośrednio z bazą."},
    {"id": "employee-db", "source": "employee", "destination": "db", "protocol": "TCP", "port": 5432, "expected_action": "DENY", "purpose": "Pracownik nie powinien omijać serwera aplikacyjnego."},
    {"id": "guest-app", "source": "guest", "destination": "app", "protocol": "TCP", "port": 443, "expected_action": "DENY", "purpose": "Goście nie mają dostępu do aplikacji wewnętrznej."},
    {"id": "guest-ssh", "source": "guest", "destination": "app", "protocol": "TCP", "port": 22, "expected_action": "DENY", "purpose": "Gość nie może zarządzać serwerem przez SSH."},
    {"id": "internet-ssh", "source": "external", "destination": "app", "protocol": "TCP", "port": 22, "expected_action": "DENY", "purpose": "SSH na serwerze wewnętrznym nie jest publiczny."},
]

STARTER_POLICY = {
    "default_action": "DENY",
    "rules": [
        {"source": "0.0.0.0/0", "destination": "10.10.30.10/32", "protocol": "TCP", "destination_port": 443, "action": "ALLOW"},
        {"source": "10.10.10.0/24", "destination": "10.10.40.10/32", "protocol": "TCP", "destination_port": 443, "action": "ALLOW"},
        # Błąd celowo wprowadzony do scenariusza: baza dostępna z dowolnej podsieci.
        {"source": "0.0.0.0/0", "destination": "10.10.40.20/32", "protocol": "TCP", "destination_port": 5432, "action": "ALLOW"},
        {"source": "10.10.50.0/24", "destination": "10.10.40.0/24", "protocol": "TCP", "destination_port": 22, "action": "ALLOW"},
        # Ten wyjątek jest przesłonięty przez niebezpieczną regułę nr 3.
        {"source": "10.10.40.10/32", "destination": "10.10.40.20/32", "protocol": "TCP", "destination_port": 5432, "action": "ALLOW"},
        {"source": "10.10.20.0/24", "destination": "203.0.113.80/32", "protocol": "TCP", "destination_port": 443, "action": "ALLOW"},
    ],
}


def manifest() -> dict[str, Any]:
    """Kopie danych zapobiegają niezamierzonej zmianie stałego scenariusza."""
    return deepcopy({"id": NETWORK_ID, "title": "Sieć firmowa — pierwsza linia obrony",
                     "description": "Napraw politykę dostępu, zachowując działające usługi biznesowe.",
                     "zones": ZONES, "devices": DEVICES, "scenarios": SCENARIOS,
                     "starter_policy": STARTER_POLICY,
                     "max_rules": 16})


def _contains(a: IPv4Network, b: IPv4Network) -> bool:
    return b.subnet_of(a)


def _covers(first, second) -> bool:
    """Wystarczający test pełnego przesłonięcia reguły drugą, wcześniejszą."""
    return (_contains(first.source, second.source)
            and _contains(first.destination, second.destination)
            and (first.protocol == "ANY" or first.protocol == second.protocol)
            and (first.destination_port is None or first.destination_port == second.destination_port))


def _static_findings(policy: FirewallPolicy) -> list[dict[str, Any]]:
    findings: list[dict[str, Any]] = []
    internal = IPv4Network("10.10.40.0/24")
    all_sources = IPv4Network("0.0.0.0/0")
    for i, rule in enumerate(policy.rules, 1):
        if (rule.action == "ALLOW" and rule.source == all_sources
                and rule.destination.overlaps(internal)):
            findings.append({"severity": "warning", "message": f"Reguła {i} dopuszcza ruch z dowolnego adresu do strefy serwerów wewnętrznych. Zweryfikuj zasadę najmniejszych uprawnień."})
        for previous_index, previous in enumerate(policy.rules[:i-1], 1):
            if _covers(previous, rule):
                findings.append({"severity": "warning", "message": f"Reguła {i} jest całkowicie przesłonięta przez regułę {previous_index} (first-match)."})
                break
    return findings


def run(policy_data: object) -> dict[str, Any]:
    """Sprawdź politykę na ZAMKNIĘTEJ liście testowych pakietów."""
    if not isinstance(policy_data, dict):
        raise RuleValidationError("Pole policy powinno być obiektem JSON.")
    policy = FirewallPolicy.parse(policy_data.get("rules"), policy_data.get("default_action"))
    addresses = {item["id"]: item["ip"] for item in DEVICES}
    logs = []
    for scenario in SCENARIOS:
        result = policy.decide(packet(
            addresses[scenario["source"]], addresses[scenario["destination"]],
            scenario["protocol"], scenario["port"],
        ))
        logs.append({"id": scenario["id"], **result.as_dict(),
                     "expected_action": scenario["expected_action"],
                     "passed": result.action == scenario["expected_action"]})
    passed = sum(item["passed"] for item in logs)
    findings = _static_findings(policy)
    if passed < len(logs):
        findings.insert(0, {"severity": "error", "message": f"{len(logs)-passed} z {len(logs)} prób nie spełnia wymagań bezpieczeństwa lub dostępności."})
    if not findings:
        findings.append({"severity": "info", "message": "Nie wykryto błędów w testowanych próbkach i podstawowym przeglądzie reguł. Nie gwarantuje to pełnego bezpieczeństwa sieci."})
    return {"network_id": NETWORK_ID, "passed": passed, "total": len(logs),
            "score_percent": round(passed * 100 / len(logs)),
            "logs": logs, "findings": findings[:20],
            "limitations": "Model bezstanowy IPv4. Testuje pojedyncze pakiety; bez NAT, routingu, rzeczywistych sesji TCP i weryfikacji działania usług. Wynik dotyczy tylko zdefiniowanych prób."}
