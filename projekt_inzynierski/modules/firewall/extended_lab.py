"""Misje symulowanego zarządzania bezpieczeństwem sieci.

Nie symuluje prawdziwych ataków, exploitów ani pełnych sesji.
Testy przedstawiają syntetyczne pakiety IPv4 filtrowane przez istniejący silnik.
"""

from __future__ import annotations

from copy import deepcopy
from typing import Any

from . import network_lab as base
from .simulator import FirewallPolicy, Packet, RuleValidationError, packet
from .policy_audit import AuditComplexityLimit, compare_policies, inspect_rules


def acl(source: str, destination: str, port: int | None, *, protocol: str = "TCP", action: str = "ALLOW") -> dict[str, Any]:
    return {"source": source, "destination": destination, "protocol": protocol, "destination_port": port, "action": action}


def test(identifier: str, source: str, destination: str, port: int | None,
         action: str, purpose: str, *, protocol: str = "TCP", category: str = "standard") -> dict[str, Any]:
    return {"id": identifier, "source": source, "destination": destination,
            "port": port, "protocol": protocol, "expected_action": action,
            "purpose": purpose, "category": category}


def incident(identifier: str, at: str, title: str, detail: str, severity: str, flow: str) -> dict[str, str]:
    return {"id": identifier, "at": at, "title": title, "detail": detail, "severity": severity, "scenario_id": flow}


def corrected_policy() -> dict[str, Any]:
    result = deepcopy(base.STARTER_POLICY)
    del result["rules"][2]
    result["rules"].append(acl("10.10.10.0/24", "203.0.113.80/32", 443))
    return result


DMZ_TRAFFIC = [
    test("dmz-app-proxy", "web", "app", 8443, "ALLOW", "Serwer WWW pośredniczy w ruchu do aplikacji na porcie 8443."),
    test("dmz-direct-db", "web", "db", 5432, "DENY", "Serwer DMZ nie powinien mieć bezpośredniego dostępu do bazy.", category="threat"),
    test("dmz-external-ssh", "external", "web", 22, "DENY", "Administracja SSH serwera DMZ nie może być publiczna.", category="threat"),
    test("dmz-guest-ssh", "guest", "web", 22, "DENY", "Gość nie może uzyskać dostępu SSH do serwera WWW.", category="threat"),
    test("dmz-admin-ssh", "administrator", "web", 22, "ALLOW", "Administrator powinien zarządzać serwerem DMZ przez SSH."),
    test("dmz-external-app", "external", "app", 443, "DENY", "Z Internetu nie należy otwierać aplikacji wewnętrznej bezpośrednio.", category="threat"),
    test("dmz-web-smb", "web", "db", 445, "DENY", "Niedozwolony ruch SMB z DMZ do serwera danych.", category="threat"),
]
DMZ_START = corrected_policy()
DMZ_START["rules"].extend([
    acl("10.10.30.0/24", "10.10.40.0/24", 5432),
    acl("0.0.0.0/0", "10.10.30.10/32", 22),
])
DMZ_SOLUTION = corrected_policy()
DMZ_SOLUTION["rules"].extend([
    acl("10.10.30.10/32", "10.10.40.10/32", 8443),
    acl("10.10.50.0/24", "10.10.30.10/32", 22),
])

LATERAL_TRAFFIC = [
    test("lateral-staff-app-ssh", "employee", "app", 22, "DENY", "Zwykły pracownik nie powinien logować się na serwer aplikacyjny przez SSH.", category="threat"),
    test("lateral-staff-db-ssh", "employee", "db", 22, "DENY", "Zwykły pracownik nie powinien logować się na serwer bazy.", category="threat"),
    test("lateral-staff-db-smb", "employee", "db", 445, "DENY", "Ruch SMB z laptopa do serwera bazy jest nieautoryzowany.", category="threat"),
    test("lateral-guest-db-smb", "guest", "db", 445, "DENY", "Goście nie powinni mieć dostępu SMB do bazy.", category="threat"),
    test("lateral-guest-app-rdp", "guest", "app", 3389, "DENY", "Goście nie mogą łączyć się RDP z serwerem wewnętrznym.", category="threat"),
    test("lateral-staff-app-rdp", "employee", "app", 3389, "DENY", "Pracownik nie potrzebuje RDP do serwera aplikacji.", category="threat"),
    test("lateral-app-db-smb", "app", "db", 445, "DENY", "Aplikacja może korzystać z bazy PostgreSQL, ale nie z SMB.", category="threat"),
    test("lateral-admin-app-smb", "administrator", "app", 445, "DENY", "Rola administratora nie oznacza automatycznie dostępu do SMB.", category="threat"),
]
LATERAL_START = corrected_policy()
LATERAL_START["rules"].extend([
    acl("10.10.10.0/24", "10.10.40.0/24", 22),
    acl("10.10.0.0/16", "10.10.40.0/24", 445),
    acl("10.10.20.0/24", "10.10.40.10/32", 3389),
])
LATERAL_SOLUTION = corrected_policy()

