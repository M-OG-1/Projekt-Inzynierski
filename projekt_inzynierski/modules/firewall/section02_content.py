"""Rozbudowane lekcje S02: TCP/UDP/ICMP, usługi i ruch powrotny.

Treści dotyczą uproszczonego modelu edukacyjnego. Port docelowy
wskazuje typową usługę, ale sam nie identyfikuje protokołu aplikacji.
"""

SECTION_02_LESSONS = {
    's02-l01': {
        'id': 's02-l01', 'title': 'TCP, UDP i ICMP', 'estimated_minutes': 35,
        'introduction': (
            'Podczas konfigurowania zapory nie wystarczy wiedzieć, między jakimi adresami odbywa się ruch. '
            'Trzeba jeszcze zidentyfikować protokół i rozumieć, jakie cechy komunikacji ma on zapewniać. '
            'W tej lekcji porównasz TCP, UDP i ICMP, a następnie przełożysz to na parametry reguł.'
        ),
        'blocks': [
            {
                'heading': 'Gdzie znajdują się protokoły i porty?',
                'paragraphs': [
                    'Nagłówek IPv4 zawiera m.in. źródło, cel i pole Protocol, które wskazuje protokół warstwy wyższej. TCP (numer protokołu IP 6) i UDP (17) używają portów, ale ICMP (1) nie udostępnia numerów portów TCP/UDP. Dlatego w filtrze pakietów należy najpierw ustalić protokół, a dopiero później wybrać opcjonalny port.',
                    'Port źródłowy należy odróżniać od docelowego. Klient rozpoczynający połączenie zwykle wybiera tymczasowy port źródłowy, natomiast port docelowy identyfikuje usługę udostępnianą przez serwer. Przykładowo TCP/53124 → TCP/443 opisuje żądanie klienta WWW. Odpowiedź wraca z portu 443 na 53124. Sam port nie dowodzi, jaki protokół aplikacji naprawdę przesyła dane.'
                ],
                'example': {
                    'title': 'Czy to ten sam ruch?',
                    'steps': [
                        'Dwa pakiety mogą mieć te same adresy IPv4 i numer portu 53.',
                        'Pakiet UDP/53 i pakiet TCP/53 należą do dwóch odrębnych protokołów; reguła dla jednego nie obejmuje drugiego.',
                        'W zaporze z polityką DENY należy jawnie zezwolić na oba warianty, jeżeli wymaga tego scenariusz.',
                        'Pakiet ICMP Echo nie ma portu docelowego; wpisanie 53 lub 443 jako „port ICMP” jest błędem modelu.'
                    ]
                },
                'note': 'W tym symulatorze można filtrować TCP, UDP i ICMP, ale nie modeluje on portów źródłowych ani szczegółowych typów i kodów ICMP.'
            },
            {
                'heading': 'TCP — połączenie i niezawodność',
                'paragraphs': [
                    'TCP zapewnia uporządkowany strumień bajtów, retransmisję utraconych segmentów i mechanizmy kontroli przepływu. Ustanowienie typowego połączenia zaczyna się od wymiany SYN, SYN-ACK i ACK. Te właściwości dotyczą transportu; nie oznaczają automatycznie szyfrowania ani uwierzytelniania aplikacji.',
                    'Przykładowe zastosowania TCP to HTTPS/443, SSH/22 i DNS/TCP 53. Zapora bezstanowa nie pamięta, że wcześniej nastąpiło ustanowienie połączenia. W naszym laboratorium rozpatruje każdy testowy pakiet samodzielnie, według adresów, protokołu i portu docelowego.'
                ],
                'example': {
                    'title': 'Reguła HTTPS w praktyce',
                    'steps': [
                        'Dopuszczasz ruch 10.77.10.0/24 → 10.77.50.10/32, TCP/443.',
                        'Pakiet TCP/443 ze stacji pracownika do serwera pasuje do reguły.',
                        'Pakiet UDP/443 nie pasuje, mimo identycznego numeru portu.',
                        'Odpowiedź serwera w rzeczywistej sieci wymaga drogi powrotnej i odpowiednich reguł lub stanu połączenia.'
                    ]
                }
            },
            {
                'heading': 'UDP — datagramy bez ustanawiania połączenia',
                'paragraphs': [
                    'UDP wysyła pojedyncze datagramy bez mechanizmu ustanawiania połączenia, gwarantowanej retransmisji czy zachowania kolejności. Jest przydatny wtedy, gdy aplikacja sama obsługuje potrzebne mechanizmy lub gdy ważna jest niska narzutowość. Brak „połączenia UDP” w sensie TCP nie oznacza braku komunikacji dwukierunkowej.',
                    'Typowym zastosowaniem jest DNS/UDP 53 oraz NTP/UDP 123. Istnieją też nowoczesne protokoły wykorzystujące UDP, np. QUIC, więc nie należy utożsamiać całego ruchu WWW wyłącznie z TCP. W ćwiczeniach stosujemy wskazane przez scenariusz konkretne warianty usług.'
                ],
                'example': {
                    'title': 'Zapytanie DNS po UDP',
                    'steps': [
                        'Klient wysyła datagram do serwera DNS na port UDP/53.',
                        'Zapora sprawdza jego adresy IP, protokół UDP i port docelowy 53.',
                        'Pozwolenie na TCP/53 nie spełnia tego warunku.',
                        'Jeżeli DNS/UDP jest zablokowany, aplikacja może działać częściowo lub zawodzić zależnie od konfiguracji i rodzaju zapytań.'
                    ]
                }
            },
            {
                'heading': 'ICMP — informacje kontrolne i diagnostyka',
                'paragraphs': [
                    'ICMP przenosi komunikaty diagnostyczne i kontrolne, np. Echo Request/Echo Reply czy informacje o nieosiągalności. Nie jest usługą TCP/UDP i nie używa portów transportowych. Wyłączenie całego ICMP może utrudnić diagnostykę, a w pewnych sytuacjach również działanie mechanizmów sieciowych.',
                    'Symulator traktuje ICMP jako jedną kategorię, bez rozróżnienia typów komunikatów i kierunku odpowiedzi. Jest to świadome uproszczenie: poprawna konfiguracja produkcyjna musi uwzględniać znacznie więcej informacji niż sam wybór ICMP/ALLOW/DENY.'
                ],
                'note': 'Nie wyciągaj wniosku „serwer działa” tylko dlatego, że ping działa, ani „serwer nie działa” tylko dlatego, że ping jest blokowany.'
            },
        ],
        'summary': [
            'IPv4 wskazuje protokół wyższej warstwy; TCP i UDP mają porty, ICMP ich nie ma.',
            'Reguła TCP/53 nie obejmuje UDP/53 — w zaporze są to odrębne przepływy.',
            'TCP zapewnia niezawodny strumień; UDP jest datagramowy, a ICMP służy do kontroli i diagnostyki.',
            'Bezstanowy symulator nie śledzi sesji ani automatycznego ruchu odpowiedzi.'
        ],
        'references': ['RFC 9293 — Transmission Control Protocol', 'RFC 768 — User Datagram Protocol',
                       'RFC 792 — Internet Control Message Protocol', 'RFC 791 — Internet Protocol'],
    },
    's02-l02': {
        'id': 's02-l02', 'title': 'Usługi sieciowe', 'estimated_minutes': 35,
        'introduction': (
            'Numery portów są ważnym narzędziem w analizie ruchu, ale nie są stuprocentowym identyfikatorem aplikacji. '
            'Nauczysz się rozpoznawać typowe usługi, ich transport i konsekwencje zbyt szerokiej reguły zapory.'
        ),
        'blocks': [
            {
                'heading': 'Port domyślny a rzeczywista zawartość ruchu',
                'paragraphs': [
                    'Porty TCP/UDP mają zakres 0–65535. Numery 0–1023 są tradycyjnie związane z usługami systemowymi, lecz aplikacje mogą działać na innych portach, a na standardowym porcie może nasłuchiwać inny proces. Dlatego nazwa HTTPS w polityce bezpieczeństwa jest skrótem „ruch TCP do portu 443” w naszym uproszczonym modelu.',
                    'Przy projektowaniu reguł trzeba jednocześnie wskazać: źródłową podsieć, serwer docelowy, protokół i port docelowy. Zezwolenie wszystkim adresom na port 443 jest szersze od zezwolenia tylko pracownikom na TCP/443 do konkretnego serwera.'
                ],
                'example': {
                    'title': 'Typowe skojarzenia protokół → usługa',
                    'steps': [
                        'HTTP: tradycyjnie TCP/80; HTTPS: tradycyjnie TCP/443 (współcześnie także HTTP/3 nad QUIC/UDP).',
                        'SSH: tradycyjnie TCP/22, stosowane do zdalnego dostępu administracyjnego.',
                        'DNS: UDP/53 i TCP/53; oba warianty należy uwzględniać tam, gdzie jest to wymagane.',
                        'NTP: zwykle UDP/123; ICMP Echo nie używa numeru portu.'
                    ]
                },
                'note': 'Port 443 nie dowodzi automatycznie poprawnego certyfikatu TLS ani bezpiecznej konfiguracji serwera.'
            },
            {
                'heading': 'DNS przez UDP i TCP',
                'paragraphs': [
                    'DNS pozwala m.in. zamieniać nazwy domen na adresy IP. W typowej pracy klient resolvera używa UDP/53, jednak DNS może również korzystać z TCP/53. Nie można zatem projektować filtrowania na podstawie hasła „DNS to zawsze UDP”.',
                    'Jeżeli administrator dopuszcza tylko TCP/53, część zapytań DNS po UDP zostanie zablokowana. W laboratorium odtworzymy taki problem i poprawimy go przez dodanie wąskiej reguły. Dopuszczenie DNS/UDP wszystkim klientom do wszystkich adresów nie jest równoważne bezpiecznej naprawie.'
                ],
                'example': {
                    'title': 'Dwie reguły dla jednego serwera DNS',
                    'steps': [
                        'Źródło: podsieć pracowników 10.77.10.0/24; cel: serwer DNS 10.77.50.53/32.',
                        'Reguła A: ALLOW UDP/53 do tego serwera.',
                        'Reguła B: ALLOW TCP/53 do tego samego serwera.',
                        'Sprawdź osobno DNS/UDP, DNS/TCP, SSH/TCP22 i DNS od gościa spoza podsieci pracowników.'
                    ]
                }
            },
            {
                'heading': 'Zasada minimalnych uprawnień przy usługach',
                'paragraphs': [
                    'Dobry opis dostępu ma cztery składniki: kto, do czego, jakim protokołem i na którym porcie. Zamiast „pracownicy mają dostęp do serwerów” użyj „10.77.10.0/24 może używać TCP/443 do 10.77.50.10/32”. Taki zapis łatwiej przełożyć na regułę oraz testy pozytywne i negatywne.',
                    'W polityce domyślnej DENY każdy nowy wyjątek ALLOW powinien wynikać z konkretnej potrzeby. Łatwy skrót w rodzaju 0.0.0.0/0 → 10.77.50.53/32 UDP/53 dopuszcza ruch również od nieuprawnionych nadawców. Audyt bezpieczeństwa powinien to wykryć, nawet gdy zwykły pracownik może już rozwiązywać nazwy.'
                ],
                'example': {
                    'title': 'Jak przetestować wąski dostęp?',
                    'steps': [
                        'Pozytywnie: pracownik → wskazany serwer WWW, TCP/443.',
                        'Negatywnie: gość → wskazany serwer WWW, TCP/443.',
                        'Negatywnie: pracownik → inny serwer, TCP/443.',
                        'Negatywnie: pracownik → wskazany serwer, TCP/22.'
                    ]
                }
            },
            {
                'heading': 'Ograniczenia klasyfikacji usług po porcie',
                'paragraphs': [
                    'Filtrowanie oparte wyłącznie na numerach portów nie pozwala stwierdzić, czy przesyłana treść odpowiada zadeklarowanej usłudze. Do takich wniosków potrzebne są inne techniki, np. analiza protokołu aplikacyjnego, inspekcja ruchu czy telemetria punktów końcowych.',
                    'W obecnym module ograniczamy się do pól widocznych w modelu pakietu. To wystarcza do nauki podstaw konfiguracji i diagnostyki błędów portów, ale nie do pełnej kontroli aplikacji w rzeczywistej infrastrukturze.'
                ]
            },
        ],
        'summary': [
            'Rozpoznawaj typowy port i transport, ale nie traktuj ich jako dowodu tożsamości aplikacji.',
            'DNS może korzystać zarówno z UDP/53, jak i TCP/53.',
            'Minimalna reguła definiuje również źródło i cel, nie tylko numer portu.',
            'Po dodaniu wyjątku sprawdzaj, czy nie otworzył on dostępu dla gości i do innych usług.'
        ],
        'references': ['IANA — Service Name and Transport Protocol Port Number Registry',
                       'RFC 1035 — Domain Names: Implementation and Specification',
                       'RFC 7766 — DNS Transport over TCP', 'RFC 9114 — HTTP/3'],
    },
    's02-l03': {
        'id': 's02-l03', 'title': 'Przepływ żądania i odpowiedzi', 'estimated_minutes': 40,
        'introduction': (
            'Poprawne otwarcie portu usługi nie gwarantuje działania całej aplikacji. '
            'Zrozumiesz, jak zmieniają się adresy i porty między żądaniem i odpowiedzią, '
            'dlaczego zapora bezstanowa wymaga szczególnej uwagi i jak prowadzić diagnozę krok po kroku.'
        ),
        'blocks': [
            {
                'heading': 'Pięć elementów opisujących przepływ',
                'paragraphs': [
                    'Przepływ TCP/UDP często opisuje się pięcioma polami: IP źródła, port źródłowy, IP celu, port docelowy i protokół. Po wysłaniu żądania kierunek odpowiedzi się odwraca. Na przykład klient 10.77.10.11:53001 łączy się z serwerem 10.77.50.10:443 przez TCP; w odpowiedzi serwer używa 10.77.50.10:443 → 10.77.10.11:53001.',
                    'Nasz uproszczony silnik filtrowania sprawdza adres źródłowy, docelowy, protokół i port docelowy. Nie analizuje portu źródłowego i nie utrzymuje tablicy sesji. Z tego powodu wynik pojedynczej próby oznacza wyłącznie decyzję dla wskazanego pakietu w tym modelu, a nie pełny sukces komunikacji aplikacyjnej.'
                ],
                'example': {
                    'title': 'Wymiana HTTPS krok po kroku',
                    'steps': [
                        'Klient wybiera port źródłowy, np. 53001, i docelowy serwera TCP/443.',
                        'Pakiet wychodzący może zostać dopuszczony przez regułę dla pracowników.',
                        'W rzeczywistej sieci serwer wysyła odpowiedź w kierunku odwrotnym.',
                        'Zapora stanowa może dopasować odpowiedź do istniejącej sesji; bezstanowa wymaga niezależnej analizy ruchu powrotnego.'
                    ]
                },
                'note': 'Nie wyciągaj wniosku, że ruch „wróci automatycznie” tylko na podstawie jednego ALLOW w uproszczonym modelu.'
            },
            {
                'heading': 'Stanowa i bezstanowa kontrola ruchu',
                'paragraphs': [
                    'Zapora stanowa może zapamiętywać kontekst połączenia i dopuszczać pakiety odpowiedzi odpowiadające istniejącej sesji. Zapora bezstanowa analizuje pojedyncze pakiety według reguł, bez odwołania do historii komunikacji. Różnica ma znaczenie zwłaszcza w regułach ruchu powrotnego.',
                    'W sekcji 04 nasz symulator pokazuje wynik first-match dla jednego pakietu. W diagnostyce uczymy się odróżniać tę decyzję od możliwości ukończenia całej transakcji DNS lub HTTPS. W rzeczywistej sieci potrzebne byłyby dodatkowo poprawne trasy, usługa serwera, stan hosta i ewentualne pośrednie zabezpieczenia.'
                ],
                'example': {
                    'title': 'Czego nie dowodzi zielony wynik ALLOW?',
                    'steps': [
                        'Pakiet pracownika do 10.77.50.10 po TCP/443 otrzymuje ALLOW.',
                        'Nie oznacza to, że serwer WWW działa albo poprawnie zakończył uzgadnianie TLS.',
                        'Nie oznacza to również, że odpowiedź serwera nie zostanie zablokowana po drodze.',
                        'W dokumentacji wyniku zawsze zaznacz, że sprawdzamy tylko zachowanie uproszczonej zapory.'
                    ]
                }
            },
            {
                'heading': 'Metodyczna diagnoza problemu z DNS',
                'paragraphs': [
                    'Typowy objaw: aplikacja WWW bywa dostępna po adresie IP, ale rozwiązywanie nazwy nie działa. Zamiast dodawać szeroką regułę ALLOW, przeanalizuj oddzielnie ruch klienta do serwera WWW oraz ruch DNS UDP/53 i TCP/53 do resolvera. Podobieństwo portów nie oznacza zgodności protokołów.',
                    'W ćwiczeniu zaawansowanym zobaczysz początkową konfigurację z dwoma wyjątkami: HTTPS/TCP443 oraz DNS/TCP53. Ocenisz trzy pakiety i zidentyfikujesz brak DNS/UDP. Następnie zaprojektujesz jedną dodatkową regułę. Ocenianie sprawdzi zarówno przywrócenie wymaganego ruchu, jak i to, czy nie otworzyłeś dostępu gościom lub do obcych serwerów.'
                ],
                'example': {
                    'title': 'Lista kontrolna diagnostyka',
                    'steps': [
                        'Zidentyfikuj źródłową podsieć, serwer i wymagany port usługi.',
                        'Odczytaj aktualne reguły i politykę domyślną; zastosuj zasadę pierwszego dopasowania.',
                        'Zapisz, które przepływy działają, a które są blokowane.',
                        'Dodaj najmniejszy uzasadniony wyjątek, nie zmieniając pozostałych reguł.',
                        'Sprawdź ponownie ruch wymagany oraz negatywne przypadki spoza uprawnionej podsieci.'
                    ]
                }
            },
            {
                'heading': 'Dokumentowanie wyniku i ograniczeń modelu',
                'paragraphs': [
                    'Dobrze przygotowany raport powinien zawierać opis zgłoszenia, warunki początkowe, zidentyfikowaną przyczynę, proponowaną regułę i wyniki testów pozytywnych oraz negatywnych. Warto podawać przykładowy pakiet i wskazywać, która reguła lub polityka domyślna decyduje o wyniku.',
                    'Dla projektu inżynierskiego ważne jest rozgraniczenie modelu edukacyjnego od rzeczywistych urządzeń. Bez NAT, routingu, analizy portu źródłowego i stanu sesji nasz silnik nie stanowi pełnej emulacji komunikacji. Celowo uczy natomiast poprawnego doboru protokołu, portu i zakresu reguły.'
                ]
            }
        ],
        'summary': [
            'Kierunek odpowiedzi odwraca role źródła i celu oraz portów.',
            'ALLOW dla żądania nie gwarantuje działania aplikacji ani ruchu powrotnego.',
            'Zapora bezstanowa ocenia pakiety niezależnie, stanowa może uwzględniać kontekst sesji.',
            'Diagnozę DNS prowadź oddzielnie dla TCP/53 i UDP/53 oraz sprawdzaj skutki uboczne nowej reguły.'
        ],
        'references': ['RFC 9293 — Transmission Control Protocol', 'RFC 768 — User Datagram Protocol',
                       'RFC 7766 — DNS Transport over TCP', 'RFC 1035 — Domain Names: Implementation and Specification'],
    }
}
