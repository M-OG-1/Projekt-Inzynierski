"""Sekcja S02: transport, porty, kierunek ruchu i diagnoza usług.

Używa istniejącego bezstanowego silnika IPv4 wyłącznie do lokalnych
scenariuszy dydaktycznych. Odpowiedzi nie są zapisywane. Zachowuje
kontrakt Task.submit() oraz bogatszy evaluate() bez zmian w core.
"""
from __future__ import annotations

from typing import Any, Mapping
from ipaddress import IPv4Network

from projekt_inzynierski.core.module import Module, Task
from projekt_inzynierski.modules.firewall.section01_tasks import CheckResult, Evaluation, check, network
from projekt_inzynierski.modules.firewall.simulator import (
    FirewallPolicy, RuleValidationError, packet,
)


# Numer portu stanowi tu wskazówkę o TYPOWEJ usłudze, nie dowód
# jej rzeczywistej tożsamości na poziomie aplikacji.
_SERVICE_CASES = (
    ('A', 'TCP', 443, 'https', 'Pakiet TCP do portu docelowego 443'),
    ('B', 'UDP', 53, 'dns', 'Pakiet UDP do portu docelowego 53'),
    ('C', 'TCP', 22, 'ssh', 'Pakiet TCP do portu docelowego 22'),
    ('D', 'TCP', 53, 'dns', 'Pakiet TCP do portu docelowego 53'),
    ('E', 'UDP', 123, 'ntp', 'Pakiet UDP do portu docelowego 123'),
)

# Przepływy, dla których uczeń dobiera pola reguły. Port None = bez portu.
_FILTER_CASES = (
    ('A', '10.77.10.0/24', '10.77.50.10/32', 'TCP', '443',
     'Podsieć pracowników -> firmowy serwer WWW (HTTPS)'),
    ('B', '10.77.10.0/24', '10.77.50.53/32', 'UDP', '53',
     'Podsieć pracowników -> firmowy serwer DNS (UDP)'),
    ('C', '10.77.10.0/24', '10.77.50.53/32', 'TCP', '53',
     'Podsieć pracowników -> firmowy serwer DNS (TCP)'),
    ('D', '10.77.10.0/24', '10.77.50.1/32', 'ICMP', 'none',
     'Podsieć pracowników -> urządzenie diagnostyczne (ICMP Echo)'),
)

# Początkowa polityka diagnostyczna: nie pozwala na DNS/UDP.
_BASE_RULES = [
    {'source': '10.77.10.0/24', 'destination': '10.77.50.10/32',
     'protocol': 'TCP', 'destination_port': 443, 'action': 'ALLOW'},
    {'source': '10.77.10.0/24', 'destination': '10.77.50.53/32',
     'protocol': 'TCP', 'destination_port': 53, 'action': 'ALLOW'},
]
_BASE_POLICY = FirewallPolicy.parse(_BASE_RULES, 'DENY')
_EMPLOYEE_NETWORK = IPv4Network('10.77.10.0/24')
_DNS_SERVER = IPv4Network('10.77.50.53/32')
_DIAGNOSTIC_CASES = (
    ('https', '10.77.10.11', '10.77.50.10', 'TCP', 443),
    ('dns_udp', '10.77.10.11', '10.77.50.53', 'UDP', 53),
    ('dns_tcp', '10.77.10.11', '10.77.50.53', 'TCP', 53),
)
_ALLOWED_DNS_FROM_EMPLOYEES = tuple(
    packet(src, '10.77.50.53', 'UDP', 53)
    for src in ('10.77.10.1', '10.77.10.11', '10.77.10.100', '10.77.10.200', '10.77.10.254')
)
_FORBIDDEN_PROBES = tuple(
    packet(src, dst, proto, port) for src, dst, proto, port in (
        ('10.77.20.11', '10.77.50.53', 'UDP', 53),  # inna podsieć
        ('10.77.30.11', '10.77.50.53', 'UDP', 53),  # gość
        ('10.77.10.11', '10.77.50.20', 'UDP', 53), # inny serwer
        ('10.77.10.11', '10.77.50.53', 'UDP', 123), # niewymagana usługa
        ('10.77.10.11', '10.77.50.53', 'TCP', 22), # SSH
        ('10.77.10.11', '10.77.50.53', 'ICMP', None),
    )
)


