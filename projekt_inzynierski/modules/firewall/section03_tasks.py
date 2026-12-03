"""Sekcja S03: decyzje first-match, default-deny i model stateful/stateless.

Scenariusze są symulacją IPv4, a nie rzeczywistą konfiguracją firewalla.
Klucz odpowiedzi i wzorcowe reguły pozostają po stronie serwera.
"""
from __future__ import annotations

from typing import Any, Mapping
from ipaddress import IPv4Network

from projekt_inzynierski.core.module import Module, Task
from projekt_inzynierski.modules.firewall.section01_tasks import Evaluation, check
from projekt_inzynierski.modules.firewall.simulator import FirewallPolicy, RuleValidationError, packet


def obj(value: object) -> Mapping[str, Any]:
    return value if isinstance(value, dict) else {}


def selection(items):
    return [{'value': value, 'label': label} for value, label in items]


_ACTIONS = selection([('ALLOW', 'ALLOW — dopuść'), ('DENY', 'DENY — zablokuj')])
_PROTOCOLS = selection([('TCP', 'TCP'), ('UDP', 'UDP'), ('ICMP', 'ICMP'), ('ANY', 'ANY — każdy')])

# Polityki celowo różnią się polityką domyślną.
_BASIC_POLICIES = {
    'A': FirewallPolicy.parse([
        {'source': '10.31.10.0/24', 'destination': '10.31.50.10/32',
         'protocol': 'TCP', 'destination_port': 443, 'action': 'ALLOW'},
        {'source': '10.31.0.0/16', 'destination': '10.31.50.10/32',
         'protocol': 'TCP', 'destination_port': None, 'action': 'DENY'},
    ], 'DENY'),
    'B': FirewallPolicy.parse([
        {'source': '0.0.0.0/0', 'destination': '10.31.50.20/32',
         'protocol': 'TCP', 'destination_port': 22, 'action': 'DENY'},
    ], 'ALLOW'),
}
_BASIC_CASES = (
    ('a', 'A', '10.31.10.25', '10.31.50.10', 'TCP', 443,
     'Scenariusz A: pracownik 10.31.10.25 → WWW 10.31.50.10, TCP/443'),
    ('b', 'A', '10.31.10.25', '10.31.50.10', 'TCP', 22,
     'Scenariusz A: pracownik → WWW 10.31.50.10, TCP/22'),
    ('c', 'A', '10.31.30.15', '10.31.50.10', 'TCP', 443,
     'Scenariusz A: gość 10.31.30.15 → WWW 10.31.50.10, TCP/443'),
    ('d', 'B', '10.31.10.25', '10.31.50.20', 'TCP', 22,
     'Scenariusz B: pracownik → serwer 10.31.50.20, TCP/22'),
    ('e', 'B', '10.31.10.25', '10.31.50.20', 'TCP', 443,
     'Scenariusz B: pracownik → serwer 10.31.50.20, TCP/443'),
)

_EMPLOYEES = IPv4Network('10.31.10.0/24')
_HTTPS_SERVER = IPv4Network('10.31.50.10/32')

# Laboratorium średnie: pojedyncza reguła w polityce domyślnej DENY.
_MEDIUM_ALLOWED = tuple(packet(source, '10.31.50.10', 'TCP', 443)
                        for source in ('10.31.10.1', '10.31.10.25', '10.31.10.120', '10.31.10.254'))
_MEDIUM_FORBIDDEN = tuple(packet(src, dst, proto, port) for src, dst, proto, port in (
    ('10.31.30.15', '10.31.50.10', 'TCP', 443),
    ('10.31.20.15', '10.31.50.10', 'TCP', 443),
    ('10.31.10.25', '10.31.50.11', 'TCP', 443),
    ('10.31.10.25', '10.31.50.10', 'TCP', 22),
    ('10.31.10.25', '10.31.50.10', 'TCP', 80),
    ('10.31.10.25', '10.31.50.10', 'UDP', 443),
))

