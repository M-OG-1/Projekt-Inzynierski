export const networkTheory = {
    'podstawy-osi-tcp-ip': {
        intro:'Pracownik otwiera stronę firmową. Połączenie Wi-Fi działa, a mimo to przeglądarka nie wyświetla dokumentu. Żeby ustalić przyczynę, warto rozdzielić drogę do serwera od rozmowy z samą aplikacją. Model OSI porządkuje te zadania w siedmiu warstwach. Model TCP/IP grupuje je w czterech i pomaga powiązać opis z protokołami używanymi w sieci.',
        caseTitle:'Pracownik nie może otworzyć portalu',
        caseLead:'W biurze działają trzy komputery. Na dwóch portal działa bez problemu. Na trzecim użytkownik zgłasza, że „nie ma internetu”. Zobacz, jak pojedyncza obserwacja zmienia dalszy tok diagnozy.',
        cases:[
            ['Brak sygnału','Po podłączeniu kabla system nadal pokazuje brak łącza.','Zacznij od warstwy fizycznej. Sprawdź, czy karta jest włączona i czy na porcie przełącznika widać aktywne łącze. Dopiero po uzyskaniu sygnału można wiarygodnie ocenić konfigurację IP.'],
            ['Błąd nazwy','Inne strony działają, a przeglądarka zgłasza problem z odnalezieniem nazwy portalu.','Sprawdź, czy host korzysta z firmowego serwera DNS i czy nazwa ma poprawny wpis. DNS jest usługą warstwy aplikacji. Problem z jego dostępnością może jednak wynikać także z braku trasy do serwera DNS.'],
            ['Odmowa dostępu','Portal odpowiada komunikatem HTTP 403 po zalogowaniu.','Otrzymanie odpowiedzi HTTP oznacza, że żądanie dotarło do serwera lub pośrednika. Sprawdź prawo konta do dokumentu oraz reguły aplikacji. Wymiana kabla nie zmieni uprawnień użytkownika.']
        ],
        summary:['OSI rozdziela funkcje komunikacji na siedem warstw. TCP/IP łączy część tych funkcji.','Na każdym kolejnym łączu router tworzy nową ramkę.'],
        parts: [
            ['Po co dzielić komunikację na warstwy?', 'Przeglądarka wysyła żądanie HTTP niezależnie od tego, czy komputer korzysta z kabla, czy z Wi-Fi. Warstwa udostępnia usługę warstwie wyższej i korzysta z usług niższej. Dzięki temu zmiana sposobu przesłania sygnału nie wymaga zmiany formatu żądania.'],
            ['Od aplikacji do transportu', 'W OSI warstwa aplikacji (7) opisuje usługi dostępne programom, prezentacji (6) odpowiada za formatowanie, kodowanie, kompresję i szyfrowanie danych, a sesji (5) za nawiązywanie, utrzymywanie i synchronizowanie dialogu. W czterowarstwowym modelu TCP/IP te funkcje należą do warstwy aplikacji. Przykładami protokołów tej warstwy są HTTP i DNS.', 'Transport (4) rozróżnia aplikacje za pomocą portów. TCP porządkuje strumień bajtów i ponawia transmisję brakujących danych. UDP przesyła osobne datagramy bez gwarancji kolejności lub dostarczenia.', 'Jak rozróżnić kilka połączeń TCP? Serwer może przyjmować połączenia HTTPS na stałym porcie docelowym 443, ale klient używa dla równoczesnych połączeń różnych portów źródłowych. Pojedyncze połączenie TCP identyfikuje pięć parametrów: protokół, adres IP źródła, port źródłowy, adres IP celu i port docelowy. To port źródłowy odróżnia zwykle dwa jednoczesne połączenia z tej samej maszyny do tego samego adresu i portu serwera.', 'W HTTPS z HTTP/1.1 warstwa TLS szyfruje treść żądania przed przekazaniem jej do TCP. Router nadal widzi adres docelowy IP potrzebny do wyboru trasy. Po odebraniu żądania serwer sprawdza uprawnienia użytkownika, więc nawet przez poprawnie zestawione połączenie HTTPS może odmówić dostępu do pliku.'],
            ['Od sieci do sygnału', 'Warstwa sieciowa (3) wykorzystuje adresy IP do przenoszenia pakietów między sieciami. Warstwa łącza danych (2) odpowiada za dostarczenie ramki na danym łączu, a fizyczna (1) opisuje przesyłanie bitów w postaci sygnału. W TCP/IP odpowiadają im warstwa internetu oraz wspólna warstwa dostępu do sieci.'],
            ['Enkapsulacja i dekapsulacja', 'PDU to jednostka danych danej warstwy. Przy przesyłaniu HTTP przez TCP kolejne jednostki to aplikacja — dane, transport TCP — segment, sieć IP — pakiet, łącze danych Ethernet — ramka, warstwa fizyczna — bity. Wysyłając dane, kolejne warstwy dodają informacje sterujące: najpierw nagłówek TCP, następnie IP, a potem nagłówek Ethernet i końcowe pole FCS. Odbiorca interpretuje te pola w odwrotnej kolejności.']
        ],
        example: ['Żądanie HTTP przez TCP i Ethernet',
            'Przeglądarka przygotowuje dane żądania. TCP dodaje nagłówek z portami i numerem sekwencyjnym, tworząc segment.', 'Przykład dwóch równoczesnych połączeń: klient 192.0.2.15 otwiera do serwera 203.0.113.8:443 pierwsze połączenie z portu 51001, a drugie z portu 51002. Adresy IP, protokół TCP i port docelowy pozostają takie same. Dzięki różnym portom źródłowym system rozpoznaje dwa niezależne połączenia.',
            'IP umieszcza segment w pakiecie z adresami IP nadawcy i odbiorcy.',
            'Karta sieciowa tworzy ramkę z adresami MAC i sumą kontrolną FCS. Warstwa fizyczna koduje bity jako sygnał.',
            'Router zdejmuje ramkę wejściową i przekazuje pakiet w nowej ramce. Dopiero host docelowy przekazuje treść segmentu właściwej aplikacji.'],
        takeaway: 'Port wskazuje usługę w kontekście protokołu transportowego, adres IP wskazuje cel pakietu, a docelowy MAC wskazuje odbiorcę ramki na bieżącym łączu.',
        refs: ['osi',1122,894,8446]
    },
    'podstawy-topologie': {
        intro:'W firmie po remoncie przestaje działać sieć na jednym piętrze. Stanowiska na pozostałych piętrach nadal mają dostęp do serwera. Taki zasięg awarii podpowiada, że warto poszukać elementu wspólnego dla odłączonych urządzeń. Topologia pozwala zaznaczyć te zależności jeszcze przed rozpoczęciem diagnostyki.',
        context:['Jak czytać plan połączeń?', 'Najpierw odszukaj oba końce interesującej Cię trasy. Następnie zaznacz urządzenia i przewody, przez które przechodzi ruch. Jeśli każda możliwa trasa prowadzi przez jeden przełącznik, ten przełącznik jest pojedynczym punktem awarii dla tej relacji.',
            'W praktyce w jednym budynku spotkasz kilka topologii jednocześnie. Stanowiska na piętrze tworzą gwiazdę, połączenia pięter z centralą przypominają drzewo, a między głównymi węzłami mogą istnieć dodatkowe łącza. Opis zawsze zależy od tego, jaki fragment sieci analizujesz.'],
        caseTitle:'Przerwa w pracy piętra',
        caseLead:'Drukarka i komputery działu księgowości są podłączone do przełącznika na piętrze. Serwer dokumentów znajduje się w serwerowni. Wybierz objaw i zobacz, jak zawęzić obszar poszukiwań.',
        cases:[
            ['Jedno stanowisko','Jedna osoba nie może drukować ani otwierać dokumentów. Sąsiednie komputery działają.','Najpierw sprawdź odcinek wspólny dla obu niedziałających usług na tej stacji. Obejmuje on kartę sieciową, przewód, gniazdo i port. Awaria przełącznika całego piętra zwykle dotknęłaby więcej osób.'],
            ['Całe piętro','Pracownicy nadal drukują lokalnie, ale nie mają dostępu do serwera. Pozostałe piętra działają.','Ruch lokalny mieści się w obrębie jednej gałęzi. Sprawdź jej połączenie z resztą drzewa i konfigurację przenoszonych sieci VLAN. Działająca drukarka potwierdza tylko część ścieżki.'],
            ['Kilka pięter','Dwa piętra tracą dostęp do serwerowni w tej samej chwili, choć mają osobne przełączniki.','Poszukaj wspólnej zależności. Oba łącza mogą kończyć się na jednym urządzeniu albo korzystać z tej samej trasy kablowej. Porównaj plan logiczny z dokumentacją budynku i zasilania.']
        ],
        summary:['Plan fizyczny opisuje połączenia, a logiczny sposób przesyłania danych.','Pełna siatka pięciu węzłów wymaga dziesięciu łączy.'],
        parts: [
            ['Dwa sposoby opisu tej samej sieci', 'Topologia fizyczna pokazuje urządzenia, przewody i punkty połączeń. Topologia logiczna opisuje, jak dane wędrują między węzłami. Komputery połączone kablami z koncentratorem tworzą fizyczną gwiazdę, ale logicznie współdzielą medium podobnie jak w magistrali.'],
            ['Gwiazda i drzewo', 'W gwieździe każde stanowisko ma własne połączenie z centralnym urządzeniem. Uszkodzenie jednego kabla odcina zwykle tylko jego hosta, a awaria centralnego przełącznika dotyczy całej gwiazdy. W drzewie kolejne gwiazdy tworzą hierarchię. Awaria łącza nadrzędnego odcina gałąź od reszty sieci, choć lokalna komunikacja w gałęzi może przetrwać.'],
            ['Magistrala i pierścień', 'Klasyczna magistrala Ethernet korzystała ze wspólnego kabla zakończonego terminatorami. Jego przerwanie mogło unieruchomić cały segment. W prostym pierścieniu każdy węzeł ma dwóch sąsiadów. Przerwanie jedynej pętli zakłóca obieg danych, o ile nie ma mechanizmu obejścia. Token Ring regulował dostęp do medium za pomocą żetonu.'],
            ['Pełna siatka i koszt redundancji', 'Każda para węzłów ma własne łącze. Dla n urządzeń potrzeba n × (n − 1) / 2 połączeń, bo każdą parę liczymy raz. Zapasowa droga pomaga tylko wtedy, gdy urządzenia potrafią ją wybrać. W sieci Ethernet dodatkowe ścieżki wymagają kontroli pętli.', 'Protokół STP blokuje nadmiarowe ścieżki, aby ramki nie krążyły w pętli. Po awarii przełączenie na zapasową drogę wymaga czasu. Sprawdź też zasilanie obu tras. Awaria wspólnego zasilacza może wyłączyć je jednocześnie.']
        ],
        example: ['Pięć biur i jedna awaria',
            'Gdy jedno z pięciu biur pełni rolę centrum gwiazdy, wystarczą cztery łącza. Utrata centrum pozbawi pozostałe biura wspólnej drogi.',
            'W pełnej siatce potrzeba 5 × 4 / 2 = 10 łączy. Po utracie bezpośredniego łącza dane mogą dotrzeć przez inne biuro, jeśli pozwala na to routing.',
            'Dwa łącza biegnące tym samym kanałem kablowym mogą ulec awarii jednocześnie. Na schemacie warto zaznaczyć także wspólne trasy fizyczne.'],
        takeaway: 'Rozpoznaj układ po sąsiadach każdego węzła. Następnie ustal, które połączenia nadal będą możliwe po utracie jednego elementu.',
        refs: ['topology','ieee']
    },
    'podstawy-urzadzenia': {
        intro:'Komputer wysyła dokument do drukarki w pokoju obok, a następnie zapisuje kopię na serwerze w innym oddziale. Obie transmisje zaczynają się na tej samej karcie sieciowej. W pierwszej docelowym odbiorcą ramki może być drukarka, w drugiej będzie nim zwykle brama. O tym, dokąd trafi ruch, decydują informacje odczytywane przez urządzenia po drodze.',
        context:['Skąd przełącznik zna położenie hosta?', 'Po uruchomieniu przełącznika jego dynamiczna tablica może być pusta. Gdy ze stanowiska A nadchodzi ramka, urządzenie zapamiętuje adres źródłowy A i port wejściowy. Jeżeli nie ma jeszcze wpisu dla B, przekazuje ramkę na pozostałe dozwolone porty tego VLAN-u.',
            'Odpowiedź B pozwala zapamiętać drugi adres. Kolejne ramki do B mogą już trafić na jeden port. Wpisy dynamiczne wygasają po czasie bezczynności, dlatego nawet w sprawnej sieci ten sam cel może być raz znany, a innym razem nieznany.'],
        caseTitle:'Drukarka działa, serwer oddziału nie odpowiada',
        caseLead:'Laptop, drukarka i brama należą do jednej sieci lokalnej. Serwer plików znajduje się za routerem. Przejdź przez kolejne punkty obserwacji, aby ustalić, co wynika z każdego z nich.',
        cases:[
            ['Drukarka','Laptop wysłał lokalnie dokument do drukarki.','Działa wymiana ramek między tymi dwoma urządzeniami. Jeśli należą do tej samej podsieci i sieci VLAN, ruch może pozostać na przełączniku. Ten wynik jeszcze nic nie mówi o trasie do oddziału.'],
            ['Brama','Laptop ma aktualny wpis ARP dla adresu bramy.','Host zna adres MAC potrzebny do wysłania ramki do routera. Nadal trzeba sprawdzić, czy ma właściwą bramę domyślną i czy router zna drogę do sieci serwera. Sam wpis ARP tego nie dowodzi.'],
            ['Droga powrotna','Żądanie dotarło do serwera, ale odpowiedź nie trafia do laptopa.','Przeanalizuj drogę w przeciwnym kierunku. Sprawdź trasę do podsieci laptopa i reguły dopuszczające odpowiedź. Trasa powrotna może prowadzić przez inne urządzenia.']
        ],
        summary:['Przełącznik uczy się ze źródłowego MAC, a decyzję o przekazaniu podejmuje na podstawie docelowego MAC.','Dla celu poza podsiecią host zwykle ustala adres MAC bramy.'],
        parts: [
            ['Koncentrator (hub) · warstwa 1', 'Koncentrator powtarza sygnał na pozostałe porty. Nie analizuje adresów MAC ani IP. Wszystkie urządzenia współdzielą domenę kolizyjną i przepustowość. Również transmisja skierowana do pojedynczego odbiorcy dociera fizycznie do innych stacji.'],
            ['Przełącznik (switch) · warstwa 2', 'Przełącznik uczy się, z którego portu nadeszła ramka z danym źródłowym adresem MAC. Następnie szuka docelowego MAC w tablicy dla danego VLAN-u. Znany cel na innym porcie oznacza przekazanie tylko tam. Jeśli cel jest za portem wejściowym, ramka nie wymaga przekazania.', 'Nieznany unicast oraz broadcast trafiają na pozostałe uprawnione porty VLAN-u. Każdy port oddziela domenę kolizyjną, a przy pełnym dupleksie kolizje w ogóle nie występują.', 'Przekazanie ramki na jeden port nie zapewnia poufności. Treść przesyłaną między aplikacjami można chronić szyfrowaniem, np. za pomocą TLS.'],
            ['Router · warstwa 3', 'Router łączy sieci IP. W tablicy routingu wybiera pasujący wpis o najdłuższym prefiksie, określa następny skok i przygotowuje nową ramkę na łączu wyjściowym. Zwykłe rozgłoszenia Ethernet nie przechodzą przez router.'],
            ['Domena kolizyjna a rozgłoszeniowa', 'Pierwsza obejmuje urządzenia, których równoczesna transmisja może spowodować kolizję. Druga obejmuje odbiorców lokalnego broadcastu. Jeden przełącznik może obsługiwać kilka oddzielnych domen rozgłoszeniowych dzięki VLAN-om.']
        ],
        example: ['Komputer wysyła pakiet poza swoją podsieć',
            'Host 192.168.10.8/24 rozpoznaje, że serwer 192.168.20.5 znajduje się w innej sieci. Wybiera bramę 192.168.10.1.',
            'Host ustala MAC bramy przez ARP. W ramce wpisuje MAC routera, a w pakiecie pozostawia IP serwera.',
            'Przełącznik dostarcza ramkę do bramy. Router sprawdza trasę do serwera i buduje ramkę dla następnego łącza.'],
        takeaway: 'Koncentrator powtarza sygnał, przełącznik kieruje ramkę według MAC, a router kieruje pakiet według IP. Urządzenie wielowarstwowe może łączyć te funkcje.',
        refs: [826,1812,'ieee']
    },
    'podstawy-ethernet': {
        intro:'Na ekranie widzisz dokument, ale karta sieciowa przesyła go w wielu ramkach. Każda zawiera informacje potrzebne do dostarczenia danych na konkretnym łączu. Odbiornik musi rozpoznać początek transmisji, adres odbiorcy i rodzaj przenoszonego protokołu. Standardy IEEE 802 określają, jak urządzenia różnych producentów mają interpretować te informacje.',
        context:['Co mierzy licznik bajtów?', 'Przy porównywaniu długości najpierw ustal, gdzie zaczyna się i kończy pomiar. Rozmiar pakietu IP, długość ramki i czas zajęcia łącza opisują różne rzeczy. Preambuła i SFD pomagają odbiornikowi rozpoznać transmisję, choć nie wliczamy ich do długości ramki MAC.',
            'Karta sieciowa może sprawdzić i usunąć FCS przed przekazaniem danych systemowi. Dlatego w programie do analizy ruchu ta sama ramka może mieć o cztery bajty mniej niż w dokumentacji łącza. Przed wyciągnięciem wniosków sprawdź, jakie pola pokazuje narzędzie.'],
        caseTitle:'Nowe stanowisko w dziale sprzedaży',
        caseLead:'Po przeniesieniu komputera do innego pomieszczenia pracownik nie może połączyć się z aplikacją. Administrator porównuje stan portu, przypisanie do sieci i liczniki błędów.',
        cases:[
            ['Stan portu','Przełącznik wykrywa aktywne łącze, ale stanowisko nie uzyskało dostępu do sieci firmowej.','Sygnał potwierdza połączenie fizyczne. Jeżeli na porcie działa 802.1X, sprawdź wynik uwierzytelnienia i przypisaną politykę. Samo podłączenie kabla nie przesądza o przyznaniu dostępu.'],
            ['Przypisanie VLAN','Komputer uzyskał adres przeznaczony dla gości.','Sprawdź VLAN przypisany do portu i wynik ewentualnego przydziału dynamicznego. Na łączu między przełącznikami zweryfikuj, czy właściwy VLAN jest przenoszony. Zmiana adresu IP na komputerze nie zmienia przynależności portu.'],
            ['Błędy FCS','Przy przesyłaniu dużego pliku licznik błędnych ramek szybko rośnie.','Porównaj przyrost błędów z liczbą przesłanych ramek. Sprawdź przewód, złącza i oba końce łącza. Sam licznik nie wskazuje jednoznacznie uszkodzonego elementu.']
        ],
        summary:['EtherType wskazuje protokół przenoszony w polu danych ramki Ethernet II.','FCS wykrywa błędy transmisji. Nie potwierdza tożsamości nadawcy.'],
        parts: [
            ['Rodzina IEEE 802', 'IEEE 802.3 opisuje Ethernet, a 802.11 sieci bezprzewodowe WLAN. Standard 802.1Q obejmuje mosty i sieci VLAN. Mechanizm 802.1X kontroluje dostęp do sieci na poziomie portu, na przykład na podstawie uwierzytelnienia urządzenia lub użytkownika.'],
            ['Ramka Ethernet II', 'Przed ramką nadajnik wysyła 7 bajtów preambuły i 1 bajt znacznika początku SFD. Dalej występują docelowy i źródłowy MAC po 6 bajtów oraz 2 bajty EtherType. W Ethernet II to pole identyfikuje przenoszony protokół, np. 0x0800 oznacza IPv4. W formacie długościowym IEEE 802.3 wartość do 1500 określa liczbę bajtów danych.', 'W typowej ramce bez tagu dane z ewentualnym dopełnieniem zajmują 46–1500 bajtów. Na końcu są 4 bajty FCS wyliczane za pomocą CRC. Odbiorca może wykryć przypadkowe uszkodzenie, ale poprawny FCS nie potwierdza tożsamości nadawcy.'],
            ['VLAN i długość ramki', 'Znacznik 802.1Q dodaje 4 bajty między źródłowym MAC a pierwotnym polem typu. Zawiera m.in. 12-bitowy identyfikator VLAN. Dzięki temu jedno łącze między przełącznikami może przenosić ruch wielu VLAN-ów. Komunikację pomiędzy nimi kontroluje urządzenie warstwy trzeciej.', 'Mechanizm 802.1X kontroluje dostęp urządzenia do sieci, a VLAN wyznacza jej logiczny segment. Nawet jeśli komputer trafi do właściwego VLAN-u, serwer plików nadal sprawdza uprawnienia użytkownika.'],
            ['Półdupleks i pełny dupleks', 'W historycznym współdzielonym Ethernecie CSMA/CD pozwalał wykryć kolizję, przerwać nadawanie i ponowić próbę po losowym czasie. Na współczesnym łączu pełnodupleksowym oba końce nadają jednocześnie w oddzielnych kierunkach, więc CSMA/CD nie jest potrzebny.']
        ],
        example: ['Ile bajtów zajmuje ramka?',
            'Pakiet IP ma 1500 bajtów. Bez tagu dodaj 6 + 6 + 2 bajty nagłówka i 4 bajty FCS. Wynik to 1518 bajtów.',
            'Z jednym tagiem 802.1Q ta sama ramka zajmie 1522 bajty. Preambuła i SFD pozostają poza obliczeniem.',
            'Gdy pakiet IP zajmuje 40 bajtów, w ramce bez tagu potrzeba 6 bajtów dopełnienia. Ramka osiągnie minimalną długość 64 bajtów.'],
        takeaway: 'MTU 1500 określa rozmiar przenoszonego pakietu IP. Cała ramka Ethernet zawiera jeszcze pola warstwy łącza.',
        refs: ['ieee',894,'ethernet']
    }
}