class Section02Task(Task[dict[str, Any]]):
    exercise_id: str

    def submit(self, value: dict[str, Any]) -> bool:
        return self.evaluate(value).as_dict()['passed']

    def evaluate(self, value: Mapping[str, Any]) -> Evaluation:
        raise NotImplementedError


def mapping(value: object) -> Mapping[str, Any]:
    return value if isinstance(value, dict) else {}


class IdentifyServicesTask(Section02Task):
    exercise_id = 's02-e01'

    def __init__(self):
        super().__init__('Rozpoznaj usługę', 'Rozpoznaj typowe usługi z pary protokół/port.', 10)

    def evaluate(self, value: Mapping[str, Any]) -> Evaluation:
        chosen = mapping(mapping(value).get('services'))
        checks = [check(
            f'service_{key}', chosen.get(key) == service, 2,
            f'Przypadek {key}: poprawne rozpoznanie typowej usługi {service.upper()}.',
            f'Przypadek {key}: {proto}/{port} jest typowo związany z {service.upper()}; '
            'numer portu sam w sobie nie potwierdza zawartości aplikacyjnej.'
        ) for key, proto, port, service, _ in _SERVICE_CASES]
        return Evaluation(self.exercise_id, tuple(checks))


class FilterParametersTask(Section02Task):
    exercise_id = 's02-e02'

    def __init__(self):
        super().__init__('Wybór parametrów filtrowania', 'Dobierz protokół i port do żądanej usługi.', 20)

    def evaluate(self, value: Mapping[str, Any]) -> Evaluation:
        raw = mapping(value)
        selection = mapping(raw.get('flows'))
        checks = []
        for key, source, target, proto, port, _ in _FILTER_CASES:
            record = mapping(selection.get(key))
            checks.extend((
                check(f'source_{key}', network(record.get('source')) == IPv4Network(source), 1,
                      f'Przepływ {key}: poprawna podsieć źródłowa {source}.',
                      f'Przepływ {key}: w źródle ma być cała podsieć pracowników {source}.'),
                check(f'target_{key}', network(record.get('destination')) == IPv4Network(target), 1,
                      f'Przepływ {key}: poprawny docelowy adres serwera {target}.',
                      f'Przepływ {key}: sprawdź adres docelowy i prefiks /32 dla jednego urządzenia.'),
                check(f'protocol_{key}', record.get('protocol') == proto, 2,
                      f'Przepływ {key}: poprawny protokół {proto}.',
                      f'Przepływ {key}: sprawdź różnicę między TCP, UDP i ICMP.'),
                check(f'port_{key}', record.get('port') == port, 1,
                      f'Przepływ {key}: poprawny port docelowy.' if port != 'none' else
                      f'Przepływ {key}: poprawnie wskazano brak portu.',
                      f'Przepływ {key}: wybierz port docelowy właściwy dla usługi; '
                      'ICMP nie używa portów TCP/UDP.'),
            ))
        return Evaluation(self.exercise_id, tuple(checks))