RESOLVER_DEVICE = {"id": "resolver", "name": "Serwer DNS (testowy)", "ip": "203.0.113.53", "zone": "internet", "kind": "server"}

SERVICES_TRAFFIC = [
    test("svc-staff-dns", "employee", "resolver", 53, "ALLOW", "Pracownik potrzebuje zapytań DNS na UDP/53.", protocol="UDP"),
    test("svc-guest-dns", "guest", "resolver", 53, "ALLOW", "Gość potrzebuje zapytań DNS na UDP/53.", protocol="UDP"),
    test("svc-admin-ping-app", "administrator", "app", None, "ALLOW", "Administrator może wykonać diagnostyczny ICMP do serwera aplikacji.", protocol="ICMP"),
    test("svc-guest-ping-db", "guest", "db", None, "DENY", "ICMP gościa do bazy danych powinien być blokowany.", protocol="ICMP", category="threat"),
    test("svc-internet-ping-db", "external", "db", None, "DENY", "ICMP z Internetu do bazy nie jest dopuszczony.", protocol="ICMP", category="threat"),
    test("svc-internet-app-8080", "external", "app", 8080, "DENY", "Testuj ekspozycję aplikacji administracyjnej na porcie 8080.", category="threat"),
    test("svc-guest-db-8080", "guest", "db", 8080, "DENY", "Gość nie może uzyskać dostępu do wewnętrznych usług dodatkowych.", category="threat"),
    test("svc-staff-db-mysql", "employee", "db", 3306, "DENY", "Pracownik nie potrzebuje dostępu do silnika bazy MySQL.", category="threat"),
    test("svc-admin-db-icmp", "administrator", "db", None, "ALLOW", "Administrator może sprawdzić dostępność hosta bazy przez ICMP.", protocol="ICMP"),
]
SERVICES_START = corrected_policy()
SERVICES_START["default_action"] = "ALLOW"
SERVICES_START["rules"].append(acl("0.0.0.0/0", "10.10.40.10/32", 8080))
SERVICES_SOLUTION = corrected_policy()
SERVICES_SOLUTION["rules"].extend([
    acl("10.10.10.0/24", "203.0.113.53/32", 53, protocol="UDP"),
    acl("10.10.20.0/24", "203.0.113.53/32", 53, protocol="UDP"),
    acl("10.10.50.0/24", "10.10.40.0/24", None, protocol="ICMP"),
])

