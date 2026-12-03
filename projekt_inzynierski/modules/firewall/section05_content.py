"""Sekcja S05: segmentacja, DMZ i macierz dostępu.

Scenariusze odnoszą się do laboratoryjnego filtrowania IPv4; ani VLAN,
ani routing, NAT, śledzenie stanu czy izolacja warstwy drugiej nie są tu emulowane.
"""


def _block(heading, paragraphs, title, steps, note):
    return {'heading': heading, 'paragraphs': paragraphs,
            'example': {'title': title, 'steps': steps}, 'note': note}


def _lesson(id_, title, introduction, blocks, summary, references, minutes=35):
    return {'id': id_, 'title': title, 'estimated_minutes': minutes,
            'introduction': introduction, 'blocks': blocks,
            'summary': summary, 'references': references}


SECTION_05_LESSONS = {
    's05-l01': _lesson(
        's05-l01', 'Strefy użytkowników i serwerów',
        'Segmentacja ogranicza możliwości przemieszczania się między zasobami po uzyskaniu dostępu do jednego urządzenia. W tej lekcji zaprojektujesz logiczny podział sieci oraz zrozumiesz, dlaczego samo nadanie odrębnych adresów lub nazw VLAN nie stanowi jeszcze polityki bezpieczeństwa.',
        [
            _block('Strefa jako granica zaufania', [
                'Strefa to zbiór urządzeń o podobnych wymaganiach bezpieczeństwa i dostępu. Typowe grupy obejmują komputery pracowników, administrację, gości, serwery wewnętrzne, systemy zarządzania i usługi udostępniane na zewnątrz. Podział powinien wynikać z rzeczywistych przepływów aplikacji, nie wyłącznie z topologii kabli.',
                'W naszej firmie laboratoryjnej sieci 10.55.10.0/24, 10.55.20.0/24 i 10.55.30.0/24 odpowiadają kolejno pracownikom, administratorom i gościom. Serwery umieszczono w 10.55.50.0/24. Odrębne adresy pozwalają formułować reguły, ale sam adres nie dowodzi tożsamości użytkownika; w produkcji wymagane są dalsze kontrole.'
            ], 'Mapa stref w laboratorium', [
                'Pracownicy 10.55.10.0/24 potrzebują HTTPS na konkretnym serwerze.',
                'Administratorzy 10.55.20.0/24 potrzebują SSH do serwera zarządzania.',
                'Goście 10.55.30.0/24 nie mogą łączyć się z podsiecią administracyjną.',
                'Serwery 10.55.50.0/24 nie powinny być traktowane jako jednakowo publiczne.'
            ], 'VLAN rozdziela ruch na poziomie przełączania, ale kontrola dostępu między strefami wymaga również odpowiedniego punktu filtrowania.'),
            _block('Przepływ jako wymaganie, a nie ogólna zgoda', [
                'Każdą potrzebę dostępu zapisujemy jako pięć elementów: inicjator, zasób, protokół, port docelowy i oczekiwana decyzja. Przykład: pracownicy 10.55.10.0/24 → serwer WWW 10.55.50.10/32, TCP/443, ALLOW. Nie wystarczy ogólne „pracownicy mogą rozmawiać z serwerami”.',
                'Prawidłowa polityka testuje także przepływy zabronione: pracownik → serwer SSH na TCP/22, gość → serwer wewnętrzny i użytkownik → niewłaściwy serwer z tym samym numerem portu. Reguła z adresem celu 10.55.50.0/24 może obejmować więcej hostów niż zamierzano.'
            ], 'Minimalny wyjątek', [
                'Wymagany przepływ to tylko TCP/443 do hosta 10.55.50.10.',
                'Źródło określa całą uprawnioną sieć pracowników, ale nie gości.',
                'W celu wpisujemy /32, w protokole TCP, a w porcie 443.',
                'Pozostałe połączenia przy polityce domyślnej DENY pozostają zablokowane.'
            ], 'W symulatorze nie istnieje pojęcie uwierzytelnionego użytkownika: role reprezentują wyłącznie zadane sieci IP.'),
            _block('Ruch między strefami a ruch lokalny', [
                'Nie każdy pakiet przechodzi przez tę samą zaporę. Jeśli dwaj klienci rozmawiają w tej samej podsieci warstwy drugiej, filtr na routerze między strefami może w ogóle nie zobaczyć ruchu. Dlatego segmentacja musi być zaprojektowana wspólnie z trasami, VLAN i lokalnymi zaporami hostów.',
                'Nawet jeśli symulator zwróci ALLOW, rzeczywiste połączenie wymaga działającej trasy, odpowiedzi serwera i poprawnego stanu połączenia. Nasze laboratorium świadomie sprawdza jedynie bezstanowe reguły IPv4.'
            ], 'Pułapka „wszystkie hosty w serwerowni”', [
                'Reguła ALLOW do 10.55.50.0/24 obejmuje również inne maszyny.',
                'Może to przypadkowo otworzyć serwer zarządzania lub bazę danych.',
                'Zawężenie do 10.55.50.10/32 utrzymuje pierwotny cel.',
                'Test negatywny dla 10.55.50.20/32 powinien nadal zwracać DENY.'
            ], 'Segmentacja ogranicza zasięg naruszenia, ale nie zastępuje aktualizacji, tożsamości, kopii zapasowych ani monitorowania.')
        ],
        ['Strefy tworzymy według roli i potrzeb dostępu, a nie tylko zakresów adresów.',
         'Dobrą regułę da się zapisać jako konkretny przepływ źródło → cel, protokół i port.',
         'Sprawdzamy przepływy pozytywne i negatywne.',
         'Symulator nie modeluje VLAN, NAT, routingu ani stanów połączeń.'],
        ['NIST SP 800-41 Rev. 1 — Guidelines on Firewalls and Firewall Policy',
         'NIST SP 800-207 — Zero Trust Architecture', 'RFC 4632 — Classless Inter-domain Routing'], 40),
    's05-l02': _lesson(
        's05-l02', 'DMZ i sieć gościnna',
        'DMZ i sieć dla gości mają odmienny cel, ale wspólną zasadę: dostęp z obszaru o ograniczonym zaufaniu nie powinien automatycznie rozciągać się na wewnętrzne zasoby. Nauczysz się rozdzielać dostęp publiczny, administracyjny i firmowy.',
        [
            _block('Czym jest DMZ?', [
                'Strefa zdemilitaryzowana (DMZ) przeznaczona jest na usługi, do których muszą docierać podmioty o niższym poziomie zaufania, np. publiczny serwer HTTPS. Jej wydzielenie ma utrudniać przejście z publicznej usługi do bazy danych czy infrastruktury zarządzania.',
                'Przykładowy serwer w DMZ ma adres 10.55.60.10/32. Goście mogą korzystać z jego TCP/443, ale ta zgoda nie oznacza dostępu do serwera wewnętrznego 10.55.50.10/32 ani serwera administracyjnego 10.55.50.20/32. W prawdziwej sieci granicę DMZ realizują urządzenia, routing i konkretne polityki.'
            ], 'Dwie usługi na tym samym porcie', [
                'Gość → 10.55.60.10 TCP/443: wymagany publiczny HTTPS.',
                'Gość → 10.55.50.10 TCP/443: wewnętrzna usługa, która ma pozostać niedostępna.',
                'Wspólny numer portu nie oznacza równych uprawnień.',
                'Ograniczenie celu do /32 pomaga uniknąć otwarcia innych hostów.'
            ], 'Publiczny adres nie jest konieczny do wykonania tego ćwiczenia: wykorzystujemy adresy prywatne i wyłącznie modelowe pakiety.'),
            _block('Sieć gościnna nie oznacza „internetu bez kontroli”', [
                'Goście często potrzebują dostępu do wybranych usług publicznych, ale nie do paneli zarządzania, drukarek, baz danych czy komputera administratora. Zakaz ruchu goście → administracja może być pojedynczą regułą DENY w polityce domyślnej ALLOW, lecz w rzeczywistych wdrożeniach preferuje się świadomie zaprojektowaną listę dozwolonych kierunków.',
                'Trzeba uważać na zbyt szerokie DENY: reguła blokująca gościom wszystkie hosty 10.55.0.0/16 może niechcący uniemożliwić im korzystanie z publicznego serwera w DMZ. W ćwiczeniu sprawdzimy, czy odcięcie administracji nie usunęło wymaganego dostępu do WWW.'
            ], 'Ograniczenie dostępu gości', [
                'Strefa gości: 10.55.30.0/24.',
                'Strefa administratorów: 10.55.20.0/24.',
                'Reguła blokady obejmuje całe wskazane źródło i tylko właściwy cel.',
                'Osobno testujemy ruch gości do usług, które nadal powinny działać.'
            ], 'W modelu bezstanowym DENY nie odróżnia „zapytania” od „odpowiedzi” tego samego połączenia.'),
            _block('Dostęp do zarządzania powinien być wydzielony', [
                'Port SSH/22 pozwala zwykle na zdalne zarządzanie hostem. Jeżeli serwer zarządzania jest osiągalny z sieci gości, rośnie powierzchnia ataku. Bezpieczna polityka dopuszcza dostęp tylko z uprawnionej strefy administratorów i do konkretnego hosta.',
                'Nie należy automatycznie udostępniać całej podsieci serwerów na TCP/22. Administracja powinna korzystać z wydzielonej drogi, silnego uwierzytelniania i rejestrowania działań. W naszej aplikacji oceniamy wyłącznie aspekt filtrowania adresów i portów.'
            ], 'Przykład wyjątku SSH', [
                'Źródło: administratorzy 10.55.20.0/24.',
                'Cel: serwer zarządzania 10.55.50.20/32.',
                'Protokół i port: TCP/22.',
                'W polityce domyślnej DENY żadna inna strefa nie uzyskuje tego dostępu.'
            ], 'Izolację sieci gości należy weryfikować również dla IPv6, jeśli istnieje w produkcji; ćwiczenia obejmują tylko IPv4.')
        ],
        ['DMZ pozwala wyodrębnić usługi udostępniane mniej zaufanym podmiotom.',
         'Ruch gości do DMZ nie implikuje dostępu do sieci administracyjnej.',
         'Ruch administracyjny powinien mieć osobne, wąskie wyjątki.',
         'Test pozytywny dla DMZ i negatywny dla zasobów wewnętrznych są równie istotne.'],
        ['NIST SP 800-41 Rev. 1', 'NIST SP 800-207 — Zero Trust Architecture',
         'CIS Controls v8 — Network Infrastructure Management'], 35),
    's05-l03': _lesson(
        's05-l03', 'Macierz dostępu',
        'Macierz dostępu jest zapisem wymagań biznesowych w formie pozwalającej wygenerować i zweryfikować politykę filtracji. W tej lekcji zamienisz opisy ról na jawne przepływy, zidentyfikujesz wyjątki i zrozumiesz sens testów regresyjnych.',
        [
            _block('Od zdania biznesowego do wiersza macierzy', [
                'Stwierdzenie „pracownicy korzystają z WWW” jest zbyt ogólne: nie podaje serwera, protokołu, portu ani tego, czy dostęp obejmuje gości. W macierzy zapisujemy konkretnie: źródło pracownicy 10.55.10.0/24, cel 10.55.50.10/32, TCP/443, ALLOW.',
                'Wiersze DENY są równie istotne. Jeśli pracownik może otworzyć HTTPS, nie powinien z tej zgody otrzymywać SSH do serwera zarządzania. W praktyce macierz obejmuje też właściciela usługi, uzasadnienie, kierunek inicjowania, wymagania dotyczące logowania i termin przeglądu.'
            ], 'Prosta macierz dla trzech ról', [
                'Pracownik → firmowy WWW TCP/443: ALLOW.',
                'Administrator → serwer zarządzania TCP/22: ALLOW.',
                'Gość → serwer wewnętrzny TCP/443: DENY.',
                'Gość → publiczny WWW w DMZ TCP/443: ALLOW.'
            ], 'Macierz opisuje zamierzony ruch; nie jest to dowód, że realna sieć ma sprawną trasę lub działającą usługę.'),
            _block('Projektowanie polityki domyślnej DENY', [
                'Dla opisanej macierzy można przyjąć politykę domyślną DENY i dodać tylko wymagane reguły ALLOW. Zapora sprawdza wpisy kolejno; w tym scenariuszu niezależne, wąskie wyjątki nie muszą przesłaniać się nawzajem.',
                'Nie należy dopuszczać całej sieci 10.55.50.0/24 tylko dlatego, że wymagany jest jeden serwer. Dla każdej usługi warto weryfikować zasięg źródła, celu, protokołu i portu. W laboratoryjnym symulatorze nie analizujemy rzeczywistego stanu sesji ani routingu.'
            ], 'Cztery niezbędne wyjątki', [
                'HTTPS pracowników do 10.55.50.10/32.',
                'DNS/UDP pracowników do 10.55.50.53/32.',
                'SSH administratorów do 10.55.50.20/32.',
                'HTTPS gości do 10.55.60.10/32 w DMZ.'
            ], 'Dostęp DNS/TCP bywa również wymagany w realnym środowisku; w laboratorium używamy jawnie ograniczonego zestawu czterech przepływów.'),
            _block('Testy pozytywne, negatywne i graniczne', [
                'Test pozytywny sprawdza, czy wymagana usługa działa. Test negatywny odpowiada na pytanie, czy ruch niedozwolony nadal jest blokowany. Test graniczny próbuje adresów na początku i końcu podsieci, innych portów oraz hostów sąsiednich.',
                'Zabezpieczenie przed nadmiernie szerokim wyjątkiem wymaga analizy semantyki CIDR, a nie wyłącznie kilku wybranych adresów. W zadaniu końcowym użyjemy zarówno pakietów testowych, jak i walidacji dokładnych zakresów, aby odróżnić poprawny wyjątek od niebezpiecznego skrótu.'
            ], 'Przykłady regresji', [
                'Po otwarciu DNS/UDP upewnij się, że nie otworzono DNS dla gości.',
                'Po udostępnieniu DMZ sprawdź blokadę wewnętrznego WWW.',
                'Po dopuszczeniu SSH sprawdź, czy pracownik nadal nie ma SSH.',
                'Po dopuszczeniu WWW sprawdź inny port na tym samym serwerze.'
            ], 'Regresję wykonujemy po każdej zmianie polityki, nie tylko po zgłoszeniu awarii.')
        ],
        ['Macierz zawiera jednoznaczne źródło, cel, protokół, port i decyzję.',
         'Polityka DENY z wąskimi wyjątkami upraszcza kontrolę nad nieznanym ruchem.',
         'Testujemy zarówno dozwolone połączenia, jak i nieuprawnione próby.',
         'Weryfikacja CIDR chroni przed przypadkowym otwarciem dodatkowych hostów.'],
        ['NIST SP 800-41 Rev. 1', 'NIST SP 800-207', 'RFC 4632 — CIDR'], 45),
}
