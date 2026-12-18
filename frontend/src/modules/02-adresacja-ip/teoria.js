export const ipTheory = {
    'adresacja-ipv4': {
        intro:'Po przeprowadzce do nowego biura laptop nadal widzi drukarkę, ale nie może połączyć się z serwerem. Oba adresy zaczynają się od 192.168.10, więc na pierwszy rzut oka urządzenia wydają się sąsiadami. Dopiero maska pokazuje, ile początkowych bitów należy porównać. Od tej decyzji zależy, czy komputer spróbuje dostarczyć dane bezpośrednio, czy przekaże je bramie.',
        context:['Skąd komputer wie, że potrzebuje bramy?', 'Komputer 192.168.10.150/26 ma bezpośrednią trasę do 192.168.10.128/26. Drukarka z adresem 192.168.10.160 mieści się w tym bloku. Serwer 192.168.10.70 należy do innego bloku, choć trzy pierwsze oktety są identyczne.',
            'Jeżeli w tablicy nie ma bardziej szczegółowej trasy, pakiet do serwera trafi do bramy domyślnej. Na pierwszym łączu adres MAC będzie należał do bramy, a docelowy adres IP pozostanie adresem serwera. To dwa różne poziomy tej samej decyzji.'],
        caseTitle:'Nowe stanowisko w biurze',
        caseLead:'W projekcie sieci zapisano 192.168.10.128/26. Brama ma adres 192.168.10.129, a drukarka 192.168.10.160. Porównaj trzy zgłoszenia dotyczące tego samego stanowiska.',
        cases:[
            ['Zła maska','Laptop ma adres 192.168.10.150/24 i nie dociera do serwera 192.168.10.70.','Przy /24 laptop uznaje serwer za lokalny. Próbuje ustalić jego adres MAC zamiast przekazać pakiet bramie. Porównaj maskę hosta z projektem oraz opcjami DHCP dla tej sieci.'],
            ['Błędna brama','Laptop ma poprawny prefiks /26. Drukuje lokalnie, ale jako bramę ma wpisane 192.168.10.1.','Adres .1 leży poza zakresem .128–.191. W typowej konfiguracji brama musi być osiągalna na lokalnym łączu. Tutaj właściwy adres interfejsu routera to .129.'],
            ['Adres lokalny','Po ponownym podłączeniu laptop otrzymuje 169.254.8.12 i nie ma bramy domyślnej.','To adres lokalnego łącza. Sprawdź dostępność DHCP oraz przypisanie portu do VLAN-u. Taki adres nie dowodzi awarii samego serwera DHCP, bo problem może występować między klientem a serwerem.']
        ],
        summary:['Prefiks wskazuje liczbę bitów sieci. Zwiększenie go o jeden zmniejsza blok o połowę.','W zwykłej podsieci pierwszy adres identyfikuje sieć, a ostatni służy do rozgłaszania.'],
        parts: [
            ['Jak odczytać adres IPv4?', 'Adres ma 32 bity podzielone na cztery oktety. Wartości pozycji w oktecie od lewej wynoszą 128, 64, 32, 16, 8, 4, 2 i 1. Liczba 150 to 128 + 16 + 4 + 2, czyli 10010110. Każdy oktet ma wartość od 0 do 255.'],
            ['Klasy historyczne i CIDR', 'Dawne klasy A, B i C miały domyślne maski /8, /16 i /24. We współczesnym zapisie CIDR o granicy sieci decyduje podany prefiks. Adres zaczynający się od 192 może więc należeć do podsieci /26. Maska składa się z kolejnych jedynek od lewej i zer na pozostałych pozycjach.'],
            ['Jak wyznaczyć granice?', 'Operacja bitowa AND adresu i maski pozostawia część sieciową, a bity hosta zeruje. Po ustawieniu wszystkich bitów hosta na jeden otrzymujesz broadcast. Dla h bitów hosta blok liczy 2ʰ adresów. W zwykłej podsieci po odjęciu obu granic pozostaje 2ʰ − 2 adresów hostów.', 'Wyjątkiem jest /31 na łączu punkt–punkt, gdzie oba adresy mogą oznaczać końce łącza. Prefiks /32 wskazuje jeden adres.'],
            ['Adresy o szczególnym przeznaczeniu', 'Prywatne pule RFC 1918 to 10.0.0.0/8, 172.16.0.0/12 i 192.168.0.0/16. W drugiej puli drugi oktet wynosi od 16 do 31. Pętla zwrotna 127.0.0.0/8 kieruje ruch do własnego hosta. Adres 169.254.0.0/16 ma zasięg lokalnego łącza i może pojawić się przy braku konfiguracji z DHCP.']
        ],
        example: ['Czy 192.168.10.191 można przypisać komputerowi?',
            'Przy /24 blok sięga od 192.168.10.0 do 192.168.10.255. Adres .191 leży wewnątrz tego zakresu i może należeć do hosta.',
            'Przy /26 ostatni oktet dzielimy na bloki po 64. Adres .191 to ostatnia pozycja w bloku .128–.191, więc jest adresem rozgłoszeniowym.',
            'W zapisie binarnym 191 to 10111111. Przy /26 dwa pierwsze bity tego oktetu należą do sieci. Wszystkie sześć bitów hosta ma wartość 1, co wyjaśnia zmianę roli adresu.'],
        takeaway: 'Sama końcówka .0 lub .255 nie wystarcza do rozpoznania adresu sieci ani broadcastu. Sprawdź wszystkie bity hosta według maski.',
        refs: [4632,1918,3021,3927]
    },
    'adresacja-podsieci': {
        intro:'Firma otrzymuje pulę 256 adresów. Dział IT potrzebuje adresów dla 50 hostów, pracownia dla 25, sekretariat dla 10, a łącze między routerami dla 2. Podział na cztery równe części jest prosty, lecz utrudnia wydzielenie kolejnego działu. Porównaj dwa plany i sprawdź, ile miejsca zostanie na rozbudowę.',
        context:['Wolna pula a wolne adresy hostów','W podsieci /26 dział IT może wykorzystać 62 adresy hostów. Jeśli potrzebuje 50, pozostaje 12 miejsc dla kolejnych urządzeń w tym dziale. Te adresy nadal należą do jego bloku. Przydzielenie ich drugiemu działowi jako odrębnej podsieci spowodowałoby nakładanie się zakresów.',
            'Inaczej jest z obszarem poza przydzielonymi blokami. Można z niego wydzielać nowe podsieci, o ile mieszczą się w puli i zaczynają na właściwej granicy. Dlatego w planie warto osobno zapisać rezerwę każdego działu i obszar pozostawiony do dalszego podziału.'],
        caseTitle:'Firma otwiera dodatkową pracownię',
        caseLead:'Po podziale VLSM wolne pozostają adresy 192.168.1.116–192.168.1.255. Nowa pracownia potrzebuje 28 adresów, licząc bramę. Zobacz, jak granice bloków wpływają na decyzję.',
        cases:[
            ['Pierwszy wolny adres','Propozycja to 192.168.1.116/27. Liczba wolnych adresów wydaje się wystarczająca.','Bloki /27 zaczynają się co 32 adresy. Adres .116 należy do bloku .96–.127. Taki przydział pokryłby się z sekretariatem i łączem WAN.'],
            ['Właściwa granica','Kolejna granica /27 wypada na 192.168.1.128.','Blok .128–.159 daje 30 użytecznych adresów od .129 do .158. Po przydzieleniu 28 pozostaną dwa miejsca. Zakres .116–.127 można zachować dla mniejszych podsieci.'],
            ['Plan rozbudowy','Za pół roku liczba wymaganych adresów ma wzrosnąć do 35.','W /27 zabraknie pięciu miejsc. Jeśli rozbudowa jest zatwierdzona, rozważ od razu .128/26 albo pozostaw sąsiedni blok .160/27 wolny. Późniejsze połączenie zakresów wymaga aktualizacji masek i konfiguracji sieci.']
        ],
        summary:['FLSM upraszcza podział na równe części. VLSM pozwala dopasować wielkość każdego bloku.','Początek nowego bloku musi być wyrównany do jego rozmiaru.'],
        parts: [
            ['Równe podsieci · FLSM', 'Wszystkie podsieci otrzymują ten sam prefiks. Jeśli z części hosta pożyczysz b bitów, uzyskasz 2ᵇ równych bloków. Podział /24 na /26 daje cztery bloki, każdy po 64 adresy. Trzy działy mogą zająć trzy z nich, a czwarty zostanie w rezerwie.'],
            ['Różne rozmiary · VLSM', 'Dla każdego działu policz interfejsy wymagające adresu, w tym bramę i planowaną rezerwę. Uporządkuj zapotrzebowanie malejąco. W typowej sieci LAN wybierz najmniejsze h spełniające 2ʰ − 2 ≥ liczba potrzebnych adresów hostów. Prefiks wyniesie 32 − h. W zadaniu VLSM liczby wpisane przy działach oznaczają minimalną liczbę potrzebnych użytecznych adresów (jeżeli dodatkowa brama lub rezerwa nie została podana osobno, nie dodawaj ich drugi raz). Dla klasycznego łącza WAN z dwoma adresami użytkowymi wybierz /30, czyli cztery adresy łącznie z siecią i broadcastem.', 'Dla 14 hostów wystarczą 4 bity hosta, czyli /28. Jeśli oprócz tych 14 urządzeń dodatkowego adresu potrzebuje brama, trzeba pomieścić 15 hostów. Najmniejszym blokiem będzie wtedy /27.'],
            ['Wyrównanie do granicy bloku', 'Dla prefiksów /25–/30 skok w ostatnim oktecie wynosi 256 minus ostatni oktet maski. Przy /27 jest to 32. Adres .48 nie może rozpoczynać takiej podsieci, bo leży wewnątrz bloku .32–.63. Przy krótszych prefiksach granica może przebiegać w innym oktecie.'],
            ['Kontrola planu', 'Broadcast jest ostatnim adresem bloku. Następny blok musi zaczynać się za nim na granicy właściwej dla swojego rozmiaru. Sprawdź, czy wszystkie zakresy mieszczą się w puli nadrzędnej, są rozłączne i zapewniają wymaganą liczbę hostów.', 'Osobne podsieci ułatwiają opisanie ruchu między działami. Do jego izolacji można użyć osobnych VLAN-ów i reguł między nimi. Po zmianie prefiksu sprawdź zakresy DHCP, trasy i listy dostępu. Starsza reguła może objąć także nową podsieć.']
        ],
        example: ['Podział 10.42.0.0/24 dla 90, 40 i 12 hostów',
            'Pierwsza grupa wymaga /25. Sieć 10.42.0.0/25 obejmuje .0–.127, w tym 126 adresów hostów.',
            'Druga grupa otrzymuje 10.42.0.128/26, zakres .128–.191. Trzecia otrzymuje 10.42.0.192/28, zakres .192–.207.',
            'Pozostało 48 adresów od .208 do .255. Ten zakres można zapisać jako dwa bloki, 10.42.0.208/28 oraz 10.42.0.224/27.',
            'Przy jednej wspólnej masce /25 trzy grupy wymagałyby 384 adresów. W puli /24 mieszczą się tylko dwa takie bloki.'],
        takeaway: 'Liczba pożyczonych bitów określa liczbę równych podsieci. Liczba pozostawionych bitów hosta określa wielkość każdej z nich.',
        refs: [4632,3021]
    },
    'adresacja-ipv6': {
        intro:'W dzienniku serwera widać adres 2001:db8::5, a w dokumentacji ten sam host ma osiem pełnych grup cyfr. Jak sprawdzić, czy oba wpisy dotyczą jednego adresu? W IPv6 można pominąć część zer, ale każda pominięta pozycja ma dokładnie określone miejsce. Po rozwinięciu zapisu można porównać zarówno cały adres, jak i sam prefiks.',
        context:['Dlaczego jedna karta ma kilka adresów?', 'Na tym samym interfejsie można zobaczyć adres link-local i adres globalny. Pierwszy służy między innymi do kontaktu z sąsiadami na tym samym łączu. Drugi może być używany do komunikacji poza siecią lokalną. Przy wysyłaniu pakietu system wybiera odpowiedni adres źródłowy.',
            'Dwa interfejsy mogą mieć sąsiada o takim samym adresie link-local. Zapis fe80::1%12 zawiera więc dodatkową wskazówkę, że chodzi o interfejs o indeksie 12 w danym systemie. Dopisek po znaku procentu nie jest częścią 128 bitów adresu. W kompresorze wpisuj tylko adres.'],
        caseTitle:'Dwa wpisy w dzienniku serwera',
        caseLead:'Administrator porównuje dane z dokumentacji i dziennika połączeń. W przykładach używamy prefiksu dokumentacyjnego 2001:db8::/32.',
        cases:[
            ['Ten sam adres','Jeden system wyświetla 2001:0DB8:0:0:0:0:0:5, a drugi 2001:db8::5.','Po rozwinięciu oba zapisy dają osiem identycznych grup. Wielkość liter i pominięcie zer wiodących nie zmieniają wartości. Porównanie zwykłych napisów mogłoby błędnie rozdzielić te wpisy.'],
            ['Inna podsieć','W bazie jest 2001:db8:20:1::5/64, a w logu 2001:db8:20:2::5/64.','Przy /64 porównujesz pierwsze cztery grupy. Czwarta ma wartość 1 albo 2, więc są to różne podsieci. Identyczna końcówka nie oznacza wspólnego prefiksu.'],
            ['Zasięg łącza','Adres drukarki fe80::25 działa przy jednym stanowisku, ale nie w sąsiedniej sieci.','Router nie przekazuje ruchu link-local na inne łącze. Sprawdź, czy drukarka ma również adres o właściwym zasięgu oraz czy między sieciami istnieje dozwolona trasa.']
        ],
        summary:['Każda cyfra szesnastkowa opisuje cztery bity. Cztery pełne grupy tworzą 64 bity.','Adres link-local jest ważny tylko na konkretnym łączu.'],
        parts: [
            ['Osiem grup po 16 bitów', 'Adres IPv6 ma 128 bitów. W pełnym zapisie tworzy osiem hekstetów po cztery cyfry szesnastkowe. Jedna cyfra od 0 do 9 lub od a do f opisuje cztery bity. Przy /64 pierwsze cztery pełne grupy wyznaczają prefiks, nawet jeśli adres zapisano skrótowo.'],
            ['Zasady skracania', 'Usuń zera z początku każdego hekstetu, pozostawiając co najmniej jedną cyfrę. Grupa 0030 staje się 30, a 0000 staje się 0. Następnie najdłuższy ciąg co najmniej dwóch grup zerowych zastąp znakiem ::. Przy remisie wybierz pierwszy ciąg od lewej. Zalecany zapis używa małych liter.'],
            ['Rozwijanie i walidacja', 'Policz grupy zapisane po obu stronach ::. Od ośmiu odejmij tę liczbę i wstaw tyle grup 0000. Skrót musi zastępować przynajmniej jedną grupę i może wystąpić tylko raz. Skrócenie jednej grupy zerowej jest składniowo dopuszczalne, lecz w zapisie kanonicznym pozostawia się ją jako 0.'],
            ['Zasięg i typy adresów', 'Adresy globalne spotkasz m.in. w 2000::/3. Link-local fe80::/10 działa na lokalnym łączu. Adresy ULA należą do fc00::/7, a lokalnie generowane zwykle zaczynają się od fd. Adres ::1 oznacza pętlę zwrotną, a :: adres nieokreślony.', 'IPv6 nie używa broadcastu. Multicast dostarcza pakiet grupie odbiorców, a anycast jednemu z interfejsów o wspólnym adresie wybranemu przez routing. NDP korzysta z ICMPv6 do wykrywania sąsiadów i routerów. SLAAC pozwala hostowi samodzielnie utworzyć adres z ogłoszonego prefiksu.', 'Jeśli usługa działa przez IPv4 i IPv6, sprawdź rekordy A i AAAA oraz reguły dostępu dla obu rodzin adresów. Całkowita blokada ICMPv6 może zakłócić wykrywanie sąsiadów i dostarczanie komunikatów o zbyt dużych pakietach.']
        ],
        example: ['Dwa równe ciągi zer',
            'Pełny adres to 2001:0db8:0000:0000:00ab:0000:0000:0009.',
            'Po usunięciu zer wiodących otrzymujemy 2001:db8:0:0:ab:0:0:9.',
            'Obie serie mają długość dwóch grup. Skracamy pierwszą i otrzymujemy 2001:db8::ab:0:0:9.',
            'Po obu stronach :: widać łącznie sześć grup. Wstawienie dwóch brakujących grup odtwarza adres początkowy.'],
        takeaway: 'Sprawdź osobno poprawność adresu i poprawność jego zapisu kanonicznego. Dwa różne napisy mogą oznaczać dokładnie te same 128 bitów.',
        refs: [4291,5952,4861,4862,4007,4890]
    },
    'adresacja-protokoly': {
        intro:'Podczas wideokonferencji dźwięk na chwilę zanika, ale pobierany równocześnie plik dociera bez uszkodzeń. Obie aplikacje korzystają z tej samej sieci, lecz inaczej reagują na opóźnienie i utratę danych. Przy pobieraniu pliku ważny jest każdy bajt. W rozmowie spóźniony fragment nagrania może już nie być przydatny. Te różnice pomagają zrozumieć wybór protokołu transportowego.',
        context:['Który protokół bierze udział w otwieraniu strony?', 'Załóżmy, że przeglądarka zna już IPv4 serwera i ma użyć HTTPS przez TCP. Host najpierw ustala trasę. Jeżeli nie zna jeszcze adresu MAC bramy na łączu Ethernet, korzysta z ARP. Dopiero wtedy może wysłać do bramy ramkę zawierającą pakiet z segmentem TCP.',
            'Po ustanowieniu połączenia TCP przeglądarka i serwer uzgadniają ochronę TLS. Jeśli po drodze wystąpi problem z przekazaniem pakietu, router może odesłać komunikat ICMP. Każdy z tych mechanizmów odpowiada za inny etap, dlatego wynik jednego z nich nie opisuje całej sesji.'],
        caseTitle:'Portal działa tylko na części stanowisk',
        caseLead:'Pracownik otwiera portal przez HTTPS. Administrator porównuje dostępność hosta, działanie transportu i odpowiedź aplikacji. Każda obserwacja dotyczy innego etapu połączenia.',
        cases:[
            ['Brak odpowiedzi na ping','Serwer nie odpowiada na ICMP Echo, ale przeglądarka otwiera portal.','Komunikaty Echo mogą być filtrowane niezależnie od połączeń do usługi. Skoro portal odpowiada, brak Echo Reply nie jest wystarczającym dowodem awarii serwera.'],
            ['Odmowa połączenia','Ping działa. Bezpośrednio po próbie ustanowienia TCP klient otrzymuje RST.','Otrzymano aktywną odmowę. Sprawdź, czy usługa nasłuchuje na oczekiwanym porcie i czy urządzenie pośrednie nie odrzuca połączenia. Sam RST nie identyfikuje jednoznacznie źródła problemu.'],
            ['Błąd po połączeniu','Uzgodnienie TCP zakończyło się poprawnie, ale przeglądarka zgłasza niezgodność nazwy w certyfikacie.','Transport działa. Porównaj nazwę wpisaną przez użytkownika z nazwami w certyfikacie i sprawdź, do którego serwera prowadzi DNS. Ostrzeżenie dotyczy potwierdzenia tożsamości usługi.']
        ],
        summary:['TCP zapewnia uporządkowany strumień bajtów. UDP zachowuje granice datagramów.','ARP ustala adres MAC następnego skoku w lokalnej sieci IPv4. ICMP przenosi komunikaty kontrolne.'],
        parts: [
            ['ARP i ICMP pełnią różne funkcje', 'W sieci Ethernet ARP ustala adres MAC dla adresu IPv4 następnego skoku. Gdy cel jest lokalny, host pyta o MAC odbiorcy. Dla zdalnego celu pyta zwykle o MAC bramy. Zapytanie trafia do całego segmentu, a odpowiedź zwykle bezpośrednio do pytającego.', 'ICMP przenosi komunikaty kontrolne i diagnostyczne, np. Destination Unreachable oraz Time Exceeded. Program ping używa Echo Request i Echo Reply. Brak odpowiedzi może wynikać z filtrowania ICMP, więc sam wynik nie przesądza o dostępności usługi WWW.'],
            ['TCP · uporządkowany strumień', 'TCP numeruje bajty, potwierdza ich odbiór i retransmituje brakujące dane. Odbiorca informuje, ile danych jest w stanie przyjąć. Kontrola przeciążenia ogranicza tempo nadawcy w odpowiedzi na warunki sieci. Minimalny nagłówek TCP zajmuje 20 bajtów.'],
            ['UDP · niezależne datagramy', 'UDP zachowuje granice komunikatów i ma 8-bajtowy nagłówek. Nie ustanawia sesji ani samodzielnie nie retransmituje danych. Aplikacja może dodać własne potwierdzenia. Jest to przydatne np. w transmisji głosu, gdzie spóźniona próbka ma małą wartość.'],
            ['Jak rozróżniać usługi?', 'Przepływ opisują protokół, adresy IP oraz porty obu stron. TCP/53 i UDP/53 to odrębne punkty komunikacji. DNS może korzystać z obu. Typowe porty TCP to 22 dla SSH, 25 dla SMTP między serwerami, 80 dla HTTP i 443 dla HTTPS. HTTP/3 używa QUIC przez UDP, zwykle na porcie 443.', 'Pozostałe przykłady to TCP/21 dla sterowania FTP, TCP/20 dla danych w klasycznym trybie aktywnym, TCP/23 dla Telnet, TCP/110 dla POP3 i TCP/143 dla IMAP. DHCPv4 korzysta z UDP/67 i UDP/68. ARP oraz ICMP nie mają portów TCP ani UDP.', 'Reguła dla TCP/443 nie obejmuje UDP/443. W odpowiedzi serwera port usługi jest portem źródłowym. Sam numer portu nie wystarcza do rozpoznania aplikacji.']
        ],
        example: ['Nawiązywanie połączenia TCP',
            'Klient wysyła SYN z numerem Seq=400 do serwera na TCP/443. Port źródłowy klienta to 51000.',
            'Serwer odpowiada SYN + ACK z Seq=900 i Ack=401. SYN zajmuje jedną pozycję w przestrzeni numerów sekwencyjnych.',
            'Klient wysyła ACK z Seq=401 i Ack=901. Po odebraniu go przez serwer obie strony mają uzgodnione numery początkowe.',
            'Dla HTTPS kolejnym etapem jest uzgodnienie zabezpieczeń TLS. Samo zestawienie TCP nie szyfruje danych.'],
        takeaway: 'Numer portu jest wskazówką dotyczącą usługi. Do interpretacji przepływu potrzebujesz także protokołu, kierunku i obu adresów.',
        refs: [826,792,9293,768,9114,'ports']
    },
    'adresacja-lab': {
        intro:'Nowy pracownik podłącza laptop do firmowej sieci i wpisuje nazwę portalu. Zanim zobaczy stronę, komputer potrzebuje konfiguracji IP oraz adresu serwera. W typowej sieci biurowej wiele stanowisk korzysta też ze wspólnego adresu publicznego. Prześledź, jakie informacje zapisuje po drodze klient, serwer DNS i router.',
        context:['Co zmienia się przy drugim otwarciu strony?', 'Dopóki dzierżawa jest ważna, klient może korzystać z otrzymanej konfiguracji. Nie rozpoczyna pełnej wymiany DORA przy każdym otwarciu strony. W odpowiednim momencie próbuje odnowić dzierżawę, zwykle kontaktując się najpierw z serwerem, który jej udzielił.',
            'Odpowiedź DNS ma własny czas ważności określony przez TTL. Resolver może zwrócić zapisany wynik bez ponownego odpytywania całej hierarchii. Router z kolei utrzymuje wpis translacji zależnie od stanu i aktywności przepływu. Te trzy okresy są od siebie niezależne.'],
        caseTitle:'Po migracji portalu część osób widzi starą stronę',
        caseLead:'Firma przeniosła portal na inny serwer. Użytkownicy w tym samym budynku zgłaszają różne objawy. Porównaj trzy stanowiska i ustal, który element wymiany najlepiej wyjaśnia każdy przypadek.',
        cases:[
            ['Stanowisko A','Komputer ma adres 169.254.20.8, brakuje bramy, a inne strony również się nie otwierają.','Zacznij od konfiguracji hosta. Sprawdź, czy klient otrzymał ofertę DHCP, czy w puli są wolne adresy i czy zapytania z tej sieci docierają do serwera. Zmiana rekordu portalu nie wyjaśnia braku bramy.'],
            ['Stanowisko B','Komputer ma prawidłowy adres, ale lokalny resolver nadal zwraca poprzedni adres portalu.','Porównaj zapis w pamięci podręcznej z aktualną odpowiedzią serwera autorytatywnego. Jeśli poprzedni TTL jeszcze nie upłynął, różne resolvery mogą czasowo zwracać inne wyniki.'],
            ['Stanowisko C','DNS zwraca nowy adres. Router wysyła żądanie, lecz odpowiedź nie trafia do właściwego komputera.','Porównaj protokół, adresy i porty odpowiedzi z aktywnym wpisem PAT. Sprawdź również drogę powrotną oraz decyzję zapory. Poprawna odpowiedź DNS potwierdza tylko etap ustalania adresu.']
        ],
        summary:['Oferta DHCP jest propozycją. ACK potwierdza przydział w pokazanej wymianie DORA.','Czas ważności rekordu DNS i czas dzierżawy DHCP dotyczą różnych informacji.'],
        parts: [
            ['DHCPv4 · konfiguracja na czas dzierżawy', 'Nowy klient rozgłasza Discover, a serwer może odpowiedzieć Offer z propozycją konfiguracji. Klient wskazuje wybraną ofertę przez Request. Komunikat ACK potwierdza dzierżawę. Oprócz adresu klient może dostać maskę, bramę, serwery DNS i czas ważności konfiguracji.', 'Serwer korzysta z UDP/67, klient z UDP/68. Agent przekazujący DHCP może pośredniczyć między podsieciami. Przy odnowieniu dzierżawy klient zwykle zaczyna od Request, więc nie każda wymiana zawiera wszystkie cztery kroki.', 'Na przełączniku funkcja DHCP snooping pozwala odrzucać odpowiedzi serwerów DHCP przychodzące z niezaufanych portów.'],
            ['DNS · od nazwy do odpowiedzi', 'Komputer pyta resolver rekurencyjny. Jeśli w pamięci podręcznej brakuje ważnej odpowiedzi, resolver może kolejno zapytać serwery korzenia, domeny najwyższego poziomu i strefy autorytatywnej. Czas TTL określa, jak długo odpowiedź może pozostać w pamięci.', 'DNSSEC umożliwia sprawdzenie pochodzenia i integralności podpisanych danych DNS. Treść zapytania pozostaje jawna, jeśli nie użyto dodatkowego szyfrowania.'],
            ['Co zapisano w rekordzie?', 'A wskazuje adres IPv4, AAAA adres IPv6, a CNAME kieruje alias do innej nazwy. MX wskazuje nazwę serwera poczty i jej preferencję. Spośród kilku rekordów MX niższa liczba oznacza wyższy priorytet. Do połączenia z wybranym serwerem potrzebne jest jeszcze ustalenie jego adresu.'],
            ['NAT i PAT · droga odpowiedzi', 'NAT tłumaczy adresy IP. Wariant PAT, nazywany również NAPT, wykorzystuje dodatkowo porty, dzięki czemu wiele urządzeń może współdzielić jeden adres zewnętrzny. Router zapisuje mapowanie i stosuje je przy transmisji powrotnej. Po wygaśnięciu wpisu stare mapowanie przestaje obowiązywać.', 'Aby ustalić, które urządzenie korzystało ze wspólnego adresu publicznego, porównaj czas, protokół i porty z wpisem translacji oraz historią dzierżaw DHCP. Sama translacja nie szyfruje ruchu.']
        ],
        example: ['Dwa komputery otwierają tę samą stronę',
            'Klienci otrzymują przez DHCP adresy 10.1.0.8 i 10.1.0.9. DNS zwraca dla portalu przykładowy adres 203.0.113.20.',
            'Obaj klienci używają TCP i portu źródłowego 52000. Router mapuje ich połączenia odpowiednio na 198.51.100.7:41001 oraz 198.51.100.7:41002.',
            'Odpowiedź wysłana na port 41002 trafia po translacji do 10.1.0.9:52000. Drugi wpis kieruje odpowiedzi na port 41001 do 10.1.0.8:52000.'],
        takeaway: 'DHCP dostarcza konfigurację, DNS rozwiązuje nazwę, a PAT rozróżnia połączenia. O dopuszczaniu ruchu powinna decydować osobna polityka zapory.',
        refs: [2131,1035,3022,4033]
    }
}
