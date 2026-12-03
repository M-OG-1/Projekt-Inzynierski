"""Sekcja S06: logi, diagnosis i weryfikacja zmian w modelu firewall IPv4.

Rozwiązania prawidłowe są wyłącznie w backendzie. Nie ma połączeń
z prawdziwymi urządzeniami ani zmian w systemowym firewallu.
"""
from __future__ import annotations

from typing import Any, Mapping

from projekt_inzynierski.core.module import Module, Task
from projekt_inzynierski.modules.firewall.section01_tasks import Evaluation, check
from projekt_inzynierski.modules.firewall.simulator import FirewallPolicy, RuleValidationError, packet
from projekt_inzynierski.modules.firewall.policy_audit import compare_policies, AuditComplexityLimit


def obj(value: object) -> Mapping[str, Any]:
    return value if isinstance(value, dict) else {}


def options(items):
    return [{'value':value, 'label':label} for value, label in items]


def rule(source, destination, protocol, port, action):
    return {'source':source,'destination':destination,'protocol':protocol,
            'destination_port':port,'action':action}


def parse_policy(rules, default='DENY'):
    try:
        return FirewallPolicy.parse(rules, default), ''
    except RuleValidationError as exc:
        return None, str(exc)


def all_action(policy, probes, action):
    return policy is not None and all(
        policy.decide(packet(*item)).action == action for item in probes)


# Dziennik logów celowo nie podaje numeru pasującej reguły.
LOG_POLICY = FirewallPolicy.parse([
    rule('10.66.30.0/24', '10.66.50.20/32', 'TCP', 22, 'DENY'),
    rule('10.66.10.0/24', '10.66.50.10/32', 'TCP', 443, 'ALLOW'),
], 'DENY')
LOG_CASES = (
    ('a', '10.66.30.25', '10.66.50.20', 'TCP', 22, 'Gość → zarządzanie TCP/22'),
    ('b', '10.66.10.25', '10.66.50.10', 'TCP', 443, 'Pracownik → firmowy WWW TCP/443'),
    ('c', '10.66.10.25', '10.66.50.20', 'TCP', 22, 'Pracownik → zarządzanie TCP/22'),
    ('d', '10.66.30.25', '10.66.50.10', 'TCP', 443, 'Gość → firmowy WWW TCP/443'),
    ('e', '10.66.10.25', '10.66.50.10', 'TCP', 80, 'Pracownik → firmowy WWW TCP/80'),
)

# Usterka HTTPS: szeroki DENY przed właściwym ALLOW.
BROAD_WEB_DENY = rule('10.66.0.0/16', '10.66.50.10/32', 'TCP', None, 'DENY')
WEB_ALLOW = rule('10.66.10.0/24', '10.66.50.10/32', 'TCP', 443, 'ALLOW')
BASE_MEDIUM = FirewallPolicy.parse([BROAD_WEB_DENY, WEB_ALLOW], 'DENY')
WEB_REQUIRED = tuple((src,'10.66.50.10','TCP',443) for src in
                     ('10.66.10.1','10.66.10.25','10.66.10.250'))
WEB_FORBIDDEN = (
    ('10.66.30.25','10.66.50.10','TCP',443),
    ('10.66.20.25','10.66.50.10','TCP',443),
    ('10.66.10.25','10.66.50.10','TCP',22),
    ('10.66.10.25','10.66.50.10','TCP',80),
    ('10.66.10.25','10.66.50.11','TCP',443),
    ('10.66.10.25','10.66.50.10','UDP',443),
)

