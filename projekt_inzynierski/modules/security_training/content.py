"""Server-side exercise bank. Answer keys MUST NOT be sent in GET responses.

Each exercise contains five assessment criteria, with 20 points each.
Cases, event logs and addresses in these exercises are synthetic.
"""


def one(qid, prompt, options, correct, reason):
    return dict(id=qid, type='single', prompt=prompt, options=options,
                correct=correct, explanation=reason, weight=20)


def several(qid, prompt, options, correct, reason):
    return dict(id=qid, type='multiple', prompt=prompt, options=options,
                correct=correct, explanation=reason, weight=20)


def order(qid, prompt, steps, correct, reason):
    return dict(id=qid, type='order', prompt=prompt, options=steps,
                correct=correct, explanation=reason, weight=20)


def exercise(exid, title, level, scenario, questions, goal):
    return dict(id=exid, title=title, difficulty=level, scenario=scenario,
                goal=goal, questions=questions, max_score=100)


EXERCISES = {
    'secure-07-01': exercise('secure-07-01', 'Ćw. 7.1 — Bezpieczne połączenie HTTPS', 'podstawowy',
        'Portal firmy jest dostępny przez HTTPS. Przeanalizuj, co zapewnia TLS, jak klient weryfikuje tożsamość serwera i gdzie mogą wystąpić błędy.', [
        one('c1', 'Użytkownik wysyła hasło przez publiczną sieć Wi-Fi. Który mechanizm chroni przesyłane dane przed biernym podsłuchem?',
            ['Szyfrowanie połączenia TLS', 'Ukrycie adresu IP w DNS', 'Sama nazwa domeny', 'Zamknięcie portu 80 na komputerze'],
            0, 'TLS chroni poufność i integralność danych w tranzycie. DNS lub sam adres serwera nie zastępują szyfrowania.'),
        one('c2', 'Co powinien sprawdzić klient HTTPS przed zaufaniem certyfikatowi serwera?',
            ['Tylko długość hasła użytkownika', 'Zgodność nazwy hosta, okres ważności i zaufany łańcuch certyfikatów', 'Czy używany jest NAT', 'Czy serwer ma publiczny adres IPv4'],
            1, 'Poprawna walidacja certyfikatu wiąże nazwę hosta z tożsamością serwera i zaufanym wystawcą.'),
        several('c3', 'Które stwierdzenia o HTTPS są prawdziwe?',
            ['Chroni dane w tranzycie', 'Automatycznie usuwa malware ze stacji klienta', 'Nie zastępuje autoryzacji w aplikacji', 'Gwarantuje, że treść strony jest uczciwa'],
            [0,2], 'HTTPS chroni kanał komunikacji, lecz nie gwarantuje prawdziwości treści ani uprawnień użytkownika.'),
        order('c4', 'Ułóż uproszczone etapy bezpiecznego połączenia w poprawnej kolejności.',
            ['Aplikacja wysyła żądanie HTTP w chronionym kanale', 'Klient inicjuje TLS wiadomością ClientHello', 'Serwer odpowiada ServerHello i przedstawia certyfikat w dalszej części uzgadniania', 'Klient weryfikuje tożsamość serwera, a strony kończą uzgadnianie'],
            [1,2,3,0], 'W uproszczeniu: ClientHello → odpowiedź serwera z uwierzytelnieniem → walidacja i Finished → chronione HTTP. W TLS 1.3 klucze chroniące część uzgadniania powstają wcześniej.'),
        one('c5', 'Przeglądarka ostrzega, że certyfikat nie pasuje do nazwy domeny. Co powinien zrobić użytkownik?',
            ['Zignorować ostrzeżenie i podać hasło', 'Kontynuować tylko w trybie incognito', 'Przerwać logowanie i zgłosić problem administratorowi', 'Wyłączyć weryfikację TLS'],
            2, 'Ostrzeżenie o niezgodności tożsamości serwera wymaga sprawdzenia, nie obchodzenia walidacji.'),
        ], 'Rozróżniasz ochronę kanału TLS od bezpieczeństwa samej aplikacji.'),

    'secure-07-02': exercise('secure-07-02', 'Ćw. 7.2 — Certyfikaty i bezpieczny dostęp zdalny', 'sredni',
        'Pracownicy łączą się z systemem kadrowym zdalnie. Oceń wdrożenie certyfikatów, VPN i polityki dostępu.', [
        one('c1', 'Certyfikat HTTPS serwera wygasł wczoraj. Jakie jest właściwe działanie administratora?',
            ['Zastąpić go samopodpisanym certyfikatem bez dystrybucji zaufania', 'Odnowić certyfikat, zainstalować poprawny łańcuch i zweryfikować wdrożenie', 'Wyłączyć TLS', 'Przekierować użytkowników na HTTP'],
            1, 'Odnowienie i kontrola łańcucha certyfikatów usuwa przyczynę ostrzeżenia.'),
        several('c2', 'Które kontrole warto zastosować w dostępie VPN do systemu kadrowego?',
            ['MFA dla użytkowników', 'Ograniczenie dostępu do wymaganych usług', 'Jedno współdzielone konto dla całego działu', 'Rejestrowanie zdarzeń logowania i zmian uprawnień'],
            [0,1,3], 'VPN musi współpracować z uwierzytelnianiem, autoryzacją i monitoringiem.'),
        one('c3', 'Co oznacza split tunneling w zdalnym dostępie VPN?',
            ['Każdy pakiet zawsze idzie przez centralę', 'Wybrane trasy przechodzą przez VPN, pozostały ruch może iść bezpośrednio', 'Hasło dzieli się na dwie części', 'VPN zastępuje DNS'],
            1, 'Split tunneling rozdziela trasy; decyzję trzeba uzasadnić ryzykiem i polityką organizacji.'),
        order('c4', 'Ułóż czynności wdrożenia dostępu pracownika do aplikacji we właściwej kolejności.',
            ['Przetestowanie uprawnień i logowania zdarzeń', 'Ustalenie niezbędnych zasobów i zasad dostępu', 'Konfiguracja VPN i MFA', 'Przyznanie dostępu określonej grupie użytkowników'],
            [1,2,3,0], 'Najpierw wymagania i zabezpieczenia, następnie przydział dostępu, a na końcu weryfikacja.'),
        one('c5', 'Użytkownik z połączonym VPN próbuje otworzyć dane innego działu. Co powinno ostatecznie rozstrzygać o dostępie?',
            ['Fakt posiadania tunelu VPN', 'Wyłącznie adres IP klienta', 'Autoryzacja w aplikacji i polityka dostępu do zasobu', 'Wersja systemu operacyjnego'],
            2, 'Tunel VPN nie nadaje automatycznie prawa do odczytu dowolnych danych.'),
        ], 'Potrafisz zaplanować kontrolowany zdalny dostęp bez utożsamiania VPN z pełną autoryzacją.'),

    'secure-07-03': exercise('secure-07-03', 'Ćw. 7.3 — Audyt komunikacji w sieci firmy', 'zaawansowany',
        'Firma utrzymuje portal klientów, administrację przez VPN i połączenie centrala–oddział. Znajdź ryzykowne decyzje architektoniczne.', [
        several('c1', 'Portal klientów terminuję TLS na reverse proxy. Co trzeba nadal zabezpieczyć?',
            ['Połączenie proxy–backend zgodnie z analizą ryzyka', 'Tożsamość backendu, jeśli stosowane jest TLS', 'Nie trzeba niczego sprawdzać, bo klient widzi kłódkę', 'Kontrolę dostępu na API backendowym'],
            [0,1,3], 'Zakończenie TLS na proxy nie chroni automatycznie dalszego odcinka ani API.'),
        one('c2', 'Oddział łączy dwie sieci przez tunel IPsec. Co jest głównym celem tego rozwiązania?',
            ['Zastąpienie adresacji IP', 'Ochrona ruchu IP między punktami zgodnie z wynegocjowaną polityką', 'Automatyczne wykrywanie ransomware', 'Weryfikacja poprawności kodu aplikacji'],
            1, 'IPsec może zapewnić ochronę pakietów IP między bramami lub hostami; nie analizuje logiki aplikacji.'),
        one('c3', 'Administrator korzysta z VPN, ale port administracyjny jest osiągalny również z internetu. Co należy poprawić?',
            ['Zamknąć bezpośrednią ekspozycję portu i dopuścić wymagane źródła przez politykę dostępu', 'Zmienić baner logowania', 'Zwiększyć TTL', 'Dodać rekord DNS TXT'],
            0, 'Minimalizacja powierzchni ataku obejmuje ograniczenie dostępu sieciowego do administracji.'),
        several('c4', 'Które informacje są przydatne podczas audytu TLS i VPN?',
            ['Wersja i konfiguracja protokołów', 'Sposób rotacji i unieważniania poświadczeń', 'Rejestry dostępu i nieudanych logowań', 'Kolor obudowy routera'],
            [0,1,2], 'Parametry, cykl życia poświadczeń i zdarzenia są istotne dla kontroli bezpieczeństwa.'),
        order('c5', 'Ułóż etapy weryfikacji nowego tunelu między oddziałami.',
            ['Dokumentacja i zatwierdzenie konfiguracji', 'Zdefiniowanie dozwolonych podsieci i usług', 'Konfiguracja tunelu i polityk filtrowania', 'Testy dozwolonego i niedozwolonego ruchu oraz logów'],
            [1,2,3,0], 'Najpierw zakres, potem konfiguracja, test i udokumentowanie wyniku.'),
        ], 'Potrafisz ocenić bezpieczeństwo komunikacji na całej ścieżce klient–proxy–backend–VPN.'),

    'incident-09-01': exercise('incident-09-01', 'Ćw. 9.1 — Rozpoznawanie i klasyfikacja incydentów', 'podstawowy',
        'Zespół SOC otrzymuje alerty z zapory, serwera i systemu logowania. Rozróżnij sygnał od potwierdzonego incydentu.', [
        one('c1', 'System rejestruje 120 błędnych logowań na konto administracyjne w 2 minuty. Co to przede wszystkim oznacza?',
            ['Potwierdzoną kradzież bazy danych', 'Sygnał wymagający triage i korelacji danych', 'Zawsze normalny ruch', 'Błąd działania DNS'],
            1, 'Sam alert wskazuje anomalię; potwierdzenie incydentu wymaga dalszych danych.'),
        one('c2', 'Które informacje są najważniejsze na początku analizy alertu?',
            ['Kolor ikony w panelu', 'Czas, źródło, cel, rodzaj zdarzenia i dotknięte zasoby', 'Liczba otwartych kart przeglądarki administratora', 'Rozdzielczość monitora'],
            1, 'W triage potrzebne są wiarygodne konteksty: czas, źródła i skutek dla zasobów.'),
        several('c3', 'Co pomaga odróżnić fałszywy alarm od rzeczywistego naruszenia?',
            ['Korelacja logów z kilku niezależnych źródeł', 'Sprawdzenie kontekstu konta i zasobu', 'Automatyczne usunięcie wszystkich logów', 'Weryfikacja, czy nastąpiło skuteczne logowanie'],
            [0,1,3], 'Korelacja i weryfikacja rezultatu są ważniejsze niż pojedynczy komunikat.'),
        order('c4', 'Ułóż początkowe etapy obsługi podejrzanego zdarzenia.',
            ['Dokumentowanie decyzji i eskalacja według procedury', 'Otrzymanie i zapisanie alertu', 'Weryfikacja kontekstu i innych źródeł', 'Wstępna ocena wpływu i pilności'],
            [1,2,3,0], 'Zachowaj alert, zweryfikuj, oceń pilność i podejmij udokumentowaną decyzję.'),
        one('c5', 'Co oznacza false positive w systemie wykrywania?',
            ['Potwierdzony atak bez logów', 'Alarm, który nie odpowiada rzeczywistemu wykrywanemu zdarzeniu', 'Zawsze błędne hasło użytkownika', 'Brak alertu mimo ataku'],
            1, 'Fałszywy alarm nie oznacza potwierdzenia zdarzenia; false negative to niewykryte zdarzenie.'),
        ], 'Odróżniasz alert od incydentu i znasz podstawy triage.'),

    'incident-09-02': exercise('incident-09-02', 'Ćw. 9.2 — Reagowanie na przejęcie konta', 'sredni',
        'Administrator zauważył udane logowanie na konto z nietypowego źródła po serii nieudanych prób. Oceń priorytety reakcji.', [
        one('c1', 'Po nietypowym udanym logowaniu pojawia się eksport danych. Co jest najlepszym pierwszym krokiem?',
            ['Zignorować zdarzenie do następnego dnia', 'Uruchomić procedurę incydentu, ograniczyć ryzyko dalszego dostępu i zabezpieczyć dowody', 'Wyłączyć wszystkie zabezpieczenia', 'Usunąć historię zdarzeń'],
            1, 'Najpierw ograniczamy potencjalne skutki, działając według uprawnień i zabezpieczając materiał dowodowy.'),
        several('c2', 'Które działania ograniczają skutki podejrzenia przejęcia konta?',
            ['Unieważnienie aktywnych sesji i tokenów', 'Reset poświadczeń przez zaufany kanał', 'Zweryfikowanie zmian uprawnień i kluczy API', 'Udostępnienie starego hasła współpracownikom'],
            [0,1,2], 'Po przejęciu konta trzeba przerwać dostęp oraz sprawdzić powiązane poświadczenia i uprawnienia.'),
        one('c3', 'Jak traktować logi podczas reagowania na incydent?',
            ['Usunąć je w celu oszczędzania miejsca', 'Zachować oryginały, czas, źródło i udokumentować sposób pozyskania', 'Zmienić daty zdarzeń', 'Udostępnić publicznie'],
            1, 'Dowody muszą być wiarygodne, zachowane i opisane.'),
        order('c4', 'Ułóż ogólną sekwencję reagowania na przejęcie konta.',
            ['Kontrolowany powrót dostępu i monitoring', 'Potwierdzenie zakresu i zabezpieczenie dowodów', 'Ograniczenie dostępu i unieważnienie sesji', 'Usunięcie przyczyny i odnowienie poświadczeń'],
            [1,2,3,0], 'Kroki mogą się nakładać, ale przed przywróceniem dostępu trzeba opanować sytuację i usunąć przyczynę.'),
        one('c5', 'Dlaczego samo ustawienie nowego hasła może nie wystarczyć?',
            ['Bo VPN zawsze pozostaje aktywny', 'Bo mogą nadal istnieć ważne sesje, klucze API lub nadane uprawnienia', 'Bo DNS zapamiętuje hasła', 'Bo port 443 jest otwarty'],
            1, 'Ochrona obejmuje również tokeny, sesje, klucze i ścieżki odzyskiwania konta.'),
        ], 'Potrafisz zaplanować ograniczenie szkód po podejrzeniu przejęcia konta.'),

    'incident-09-03': exercise('incident-09-03', 'Ćw. 9.3 — Analiza incydentu i odzyskiwanie usługi', 'zaawansowany',
        'Po wykryciu podejrzanych połączeń z serwera aplikacji do internetu usługa traci dostępność. Zespół ma kopię zapasową i logi z zapory.', [
        one('c1', 'Serwer może być skompromitowany. Co najlepiej ogranicza rozprzestrzenianie zagrożenia?',
            ['Niezwłoczna, kontrolowana izolacja podejrzanego serwera zgodnie z procedurą i wpływem na usługę', 'Natychmiastowe wyłączenie wszystkich kopii zapasowych', 'Udostępnienie portów administratora w internecie', 'Wyłączenie monitoringu'],
            0, 'Kontrolowana izolacja ogranicza lateral movement; uwzględnij zależności usługi i zachowanie dowodów.'),
        several('c2', 'Jakie dowody i dane mogą pomóc określić zakres incydentu?',
            ['Zsynchronizowane logi zapory i serwera', 'Lista zmian konfiguracji, kont i sesji', 'Wskaźniki kompromitacji i oś czasu', 'Przypadkowe kasowanie plików po analizie'],
            [0,1,2], 'Przeanalizuj zdarzenia sieciowe, systemowe i zmiany w logicznej osi czasu.'),
        one('c3', 'Co należy zweryfikować przed odtworzeniem systemu z backupu?',
            ['Czy kopia jest spójna, bezpieczna, dostatecznie aktualna i przechodzi test odtworzenia', 'Tylko rozmiar pliku backupu', 'Wyłącznie nazwę archiwum', 'Czy plik pochodzi z tego samego katalogu'],
            0, 'Bezpieczne odtworzenie wymaga oceny integralności, czasu i możliwych śladów kompromitacji.'),
        order('c4', 'Ułóż plan obsługi poważnego incydentu.',
            ['Weryfikacja działania usługi, monitoring i wnioski', 'Ocena zakresu incydentu i zachowanie dowodów', 'Izolacja lub ograniczenie skutków', 'Usunięcie przyczyny i kontrolowane odtworzenie'],
            [1,2,3,0], 'Działania nie muszą przebiegać wyłącznie liniowo, ale testy i wnioski wymagają opanowania incydentu.'),
        several('c5', 'Co powinien zawierać raport po incydencie?',
            ['Oś czasu i wpływ na zasoby', 'Podjęte działania i ich uzasadnienie', 'Wnioski, właścicieli działań korygujących i terminy', 'Niezweryfikowane oskarżenia o winę konkretnej osoby'],
            [0,1,2], 'Raport ma być sprawdzalny, oparty na faktach i przydatny do zapobiegania podobnym zdarzeniom.'),
        ], 'Potrafisz powiązać analizę techniczną, odtworzenie i działania po incydencie.'),
}