# Laboratorium zaawansowane: dwie decyzje o dopuszczeniu usług plus
# dwa jawnie podane wyjątki DNS dla pracowników. Karty wyboru w GUI
# pokazują możliwe konfiguracje, ale nie identyfikują poprawnej.
_HARD_DNS_BASE = [
    {'source':'10.31.10.0/24','destination':'10.31.50.53/32',
     'protocol':'UDP','destination_port':53,'action':'ALLOW'},
    {'source':'10.31.10.0/24','destination':'10.31.50.53/32',
     'protocol':'TCP','destination_port':53,'action':'ALLOW'},
]
# Wartości przesyłane do przeglądarki są celowo neutralne: identyfikator
# wyboru nie zdradza, która konfiguracja jest poprawna.
_WEB_VARIANTS = {
    'w01': ('10.31.10.0/24','10.31.50.0/24','TCP',443,'ALLOW'),
    'w02': ('10.31.10.0/24','10.31.50.10/32','TCP',None,'ALLOW'),
    'w03': ('10.31.10.0/24','10.31.50.10/32','TCP',443,'ALLOW'),
    'w04': ('0.0.0.0/0','10.31.50.10/32','TCP',443,'ALLOW'),
    'w05': ('10.31.10.0/24','10.31.50.10/32','TCP',443,'DENY'),
}
_SSH_VARIANTS = {
    'a01': ('0.0.0.0/0','10.31.50.20/32','TCP',22,'ALLOW'),
    'a02': ('10.31.10.0/24','10.31.50.20/32','TCP',22,'ALLOW'),
    'a03': ('10.31.20.0/24','10.31.50.20/32','TCP',None,'ALLOW'),
    'a04': ('10.31.20.0/24','10.31.50.20/32','TCP',22,'ALLOW'),
    'a05': ('10.31.20.0/24','10.31.50.10/32','TCP',22,'ALLOW'),
}
_HARD_CASES = (
    ('staff_web','10.31.10.25','10.31.50.10','TCP',443,
     'Pracownik → serwer WWW TCP/443'),
    ('guest_web','10.31.30.25','10.31.50.10','TCP',443,
     'Gość → firmowy serwer WWW TCP/443'),
    ('admin_ssh','10.31.20.25','10.31.50.20','TCP',22,
     'Administrator → serwer zarządzania TCP/22'),
    ('staff_ssh','10.31.10.25','10.31.50.20','TCP',22,
     'Pracownik → serwer zarządzania TCP/22'),
    ('staff_dns_udp','10.31.10.25','10.31.50.53','UDP',53,
     'Pracownik → firmowy DNS UDP/53'),
    ('staff_dns_tcp','10.31.10.25','10.31.50.53','TCP',53,
     'Pracownik → firmowy DNS TCP/53'),
    ('guest_dns','10.31.30.25','10.31.50.53','UDP',53,
     'Gość → firmowy DNS UDP/53'),
    ('admin_http','10.31.20.25','10.31.50.10','TCP',80,
     'Administrator → serwer WWW TCP/80'),
)
_HARD_REFERENCE = FirewallPolicy.parse(_HARD_DNS_BASE + [
    dict(zip(('source','destination','protocol','destination_port','action'), _WEB_VARIANTS['w03'])),
    dict(zip(('source','destination','protocol','destination_port','action'), _SSH_VARIANTS['a04'])),
], 'DENY')
_HARD_WEB_ALLOW = tuple(packet(src, '10.31.50.10', 'TCP', 443) for src in ('10.31.10.1', '10.31.10.25', '10.31.10.254'))
_HARD_SSH_ALLOW = tuple(packet(src, '10.31.50.20', 'TCP', 22) for src in ('10.31.20.1', '10.31.20.25', '10.31.20.254'))
_HARD_NEGATIVE = tuple(packet(src, dst, proto, port) for src, dst, proto, port in (
    ('10.31.30.25','10.31.50.10','TCP',443), ('10.31.20.25','10.31.50.10','TCP',443),
    ('10.31.10.25','10.31.50.11','TCP',443), ('10.31.10.25','10.31.50.10','TCP',80),
    ('10.31.10.25','10.31.50.10','TCP',22), ('10.31.10.25','10.31.50.20','TCP',22),
    ('10.31.30.25','10.31.50.20','TCP',22), ('10.31.20.25','10.31.50.20','TCP',80),
    ('10.31.30.25','10.31.50.53','UDP',53),
))


class Section03Task(Task[dict[str, Any]]):
    exercise_id: str

    def submit(self, value: dict[str, Any]) -> bool:
        return self.evaluate(value).as_dict()['passed']

    def evaluate(self, value: Mapping[str, Any]) -> Evaluation:
        raise NotImplementedError


