"""Sekcja S05: trzy zadania segmentacji w modelu bezstanowego IPv4.

Nie modyfikuje prawdziwych zapór. Klucz oceny jest tylko w backendzie.
"""
from __future__ import annotations

from typing import Any, Mapping

from projekt_inzynierski.core.module import Module, Task
from projekt_inzynierski.modules.firewall.section01_tasks import Evaluation, check
from projekt_inzynierski.modules.firewall.simulator import FirewallPolicy, RuleValidationError, packet
from projekt_inzynierski.modules.firewall.policy_audit import compare_policies, AuditComplexityLimit


def as_object(value: object) -> Mapping[str, Any]:
    return value if isinstance(value, dict) else {}


def options(values):
    return [{'value': value, 'label': label} for value, label in values]


ACTIONS = options([('ALLOW', 'ALLOW'), ('DENY', 'DENY')])
PROTOCOLS = options([('ANY', 'ANY — każdy'), ('TCP', 'TCP'), ('UDP', 'UDP'), ('ICMP', 'ICMP')])
GUEST = '10.55.30.0/24'
ADMINS = '10.55.20.0/24'
STAFF = '10.55.10.0/24'
WEB = '10.55.50.10/32'
SSH = '10.55.50.20/32'
DNS = '10.55.50.53/32'
DMZ = '10.55.60.10/32'


def rule(src, dst, proto, port, action='ALLOW'):
    return {'source': src, 'destination': dst, 'protocol': proto,
            'destination_port': port, 'action': action}


def parse_rules(raw, default_action):
    try:
        return FirewallPolicy.parse(raw, default_action), ''
    except RuleValidationError as exc:
        return None, str(exc)


def allows(policy, cases):
    return policy is not None and all(policy.decide(packet(*item)).action == 'ALLOW' for item in cases)


def denies(policy, cases):
    return policy is not None and all(policy.decide(packet(*item)).action == 'DENY' for item in cases)


GUEST_ADMIN = (
    ('10.55.30.1', '10.55.20.25', 'TCP', 22),
    ('10.55.30.25', '10.55.20.200', 'UDP', 53),
    ('10.55.30.254', '10.55.20.1', 'ICMP', None),
)
GUEST_PUBLIC = (
    ('10.55.30.25', '10.55.60.10', 'TCP', 443),
    ('10.55.30.25', '198.51.100.10', 'TCP', 443),
    ('10.55.10.25', '10.55.20.25', 'TCP', 22),
)

MEDIUM_WEB = tuple((src, '10.55.50.10', 'TCP', 443) for src in ('10.55.10.1','10.55.10.25','10.55.10.254'))
MEDIUM_ADMIN = tuple((src, '10.55.50.20', 'TCP', 22) for src in ('10.55.20.1','10.55.20.25','10.55.20.254'))
MEDIUM_FORBIDDEN = (
    ('10.55.30.25','10.55.50.10','TCP',443),
    ('10.55.20.25','10.55.50.10','TCP',443),
    ('10.55.10.25','10.55.50.20','TCP',22),
    ('10.55.30.25','10.55.50.20','TCP',22),
    ('10.55.10.25','10.55.50.10','TCP',22),
    ('10.55.10.25','10.55.50.11','TCP',443),
    ('10.55.20.25','10.55.50.20','TCP',80),
)