# S06-E03: trzy jednoczesne problemy na identycznym modelu.
BROAD_DNS = rule('0.0.0.0/0','10.66.50.53/32','UDP',53,'ALLOW')
NARROW_DNS = rule('10.66.10.0/24','10.66.50.53/32','UDP',53,'ALLOW')
SSH_ADMIN = rule('10.66.20.0/24','10.66.50.20/32','TCP',22,'ALLOW')
HARD_BASE = FirewallPolicy.parse([
    BROAD_WEB_DENY, WEB_ALLOW, BROAD_DNS,
], 'DENY')
HARD_TARGET = FirewallPolicy.parse([
    WEB_ALLOW, BROAD_WEB_DENY, NARROW_DNS, SSH_ADMIN,
], 'DENY')
HARD_CASES = (
    ('staff_https','10.66.10.25','10.66.50.10','TCP',443,
     'Pracownik → WWW, TCP/443'),
    ('staff_dns','10.66.10.25','10.66.50.53','UDP',53,
     'Pracownik → DNS, UDP/53'),
    ('guest_dns','10.66.30.25','10.66.50.53','UDP',53,
     'Gość → wewnętrzny DNS, UDP/53'),
    ('admin_ssh','10.66.20.25','10.66.50.20','TCP',22,
     'Administrator → serwer zarządzania, TCP/22'),
    ('guest_https','10.66.30.25','10.66.50.10','TCP',443,
     'Gość → wewnętrzny WWW, TCP/443'),
)
CAUSES = {
    'https': 'shadowed_allow',
    'dns': 'overbroad_source',
    'ssh': 'missing_exception',
}
REPAIRS = {
    'order': {
        'o1': [BROAD_WEB_DENY,WEB_ALLOW],
        'o2': [WEB_ALLOW,BROAD_WEB_DENY],
        'o3': [rule('0.0.0.0/0','10.66.50.10/32','TCP',443,'ALLOW'),BROAD_WEB_DENY],
    },
    'dns': {
        'd1': BROAD_DNS,
        'd2': NARROW_DNS,
        'd3': rule('10.66.0.0/16','10.66.50.53/32','UDP',53,'ALLOW'),
        'd4': rule('10.66.10.0/24','10.66.50.53/32','TCP',53,'ALLOW'),
    },
    'ssh': {
        's1': SSH_ADMIN,
        's2': rule('10.66.10.0/24','10.66.50.20/32','TCP',22,'ALLOW'),
        's3': rule('0.0.0.0/0','10.66.50.20/32','TCP',22,'ALLOW'),
        's4': None,
    },
}
HARD_ALLOWED = (
    ('10.66.10.1','10.66.50.10','TCP',443),
    ('10.66.10.254','10.66.50.53','UDP',53),
    ('10.66.20.25','10.66.50.20','TCP',22),
)
HARD_DENIED = (
    ('10.66.30.25','10.66.50.10','TCP',443),
    ('10.66.30.25','10.66.50.53','UDP',53),
    ('10.66.10.25','10.66.50.20','TCP',22),
    ('10.66.10.25','10.66.50.10','TCP',22),
    ('10.66.20.25','10.66.50.53','UDP',53),
    ('10.66.10.25','10.66.50.11','TCP',443),
)


class Section06Task(Task[dict[str, Any]]):
    exercise_id: str

    def submit(self, value: dict[str, Any]) -> bool:
        return self.evaluate(value).as_dict()['passed']

    def evaluate(self, value: Mapping[str, Any]) -> Evaluation:
        raise NotImplementedError


class ReadLogTask(Section06Task):
    exercise_id = 's06-e01'

    def __init__(self):
        super().__init__('Zrozum log', 'Rozpoznaj regułę odpowiedzialną za decyzję.', 10)

    def evaluate(self, value: Mapping[str, Any]) -> Evaluation:
        decisions = obj(obj(value).get('origin'))
        checks = []
        for id_, src, dst, proto, port, _ in LOG_CASES:
            decision = LOG_POLICY.decide(packet(src,dst,proto,port))
            target = ('default' if decision.matched_rule is None
                      else 'rule'+str(decision.matched_rule))
            checks.append(check('log_'+id_,decisions.get(id_) == target,2,
                'Poprawnie wskazano pochodzenie decyzji dla zapisu '+id_.upper()+'.',
                'Zapis '+id_.upper()+': sprawdź reguły w kolejności i odróżnij jawny wpis od polityki domyślnej.'))
        return Evaluation(self.exercise_id, tuple(checks))