class FirewallDecisionTask(Section03Task):
    exercise_id = 's03-e01'

    def __init__(self):
        super().__init__('Decyzja zapory', 'Rozpoznaj first match i politykę domyślną.', 10)

    def evaluate(self, value: Mapping[str, Any]) -> Evaluation:
        decisions = obj(obj(value).get('decisions'))
        checks = []
        for id_, scenario, src, dst, proto, port, _ in _BASIC_CASES:
            actual = _BASIC_POLICIES[scenario].decide(packet(src, dst, proto, port))
            explanation = ('reguła nr ' + str(actual.matched_rule)) if actual.matched_rule else 'polityka domyślna'
            checks.append(check('packet_' + id_, decisions.get(id_) == actual.action, 2,
                                f'Pakiet {id_.upper()}: prawidłowo. Decyzję ustala {explanation}.',
                                f'Pakiet {id_.upper()}: sprawdź reguły od góry; przy braku dopasowania zastosuj politykę domyślną.'))
        return Evaluation(self.exercise_id, tuple(checks))


class MinimalHttpsTask(Section03Task):
    exercise_id = 's03-e02'

    def __init__(self):
        super().__init__('Minimalny dostęp HTTPS', 'Utwórz jeden ściśle ograniczony wyjątek.', 20)

    def evaluate(self, value: Mapping[str, Any]) -> Evaluation:
        raw = obj(value)
        proposal = obj(raw.get('rule'))
        candidate = {
            'source': proposal.get('source'), 'destination': proposal.get('destination'),
            'protocol': proposal.get('protocol'), 'destination_port': proposal.get('destination_port'),
            'action': proposal.get('action'),
        }
        try:
            policy = FirewallPolicy.parse([candidate], 'DENY')
            error = ''
        except RuleValidationError as exc:
            policy = None
            error = str(exc)
        allow_all = policy is not None and all(policy.decide(p).action == 'ALLOW' for p in _MEDIUM_ALLOWED)
        narrow = policy is not None and (
            policy.rules[0].source.subnet_of(_EMPLOYEES)
            and policy.rules[0].destination.subnet_of(_HTTPS_SERVER)
            and policy.rules[0].protocol == 'TCP'
            and policy.rules[0].destination_port == 443
            and policy.rules[0].action == 'ALLOW'
            and all(policy.decide(p).action == 'DENY' for p in _MEDIUM_FORBIDDEN)
        )
        return Evaluation(self.exercise_id, (
            check('required_https', allow_all, 6,
                  'HTTPS na TCP/443 działa dla testowanych adresów pracowników.',
                  ('Błędna reguła: ' + error) if error else 'Sprawdź, czy cała podsieć pracowników ma dostęp do wymaganego serwera WWW.'),
            check('narrow_scope', narrow, 8,
                  'Wyjątek jest ograniczony do wymaganej sieci, hosta, protokołu i portu.',
                  ('Błędna reguła: ' + error) if error else 'Dostęp jest zbyt szeroki lub wskazuje niewłaściwy protokół, host albo port.'),
            check('default_deny', raw.get('default_action') == 'DENY', 3,
                  'Poprawnie wybrano politykę domyślną DENY.',
                  'Domyślna decyzja powinna blokować ruch bez jawnego wyjątku.'),
            check('return_path', raw.get('return_handling') == 'r02', 3,
                  'Poprawnie: zapora stanowa może dopuszczać ruch odpowiedzi na podstawie śledzonego połączenia.',
                  'W zaporze bezstanowej nie ma automatycznego śledzenia odpowiedzi. Przy konfiguracji rzeczywistej trzeba sprawdzić ruch powrotny.'),
        ))