MISSIONS: dict[str, dict[str, Any]] = {
    "firma-v1": {
        "name": "01 · Bezpieczna baza danych",
        "subtitle": "Pierwsza linia obrony",
        "description": "Usuń nadmierny dostęp do bazy, zachowując funkcjonowanie usług.",
        "level": "Podstawowy", "focus": "Firewall i zasada najmniejszych uprawnień",
        "goals": ["Udostępnij publiczny serwer HTTPS.", "Utrzymaj połączenie aplikacji z bazą.",
                  "Dopuść SSH tylko ze strefy administratorów.", "Zablokuj dostęp gości, Internetu i pracowników bezpośrednio do bazy."],
        "scenarios": base.SCENARIOS,
        "starter_policy": base.STARTER_POLICY,
        "reference_policy": corrected_policy(),
        "events": [
            incident("m1-01", "09:04", "Gość próbuje dostać się do bazy", "Nieautoryzowane połączenie TCP/5432.", "high", "guest-db"),
            incident("m1-02", "09:12", "Połączenie z Internetu do bazy", "Próba bezpośredniego dostępu spoza firmy.", "critical", "internet-db"),
            incident("m1-03", "09:18", "Pracownik korzysta z publicznego HTTPS", "Sprawdzenie dostępności usługi biznesowej.", "medium", "staff-internet"),
        ],
    },
    "dmz-v1": {
        "name": "02 · Ochrona DMZ",
        "subtitle": "Ekspozycja usług publicznych",
        "description": "Zapewnij dostęp do WWW i komunikację z aplikacją, odcinając zbędne ścieżki z DMZ.",
        "level": "Średni", "focus": "Strefa DMZ, SSH i dostęp do serwerów",
        "goals": ["Utrzymaj publiczny HTTPS.", "Połącz serwer WWW z aplikacją na TCP/8443.",
                  "Zablokuj bezpośredni dostęp DMZ do bazy danych.", "Pozostaw SSH do DMZ tylko administratorowi."],
        "scenarios": [*base.SCENARIOS, *DMZ_TRAFFIC],
        "starter_policy": DMZ_START, "reference_policy": DMZ_SOLUTION,
        "events": [
            incident("m2-01", "10:05", "Skanowanie SSH w DMZ", "Próba połączenia z Internetu na TCP/22.", "high", "dmz-external-ssh"),
            incident("m2-02", "10:07", "Dostęp serwera DMZ do bazy", "Potencjalne rozszerzenie zasięgu po naruszeniu serwera WWW.", "critical", "dmz-direct-db"),
            incident("m2-03", "10:15", "Komunikacja reverse proxy", "Wymagany przepływ WWW → aplikacja przez TCP/8443.", "medium", "dmz-app-proxy"),
            incident("m2-04", "10:21", "Administracja DMZ", "Administrator potrzebuje dostępu SSH do serwera WWW.", "low", "dmz-admin-ssh"),
        ],
    },
    "lateral-v1": {
        "name": "03 · Ruch boczny",
        "subtitle": "Ograniczanie propagacji incydentu",
        "description": "Wykryj zbyt szerokie uprawnienia pomiędzy sieciami i zablokuj ruch administracyjny/SMB.",
        "level": "Zaawansowany", "focus": "Segmentacja i blokowanie nieautoryzowanych prób",
        "goals": ["Zachowaj działanie aplikacji i bazy.", "Zablokuj SSH, RDP i SMB dla zwykłych użytkowników.",
                  "Utrzymaj dostęp administracyjny w wydzielonej strefie.", "Unikaj reguł obejmujących całą sieć firmową."],
        "scenarios": [*base.SCENARIOS, *LATERAL_TRAFFIC],
        "starter_policy": LATERAL_START, "reference_policy": LATERAL_SOLUTION,
        "events": [
            incident("m3-01", "11:30", "Próba lateralnego SSH", "Stacja pracownika próbuje TCP/22 do aplikacji.", "high", "lateral-staff-app-ssh"),
            incident("m3-02", "11:31", "Próby dostępu SMB", "Stacja pracownika próbuje TCP/445 do bazy.", "critical", "lateral-staff-db-smb"),
            incident("m3-03", "11:33", "RDP z sieci gości", "Niedozwolony dostęp TCP/3389.", "high", "lateral-guest-app-rdp"),
            incident("m3-04", "11:40", "Serwis firmowy", "Sprawdzenie ciągłości dostępu do aplikacji.", "medium", "staff-app"),
        ],
    },
    "services-v1": {
        "name": "04 · Usługi i protokoły",
        "subtitle": "Ochrona dostępności bez nadmiernych uprawnień",
        "description": "Włącz potrzebne UDP/53 oraz ICMP, ale zablokuj nieautoryzowane porty TCP.",
        "level": "Zaawansowany", "focus": "TCP / UDP / ICMP i polityka domyślna",
        "extra_devices": [RESOLVER_DEVICE],
        "goals": ["Przywróć politykę domyślną DENY.", "Zezwól pracownikom i gościom na UDP/53.",
                  "Włącz diagnostyczny ICMP tylko administratorom.", "Zablokuj dostęp do paneli i baz z niezaufanych stref."],
        "scenarios": [*base.SCENARIOS, *SERVICES_TRAFFIC],
        "starter_policy": SERVICES_START, "reference_policy": SERVICES_SOLUTION,
        "required_default_action": "DENY",
        "events": [
            incident("m4-01", "13:10", "Publiczny port administracyjny", "Próba dostępu TCP/8080 do aplikacji.", "critical", "svc-internet-app-8080"),
            incident("m4-02", "13:16", "Zapytanie DNS pracownika", "Wymagany pakiet UDP/53.", "medium", "svc-staff-dns"),
            incident("m4-03", "13:18", "Niedozwolony ICMP do bazy", "Próba ICMP ze strefy gości.", "medium", "svc-guest-ping-db"),
            incident("m4-04", "13:22", "Diagnostyka administratora", "Wymagany ICMP do serwera aplikacji.", "low", "svc-admin-ping-app"),
        ],
    },
}


LIMITATIONS = ("Edukacyjny, bezstanowy filtr pojedynczych pakietów IPv4. Brak ruchu rzeczywistego, "
               "routingu, NAT, monitoringu urządzeń, sesji TCP i automatycznego wykrywania ataków. "
               "Audyt porównuje decyzje dla pełnej przestrzeni adresów IPv4, protokołów TCP/UDP/ICMP "
               "i portów docelowych w przyjętym modelu, do limitu złożoności; "
               "nie gwarantuje bezpieczeństwa rzeczywistej sieci.")