class ApplicationDiagnosisTask(Section02Task):
    exercise_id = 's02-e03'

    def __init__(self):
        super().__init__('Analiza ruchu aplikacji',
                         'Zdiagnozuj brak DNS/UDP i zaproponuj wąski wyjątek.', 30)

    @staticmethod
    def extended_policy(raw: Mapping[str, Any]) -> tuple[FirewallPolicy | None, str]:
        rule = mapping(raw.get('remedy'))
        # Jedna dodatkowa reguła — istniejące wyjątki i polityka DENY są stałe.
        candidate = {
            'source': rule.get('source'),
            'destination': rule.get('destination'),
            'protocol': rule.get('protocol'),
            'destination_port': rule.get('destination_port'),
            'action': rule.get('action'),
        }
        try:
            return FirewallPolicy.parse(_BASE_RULES + [candidate], 'DENY'), ''
        except RuleValidationError as exc:
            return None, str(exc)

    def evaluate(self, value: Mapping[str, Any]) -> Evaluation:
        submitted = mapping(value)
        observations = mapping(submitted.get('observations'))
        checks = []
        for id_, src, dst, proto, port in _DIAGNOSTIC_CASES:
            expected = _BASE_POLICY.decide(packet(src, dst, proto, port)).action
            checks.append(check(
                f'observed_{id_}', observations.get(id_) == expected, 4,
                f'Przepływ {id_}: poprawna interpretacja działania reguł ({expected}).',
                f'Przepływ {id_}: analizuj reguły od góry; jeśli nic nie pasuje, działa DENY.'
            ))
        checks.append(check(
            'cause', submitted.get('cause') == 'missing_udp_allow', 4,
            'Poprawna diagnoza: brak wyjątku dopuszczającego DNS po UDP/53.',
            'Sprawdź, czy DNS/TCP i DNS/UDP to różne przepływy. Reguła TCP/53 nie dopuszcza UDP/53.'
        ))
        extended, error = self.extended_policy(submitted)
        restored = extended is not None and all(
            extended.decide(p).action == 'ALLOW' for p in _ALLOWED_DNS_FROM_EMPLOYEES
        )
        checks.append(check(
            'restored', restored, 7,
            'Nowa reguła dopuszcza testowany DNS/UDP dla pracowników całej podsieci.',
            ('Nieprawidłowa reguła: ' + error) if error else
            'DNS/UDP nadal nie działa dla części pracowników. Sprawdź źródło, cel, protokół i port 53.'
        ))
        # Sprawdź również CAŁY zakres reguły, a nie jedynie wybrane pakiety.
        # Przykładowo 10.77.10.0/23 otwiera dodatkowo 10.77.11.0/24,
        # którego kilka próbek nie musi wykryć.
        precise = extended is not None and (
            extended.rules[-1].source.subnet_of(_EMPLOYEE_NETWORK)
            and extended.rules[-1].destination.subnet_of(_DNS_SERVER)
            and extended.rules[-1].protocol == 'UDP'
            and extended.rules[-1].destination_port == 53
        )
        secure = precise and all(
            extended.decide(p).action == 'DENY' for p in _FORBIDDEN_PROBES
        )
        checks.append(check(
            'least_privilege', secure, 7,
            'Nowa reguła nie dopuszcza nieuprawnionych prób w scenariuszu.',
            ('Nieprawidłowa reguła: ' + error) if error else
            'Zbyt szeroki wyjątek: zakres źródła lub celu obejmuje nieuprawnione adresy, '
            'wybrano inny protokół/port albo wykryto dodatkowy niedozwolony ruch.'
        ))
        return Evaluation(self.exercise_id, tuple(checks))


TASKS_02: dict[str, Section02Task] = {
    's02-e01': IdentifyServicesTask(),
    's02-e02': FilterParametersTask(),
    's02-e03': ApplicationDiagnosisTask(),
}

SECTION02_MODULE = Module(
    'Protokoły, porty i usługi',
    'Rozpoznawanie przepływów, wybór parametrów filtrowania i diagnostyka DNS.',
    list(TASKS_02.values()),
)

_SERVICE_OPTIONS = [
    {'value': code, 'label': name} for code, name in (
        ('https', 'HTTPS'),
        ('http', 'HTTP'),
        ('ssh', 'SSH'),
        ('dns', 'DNS'),
        ('ntp', 'NTP'),
        ('smtp', 'SMTP'),
    )
]
_PROTO_OPTIONS = [{'value': p, 'label': p} for p in ('TCP', 'UDP', 'ICMP')]
_PORT_OPTIONS = [
    {'value': value, 'label': label} for value, label in (
        ('443', '443'), ('80', '80'), ('53', '53'), ('22', '22'),
        ('123', '123'), ('none', 'Brak portu (np. ICMP)'),
    )
]
_DECISION_OPTIONS = [{'value': a, 'label': a} for a in ('ALLOW', 'DENY')]