class LeastPrivilegePolicyTask(Section03Task):
    exercise_id = 's03-e03'

    def __init__(self):
        super().__init__('Zaprojektuj politykę minimalnych uprawnień',
                         'Dobierz wyjątki i przeanalizuj politykę wielostrefową.', 30)

    def evaluate(self, value: Mapping[str, Any]) -> Evaluation:
        raw = obj(value)
        decisions = obj(raw.get('matrix'))
        checks = []
        for id_, src, dst, proto, port, _ in _HARD_CASES:
            expected = _HARD_REFERENCE.decide(packet(src, dst, proto, port)).action
            checks.append(check('matrix_' + id_, decisions.get(id_) == expected, 2,
                                f'Przepływ {id_}: poprawna decyzja {expected}.',
                                f'Przepływ {id_}: rozróżnij wymagany ruch od nieuprawnionego dostępu.'))
        checks.append(check('default_deny', raw.get('default_action') == 'DENY', 2,
                            'Prawidłowo przyjęto politykę domyślną DENY.',
                            'W tym scenariuszu nieznany ruch powinien być blokowany.'))
        web = _WEB_VARIANTS.get(raw.get('web_rule')) if isinstance(raw.get('web_rule'), str) else None
        ssh = _SSH_VARIANTS.get(raw.get('ssh_rule')) if isinstance(raw.get('ssh_rule'), str) else None
        # Dwa wyjątki punktujemy niezależnie: błąd w HTTPS nie odbiera
        # jednocześnie punktów za prawidłowy wyjątek SSH i odwrotnie.
        web_policy = (FirewallPolicy.parse(_HARD_DNS_BASE + [
            dict(zip(('source','destination','protocol','destination_port','action'), web))
        ], 'DENY') if web is not None else None)
        ssh_policy = (FirewallPolicy.parse(_HARD_DNS_BASE + [
            dict(zip(('source','destination','protocol','destination_port','action'), ssh))
        ], 'DENY') if ssh is not None else None)
        web_negative = [p for p in _HARD_NEGATIVE if p.destination == _HTTPS_SERVER.network_address]
        ssh_negative = [p for p in _HARD_NEGATIVE if str(p.destination) == '10.31.50.20']
        web_ok = (web_policy is not None
                  and all(web_policy.decide(p).action == 'ALLOW' for p in _HARD_WEB_ALLOW)
                  and all(web_policy.decide(p).action == 'DENY' for p in web_negative)
                  and web == _WEB_VARIANTS['w03'])
        ssh_ok = (ssh_policy is not None
                  and all(ssh_policy.decide(p).action == 'ALLOW' for p in _HARD_SSH_ALLOW)
                  and all(ssh_policy.decide(p).action == 'DENY' for p in ssh_negative)
                  and ssh == _SSH_VARIANTS['a04'])
        checks.extend((
            check('web_exception', web_ok, 4,
                  'Dostęp WWW jest ograniczony do pracowników i TCP/443.',
                  'Wariant WWW nie realizuje pełnego dostępu lub przyznaje zbyt szerokie uprawnienia.'),
            check('ssh_exception', ssh_ok, 4,
                  'Dostęp administracyjny jest ograniczony do administratorów i TCP/22.',
                  'Wariant SSH nie realizuje wymaganego dostępu lub otwiera dodatkowe usługi.'),
            check('stateful_return', raw.get('return_handling') == 'r02', 4,
                  'Poprawnie: śledzenie stanu pozwala identyfikować pakiety odpowiedzi; model laboratoryjny tego nie symuluje.',
                  'Model bezstanowy filtruje pakiety niezależnie; sam wyjątek dla żądania nie tworzy stanu połączenia.'),
        ))
        return Evaluation(self.exercise_id, tuple(checks))


TASKS_03: dict[str, Section03Task] = {
    's03-e01': FirewallDecisionTask(),
    's03-e02': MinimalHttpsTask(),
    's03-e03': LeastPrivilegePolicyTask(),
}

SECTION03_MODULE = Module('Zasady działania zapory',
                          'First match, default deny i analiza polityk stanowych/bezstanowych.',
                          list(TASKS_03.values()))