class HttpsFailureTask(Section06Task):
    exercise_id = 's06-e02'

    def __init__(self):
        super().__init__('Dlaczego HTTPS nie działa?', 'Napraw konflikt i nie otwieraj SSH.',25)

    def evaluate(self, value: Mapping[str, Any]) -> Evaluation:
        raw = obj(value)
        changed = obj(raw.get('exception'))
        candidate = {key:changed.get(key) for key in
            ('source','destination','protocol','destination_port','action')}
        position = raw.get('position')
        # Błędne miejsce lub brak wyjątku musi dawać diagnostykę, nie wyjątek.
        order = ([candidate,BROAD_WEB_DENY] if position == 'before'
                 else [BROAD_WEB_DENY,candidate])
        proposed, error = parse_policy(order)
        correct_rule, _ = parse_policy([WEB_ALLOW])
        narrow = (proposed is not None and correct_rule is not None and
                  proposed.rules[0 if position == 'before' else 1] == correct_rule.rules[0])
        return Evaluation(self.exercise_id, (
            check('cause',raw.get('cause') == 'shadowed_exception',4,
                'Poprawnie: wcześniejszy szeroki DENY zasłania późniejsze ALLOW.',
                'Sprawdź kolejność reguł i pierwsze dopasowanie pakietu HTTPS.'),
            check('return_https',all_action(proposed,WEB_REQUIRED,'ALLOW'),9,
                'HTTPS działa dla testowanych adresów pracowników.',
                ('Błędna reguła: '+error) if error else 'Wyjątek nie naprawił HTTPS dla całej podsieci lub jest w złym miejscu.'),
            check('protect_ssh',all_action(proposed,WEB_FORBIDDEN,'DENY'),6,
                'SSH, inne porty i niedozwolone strefy pozostają zablokowane.',
                'Poprawka dopuszcza nieuprawniony ruch; sprawdź port, cel i adresy źródłowe.'),
            check('minimal_fix',narrow and position == 'before',6,
                'Wyjątek jest precyzyjny i umieszczony nad blokującą regułą.',
                'Doprecyzuj dokładny zakres /24 → /32 TCP/443 i umieść wyjątek przed DENY.'),
        ))


class RegressionAuditTask(Section06Task):
    exercise_id = 's06-e03'

    def __init__(self):
        super().__init__('Audyt polityki po zmianie',
                         'Zdiagnozuj trzy usterki i zweryfikuj skutki poprawek.',45)

    def evaluate(self, value: Mapping[str, Any]) -> Evaluation:
        raw = obj(value)
        observed = obj(raw.get('observations'))
        causes = obj(raw.get('causes'))
        fixes = obj(raw.get('fixes'))
        checks = []
        for id_, src, dst, proto, port, _ in HARD_CASES:
            expected = HARD_BASE.decide(packet(src,dst,proto,port)).action
            checks.append(check('observation_'+id_, observed.get(id_) == expected, 2,
                'Poprawna ocena początkowej decyzji: '+id_+'.',
                'Zapis '+id_+': prześledź pierwszą pasującą regułę lub politykę domyślną.'))
        for role, expected in CAUSES.items():
            checks.append(check('cause_'+role,causes.get(role) == expected,4,
                'Poprawnie rozpoznano przyczynę problemu '+role+'.',
                'Przyczyna '+role+': sprawdź kolejność, zakres adresów i brak wyjątków.'))
        chosen_order = REPAIRS['order'].get(fixes.get('order')) if isinstance(fixes.get('order'), str) else None
        chosen_dns = REPAIRS['dns'].get(fixes.get('dns')) if isinstance(fixes.get('dns'), str) else None
        ssh_key = fixes.get('ssh')
        ssh_known = isinstance(ssh_key,str) and ssh_key in REPAIRS['ssh']
        chosen_ssh = REPAIRS['ssh'].get(ssh_key) if ssh_known else None
        proposed, _ = (parse_policy(chosen_order+[chosen_dns]+([chosen_ssh] if chosen_ssh else []))
                       if chosen_order is not None and chosen_dns is not None and ssh_known
                       else (None,'Niekompletne poprawki'))
        fixes_correct = {
            'order': fixes.get('order') == 'o2',
            'dns': fixes.get('dns') == 'd2',
            'ssh': fixes.get('ssh') == 's1',
        }
        for key in ('order','dns','ssh'):
            checks.append(check('fix_'+key,fixes_correct[key],4,
                'Poprawka '+key+' jest precyzyjna.',
                'Poprawka '+key+' pozostawia błąd lub otwiera dodatkowy ruch.'))
        checks.append(check('services_restored',all_action(proposed,HARD_ALLOWED,'ALLOW'),6,
            'Wszystkie wymagane usługi są dostępne w testowanym modelu.',
            'Co najmniej jedna wymagana usługa nadal jest blokowana.'))
        equivalent = False
        if proposed is not None and all_action(proposed,HARD_DENIED,'DENY'):
            try:
                equivalent = compare_policies(proposed,HARD_TARGET)['equivalent']
            except AuditComplexityLimit:
                equivalent = False
        checks.append(check('no_regression',equivalent,5,
            'Nie wykryto nadmiarowego dostępu ani brakujących usług w modelowanej przestrzeni.',
            'Po zmianach pozostała niezgodność polityki. Sprawdź również ruch nieobjęty krótką listą testów.'))
        return Evaluation(self.exercise_id,tuple(checks))


