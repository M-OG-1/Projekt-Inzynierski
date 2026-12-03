"""Trzy w pełni wykonywalne zadania sekcji 1, bez symulowania zapory.

S01 dotyczy adresacji i routingu. Obliczenia wykonuje standardowa
biblioteka ipaddress. Nie ma połączeń z rzeczywistymi urządzeniami.

Ważne: ten etap nie zapisuje postępów użytkownika w bazie.
"""
from __future__ import annotations

from dataclasses import dataclass
from ipaddress import IPv4Address, IPv4Interface, IPv4Network
from typing import Any, Mapping

from projekt_inzynierski.core.module import Module, Task


@dataclass(frozen=True)
class CheckResult:
    id: str
    passed: bool
    earned: int
    maximum: int
    message: str

    def as_dict(self) -> dict[str, Any]:
        return {
            "id": self.id, "passed": self.passed,
            "earned": self.earned, "maximum": self.maximum,
            "message": self.message,
        }


@dataclass(frozen=True)
class Evaluation:
    exercise_id: str
    checks: tuple[CheckResult, ...]

    def as_dict(self) -> dict[str, Any]:
        earned = sum(check.earned for check in self.checks)
        maximum = sum(check.maximum for check in self.checks)
        return {
            "exercise_id": self.exercise_id,
            "passed": earned == maximum,
            "earned_points": earned,
            "max_points": maximum,
            "checks": [check.as_dict() for check in self.checks],
            "feedback": (
                "Wszystkie kryteria spełnione. Dobra robota!" if earned == maximum else
                "Przejrzyj wyniki poszczególnych kryteriów i popraw konfigurację."
            ),
        }


class Section01Task(Task[dict[str, Any]]):
    """Zachowuje kontrakt metody submit() uzgodniony z Mikołajem.

    evaluate() służy do bogatszej informacji zwrotnej.
    """

    exercise_id: str

    def submit(self, value: dict[str, Any]) -> bool:
        return self.evaluate(value).as_dict()["passed"]

    def evaluate(self, value: Mapping[str, Any]) -> Evaluation:
        raise NotImplementedError


def check(id_: str, success: bool, max_points: int, yes: str, no: str) -> CheckResult:
    return CheckResult(id_, success, max_points if success else 0, max_points, yes if success else no)


def ip_address(text: object) -> IPv4Address | None:
    if not isinstance(text, str) or len(text) > 40:
        return None
    try:
        return IPv4Address(text.strip())
    except ValueError:
        return None


def network(text: object) -> IPv4Network | None:
    """Przyjmuj tylko jawne, kanoniczne sieci IPv4 w zapisie CIDR.

    ipaddress.IPv4Network('127.0.0.1') domyślnie dodaje /32. Dla
    ćwiczeń wymagających notacji CIDR taki skrót nie jest poprawny.
    strict=True dodatkowo odrzuca hosty z ustawionymi bitami hosta,
    np. 10.42.0.3/26 zamiast 10.42.0.0/26.
    """
    if not isinstance(text, str) or len(text) > 40:
        return None
    cleaned = text.strip()
    if cleaned.count('/') != 1:
        return None
    _, prefix = cleaned.split('/')
    # Wymagamy numerycznego prefiksu /0..32, a nie dziesiętnej maski.
    if not prefix.isascii() or not prefix.isdigit() or not (0 <= int(prefix) <= 32):
        return None
    try:
        return IPv4Network(cleaned, strict=True)
    except ValueError:
        return None


# Nie ujawniamy poprawnych wyborów w publicznej definicji zadania.
_HOSTS = (
    "192.168.10.0", "192.168.10.1", "192.168.10.254",
    "192.168.10.255", "192.168.11.20",
)
_HOST_STATUS = {
    "192.168.10.0": "network",
    "192.168.10.1": "host",
    "192.168.10.254": "host",
    "192.168.10.255": "broadcast",
    "192.168.11.20": "outside",
}
_PATHS = (
    ("A", "192.168.20.14/26", "192.168.20.50", "local"),
    ("B", "192.168.20.14/26", "192.168.20.100", "gateway"),
    ("C", "10.1.1.25/27", "10.1.1.35", "gateway"),
    ("D", "172.16.4.190/27", "172.16.4.181", "local"),
)
_ZONES = {"pracownicy": 50, "serwery": 25, "administracja": 10}
_POOL = IPv4Network("10.42.0.0/24")


