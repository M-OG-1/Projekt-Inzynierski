"""Trzy pełne lekcje o zasadach pracy firewalla, bezstanowym modelu i stanie połączeń.

Przykłady odnoszą się do uproszczonego symulatora IPv4 w tej aplikacji.
"""

SECTION_03_LESSONS = {
    's03-l01': {
        'id': 's03-l01', 'title': 'Co robi firewall?', 'estimated_minutes': 35,
        'introduction': (
            'Zapora sieciowa kontroluje przepływ ruchu między hostami lub strefami. '
            'Nie naprawia aplikacji i nie zastępuje poprawnego routingu; podejmuje decyzję '
            'na podstawie dostępnych danych oraz swojej konfiguracji. Na tej lekcji nauczysz '
            'się czytać prostą politykę i prześledzisz decyzję krok po kroku.'
        ),
        'blocks': [
            {
                'heading': 'Gdzie działa zapora i co może sprawdzać?',
                'paragraphs': [
                    'Zapora może działać na stacji roboczej, serwerze, routerze lub dedykowanym urządzeniu brzegowym. Z punktu widzenia reguły najważniejsze jest to, jaki ruch przechodzi przez dany punkt kontroli: od którego nadawcy, do którego celu i z wykorzystaniem jakiej usługi.',
                    'W uproszczonym symulatorze tej platformy reguła zawiera sieć źródłową IPv4, sieć docelową IPv4, protokół TCP/UDP/ICMP (lub ANY), opcjonalny port docelowy dla TCP/UDP i akcję ALLOW albo DENY. Symulator nie przechwytuje rzeczywistych pakietów, nie obsługuje NAT, tras, portu źródłowego ani stanu połączenia.',
                    'Dwa pakiety skierowane do tego samego serwera nie muszą otrzymać identycznej decyzji. Przykładowo dostęp HTTPS po TCP/443 może być dozwolony, ale zarządzanie SSH po TCP/22 może pozostać zablokowane. Ograniczenie tylko portu jest jednak niewystarczające, jeśli źródło lub cel reguły są zbyt szerokie.'
                ],
                'example': {
                    'title': 'Poznaj pola pojedynczej reguły',
                    'steps': [
                        'Źródło: 10.31.10.0/24 — zakres adresów pracowników.',
                        'Cel: 10.31.50.10/32 — tylko wskazany serwer WWW.',
                        'Protokół i port: TCP/443 — typowy ruch HTTPS.',
                        'Akcja: ALLOW — pakiet pasujący do wszystkich pól zostaje dopuszczony przez model.'
                    ]
                },
                'note': 'Port 443 wskazuje typowe przeznaczenie usługi, ale nie dowodzi, jaką aplikację uruchomiono na danym porcie.'
            },
            {
                'heading': 'Co to znaczy: reguła pasuje do pakietu?',
                'paragraphs': [
                    'Reguła pasuje, gdy jednocześnie spełnione są wszystkie jej warunki. Adres źródłowy musi należeć do wskazanej sieci źródłowej; adres docelowy do sieci docelowej; protokół musi się zgadzać; a dla TCP/UDP także port docelowy, jeśli reguła go ogranicza.',
                    'CIDR jest równie ważny jak numer portu. Zapis /32 odnosi się do jednego hosta, /24 do bloku 256 adresów IPv4, zaś 0.0.0.0/0 do dowolnego adresu IPv4. Ten ostatni zakres użyty w regule ALLOW może otworzyć usługę również gościom lub nieznanym nadawcom.',
                    'Akcja DENY oznacza blokadę modelowego pakietu. To, czy rzeczywisty host zobaczy odrzucenie połączenia lub przekroczenie czasu oczekiwania, zależy także od implementacji zapory i konfiguracji sieci. Nasz symulator pokazuje wynik logiczny bez generowania ruchu.'
                ],
                'example': {
                    'title': 'Dopasowanie do usługi HTTPS',
                    'steps': [
                        'Reguła: ALLOW z 10.31.10.0/24 do 10.31.50.10/32 na TCP/443.',
                        'Pakiet 10.31.10.25 → 10.31.50.10 TCP/443 spełnia wszystkie warunki.',
                        'Pakiet 10.31.30.25 → ten sam serwer i port nie pasuje: źródło jest poza 10.31.10.0/24.',
                        'Pakiet pracownika na TCP/22 nie pasuje, choć adresy są takie same.'
                    ]
                }
            },
            {
                'heading': 'Kolejność sprawdzania i pierwszy pasujący wpis',
                'paragraphs': [
                    'W modelu stosowanym w ćwiczeniach zapora czyta reguły od góry do dołu. Po znalezieniu pierwszej pasującej reguły natychmiast stosuje jej akcję i nie sprawdza następnych. Ten sposób działania nazywa się first match.',
                    'Reguła szczegółowa może stać się nieskuteczna, gdy ponad nią znajdzie się reguła ogólna obejmująca ten sam ruch. Przykładowo szerokie DENY dla całej sieci pracowników ustawione wyżej niż wyjątek HTTPS uniemożliwi wykorzystanie wyjątku. Odwrócenie kolejności zmienia wynik.',
                    'Nie wszystkie rzeczywiste platformy sieciowe stosują identyczny model, dlatego konfigurację produkcyjną zawsze należy odnosić do dokumentacji danego rozwiązania. W naszej aplikacji kolejność i pierwsze dopasowanie są świadomą, stałą zasadą.'
                ],
                'example': {
                    'title': 'Dlaczego znaczenie ma kolejność?',
                    'steps': [
                        'Reguła 1: DENY 10.31.0.0/16 → 10.31.50.10/32, TCP z dowolnym portem.',
                        'Reguła 2: ALLOW 10.31.10.0/24 → 10.31.50.10/32, TCP/443.',
                        'Pracownik próbujący HTTPS pasuje już do pierwszej reguły i otrzyma DENY.',
                        'Jeśli szczegółowy wyjątek ALLOW przeniesiemy nad DENY, ten sam pakiet otrzyma ALLOW.'
                    ]
                },
                'note': 'Reguła znajdująca się niżej może być poprawna składniowo, a mimo to nie mieć żadnego wpływu na wynik.'
            },
            {
                'heading': 'Od decyzji logicznej do rzeczywistego połączenia',
                'paragraphs': [
                    'ALLOW w symulatorze oznacza wyłącznie, że modelowa polityka nie blokuje danego pakietu. Rzeczywista aplikacja wymaga jeszcze działającego DNS, poprawnej trasy, dostępnej usługi, odpowiedzi serwera i poprawnego stanu połączenia.',
                    'Dobre diagnozowanie zaczyna się od rozdzielenia warstw: sprawdź adresy i trasę, następnie port i protokół, potem reguły zapory, a na końcu stan samej aplikacji. Błąd w jednym obszarze nie powinien być maskowany niepotrzebnym otwieraniem wszystkich portów.'
                ]
            }
        ],
        'summary': [
            'Zapora dopuszcza lub blokuje ruch na podstawie warunków reguł i polityki.',
            'Warunki źródła, celu, protokołu i portu muszą zgadzać się jednocześnie.',
            'W tym symulatorze decyduje pierwsza pasująca reguła.',
            'ALLOW to decyzja filtra, a nie gwarancja działania całej aplikacji.'
        ],
        'references': ['RFC 791 — Internet Protocol', 'RFC 9293 — Transmission Control Protocol',
                       'RFC 768 — User Datagram Protocol', 'NIST SP 800-41 Rev. 1 — Guidelines on Firewalls and Firewall Policy'],
    },
    's03-l02': {
        'id': 's03-l02', 'title': 'Polityka domyślna', 'estimated_minutes': 35,
        'introduction': (
            'Nawet dobrze opracowany zestaw reguł nie wylicza każdego możliwego pakietu. '
            'Co zrobić, jeśli żaden wpis nie pasuje? Odpowiada za to polityka domyślna. '
            'Na tej lekcji poznasz strategie default deny i default allow, listy wyjątków '
            'oraz zasadę najmniejszych uprawnień.'
        ),
        'blocks': [
            {
                'heading': 'Co robi reguła domyślna?',
                'paragraphs': [
                    'Zapora sprawdza reguły po kolei. Jeśli żaden warunek nie pasuje, musi podjąć decyzję końcową. Polityka domyślna DENY oznacza blokadę takiego pakietu, a ALLOW oznacza jego dopuszczenie. Nie jest to dodatkowa dowolnie przesuwana reguła: w symulatorze stosujemy ją dopiero po przeszukaniu całej listy.',
                    'Dla polityki default deny definiuje się jawnie wymagane wyjątki ALLOW. Dla default allow konieczne jest wskazanie połączeń blokowanych przez DENY. W wielu środowiskach korzystniejszych pod względem minimalizacji powierzchni ataku jest ograniczanie dostępu według jawnej potrzeby, jednak polityka zależy od roli urządzenia i środowiska.',
                    'Zablokowanie nieznanego ruchu może spowodować niedostępność nowej usługi, dopóki administrator nie wprowadzi wyjątku. To świadomy koszt bezpieczeństwa, którym zarządza się poprzez dokumentację wymagań i testy.'
                ],
                'example': {
                    'title': 'Jedna reguła i polityka DENY',
                    'steps': [
                        'Polityka domyślna: DENY.',
                        'Reguła: ALLOW 10.31.10.0/24 → 10.31.50.10/32, TCP/443.',
                        'Pracownicy otrzymują modelowy dostęp do wybranej usługi WWW.',
                        'Goście, inne serwery i inne porty pozostają objęte DENY bez osobnego wypisywania każdego z nich.'
                    ]
                }
            },
            {
                'heading': 'Allowlist, denylist i zakres wyjątków',
                'paragraphs': [
                    'Allowlist to podejście, w którym uprawnione działania są jawnie wymieniane, a pozostałe blokowane. Denylist wylicza to, czego zabroniono, pozostawiając inne działania dozwolone. Nie są to dokładnie nazwy pojedynczych akcji, lecz sposoby organizowania polityki dostępu.',
                    'Pamiętaj o czterech wymiarach wyjątku: kto inicjuje ruch, do którego zasobu, po jakim protokole i na którym porcie. Zastąpienie precyzyjnego źródła 10.31.10.0/24 przez 0.0.0.0/0 nie jest jedynie uproszczeniem zapisu: dopuszcza wszystkich możliwych nadawców IPv4 pasujących do pozostałych pól.',
                    'Analogicznie /24 zamiast /32 po stronie celu może udostępnić usługę na wielu hostach. Reguła ANY może dopasować także protokoły, których nie planowano. W ćwiczeniach oceniane są zarówno wymagane połączenia, jak i nieplanowany dostęp.'
                ],
                'example': {
                    'title': 'Porównaj zasięg dwóch wyjątków',
                    'steps': [
                        'Wąski: 10.31.10.0/24 → 10.31.50.10/32, TCP/443, ALLOW.',
                        'Szeroki: 0.0.0.0/0 → 10.31.50.0/24, TCP z dowolnym portem, ALLOW.',
                        'Pierwszy obejmuje określoną usługę i źródło; drugi może dopuścić użytkowników obcych stref, inne serwery i porty.',
                        'W testach negatywnych sprawdzamy, czy goście nadal nie mogą korzystać z wewnętrznych zasobów.'
                    ]
                }
            },
            {
                'heading': 'Zasada najmniejszych uprawnień',
                'paragraphs': [
                    'Zasada najmniejszych uprawnień (least privilege) mówi, że podmiot powinien otrzymać tylko uprawnienia potrzebne do wykonania zadania. Stosuje się ją również do ruchu sieciowego: każdy dostęp wynika z konkretnej potrzeby biznesowej, a nie z wygody konfiguracji.',
                    'W praktyce należy najpierw przygotować listę potrzebnych przepływów, następnie przetłumaczyć ją na reguły i na końcu sprawdzić, czy żaden dodatkowy ruch nie został przypadkowo dopuszczony. Sam pozytywny test „strona się otwiera” nie potwierdza jeszcze bezpieczeństwa.',
                    'Nie każda sieć potrzebuje tych samych uprawnień. Użytkownik może potrzebować HTTPS do serwera WWW, ale nie powinien uzyskiwać dostępu do SSH na serwerze zarządzania. Dostęp administracyjny warto odróżniać od zwykłego korzystania z aplikacji.'
                ],
                'example': {
                    'title': 'Zestaw testów po dodaniu wyjątku HTTPS',
                    'steps': [
                        'Test pozytywny: pracownik → docelowy WWW, TCP/443: powinno być ALLOW.',
                        'Test negatywny: gość → ten sam WWW, TCP/443: powinno być DENY.',
                        'Test negatywny: pracownik → ten sam WWW, TCP/22: powinno być DENY.',
                        'Test negatywny: pracownik → inny serwer, TCP/443: powinno być DENY.'
                    ]
                }
            },
            {
                'heading': 'Konsekwencje zmiany polityki domyślnej',
                'paragraphs': [
                    'Zmiana DENY na ALLOW wpływa na wszystkie pakiety, które nie pasują do żadnej reguły. Może otworzyć znacznie więcej usług niż jedna jawna zmiana w liście wyjątków. Z tego powodu w naszych zadaniach polityka symulatora jest z góry ustalona przez scenariusz.',
                    'Na poziomie projektowania polityki warto dokumentować uzasadnienie każdego wyjątku oraz sprawdzać go po zmianach. To przygotowuje do kolejnych sekcji, w których zajmiemy się bardziej złożoną kolejnością reguł i segmentacją sieci.'
                ],
                'note': 'Nie należy utożsamiać zapory z ochroną przed wszystkimi zagrożeniami: poprawna polityka nie zastępuje aktualizacji, bezpiecznej konfiguracji usług ani kontroli uprawnień w aplikacji.'
            }
        ],
        'summary': [
            'Polityka domyślna jest używana tylko wtedy, gdy żadna reguła nie pasuje.',
            'Default deny wymaga jawnego dopuszczania potrzebnego ruchu.',
            'Zasada najmniejszych uprawnień ogranicza źródło, cel, protokół i port.',
            'Pozytywny test połączenia nie wystarcza: potrzebne są również testy negatywne.'
        ],
        'references': ['NIST SP 800-41 Rev. 1 — Guidelines on Firewalls and Firewall Policy',
                       'NIST SP 800-53 Rev. 5 — AC-6 Least Privilege', 'RFC 4632 — CIDR'],
    },
    's03-l03': {
        'id': 's03-l03', 'title': 'Stanowe i bezstanowe filtrowanie', 'estimated_minutes': 40,
        'introduction': (
            'Pakiet żądania i pakiet odpowiedzi nie mają identycznego kierunku. Zapora '
            'bezstanowa rozpatruje każdy pakiet niezależnie, a zapora stanowa może '
            'korzystać z informacji o istniejącym połączeniu. Ta lekcja wyjaśni '
            'różnicę oraz ograniczenia naszego symulatora.'
        ),
        'blocks': [
            {
                'heading': 'Bezstanowe filtrowanie: każdy pakiet osobno',
                'paragraphs': [
                    'Zapora bezstanowa (stateless packet filter) ocenia pojedynczy pakiet na podstawie pól i kolejności reguł. Nie przechowuje informacji, że dany klient wcześniej nawiązał połączenie. Dwa pakiety należące do tej samej sesji mogą zatem zostać ocenione osobno.',
                    'Przykładowo reguła dopuszczająca pakiety z sieci pracowników do serwera WWW na TCP/443 dotyczy kierunku żądania. Pakiet odpowiedzi serwera ma zamienione adresy źródłowy i docelowy. W typowej komunikacji TCP jego port docelowy jest portem efemerycznym klienta, a nie portem 443 serwera.',
                    'W naszym symulatorze nie ma portu źródłowego, flag TCP ani automatycznego tworzenia reguł powrotnych. Oznacza to, że symulujemy wyłącznie decyzję nad podanym pakietem; nie można na tej podstawie wywnioskować, że całe połączenie działa dwukierunkowo.'
                ],
                'example': {
                    'title': 'Jeden ruch, dwa kierunki',
                    'steps': [
                        'Żądanie: 10.31.10.25:53000 → 10.31.50.10:443, TCP.',
                        'Odpowiedź: 10.31.50.10:443 → 10.31.10.25:53000, TCP.',
                        'W naszym modelu reguła dla ruchu do portu 443 nie dopasuje automatycznie odpowiedzi do portu 53000.',
                        'W pełnej konfiguracji bezstanowej trzeba świadomie uwzględnić zasady filtrowania ruchu powrotnego.'
                    ]
                },
                'note': 'Port 53000 jest jedynie przykładem portu klienta; system operacyjny może wybrać inny port efemeryczny.'
            },
            {
                'heading': 'Zapora stanowa i tabela połączeń',
                'paragraphs': [
                    'Zapora stanowa (stateful firewall) potrafi rejestrować informacje o obserwowanych przepływach i uwzględniać je w decyzjach. W przypadku TCP może kojarzyć pakiety odpowiedzi z istniejącym połączeniem, a dla UDP stosować czasowe wpisy śledzenia przepływu. Szczegóły zależą od konkretnej implementacji.',
                    'W uproszczeniu polityka stanowa pozwala dopuszczać inicjację połączeń tylko z wybranych stref i kontrolować ich odpowiedzi bez osobnego wypisywania szerokich otwarć do wszystkich portów klientów. Nie oznacza to jednak, że każdy pakiet odpowiedzi jest zawsze bezpieczny — liczy się poprawne śledzenie stanu.',
                    'Tabela stanów nie zastępuje reguł inicjujących. Jeśli pracownik nie ma prawa łączyć się z serwerem administracyjnym na SSH, zapora stanowa nie powinna dopuścić takiego nowego połączenia tylko dlatego, że obsługuje połączenia ustanowione.'
                ],
                'example': {
                    'title': 'Sesja HTTPS przechodząca przez zaporę stanową',
                    'steps': [
                        'Administrator zezwala na inicjację TCP/443 z podsieci pracowników do WWW.',
                        'Klient wysyła żądanie utworzenia połączenia; zapora może utworzyć wpis stanu.',
                        'Powracające pakiety zgodne z tym przepływem mogą zostać zakwalifikowane jako odpowiedzi.',
                        'Nowa próba SSH z sieci gości nie jest częścią tej sesji i podlega odrębnej kontroli.'
                    ]
                }
            },
            {
                'heading': 'Stanowe filtrowanie nie oznacza inspekcji treści',
                'paragraphs': [
                    'Stan połączenia i rozpoznawanie protokołu aplikacji to dwie różne funkcje. Zapora stanowa może znać kierunek i kontekst przepływu, ale samo to nie gwarantuje rozpoznania HTTP, DNS ani złośliwej zawartości transmisji.',
                    'Niektóre nowoczesne urządzenia mają dodatkowe funkcje kontroli aplikacji, filtrowania URL, inspekcji TLS czy zapobiegania włamaniom. Nie można jednak zakładać, że każda zapora oferuje takie możliwości. W tym projekcie nie realizujemy ich w symulatorze.',
                    'Dlatego zadania rozróżniają trzy pojęcia: „port typowo wykorzystywany przez usługę”, „reguła dopuszczająca pakiet” i „aplikacja, której komunikacja rzeczywiście się powiodła”. Te pojęcia nie są równoważne.'
                ]
            },
            {
                'heading': 'Jak diagnozować problemy z ruchem powrotnym?',
                'paragraphs': [
                    'Najpierw ustal, który host inicjuje połączenie i jaki jest kierunek odpowiedzi. Następnie sprawdź protokół, port usługi oraz zakres adresów. W modelu bezstanowym rozpatrz osobno pakiet w obu kierunkach; w rzeczywistym systemie stanowym sprawdź również wpisy conntrack, polityki dla połączeń nowych i ustanowionych oraz logi.',
                    'Jeżeli połączenie nie działa, nie rozpoczynaj od dodania reguły ALLOW dla wszystkich źródeł i portów. Taka zmiana może maskować błąd, jednocześnie zwiększając powierzchnię ataku. Lepiej przygotować test pozytywny oraz kilka testów negatywnych i dopiero wtedy zmodyfikować wąski wyjątek.',
                    'W kolejnej sekcji wykorzystasz już praktyczny edytor reguł i audyt zachowania całej bezstanowej polityki. Pamiętaj, że raport audytu dotyczy zadeklarowanego modelu IPv4, a nie produkcyjnego bezpieczeństwa urządzeń.'
                ],
                'example': {
                    'title': 'Plan diagnostyczny dla niedziałającej strony',
                    'steps': [
                        'Sprawdź, czy klient kieruje TCP/443 do właściwego adresu serwera.',
                        'Sprawdź decyzję dla pakietu inicjującego i powód dopasowania reguły.',
                        'Ustal, czy zastosowany mechanizm zapory śledzi stan połączenia.',
                        'Zweryfikuj ruch powrotny oraz to, czy dodatkowe wyjątki nie otwierają SSH lub dostępu gości.'
                    ]
                }
            }
        ],
        'summary': [
            'Zapora bezstanowa ocenia pakiety niezależnie, bez historii połączenia.',
            'Zapora stanowa może wiązać odpowiedzi z istniejącym przepływem.',
            'W odpowiedzi TCP adresy zmieniają role, a port docelowy może być efemeryczny.',
            'Nasz symulator nie śledzi stanów i nie modeluje pełnego ruchu powrotnego.'
        ],
        'references': ['NIST SP 800-41 Rev. 1 — Guidelines on Firewalls and Firewall Policy',
                       'RFC 9293 — Transmission Control Protocol',
                       'RFC 768 — User Datagram Protocol',
                       'Netfilter conntrack — dokumentacja śledzenia połączeń (Linux)'],
    },
}