def public_exercise_03(exercise_id: str) -> dict[str, Any]:
    if exercise_id == 's03-e01':
        return {
            'id': exercise_id, 'max_points': 10,
            'instruction': (
                'Dla każdego pakietu wskaż decyzję w uproszczonym modelu bezstanowym IPv4. '
                'Reguły są sprawdzane od góry (first match). '
                'SCENARIUSZ A — domyślnie DENY: '
                '1) ALLOW 10.31.10.0/24 → 10.31.50.10/32, TCP/443; '
                '2) DENY 10.31.0.0/16 → 10.31.50.10/32, TCP z dowolnym portem. '
                'SCENARIUSZ B — domyślnie ALLOW: '
                '1) DENY 0.0.0.0/0 → 10.31.50.20/32, TCP/22. '
                'Oceń pakiety niezależnie w obrębie wskazanego scenariusza.'
            ),
            'fields': [{'key': f'decisions.{key}', 'label': description,
                        'kind': 'select', 'options': _ACTIONS}
                       for key, _, _, _, _, _, description in _BASIC_CASES],
        }
    if exercise_id == 's03-e02':
        return {
            'id': exercise_id, 'max_points': 20,
            'instruction': (
                'Zadanie: pracownicy 10.31.10.0/24 mają uzyskać dostęp HTTPS do serwera '
                '10.31.50.10/32 na TCP/443. Goście 10.31.30.0/24, administratorzy '
                '10.31.20.0/24, inne porty i inne serwery nie mogą uzyskać dostępu. '
                'W symulatorze polityka domyślna pozostaje na stałe DENY i wolno dodać jedną regułę. '
                'Wskaż też pożądaną politykę domyślną oraz zachowanie ruchu odpowiedzi.'
            ),
            'fields': [
                {'key':'rule.source','kind':'text','label':'Reguła — źródło IPv4/CIDR',
                 'placeholder':'np. 10.31.30.0/24'},
                {'key':'rule.destination','kind':'text','label':'Reguła — cel IPv4/CIDR',
                 'placeholder':'np. 10.31.50.25/32'},
                {'key':'rule.protocol','kind':'select','label':'Reguła — protokół','options':_PROTOCOLS},
                {'key':'rule.destination_port','kind':'text','label':'Reguła — port docelowy',
                 'placeholder':'np. 80'},
                {'key':'rule.action','kind':'select','label':'Reguła — akcja','options':_ACTIONS},
                {'key':'default_action','kind':'select','label':'Jaką politykę domyślną wybierzesz?',
                 'options': _ACTIONS},
                {'key':'return_handling','kind':'select','label':'Co z ruchem powrotnym połączenia HTTPS?',
                 'options': selection([
                     ('r01','Zapora bezstanowa automatycznie rozpoznaje odpowiedź połączenia.'),
                     ('r02','Zapora stanowa może rozpoznać odpowiedź, śledząc stan połączenia.'),
                     ('r03','Serwer WWW nie wysyła pakietów zwrotnych.'),
                 ])},
            ],
        }
    if exercise_id == 's03-e03':
        web_options = selection([
            (key, f'{source} → {dst}; {proto}/{port if port is not None else "dowolny"}; {action}')
            for key, (source, dst, proto, port, action) in _WEB_VARIANTS.items()
        ])
        ssh_options = selection([
            (key, f'{source} → {dst}; {proto}/{port if port is not None else "dowolny"}; {action}')
            for key, (source, dst, proto, port, action) in _SSH_VARIANTS.items()
        ])
        return {
            'id':exercise_id, 'max_points':30,
            'instruction': (
                'Firma ma strefy: pracownicy 10.31.10.0/24, administratorzy 10.31.20.0/24, '
                'goście 10.31.30.0/24. Usługi: firmowy WWW 10.31.50.10 (TCP/443), '
                'serwer zarządzania 10.31.50.20 (TCP/22), DNS 10.31.50.53 (UDP/53 i TCP/53). '
                'WYMAGANIA: pracownicy mają korzystać z HTTPS i firmowego DNS; administratorzy '
                'mogą korzystać z SSH do serwera zarządzania; wszelki inny ruch do tych zasobów '
                'ma pozostać niedozwolony. Istnieją już dwa wąskie wyjątki DNS (UDP/53 i TCP/53) '
                'dla pracowników. Zdecyduj o przykładowych przepływach i wybierz dwie dodatkowe '
                'reguły. Zakładamy pierwszy pasujący wpis i politykę DENY w bezstanowym modelu IPv4.'
            ),
            'fields': [
                *({'key': f'matrix.{key}', 'label': f'Decyzja: {description}',
                   'kind':'select','options':_ACTIONS}
                  for key, _, _, _, _, description in _HARD_CASES),
                {'key':'default_action','label':'Polityka domyślna','kind':'select','options':_ACTIONS},
                {'key':'web_rule','label':'Dodatkowa reguła dla serwera WWW','kind':'select','options':web_options},
                {'key':'ssh_rule','label':'Dodatkowa reguła dla serwera zarządzania','kind':'select','options':ssh_options},
                {'key':'return_handling','label':'Czy symulator bezstanowy sam dopuszcza odpowiedzi?','kind':'select',
                 'options':selection([
                     ('r01','Tak; każda zapora bezstanowa ma automatyczny stan połączeń.'),
                     ('r02','Nie; dopiero zapora śledząca stan może rozpoznawać odpowiedzi na podstawie połączenia.'),
                     ('r03','Ruch powrotny nie wpływa na działanie żadnej usługi.'),
                 ])},
            ],
        }
    raise KeyError(exercise_id)