class SubnetClassificationTask(Section01Task):
    exercise_id = "s01-e01"

    def __init__(self):
        super().__init__("Identyfikacja podsieci", "Wyznacz parametry sieci i sklasyfikuj adresy.", 10)

    def evaluate(self, value: Mapping[str, Any]) -> Evaluation:
        actual = value if isinstance(value, dict) else {}
        classified = actual.get("classification")
        classified = classified if isinstance(classified, dict) else {}
        checks = [
            check("network", network(actual.get("network")) == IPv4Network("192.168.10.0/24"), 2,
                  "Poprawny adres sieci wraz z prefiksem.",
                  "Niepoprawny adres sieci lub prefiks. Oblicz sieć dla 192.168.10.25/24."),
            check("mask", ip_address(actual.get("mask")) == IPv4Address("255.255.255.0"), 1,
                  "Poprawna maska podsieci.", "Maska nie odpowiada prefiksowi /24."),
            check("broadcast", ip_address(actual.get("broadcast")) == IPv4Address("192.168.10.255"), 2,
                  "Poprawny adres rozgłoszeniowy.",
                  "Sprawdź, jaki adres otrzymujemy po ustawieniu bitów hosta na 1."),
        ]
        for host in _HOSTS:
            actual_status = classified.get(host)
            success = actual_status == _HOST_STATUS[host]
            checks.append(check(
                f"address_{host}", success, 1,
                f"Adres {host} sklasyfikowany poprawnie.",
                f"Błędna klasyfikacja adresu {host}. Sprawdź rolę adresu w podsieci /24.",
            ))
        return Evaluation(self.exercise_id, tuple(checks))


class RoutingPathTask(Section01Task):
    exercise_id = "s01-e02"

    def __init__(self):
        super().__init__("Czy ruch przejdzie przez router?", "Oceń wybór lokalnego dostarczenia lub bramy.", 20)

    def evaluate(self, value: Mapping[str, Any]) -> Evaluation:
        actual = value if isinstance(value, dict) else {}
        paths = actual.get("paths")
        paths = paths if isinstance(paths, dict) else {}
        checks = []
        for label, src, dst, expected in _PATHS:
            source = IPv4Interface(src)
            direct = IPv4Address(dst) in source.network
            assert ("local" if direct else "gateway") == expected
            checks.append(check(
                f"path_{label}", paths.get(label) == expected, 5,
                f"Scenariusz {label}: prawidłowy wybór sposobu wysyłania.",
                f"Scenariusz {label}: przeanalizuj sieć źródłową {source.network}; "
                "brama jest potrzebna dla adresów poza podsiecią."
            ))
        return Evaluation(self.exercise_id, tuple(checks))


class VLSMDesignTask(Section01Task):
    exercise_id = "s01-e03"

    def __init__(self):
        super().__init__("Projekt adresacji trzech stref", "Zaprojektuj poprawne, rozłączne podsieci VLSM.", 30)

    def evaluate(self, value: Mapping[str, Any]) -> Evaluation:
        actual = value if isinstance(value, dict) else {}
        raw_zones = actual.get("zones")
        raw_zones = raw_zones if isinstance(raw_zones, dict) else {}
        parsed = {zone: network(raw_zones.get(zone)) for zone in _ZONES}
        checks = []
        for zone, min_hosts in _ZONES.items():
            subnet = parsed[zone]
            checks.append(check(
                f"valid_{zone}", subnet is not None, 2,
                f"{zone}: poprawna notacja adresu sieci/prefiksu.",
                f"{zone}: podaj poprawny adres sieci IPv4 w zapisie CIDR, np. 10.42.0.0/26."
            ))
            capacity = subnet.num_addresses - 2 if subnet and subnet.prefixlen <= 30 else 0
            checks.append(check(
                f"capacity_{zone}", subnet is not None and capacity >= min_hosts, 4,
                f"{zone}: pula adresów wystarcza dla {min_hosts} hostów.",
                f"{zone}: wymagana liczba zwykłych adresów hostów to co najmniej {min_hosts}."
            ))
            checks.append(check(
                f"pool_{zone}", subnet is not None and subnet.subnet_of(_POOL), 2,
                f"{zone}: podsieć mieści się w przydzielonej puli.",
                f"{zone}: podsieć musi należeć do {_POOL}."
            ))
        ready = all(item is not None for item in parsed.values())
        no_overlap = ready and all(
            not first.overlaps(second)
            for i, first in enumerate(parsed.values())
            for second in tuple(parsed.values())[i + 1:]
        )
        checks.append(check(
            "no_overlap", no_overlap, 6,
            "Podsieci trzech stref są rozłączne.",
            "Podsieci nie mogą się nakładać. Każda strefa wymaga oddzielnej puli."
        ))
        return Evaluation(self.exercise_id, tuple(checks))