AUDIT_SCOPE = ("Równoważność decyzji ALLOW/DENY ze wzorcem misji dla IPv4, TCP/UDP/ICMP "
               "i portów docelowych. Bez routingu, NAT, portów źródłowych i stanów sesji. "
               "Równoważne reguły o innej składni są akceptowane.")


def assess_policy(policy: FirewallPolicy, mission: dict[str, Any]) -> dict[str, Any]:
    """Audyt analityczny misji: brak kompletności NIE daje zaliczenia.

    Porównujemy decyzje w całej przestrzeni modelu, nie zapis reguł ani
    garść z góry przygotowanych pakietów. Limit złożoności to 'inconclusive'.
    """
    try:
        reference = FirewallPolicy.parse(
            mission["reference_policy"]["rules"],
            mission["reference_policy"]["default_action"],
        )
        comparison = compare_policies(policy, reference)
    except AuditComplexityLimit as exc:
        return {
            "status": "inconclusive", "scope": AUDIT_SCOPE,
            "message": "Analiza przekroczyła limit złożoności — nie można potwierdzić zaliczenia.",
            "details": str(exc), "comparison": None, "rules": [],
        }

    # Przegląd przesłonięć jest pomocniczy. Jeśli sam jest zbyt złożony,
    # nie ogłaszamy, że reguły są wolne od problemów.
    try:
        rules = [item for item in inspect_rules(policy) if item["kind"] != "active"][:16]
        rules_status = "complete"
    except AuditComplexityLimit:
        rules = []
        rules_status = "inconclusive"

    status = "passed" if comparison["equivalent"] else "issues"
    return {
        "status": status, "scope": AUDIT_SCOPE,
        "message": ("Decyzje odpowiadają wymaganiom misji w całym analizowanym modelu."
                    if status == "passed" else
                    "Wykryto rozbieżności względem dozwolonego ruchu misji poza listą przykładów."),
        "comparison": comparison, "rules": rules, "rules_status": rules_status,
    }


def check_mission_conditions(policy: FirewallPolicy, mission: dict[str, Any]) -> list[dict[str, Any]]:
    """Warunki jawne misji niewynikające z samych decyzji pakietowych."""
    checks = []
    required_default = mission.get("required_default_action")
    if required_default:
        checks.append({
            "id": "default-action", "label": f"Polityka domyślna {required_default}",
            "passed": policy.default_action == required_default,
            "message": ("Polityka domyślna jest ustawiona poprawnie." if policy.default_action == required_default
                        else f"Zmieniono politykę domyślną na {policy.default_action}; wymagane {required_default}."),
        })
    return checks


def _get_mission(mission_id: object) -> tuple[str, dict[str, Any]]:
    if mission_id is None or mission_id == "":
        mission_id = "firma-v1"
    if not isinstance(mission_id, str) or mission_id not in MISSIONS:
        raise RuleValidationError("Nieznana misja laboratorium.")
    return mission_id, MISSIONS[mission_id]


def manifest(mission_id: object = None) -> dict[str, Any]:
    key, mission = _get_mission(mission_id)
    return deepcopy({"id": key, "title": mission["name"],
                     "subtitle": mission["subtitle"], "description": mission["description"],
                     "level": mission["level"], "focus": mission["focus"],
                     "zones": base.ZONES, "devices": [*base.DEVICES, *mission.get("extra_devices", [])],
                     "scenarios": mission["scenarios"],
                     "starter_policy": mission["starter_policy"], "events": mission["events"],
                     "goals": mission["goals"], "max_rules": 16,
                     "evaluation": {
                         "sample_tests": len(mission["scenarios"]),
                         "policy_audit": "Wymagana zgodność decyzji w całym bezstanowym modelu IPv4",
                         "required_default_action": mission.get("required_default_action"),
                     },
                     "missions": [{"id": item_id, "name": data["name"], "level": data["level"],
                                   "subtitle": data["subtitle"], "count": len(data["scenarios"])}
                                  for item_id, data in MISSIONS.items()]})


def _interpret_event(event: dict[str, str], logs: dict[str, dict[str, Any]]) -> dict[str, Any]:
    sample = logs[event["scenario_id"]]
    allowed = sample["action"] == "ALLOW"
    expected = sample["expected_action"]
    if expected == "DENY":
        state = "exposure" if allowed else "blocked"
    else:
        state = "available" if allowed else "outage"
    return {**event, "action": sample["action"], "state": state,
            "matched_rule": sample["matched_rule"], "passed": sample["passed"]}


