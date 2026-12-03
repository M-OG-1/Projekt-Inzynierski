"""Sekcja S04: obszerne materiały do bezstanowej symulacji reguł IPv4.

To nie jest instrukcja obsługi konkretnego firewalla produkcyjnego.
Zawarte scenariusze odnoszą się do jawnie opisanego modelu laboratoryjnego.
"""
SECTION_04_LESSONS = {
    's04-l01': {
        'id': 's04-l01', 'title': 'Budowa reguły', 'estimated_minutes': 30,
        'introduction': (
            'Reguła zapory sieciowej opisuje, jaki ruch ma zostać dopuszczony albo zablokowany. '
            'W tym laboratorium zbudujemy reguły na podstawie adresów IPv4, protokołu i portu docelowego. '
            'Nauczysz się określać jak najwęższy zakres ruchu, zamiast otwierać całą podsieć.'
        ),
        'blocks': [
            {
                'heading': 'Elementy reguły i semantyka pól',
                'paragraphs': [
                    'Każda reguła ma pięć pól: źródło (adres IPv4 lub sieć CIDR), cel (adres lub sieć CIDR), protokół, port docelowy i akcję ALLOW albo DENY. W symulatorze nie używamy portu źródłowego, interfejsu, kierunku IN/OUT ani tablic połączeń. Nie należy utożsamiać tego modelu z pełnym działaniem iptables, nftables czy zapory systemowej.',
                    'Zapis 192.168.10.50/32 wskazuje jeden adres. 192.168.10.0/24 obejmuje 256 adresów w danym bloku; 0.0.0.0/0 oznacza wszystkie adresy IPv4. Warto stosować /32 dla pojedynczych serwerów i węższy prefiks dla jawnie wymienionych sieci. Wprowadzona sieć musi być kanoniczna, czyli np. 10.1.2.0/24, a nie 10.1.2.5/24.',
                    'Protokół ANY dopasowuje każdy z obsługiwanych rodzajów ruchu, TCP i UDP mogą mieć określony port docelowy, a ICMP nie korzysta z numerów portów TCP/UDP. Puste pole portu oznacza dowolny port danego protokołu. Akcja ALLOW przepuszcza pakiet w symulatorze, DENY go blokuje.'
                ],
                'example': {
                    'title': 'Przykład: blokada pojedynczego serwera',
                    'steps': [
                        'Źródło: 0.0.0.0/0 — dowolny nadawca IPv4.',
                        'Cel: 192.168.10.50/32 — tylko wskazany serwer.',
                        'Protokół: ANY, port: pusty, akcja: DENY.',
                        'Przy polityce domyślnej ALLOW ruch do 192.168.10.50 zostanie odrzucony, ale inny ruch pozostanie dopuszczony.'
                    ]
                },
                'note': 'Zablokowanie pakietu nie wymaga uruchamiania prawdziwego serwera. To deterministyczna decyzja dla skonstruowanego pakietu testowego.'
            },
            {
                'heading': 'Dopasowanie pakietu do reguły',
                'paragraphs': [
                    'Aby reguła pasowała, muszą jednocześnie zgadzać się: przynależność adresu źródłowego do sieci źródła, przynależność celu do sieci docelowej, protokół (chyba że użyto ANY) oraz port docelowy, gdy jest ograniczony. Reguła z TCP/443 nie obejmuje UDP/443 ani TCP/80.',
                    'Należy rozdzielić dwie kwestie: „reguła pasuje do pakietu” oraz „reguła jest w ogóle osiągalna w kolejności reguł”. Nawet idealnie dopasowana reguła może nie zadziałać, jeżeli wcześniejsza reguła przechwytuje ruch.'
                ],
                'example': {
                    'title': 'Przykład: dostęp do aplikacji WWW',
                    'steps': [
                        'Źródło: 10.10.10.0/24; cel: 10.10.100.10/32.',
                        'Protokół: TCP, port docelowy: 443, akcja: ALLOW.',
                        'Ruch pracownika do tego adresu na TCP/443 pasuje do reguły.',
                        'Ruch na TCP/22 lub pochodzący z 10.10.30.0/24 nie pasuje i zostanie oceniony przez kolejne reguły/politykę domyślną.'
                    ]
                },
                'note': 'Sam numer portu 443 nie dowodzi użycia protokołu HTTPS; filtrujemy wybrane pola pakietu, a nie zawartość aplikacyjną.'
            },
            {
                'heading': 'Polityka domyślna',
                'paragraphs': [
                    'Polityka domyślna określa wynik, kiedy pakiet nie pasuje do żadnej reguły. Dla DENY każdy nowy wyjątek ALLOW musi być świadomie uzasadniony. Dla ALLOW konieczne stają się precyzyjne reguły blokujące. Oba warianty są wykorzystywane w ćwiczeniach do pokazania różnych konsekwencji błędu.',
                    'W środowisku testowym polityka domyślna jest ustalona przez scenariusz i nie podlega edycji. Dzięki temu badamy umiejętność tworzenia reguł, a nie możliwość zaliczenia ćwiczenia przez zmianę domyślnej akcji.'
                ]
            }
        ],
        'summary': [
            'Źródło i cel zapisuj jako sieci IPv4/CIDR; /32 oznacza pojedynczy host.',
            'TCP/UDP mogą filtrować port docelowy; ICMP nie ma portu w tym modelu.',
            'Reguła musi pasować do wszystkich zadanych pól; dopiero wtedy jej akcja jest stosowana.',
            'Polityka domyślna działa, gdy nie pasuje żadna reguła.'
        ],
        'references': ['RFC 791 — Internet Protocol', 'RFC 4632 — Classless Inter-domain Routing (CIDR)',
                       'RFC 9293 — Transmission Control Protocol', 'RFC 768 — User Datagram Protocol']
    },
    's04-l02': {
        'id': 's04-l02', 'title': 'Kolejność i konflikty', 'estimated_minutes': 30,
        'introduction': (
            'Reguły zapory tworzą listę uporządkowaną. W symulatorze działa zasada first-match: '
            'o losie pakietu decyduje pierwsza reguła, do której pasuje. '
            'Sama obecność poprawnego wyjątku niżej na liście nie gwarantuje jego działania.'
        ),
        'blocks': [
            {
                'heading': 'Mechanizm pierwszego dopasowania',
                'paragraphs': [
                    'Zapora przegląda reguły od góry do dołu. Jeżeli pakiet pasuje do pierwszej reguły, jej akcja jest wynikiem i kolejne reguły nie są sprawdzane. Jeżeli nie pasuje, analiza przechodzi do następnej reguły. Dopiero po przejściu całej listy obowiązuje polityka domyślna.',
                    'Reguły o szerokich zakresach, np. 10.0.0.0/8, mogą przesłaniać wyjątki dla mniejszych sieci, np. 10.10.5.0/24. W takiej sytuacji należy zmienić kolejność lub zawęzić reguły, pamiętając o wpływie na resztę komunikacji.'
                ],
                'example': {
                    'title': 'Błędna kolejność: najpierw szeroki DENY',
                    'steps': [
                        'Reguła 1: DENY dla 10.10.0.0/16 → 10.20.0.0/24, protokół ANY.',
                        'Reguła 2: ALLOW dla 10.10.5.0/24 → 10.20.0.10/32, TCP/443.',
                        'Pakiet 10.10.5.12 → 10.20.0.10, TCP/443 pasuje do obu reguł, ale zatrzymuje się na regule 1 i zostaje odrzucony.',
                        'Przenieś regułę ALLOW nad DENY; wtedy wymagany wyjątek zacznie działać.'
                    ]
                }
            },
            {
                'heading': 'Konflikty i reguły przesłonięte',
                'paragraphs': [
                    'Konflikt występuje wtedy, gdy zakresy reguł częściowo lub całkowicie się pokrywają i przypisują różne akcje. Reguła przesłonięta jest praktycznie nieosiągalna dla danego ruchu, ponieważ wcześniejszy wpis już go rozstrzyga.',
                    'Samo „naprawienie HTTPS” przez dodanie szerokiego ALLOW na samej górze jest niebezpieczne. Taka reguła mogłaby otworzyć SSH, HTTP i inne usługi. Należy analizować również pakiety negatywne, nie tylko wymagany port.'
                ],
                'example': {
                    'title': 'Analiza skutków ubocznych',
                    'steps': [
                        'Sprawdź pakiet wymagany: 10.10.5.12 → 10.20.0.10, TCP/443 — ALLOW.',
                        'Sprawdź pakiet zabroniony: 10.10.6.12 → 10.20.0.10, TCP/443 — DENY.',
                        'Sprawdź inny port: 10.10.5.12 → 10.20.0.10, TCP/22 — DENY.',
                        'Sprawdź inny serwer: 10.10.5.12 → 10.20.0.20, TCP/443 — DENY.'
                    ]
                },
                'note': 'W laboratorium możesz przesuwać reguły przyciskami „W górę” i „W dół”, a następnie przeprowadzić własną próbę pakietu przed wysłaniem rozwiązania.'
            },
            {
                'heading': 'Testowanie konfiguracji po zmianie',
                'paragraphs': [
                    'Dobrą praktyką jest zestaw testów regresyjnych: lista połączeń, które po zmianie muszą działać, oraz lista połączeń, które nadal muszą być blokowane. Wynik zaliczenia nie powinien wynikać z zgodności kolejności znaków w regułach, tylko z zachowania dla określonych przepływów.',
                    'Symulator prezentuje numer pierwszej reguły, która zadecydowała o wyniku. Można tym sposobem odróżnić blokadę świadomą od działania polityki domyślnej.'
                ]
            }
        ],
        'summary': [
            'Symulator stosuje zasadę first-match, od pierwszej reguły do ostatniej.',
            'Szeroki DENY może przesłonić węższy wyjątek ALLOW.',
            'Poprawne rozwiązanie musi przejść testy pozytywne i negatywne.',
            'Zmiana kolejności reguł może zmienić wynik bez zmiany ich treści.'
        ],
        'references': ['RFC 791 — Internet Protocol', 'Dokumentacja nftables — zasady dopasowania i kolejności reguł']
    },
    's04-l03': {
        'id': 's04-l03', 'title': 'Wyjątki i zasada najmniejszych uprawnień', 'estimated_minutes': 35,
        'introduction': (
            'W bezpiecznej polityce sieciowej dopuszcza się tylko ruch potrzebny do realizacji '
            'konkretnej funkcji. Użytkownik powinien umieć przełożyć wymagania biznesowe na '
            'wąskie reguły oraz zweryfikować, że przypadkowo nie otwarto dostępu do innych usług.'
        ),
        'blocks': [
            {
                'heading': 'Macierz dostępu zamiast zgadywania',
                'paragraphs': [
                    'Przed konfiguracją wypisz jawnie: kto (źródłowa podsieć), do czego (docelowy serwer), przez jaki protokół i port oraz czy dostęp ma być dopuszczony. Dzięki temu reguły można bezpośrednio powiązać z celem zadania.',
                    'Przykład: pracownicy 10.10.10.0/24 powinni używać aplikacji WWW 10.10.100.10 na TCP/443 oraz usługi DNS 10.10.100.53 na UDP/53 i TCP/53. Nie wynika z tego zgoda na HTTP/80, SSH/22 ani dostęp użytkowników z sieci gościnnej.'
                ],
                'example': {
                    'title': 'Przekład wymagania na reguły',
                    'steps': [
                        'Ustal politykę domyślną DENY dla ruchu niewymienionego w wymaganiach.',
                        'Dodaj ALLOW: 10.10.10.0/24 → 10.10.100.10/32, TCP/443.',
                        'Dodaj ALLOW: 10.10.10.0/24 → 10.10.100.53/32, UDP/53.',
                        'Dodaj ALLOW: 10.10.10.0/24 → 10.10.100.53/32, TCP/53.',
                        'Przetestuj HTTPS i oba warianty DNS; dodatkowo przetestuj porty 22 i 80 oraz ruch z 10.10.30.0/24.'
                    ]
                }
            },
            {
                'heading': 'Przypadki negatywne i odporność na nadmierne wyjątki',
                'paragraphs': [
                    'Sama dostępność wymaganego serwera nie wystarczy do pozytywnej oceny. Reguła ALLOW dla całej sieci i dowolnego protokołu może wprawdzie uruchomić usługę WWW, ale jednocześnie otworzyć SSH i połączenia do innych serwerów.',
                    'W zadaniu zaawansowanym ocenimy niezależne grupy testów: wymagane HTTPS, DNS/UDP i DNS/TCP oraz brak dostępu gości, SSH, innych portów i nieobjętych pozwoleniem serwerów. Testy są reprezentatywnymi próbkami ruchu, nie dowodem bezpieczeństwa wszystkich możliwych pakietów.'
                ],
                'example': {
                    'title': 'Niebezpieczne uproszczenie',
                    'steps': [
                        'Reguła: 0.0.0.0/0 → 10.10.100.0/24, protokół ANY, ALLOW.',
                        'Połączenie do WWW na TCP/443 zaczyna działać, ale dostępny staje się także SSH i inne usługi.',
                        'Węższe reguły dla wybranych źródeł, serwerów i portów zapewniają wymaganą funkcję bez tak dużych uprawnień.'
                    ]
                },
                'note': 'Symulator jest bezstanowy: nie otwiera automatycznie ruchu powrotnego. Nie traktuj go jako pełnej implementacji profesjonalnego firewalla lub polityki sieciowej.'
            },
            {
                'heading': 'Ocena wyniku i wyjaśnianie błędów',
                'paragraphs': [
                    'Kryteria są oceniane na podstawie prób pakietów przeprowadzonych przez niezależny od formularza silnik symulacji. Różne zestawy reguł mogą być poprawne, jeżeli realizują oczekiwane decyzje we wszystkich sprawdzanych kategoriach.',
                    'Po niezaliczeniu danej kategorii użytkownik otrzyma przykładowy nieprawidłowy przepływ oraz informację, która reguła zadecydowała o nim lub czy zastosowano politykę domyślną. Pozwala to powiązać wynik z konkretnym błędem konfiguracyjnym.'
                ]
            }
        ],
        'summary': [
            'Zamieniaj wymagania funkcjonalne na jawne źródła, cele, protokoły i porty.',
            'Używaj minimalnego zakresu ALLOW oraz polityki domyślnej DENY, kiedy scenariusz tego wymaga.',
            'Sprawdzaj zarówno oczekiwane połączenia, jak i niepożądane skutki uboczne.',
            'Ocena oparta na wyniku symulacji akceptuje równoważne bezpieczne konfiguracje w granicach zestawu testów.'
        ],
        'references': ['RFC 791 — Internet Protocol', 'RFC 9293 — Transmission Control Protocol',
                       'RFC 768 — User Datagram Protocol', 'RFC 1035 — Domain Names, Implementation and Specification']
    },
}