# Uczeń wybiera parametry wariantów. Nie ujawniamy, które są poprawne.
VARIANTS = {
    'web': {
        'w1': rule(STAFF, '10.55.50.0/24', 'TCP', 443),
        'w2': rule(STAFF, WEB, 'TCP', 443),
        'w3': rule('0.0.0.0/0', WEB, 'TCP', 443),
        'w4': rule(STAFF, WEB, 'TCP', 80),
    },
    'dns': {
        'd1': rule(STAFF, DNS, 'TCP', 53),
        'd2': rule(GUEST, DNS, 'UDP', 53),
        'd3': rule(STAFF, DNS, 'UDP', 53),
        'd4': rule('0.0.0.0/0', DNS, 'UDP', 53),
    },
    'ssh': {
        's1': rule('0.0.0.0/0', SSH, 'TCP', 22),
        's2': rule(ADMINS, SSH, 'TCP', 22),
        's3': rule(STAFF, SSH, 'TCP', 22),
        's4': rule(ADMINS, '10.55.50.0/24', 'TCP', 22),
    },
    'dmz': {
        'm1': rule(GUEST, DMZ, 'TCP', 443),
        'm2': rule(GUEST, WEB, 'TCP', 443),
        'm3': rule('0.0.0.0/0', DMZ, 'TCP', 443),
        'm4': rule(GUEST, DMZ, 'TCP', None),
    },
}
CORRECT = {'web':'w2', 'dns':'d3', 'ssh':'s2', 'dmz':'m1'}
REFERENCE = FirewallPolicy.parse([VARIANTS[key][CORRECT[key]] for key in ('web','dns','ssh','dmz')], 'DENY')
HARD_CASES = (
    ('staff_web','10.55.10.25','10.55.50.10','TCP',443,'Pracownik → firmowy WWW TCP/443'),
    ('staff_dns','10.55.10.25','10.55.50.53','UDP',53,'Pracownik → firmowy DNS UDP/53'),
    ('admin_ssh','10.55.20.25','10.55.50.20','TCP',22,'Administrator → serwer zarządzania TCP/22'),
    ('guest_dmz','10.55.30.25','10.55.60.10','TCP',443,'Gość → publiczny WWW w DMZ TCP/443'),
    ('guest_internal','10.55.30.25','10.55.50.10','TCP',443,'Gość → wewnętrzny WWW TCP/443'),
    ('staff_ssh','10.55.10.25','10.55.50.20','TCP',22,'Pracownik → SSH TCP/22'),
    ('guest_admin','10.55.30.25','10.55.20.25','TCP',22,'Gość → host administracyjny TCP/22'),
    ('staff_other','10.55.10.25','10.55.50.10','TCP',80,'Pracownik → WWW TCP/80'),
)
HARD_POSITIVE = (
    ('10.55.10.1','10.55.50.10','TCP',443),
    ('10.55.10.254','10.55.50.53','UDP',53),
    ('10.55.20.254','10.55.50.20','TCP',22),
    ('10.55.30.254','10.55.60.10','TCP',443),
)
HARD_NEGATIVE = MEDIUM_FORBIDDEN + (
    ('10.55.30.25','10.55.50.53','UDP',53),
    ('10.55.20.25','10.55.60.10','TCP',443),
    ('10.55.30.25','10.55.60.10','TCP',22),
)


class Section05Task(Task[dict[str, Any]]):
    exercise_id: str

    def submit(self, value: dict[str, Any]) -> bool:
        return self.evaluate(value).as_dict()['passed']

    def evaluate(self, value: Mapping[str, Any]) -> Evaluation:
        raise NotImplementedError


class SeparateGuestsTask(Section05Task):
    exercise_id = 's05-e01'

    def __init__(self):
        super().__init__('Oddziel ruch gości', 'Zablokuj gościom strefę administracji, zachowując inne usługi.', 15)

    def evaluate(self, value: Mapping[str, Any]) -> Evaluation:
        raw = as_object(value)
        submitted = as_object(raw.get('rule'))
        policy, error = parse_rules([dict((key, submitted.get(key)) for key in
            ('source','destination','protocol','destination_port','action'))], 'ALLOW')
        precise = (policy is not None and policy.rules[0].source == FirewallPolicy.parse(
            [rule(GUEST, ADMINS, 'ANY', None, 'DENY')], 'ALLOW').rules[0].source
            and policy.rules[0].destination == FirewallPolicy.parse(
            [rule(GUEST, ADMINS, 'ANY', None, 'DENY')], 'ALLOW').rules[0].destination
            and policy.rules[0].protocol == 'ANY'
            and policy.rules[0].destination_port is None and policy.rules[0].action == 'DENY')
        return Evaluation(self.exercise_id, (
            check('guests_blocked', denies(policy, GUEST_ADMIN), 6,
                  'Goście nie mają dostępu do strefy administratorów w testowanych protokołach.',
                  ('Błędna reguła: '+error) if error else 'Blokada nie obejmuje całej sieci gości, administracji lub wszystkich protokołów.'),
            check('required_traffic_kept', allows(policy, GUEST_PUBLIC), 5,
                  'Wymagany ruch do DMZ, internetu i z sieci pracowników nadal przechodzi.',
                  'Reguła blokuje również połączenia, które powinny nadal działać.'),
            check('minimum_scope', precise, 4,
                  'Zakres blokady jest precyzyjnie ograniczony do właściwych stref.',
                  'Zastosuj wąski zakres źródła i celu oraz blokadę niezależną od protokołu.'),
        ))