PUBLIC_FIELDS = ('id','title','difficulty','scenario','goal','max_score')
QUESTION_PUBLIC_FIELDS = ('id','type','prompt','options','weight')


def get_public(exercise_id):
    task = EXERCISES[exercise_id]
    result = {field: task[field] for field in PUBLIC_FIELDS}
    result['questions'] = [{field: question[field] for field in QUESTION_PUBLIC_FIELDS}
                           for question in task['questions']]
    return result


def _score(question, value):
    correct = question['correct']
    kind = question['type']
    count = len(question['options'])
    if kind == 'single':
        return question['weight'] if type(value) is int and value == correct else 0
    if kind == 'multiple':
        if not isinstance(value, list) or len(value) != len(set(map(str, value))):
            return 0
        if any(type(v) is not int or v < 0 or v >= count for v in value):
            return 0
        selected = set(value)
        wanted = set(correct)
        tp = len(selected & wanted)
        fp = len(selected - wanted)
        return round(question['weight'] * max(0, tp/len(wanted) - fp/(count-len(wanted))))
    if kind == 'order':
        if not isinstance(value, list) or len(value) != count or sorted(value, key=str) != sorted(range(count), key=str):
            return 0
        if any(type(v) is not int for v in value):
            return 0
        return round(question['weight'] * sum(a == b for a,b in zip(value, correct))/count)
    raise ValueError('Nieznany typ pytania')


def evaluate(exercise_id, answers):
    if not isinstance(answers, dict):
        raise ValueError('Odpowiedzi muszą być obiektem JSON.')
    task = EXERCISES[exercise_id]
    result = []
    for question in task['questions']:
        score = _score(question, answers.get(question['id']))
        result.append({'id': question['id'], 'points': score, 'max_points': question['weight'],
                       'correct': score == question['weight'],
                       'feedback': question['explanation'] if question['id'] in answers else 'Uzupełnij odpowiedź i sprawdź ponownie.'})
    total = sum(item['points'] for item in result)
    maximum = sum(item['max_points'] for item in result)
    return {'exercise_id': exercise_id, 'score': total, 'max_score': maximum,
            'percentage': round(100 * total / maximum), 'passed': total >= 80,
            'criteria': result,
            'feedback': 'Ćwiczenie zaliczone. Możesz jeszcze poprawić wynik.' if total >= 80 else
                'Przeanalizuj informację zwrotną i popraw odpowiedzi. Próg zaliczenia: 80%.'}

# Ćwiczenia dopasowane do obecnych lekcji 01–03; oddzielne od starszego programu Firewall.
from .foundation_content import FOUNDATION_EXERCISES
EXERCISES.update(FOUNDATION_EXERCISES)