def public_exercise_02(exercise_id: str) -> dict[str, Any]:
    """Bez wzorcowych rozwiązań i bez wewnętrznych pakietów testujących."""
    if exercise_id == 's02-e01':
        return {
            'id': exercise_id, 'max_points': 10,
            'instruction': (
                'Dopasuj do każdego ruchu najbardziej prawdopodobną usługę w standardowym środowisku. '
                'To identyfikacja typowych zastosowań portów, nie inspekcja zawartości pakietów.'
            ),
            'fields': [
                {'key': f'services.{key}', 'label': f'{key}. {description}',
                 'kind': 'select', 'options': _SERVICE_OPTIONS}
                for key, proto, port, _, description in _SERVICE_CASES
            ],
        }
    if exercise_id == 's02-e02':
        fields = []
        for key, source, target, _, _, description in _FILTER_CASES:
            fields.extend((
                {'key': f'flows.{key}.source', 'label': f'{key}. {description} — podsieć źródłowa (CIDR)',
                 'kind': 'text', 'placeholder': 'np. 10.77.20.0/24'},
                {'key': f'flows.{key}.destination', 'label': f'{key}. Docelowy serwer (CIDR)',
                 'kind': 'text', 'placeholder': 'np. 10.77.50.25/32'},
                {'key': f'flows.{key}.protocol', 'label': f'{key}. Protokół',
                 'kind': 'select', 'options': _PROTO_OPTIONS},
                {'key': f'flows.{key}.port', 'label': f'{key}. Port docelowy',
                 'kind': 'select', 'options': _PORT_OPTIONS},
            ))
        return {
            'id': exercise_id, 'max_points': 20,
            'instruction': (
                'Sieć pracowników to 10.77.10.0/24. Dla czterech wymaganych usług określ '
                'pełne parametry reguły: podsieć źródłową, docelowy serwer, protokół i port. '
                'Cel pojedynczego serwera zapisuj z prefiksem /32. Przy ICMP wybierz brak portu. '
                'Nie dodawaj szerokich wyjątków dla całej puli serwerów.'
            ),
            'fields': fields,
        }
    if exercise_id == 's02-e03':
        return {
            'id': exercise_id, 'max_points': 30,
            'instruction': (
                'Incydent: pracownicy 10.77.10.0/24 łączą się z WWW 10.77.50.10 po TCP/443, '
                'ale rozwiązywanie nazw przez DNS 10.77.50.53 (UDP/53) nie działa. '
                'Zapora jest bezstanowa, korzysta z zasady pierwszego dopasowania i ma politykę '
                'domyślną DENY. Istnieją tylko dwie reguły: '
                '1) ALLOW 10.77.10.0/24 -> 10.77.50.10/32, TCP/443; '
                '2) ALLOW 10.77.10.0/24 -> 10.77.50.53/32, TCP/53. '
                'Najpierw oceń trzy przepływy, wskaż przyczynę awarii, następnie zaproponuj '
                'jedną dodatkową regułę, która przywróci DNS/UDP bez nadmiernego dostępu. '
                'Nie zmieniaj reguł początkowych.'
            ),
            'fields': [
                {'key': f'observations.{name}', 'kind': 'select', 'options': _DECISION_OPTIONS,
                 'label': label} for name, label in (
                    ('https', '1. Pracownik 10.77.10.11 -> WWW 10.77.50.10, TCP/443: decyzja'),
                    ('dns_udp', '2. Pracownik 10.77.10.11 -> DNS 10.77.50.53, UDP/53: decyzja'),
                    ('dns_tcp', '3. Pracownik 10.77.10.11 -> DNS 10.77.50.53, TCP/53: decyzja'),
                )
            ] + [
                {'key': 'cause', 'kind': 'select', 'label': 'Główna przyczyna niesprawności DNS/UDP',
                 'options': [
                     {'value': 'missing_udp_allow', 'label': 'Brakuje wyjątku UDP/53 dla serwera DNS'},
                     {'value': 'wrong_https_port', 'label': 'HTTPS wymaga portu 80'},
                     {'value': 'dns_uses_icmp', 'label': 'DNS powinien używać ICMP'},
                     {'value': 'tcp53_blocks_udp', 'label': 'TCP/53 powinien automatycznie dopuszczać UDP/53'},
                 ]},
                {'key': 'remedy.source', 'kind': 'text', 'label': 'Nowa reguła — źródło (IPv4/CIDR)',
                 'placeholder': 'np. 10.77.20.0/24'},
                {'key': 'remedy.destination', 'kind': 'text', 'label': 'Nowa reguła — cel (IPv4/CIDR)',
                 'placeholder': 'np. 10.77.50.25/32'},
                {'key': 'remedy.protocol', 'kind': 'select', 'label': 'Nowa reguła — protokół',
                 'options': _PROTO_OPTIONS},
                {'key': 'remedy.destination_port', 'kind': 'text', 'label': 'Nowa reguła — port docelowy',
                 'placeholder': 'np. 443'},
                {'key': 'remedy.action', 'kind': 'select', 'label': 'Nowa reguła — akcja',
                 'options': _DECISION_OPTIONS},
            ],
        }
    raise KeyError(exercise_id)