class AppServerTask(Section05Task):
    exercise_id = 's05-e02'

    def __init__(self):
        super().__init__('Dostęp do serwera aplikacji', 'Zaproponuj dwa wyjątki dla WWW i SSH.', 25)

    def evaluate(self, value: Mapping[str, Any]) -> Evaluation:
        raw = as_object(value)
        policies = []
        errors = []
        for name in ('web', 'admin'):
            record = as_object(raw.get(name))
            policy, error = parse_rules([dict((key, record.get(key)) for key in
                ('source','destination','protocol','destination_port','action'))], 'DENY')
            policies.append(policy)
            errors.append(error)
        web, admin = policies
        web_allowed = allows(web, MEDIUM_WEB)
        ssh_allowed = allows(admin, MEDIUM_ADMIN)
        if web is not None and admin is not None:
            combined = FirewallPolicy('DENY', web.rules + admin.rules)
            expected = (rule(STAFF, WEB, 'TCP', 443), rule(ADMINS, SSH, 'TCP', 22))
            precise = all(candidate == FirewallPolicy.parse([model], 'DENY').rules[0]
                          for candidate, model in zip(combined.rules, expected))
        else:
            combined = None
            precise = False
        return Evaluation(self.exercise_id, (
            check('employee_web', web_allowed, 7,
                  'Pracownicy mają dostęp HTTPS do serwera aplikacji.',
                  ('Nieprawidłowa reguła: '+errors[0]) if errors[0] else 'Sprawdź źródło, host WWW, TCP i port 443.'),
            check('admin_ssh', ssh_allowed, 7,
                  'Administratorzy mają dostęp SSH do serwera zarządzania.',
                  ('Nieprawidłowa reguła: '+errors[1]) if errors[1] else 'Sprawdź źródło administratorów, serwer zarządzania i TCP/22.'),
            check('least_privilege', precise and denies(combined, MEDIUM_FORBIDDEN), 11,
                  'Oba wyjątki ograniczają się do właściwych sieci i usług.',
                  'Co najmniej jedna reguła ma zbyt szeroki zakres, niewłaściwy port lub otwiera dodatkowy ruch.'),
        ))


class MultiZoneTask(Section05Task):
    exercise_id = 's05-e03'

    def __init__(self):
        super().__init__('Wielostrefowa polityka firmy', 'Macierz dostępu i cztery wąskie wyjątki.', 40)

    def evaluate(self, value: Mapping[str, Any]) -> Evaluation:
        raw = as_object(value)
        matrix = as_object(raw.get('matrix'))
        checks = []
        for key, src, dst, proto, port, _ in HARD_CASES:
            action = REFERENCE.decide(packet(src, dst, proto, port)).action
            checks.append(check('matrix_'+key, matrix.get(key) == action, 2,
                'Poprawna decyzja dla przepływu '+key+'.',
                'Przepływ '+key+': sprawdź, czy macierz przewiduje wymagany dostęp.'))
        checks.append(check('default_deny', raw.get('default_action') == 'DENY', 4,
            'Polityka domyślna DENY jest odpowiednia dla tych zasobów.',
            'Nieznany ruch powinien być blokowany przez politykę domyślną.'))
        selected = as_object(raw.get('exceptions'))
        selected_rules = [VARIANTS[role].get(selected.get(role)) if isinstance(selected.get(role), str) else None
                          for role in ('web','dns','ssh','dmz')]
        if all(r is not None for r in selected_rules):
            policy, _ = parse_rules(selected_rules, 'DENY')
        else:
            policy = None
        checks.append(check('required_services', allows(policy, HARD_POSITIVE), 8,
            'Wymagane usługi są dostępne dla testowanych adresów wszystkich uprawnionych stref.',
            'Sprawdź WWW, DNS, SSH i DMZ także na granicach podsieci.'))
        checks.append(check('forbidden_services', denies(policy, HARD_NEGATIVE), 8,
            'Testy nie wykryły dodatkowego dostępu w niedozwolonych kierunkach.',
            'Występuje niepożądany dostęp, np. z sieci gości lub na innym porcie.'))
        equivalent = False
        if policy is not None:
            try:
                equivalent = compare_policies(policy, REFERENCE)['equivalent']
            except AuditComplexityLimit:
                equivalent = False
        checks.append(check('exact_equivalence', equivalent, 4,
            'Polityka odpowiada całej modelowej macierzy w uproszczonej przestrzeni IPv4.',
            'Pozostały różnice poza przykładowymi pakietami. Zawęź wyjątki do wymaganych stref i usług.'))
        return Evaluation(self.exercise_id, tuple(checks))