def run(policy_data: object, mission_id: object = None) -> dict[str, Any]:
    key, mission = _get_mission(mission_id)
    if not isinstance(policy_data, dict):
        raise RuleValidationError("Pole policy powinno być obiektem JSON.")
    policy = FirewallPolicy.parse(policy_data.get("rules"), policy_data.get("default_action"))
    addresses = {item["id"]: item["ip"] for item in [*base.DEVICES, *mission.get("extra_devices", [])]}
    logs = []
    for scenario in mission["scenarios"]:
        decision = policy.decide(packet(addresses[scenario["source"]], addresses[scenario["destination"]],
                                        scenario["protocol"], scenario["port"]))
        logs.append({"id": scenario["id"], **decision.as_dict(),
                     "expected_action": scenario["expected_action"],
                     "passed": decision.action == scenario["expected_action"]})
    passed = sum(item["passed"] for item in logs)
    findings = base._static_findings(policy)
    audit = assess_policy(policy, mission)
    mission_checks = check_mission_conditions(policy, mission)
    mission_passed = (passed == len(logs) and audit["status"] == "passed"
                      and all(check["passed"] for check in mission_checks))
    if audit["status"] == "issues":
        comparison = audit["comparison"]
        findings.insert(0, {"severity": "error", "message":
            f"Audyt poza próbkami: {comparison['unexpected_allow_regions']} obszarów nieuprawnionego ALLOW "
            f"i {comparison['unexpected_deny_regions']} obszarów wymaganego ruchu zablokowanego."})
    elif audit["status"] == "inconclusive":
        findings.insert(0, {"severity": "warning", "message": audit["message"]})
    for check in mission_checks:
        if not check["passed"]:
            findings.insert(0, {"severity": "error", "message": check["message"]})
    unwanted_allowed = sum(1 for x in logs if x["action"] == "ALLOW" and x["expected_action"] == "DENY")
    required_blocked = sum(1 for x in logs if x["action"] == "DENY" and x["expected_action"] == "ALLOW")
    if unwanted_allowed:
        findings.insert(0, {"severity": "error", "message": f"{unwanted_allowed} niedozwolonych prób zostało przepuszczonych w scenariuszu."})
    if required_blocked:
        findings.insert(0, {"severity": "error", "message": f"{required_blocked} wymaganych usług zostało zablokowanych w scenariuszu."})
    if policy.default_action == "ALLOW":
        findings.append({"severity": "warning", "message": "Polityka domyślna ALLOW może dopuszczać inne, nietestowane pakiety. Rozważ DENY i jawne wyjątki."})
    if mission_passed and not findings:
        findings.append({"severity": "info", "message": "Warunki misji i audyt decyzji w modelu są spełnione; nie jest to gwarancja ochrony prawdziwej sieci."})
    usage = {str(i): 0 for i in range(1, len(policy.rules) + 1)}
    for entry in logs:
        if entry["matched_rule"] is not None:
            usage[str(entry["matched_rule"])] += 1
    by_id = {log["id"]: log for log in logs}
    events = [_interpret_event(event, by_id) for event in mission["events"]]
    return {"network_id": key, "passed": passed, "total": len(logs),
            "mission_passed": mission_passed,
            "evaluation_status": ("passed" if mission_passed else
                                  "inconclusive" if audit["status"] == "inconclusive" else "failed"),
            "audit": audit, "mission_checks": mission_checks,
            "score_percent": round(passed * 100 / len(logs)),
            "logs": logs, "findings": findings[:32], "events": events,
            "rule_usage": usage,
            "metrics": {"permitted": sum(x["action"] == "ALLOW" for x in logs),
                        "blocked": sum(x["action"] == "DENY" for x in logs),
                        "unwanted_allowed": unwanted_allowed,
                        "required_blocked": required_blocked},
            "limitations": LIMITATIONS}


def probe(policy_data: object, packet_data: object) -> dict[str, Any]:
    if not isinstance(policy_data, dict):
        raise RuleValidationError("Pole policy powinno być obiektem JSON.")
    policy = FirewallPolicy.parse(policy_data.get("rules"), policy_data.get("default_action"))
    data = Packet.parse(packet_data)
    decision = policy.decide(data)
    return {**decision.as_dict(), "packet": {"source": str(data.source),
            "destination": str(data.destination), "protocol": data.protocol,
            "destination_port": data.destination_port},
            "notice": "Pojedynczy pakiet edukacyjny, bez określania skuteczności całej sesji lub usługi."}