TASKS: dict[str, Section01Task] = {
    "s01-e01": SubnetClassificationTask(),
    "s01-e02": RoutingPathTask(),
    "s01-e03": VLSMDesignTask(),
}

SECTION01_MODULE = Module(
    "Adresacja i podstawy komunikacji",
    "Ćwiczenia dotyczące CIDR, decyzji routingu i projektowania podsieci VLSM",
    list(TASKS.values()),
)


def public_exercise(exercise_id: str) -> dict[str, Any]:
    """Publiczny opis formularza, bez oczekiwanych odpowiedzi."""
    if exercise_id == "s01-e01":
        return {
            "id": exercise_id, "max_points": 10,
            "instruction": "Dla hosta 192.168.10.25/24 oblicz parametry podsieci i sklasyfikuj adresy.",
            "fields": [
                {"key": "network", "label": "Adres sieci wraz z prefiksem (CIDR)", "kind": "text", "placeholder": "np. 192.168.20.0/24"},
                {"key": "mask", "label": "Maska dziesiętna", "kind": "text", "placeholder": "np. 255.255.255.0"},
                {"key": "broadcast", "label": "Adres rozgłoszeniowy", "kind": "text", "placeholder": "np. 192.168.20.255"},
                *({"key": f"classification.{host}", "label": f"Adres {host}", "kind": "select", "options": [
                    {"value": "host", "label": "Adres zwykłego hosta"},
                    {"value": "network", "label": "Adres sieci"},
                    {"value": "broadcast", "label": "Adres rozgłoszeniowy"},
                    {"value": "outside", "label": "Poza podsiecią"},
                ]} for host in _HOSTS)
            ],
        }
    if exercise_id == "s01-e02":
        return {
            "id": exercise_id, "max_points": 20,
            "instruction": "Załóż pojedynczą sieć lokalną i skonfigurowaną bramę domyślną. Dla każdego przypadku zdecyduj, czy nadawca kieruje ruch bezpośrednio do odbiorcy, czy do bramy. To nie jest pytanie o końcową dostępność hosta.",
            "fields": [{"key": f"paths.{label}", "label": f"{label}. Źródło: {src} → cel: {dst}", "kind": "select", "options": [
                {"value": "local", "label": "Dostarczenie lokalne"},
                {"value": "gateway", "label": "Przez bramę"},
            ]} for label, src, dst, _ in _PATHS],
        }
    if exercise_id == "s01-e03":
        return {
            "id": exercise_id, "max_points": 30,
            "instruction": "Masz pulę 10.42.0.0/24. Zaproponuj trzy rozłączne podsieci VLSM dla stref: pracownicy (50 hostów), serwery (25 hostów), administracja (10 hostów). Możliwych jest wiele poprawnych przydziałów. Podawaj adresy sieci w notacji CIDR.",
            "fields": [{"key": f"zones.{zone}", "label": f"Podsieć: {zone} — co najmniej {hosts} hostów", "kind": "text", "placeholder": "10.42.0.0/26"} for zone, hosts in _ZONES.items()],
        }
    raise KeyError(exercise_id)