TASKS_05 = {
    's05-e01': SeparateGuestsTask(),
    's05-e02': AppServerTask(),
    's05-e03': MultiZoneTask(),
}
SECTION05_MODULE = Module('Segmentacja i ochrona zasobów',
    'Kontrola dostępu między rolami, DMZ, strefa gościnna i macierz przepływów.', list(TASKS_05.values()))


def _rule_fields(prefix, title):
    fields = [
        ('source', 'Źródło IPv4/CIDR', 'text', 'np. 10.55.30.0/24'),
        ('destination', 'Cel IPv4/CIDR', 'text', 'np. 10.55.50.20/32'),
        ('protocol', 'Protokół', 'select', None),
        ('destination_port', 'Port docelowy (pusty = dowolny)', 'text', 'np. 443'),
        ('action', 'Akcja', 'select', None),
    ]
    return [{'key':prefix+'.'+key, 'label':title+' — '+label, 'kind':kind,
             **({'options': PROTOCOLS if key == 'protocol' else ACTIONS} if kind == 'select' else
                {'placeholder':placeholder})}
            for key, label, kind, placeholder in fields]


def _variant_options(variant_type):
    rows = []
    for key, val in VARIANTS[variant_type].items():
        port = 'dowolny' if val['destination_port'] is None else str(val['destination_port'])
        rows.append((key, f"{val['source']} → {val['destination']}; {val['protocol']}/{port}; {val['action']}"))
    return options(rows)


def public_exercise_05(exercise_id: str) -> dict[str, Any]:
    if exercise_id == 's05-e01':
        return {'id': exercise_id, 'max_points': 15,
            'instruction': ('Model bezstanowy IPv4: polityka domyślna ALLOW. Goście 10.55.30.0/24 nie mogą '
                'łączyć się z żadnym hostem strefy administratorów 10.55.20.0/24, niezależnie od protokołu. '
                'Ruch gości do publicznego serwera w DMZ 10.55.60.10 i usług zewnętrznych ma pozostać dostępny. '
                'Dodaj jedną regułę DENY, bez blokowania pozostałych sieci.'),
            'fields':_rule_fields('rule','Reguła blokady')}
    if exercise_id == 's05-e02':
        return {'id':exercise_id, 'max_points':25,
            'instruction':('Polityka domyślna DENY. Pracownicy 10.55.10.0/24 potrzebują HTTPS na '
                '10.55.50.10/32 (TCP/443). Administratorzy 10.55.20.0/24 potrzebują SSH do '
                '10.55.50.20/32 (TCP/22). Goście i inne porty mają pozostać zablokowane. '
                'Zapisz dokładnie dwie reguły ALLOW — po jednej dla każdej usługi.'),
            'fields':_rule_fields('web','Wyjątek WWW')+_rule_fields('admin','Wyjątek administracyjny')}
    if exercise_id == 's05-e03':
        fields = [{'key':'matrix.'+key, 'label':'Decyzja: '+label,
                   'kind':'select','options':ACTIONS}
                  for key, _,_,_,_,label in HARD_CASES]
        fields.append({'key':'default_action','label':'Polityka domyślna',
                       'kind':'select','options':ACTIONS})
        for kind, label in (('web','WWW dla pracowników'),('dns','DNS dla pracowników'),
                            ('ssh','Zarządzanie SSH'),('dmz','Publiczny WWW w DMZ')):
            fields.append({'key':'exceptions.'+kind, 'label':'Proponowana reguła: '+label,
                           'kind':'select','options':_variant_options(kind)})
        return {'id':exercise_id, 'max_points':40,
            'instruction':('Firma: pracownicy 10.55.10.0/24, administratorzy 10.55.20.0/24, '
                'goście 10.55.30.0/24, serwery wewnętrzne 10.55.50.0/24 i DMZ 10.55.60.0/24. '
                'Wymagane cztery przepływy: pracownicy → WWW 10.55.50.10 TCP/443; '
                'pracownicy → DNS 10.55.50.53 UDP/53; administratorzy → SSH 10.55.50.20 TCP/22; '
                'goście → publiczny WWW w DMZ 10.55.60.10 TCP/443. Wszystkie pozostałe połączenia '
                'do tych zasobów są zabronione. Wskaż decyzje, politykę domyślną i cztery wyjątki.'),
            'fields':fields}
    raise KeyError(exercise_id)