TASKS_06 = {
    's06-e01':ReadLogTask(),
    's06-e02':HttpsFailureTask(),
    's06-e03':RegressionAuditTask(),
}
SECTION06_MODULE = Module('Diagnostyka i analiza błędów',
    'Dziennik filtracji, poprawa reguł i audyt regresji.',list(TASKS_06.values()))

ACTIONS = options([('ALLOW','ALLOW'),('DENY','DENY')])
PROTOCOLS = options([('TCP','TCP'),('UDP','UDP'),('ICMP','ICMP'),('ANY','ANY')])


def public_exercise_06(exercise_id: str) -> dict[str, Any]:
    if exercise_id == 's06-e01':
        selections = options([('rule1','Reguła nr 1'),('rule2','Reguła nr 2'),
                              ('default','Polityka domyślna')])
        fields = []
        for id_,src,dst,proto,port,label in LOG_CASES:
            decision = LOG_POLICY.decide(packet(src,dst,proto,port))
            # Pokazujemy akcję, lecz nie źródło dopasowania (odpowiedź).
            fields.append({'key':'origin.'+id_, 'kind':'select','options':selections,
                           'label':f'{id_.upper()}. {label} — decyzja {decision.action}. Który wpis ją wywołał?'})
        return {'id':exercise_id,'max_points':10,
            'instruction':('Polityka pierwszego dopasowania: 1) DENY 10.66.30.0/24 → '
                '10.66.50.20/32 TCP/22; 2) ALLOW 10.66.10.0/24 → 10.66.50.10/32 TCP/443; '
                'polityka domyślna DENY. Na podstawie podanych przykładowych zapisów decyzji '
                'ustal, czy rezultat pochodzi z pierwszej reguły, drugiej reguły lub z polityki domyślnej.'),
            'fields':fields}
    if exercise_id == 's06-e02':
        return {'id':exercise_id,'max_points':25,
            'instruction':('Pracownicy 10.66.10.0/24 nie mogą korzystać z HTTPS na serwerze '
                '10.66.50.10/32, TCP/443. Polityka domyślna DENY. Aktualne reguły: '
                '1) DENY 10.66.0.0/16 → 10.66.50.10/32, TCP z dowolnym portem; '
                '2) ALLOW 10.66.10.0/24 → 10.66.50.10/32, TCP/443. '
                'Zdiagnozuj usterkę i podaj jedną precyzyjną regułę naprawczą oraz jej pozycję '
                'względem szerokiej blokady. Nie wolno otwierać SSH ani usługi dla gości.'),
            'fields':[
                {'key':'cause','kind':'select','label':'Główna przyczyna awarii HTTPS',
                 'options':options([('wrong_dns','Brak odpowiedzi DNS w sieci'),
                                     ('shadowed_exception','Wyjątek HTTPS jest przesłonięty przez wcześniejszą regułę'),
                                     ('bad_port','Serwer WWW standardowo wymaga UDP/443')])},
                {'key':'position','kind':'select','label':'Położenie nowego wyjątku względem szerokiej blokady',
                 'options':options([('before','Przed blokadą'),('after','Po blokadzie')])},
                {'key':'exception.source','kind':'text','label':'Wyjątek — źródło IPv4/CIDR','placeholder':'np. 10.66.30.0/24'},
                {'key':'exception.destination','kind':'text','label':'Wyjątek — cel IPv4/CIDR','placeholder':'np. 10.66.50.25/32'},
                {'key':'exception.protocol','kind':'select','label':'Wyjątek — protokół','options':PROTOCOLS},
                {'key':'exception.destination_port','kind':'text','label':'Wyjątek — port docelowy','placeholder':'np. 80'},
                {'key':'exception.action','kind':'select','label':'Wyjątek — akcja','options':ACTIONS},
            ]}
    if exercise_id == 's06-e03':
        observations = [
            {'key':'observations.'+id_,'kind':'select','label':'Stan początkowy: '+label,
             'options':ACTIONS}
            for id_,_,_,_,_,label in HARD_CASES
        ]
        causes = [
            {'key':'causes.https','kind':'select','label':'Dlaczego nie działa HTTPS pracowników?',
             'options':options([('shadowed_allow','Wcześniejszy DENY zasłania późniejszy ALLOW'),
                                ('missing_dns','Brak firmowego DNS'),
                                ('wrong_transport','HTTPS wymaga UDP/443')])},
            {'key':'causes.dns','kind':'select','label':'Co jest niebezpieczne w dostępie do DNS?',
             'options':options([('overbroad_source','Źródłem jest dowolny adres IPv4'),
                                ('wrong_port','UDP/53 to nieprawidłowy port DNS'),
                                ('out_of_order','Wyjątek DNS jest przesłonięty')])},
            {'key':'causes.ssh','kind':'select','label':'Dlaczego nie działa dostęp SSH administratora?',
             'options':options([('missing_exception','Brakuje wyjątku dla uprawnionej strefy'),
                                ('web_block','Blokada WWW dotyczy również SSH na innym serwerze'),
                                ('dns_mismatch','Reguła DNS zabrania SSH')])},
        ]
        chosen = [
            {'key':'fixes.order','kind':'select','label':'Poprawka kolejności / zakresu HTTPS',
             'options':options([
                 ('o1','DENY TCP (wszyscy 10.66.0.0/16 do WWW), następnie ALLOW pracowników TCP/443'),
                 ('o2','ALLOW pracowników do WWW TCP/443, następnie DENY pozostałego TCP z 10.66.0.0/16 do WWW'),
                 ('o3','ALLOW wszystkich do WWW TCP/443, następnie DENY 10.66.0.0/16 do WWW'),
             ])},
            {'key':'fixes.dns','kind':'select','label':'Poprawka reguły DNS',
             'options':options([
                 ('d1','ALLOW 0.0.0.0/0 → 10.66.50.53/32 UDP/53'),
                 ('d2','ALLOW 10.66.10.0/24 → 10.66.50.53/32 UDP/53'),
                 ('d3','ALLOW 10.66.0.0/16 → 10.66.50.53/32 UDP/53'),
                 ('d4','ALLOW 10.66.10.0/24 → 10.66.50.53/32 TCP/53'),
             ])},
            {'key':'fixes.ssh','kind':'select','label':'Poprawka dostępu SSH',
             'options':options([
                 ('s1','ALLOW 10.66.20.0/24 → 10.66.50.20/32 TCP/22'),
                 ('s2','ALLOW 10.66.10.0/24 → 10.66.50.20/32 TCP/22'),
                 ('s3','ALLOW 0.0.0.0/0 → 10.66.50.20/32 TCP/22'),
                 ('s4','Bez dodatkowej reguły'),
             ])},
        ]
        return {'id':exercise_id,'max_points':45,
            'instruction':('Polityka domyślna DENY; kolejność reguł: '
                '1) DENY 10.66.0.0/16 → WWW 10.66.50.10/32, TCP z dowolnym portem; '
                '2) ALLOW 10.66.10.0/24 → WWW 10.66.50.10/32, TCP/443; '
                '3) ALLOW 0.0.0.0/0 → DNS 10.66.50.53/32, UDP/53. '
                'Wymagania: HTTPS do WWW i DNS/UDP tylko dla pracowników 10.66.10.0/24, '
                'SSH do 10.66.50.20/32 tylko dla administratorów 10.66.20.0/24. '
                'Goście 10.66.30.0/24 i pozostałe porty mają pozostać zablokowane. '
                'Oceń bieżące przepływy, zidentyfikuj trzy problemy i wybierz poprawki. '
                'Ocenimy również regresję całej polityki.'),
            'fields':observations+causes+chosen}
    raise KeyError(exercise_id)
