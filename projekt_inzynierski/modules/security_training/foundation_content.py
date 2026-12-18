"""Oceniane ćwiczenia 01–03: utworzone pod *aktualny* program nauki React.

Nie używamy starych s01/s02 z Firewall: tamte zadania dotyczą innego programu.
Wszystkie klucze odpowiedzi pozostają na serwerze. Scenariusze są fikcyjne.
"""
from .content import one, several, order, exercise


def q(exid, title, difficulty, scenario, questions, goal):
    # W nowych zadaniach są cztery kryteria po 25 punktów = 100 punktów.
    for question in questions:
        question['weight'] = 25
    return exercise(exid, title, difficulty, scenario, questions, goal)


FOUNDATION_EXERCISES = {
    'foundation-01-01': q('foundation-01-01', 'Model OSI i TCP/IP — analiza komunikacji', 'podstawowy',
        'Dwie karty przeglądarki otwierają portal firmowy. Przeanalizuj, jak warstwy sieciowe identyfikują usługę oraz urządzenie.', [
        one('c1','W której warstwie OSI znajduje się numer portu TCP?', ['Fizycznej','Transportowej','Sieciowej','Łącza danych'],1,'Porty TCP/UDP należą do warstwy transportowej; IP opisuje warstwę sieciową.'),
        one('c2','Która warstwa OSI wykorzystuje adres IP przy przekazywaniu pakietu?', ['Sieciowa','Prezentacji','Sesji','Fizyczna'],0,'Adresy IP służą warstwie sieciowej do identyfikacji źródła i celu pakietu.'),
        several('c3','Które stwierdzenia o jednostkach danych są prawdziwe?', ['Warstwa łącza danych przesyła ramki','Warstwa sieciowa operuje pakietami IP','Warstwa transportowa nie ma żadnych nagłówków','Warstwa fizyczna dotyczy przesyłania bitów'],[0,1,3],'Ramka, pakiet IP, segment/datagram oraz bity to nazwy opisujące różne poziomy komunikacji.'),
        one('c4','Dwie sesje TCP łączą się z tym samym serwerem i portem HTTPS. Co może je odróżniać na komputerze klienta?', ['Różne porty źródłowe','Inny format adresu MAC serwera','Dwie maski sieci dla tego samego hosta','Inne nazwy modelu OSI'],0,'W typowym przypadku sesje rozróżnia m.in. port źródłowy, przy tym samym adresie i porcie serwera.'),
    ], 'Potrafisz przypisać adresy, porty i jednostki danych do właściwych warstw.'),
    'foundation-01-02': q('foundation-01-02', 'Topologie i punkty awarii', 'sredni',
        'Administrator sprawdza skutki uszkodzenia przewodu i centralnego urządzenia w sieci biurowej.', [
        one('c1','W topologii gwiazdy wszystkie stanowiska łączą się przez jedno centralne urządzenie. Co jest wspólnym punktem awarii?', ['Przewód pojedynczego stanowiska','Centralny przełącznik','Przeglądarka pracownika','Adres DNS'],1,'Awaria centralnego przełącznika może odłączyć wszystkie zależne od niego stanowiska.'),
        one('c2','Uszkodzony jest przewód tylko jednego komputera w gwieździe. Jaki skutek jest najbardziej prawdopodobny?', ['Odłączenie jednego komputera','Przerwanie całej sieci bez wyjątków','Awaria wszystkich routerów','Zmiana masek IPv4'],0,'Uszkodzenie odcinka do stanowiska zwykle dotyczy tego stanowiska, nie wszystkich portów przełącznika.'),
        several('c3','Które rozwiązania mogą zachować łączność po awarii pojedynczego łącza lub przełącznika?', ['Alternatywna trasa między węzłami i mechanizm jej wyboru','Drugie niezależne urządzenie centralne z zapasowym łączem','Usunięcie wszystkich zapasowych połączeń','Sama dokumentacja kabli, bez dodatkowych dróg komunikacji'],[0,1],'Zapasowa trasa i niezależny przełącznik mogą utrzymać łączność, jeżeli sprzęt i protokoły potrafią z nich skorzystać. Dokumentacja przyspiesza diagnozę, ale sama nie zapewnia redundancji.'),
        one('c4','Czym różni się topologia fizyczna od logicznej?', ['Fizyczna opisuje połączenia i urządzenia, logiczna organizację przepływu danych','Logiczna opisuje tylko długość kabli','Fizyczna opisuje hasła kont','Nie istnieje taka różnica'],0,'Topologia fizyczna opisuje rzeczywiste łącza, a logiczna sposób organizacji komunikacji.'),
    ], 'Umiesz ocenić zasięg awarii i znaczenie redundancji.'),
    'foundation-01-03': q('foundation-01-03', 'Hub, switch i router — dobór urządzenia', 'sredni',
        'W biurze komputer i drukarka są w jednym segmencie Ethernet, natomiast serwer znajduje się w innej podsieci.', [
        one('c1','Które urządzenie zwykle podejmuje decyzję o przesłaniu ramki na podstawie tablicy adresów MAC?', ['Hub','Przełącznik','Serwer DNS','Modem analogowy'],1,'Przełącznik uczy się adresów MAC na portach i przekazuje ramki w danym VLAN-ie.'),
        one('c2','Co zrobi typowy przełącznik z ramką o nieznanym docelowym MAC?', ['Rozgłosi ją na dozwolone porty VLAN-u poza wejściowym','Zawsze usunie ją bez próby','Przekaże tylko do serwera DNS','Zmieni docelowy adres IP'],0,'Nieznany unicast jest zwykle zalewany na pozostałe porty w ramach tej samej domeny L2.'),
        one('c3','Co jest typową rolą routera?', ['Wyznaczanie przekazywania pakietów między sieciami IP','Przypisywanie adresów MAC portom switcha','Zapewnianie zasilania monitorowi','Zastępowanie szyfrowania TLS'],0,'Router kieruje pakiety IP pomiędzy sieciami na podstawie tablicy routingu.'),
        several('c4','Które zdania są zgodne z opisem urządzeń z lekcji?', ['Hub powiela sygnał na inne porty','Switch uczy się źródłowych adresów MAC','Router zawsze zmienia port HTTPS na 80','Host do zdalnej podsieci zwykle wysyła ramkę do MAC bramy'],[0,1,3],'Hub działa jako repeater; switch uczy się MAC; dla zdalnego celu host używa zwykle bramy.'),
    ], 'Wiesz, gdzie szukać awarii na podstawie funkcji huba, przełącznika i routera.'),
    'foundation-01-04': q('foundation-01-04', 'Ethernet, VLAN i diagnostyka ramki', 'zaawansowany',
        'Na przełączniku pojawia się dużo błędów ramek, a komputer po przeniesieniu trafia do sieci gości.', [
        one('c1','Jaką funkcję ma pole FCS w ramce Ethernet?', ['Pomaga wykrywać uszkodzenie ramki','Przechowuje hasło Wi-Fi','Wskazuje adres IP routera','Przydziela adres DHCP'],0,'FCS to suma kontrolna służąca do wykrywania błędów ramki na łączu.'),
        one('c2','Do czego służy pole EtherType w ramce Ethernet II?', ['Identyfikuje przenoszony protokół','Oznacza nazwę użytkownika','Wskazuje poziom sygnału Wi-Fi','Jest numerem portu TCP'],0,'EtherType pozwala rozpoznać typ danych w polu ładunku ramki, np. IPv4 lub IPv6.'),
        several('c3','Które stwierdzenia dotyczące VLAN i 802.1X są poprawne?', ['Znacznik 802.1Q przenosi identyfikator VLAN','802.1X może kontrolować dostęp do portu sieciowego','Sam podłączony kabel zawsze oznacza autoryzowany dostęp','Błędny VLAN może skierować hosta do innej sieci'],[0,1,3],'VLAN grupuje ruch logicznie, a 802.1X może egzekwować dopuszczenie do sieci.'),
        one('c4','Port ma aktywne łącze, ale użytkownik otrzymał adres z VLAN-u gościnnego. Co sprawdzić w pierwszej kolejności?', ['Przypisanie VLAN i wynik uwierzytelnienia na porcie','Rozdzielczość ekranu','Wersję przeglądarki','Długość hasła do poczty'],0,'Fizyczny link nie potwierdza właściwej segmentacji ani przyznania dostępu.'),
    ], 'Rozumiesz rolę pól Ethernet i kontrolę dostępu na łączu.'),
    'foundation-02-01': q('foundation-02-01', 'Adres IPv4 i maska CIDR', 'podstawowy',
        'Komputer ma adres 192.168.10.150/26. Sprawdź jego lokalny zakres adresów.', [
        one('c1','Jaki jest adres sieci tego komputera?', ['192.168.10.0','192.168.10.128','192.168.10.150','192.168.10.192'],1,'Prefiks /26 tworzy bloki po 64 adresy. Adres .150 należy do bloku .128–.191.'),
        one('c2','Jaki jest adres rozgłoszeniowy tej podsieci?', ['192.168.10.129','192.168.10.190','192.168.10.191','192.168.10.255'],2,'Ostatni adres bloku .128–.191 to adres rozgłoszeniowy .191.'),
        one('c3','Czy drukarka 192.168.10.160 jest w tej samej sieci /26?', ['Tak','Nie'],0,'Adres .160 mieści się w bloku 192.168.10.128/26.'),
        one('c4','Do którego urządzenia host zwykle kieruje ramkę, gdy chce dotrzeć do 192.168.10.70 i nie ma bardziej szczegółowej trasy?', ['Do bramy domyślnej','Bezpośrednio do MAC drukarki','Do wszystkich hostów bez ARP','Do innego portu swojej karty'],0,'Serwer .70 leży poza /26; zwykle potrzebna jest brama domyślna.'),
    ], 'Potrafisz obliczyć granice podsieci i podjąć decyzję o użyciu bramy.'),
    'foundation-02-02': q('foundation-02-02', 'FLSM i VLSM — przydzielanie podsieci', 'sredni',
        'Firma ma pulę /24 i planuje podsieci dla działów o różnych wymaganiach.', [
        one('c1','Ile użytecznych adresów hostów typowo zapewnia podsieć IPv4 /26?', ['30','62','126','254'],1,'Blok /26 zawiera 64 adresy, z których zwykle 62 można przydzielić hostom.'),
        one('c2','Ile użytecznych adresów hostów zapewnia standardowa sieć /27?', ['14','16','30','32'],2,'Blok /27 to 32 adresy, typowo 30 adresów dla hostów.'),
        one('c3','Która metoda pozwala przydzielić różne rozmiary podsieci w jednej puli?', ['VLSM','FLSM z jednakową maską','ARP','ICMP'],0,'VLSM oznacza użycie masek o zmiennej długości, zgodnie z wymaganiami działów.'),
        several('c4','Które zasady stosujemy przy projektowaniu VLSM?', ['Przydzielaj większe bloki w pierwszej kolejności','Dbaj o granice bloków wynikające z prefiksu','Dopuszczaj nakładanie się podsieci dwóch działów','Zostaw wolne bloki na przyszłą rozbudowę'],[0,1,3],'Podsieci muszą być rozłączne i zaczynać się na poprawnych granicach; warto zachować wolne pule.'),
    ], 'Znasz liczbę hostów, rozmiary bloków i reguły poprawnego przydziału VLSM.'),
    'foundation-02-03': q('foundation-02-03', 'IPv6 — zapis i rodzaje adresów', 'sredni',
        'Administrator porównuje skrócone adresy IPv6 w dokumentacji z logami.', [
        one('c1','Z ilu bitów składa się adres IPv6?', ['32','64','128','256'],2,'IPv6 ma 128 bitów, zapisanych zwykle jako osiem grup po 16 bitów.'),
        one('c2','Który zapis odpowiada adresowi 2001:0db8:0:0:0:0:0:5?', ['2001:db8::5','2001:db8::4','2001:db8:5::','2001:db8::5::'],0,'Wiele grup zera można zastąpić jednym ::; wiodące zera grup można pominąć.'),
        one('c3','Jaką rolę pełni adres typu fe80::/10?', ['Komunikacja link-local na lokalnym łączu','Globalne trasowanie każdego pakietu','Maska podsieci IPv4','Rozgłoszenie IPv6'],0,'Adresy link-local służą do komunikacji w obrębie łącza i nie są globalnie routowane.'),
        several('c4','Które zasady skracania IPv6 są poprawne?', ['Wiodące zera w grupie można pominąć','Podwójne :: można użyć najwyżej raz','Adres ma zawsze cztery grupy po skróceniu','Wartość adresu nie zmienia się po prawidłowym skróceniu'],[0,1,3],'Prawidłowa kompresja nie zmienia wartości 128-bitowego adresu; :: występuje najwyżej jeden raz.'),
    ], 'Potrafisz interpretować IPv6, skróty i rodzaje adresów.'),
    'foundation-02-04': q('foundation-02-04', 'TCP, UDP, ARP i ICMP', 'sredni',
        'Administrator analizuje nawiązywanie połączenia HTTPS i brak odpowiedzi ping.', [
        order('c1','Wskaż kolejność trójetapowego ustanawiania TCP.', ['Klient wysyła ACK','Serwer odpowiada SYN + ACK','Klient wysyła SYN'],[2,1,0],'Połączenie TCP otwiera typowo wymiana SYN → SYN+ACK → ACK.'),
        one('c2','Który protokół służy do ustalenia MAC następnego skoku w lokalnej sieci IPv4?', ['TCP','ARP','TLS','DNS'],1,'ARP mapuje adres IPv4 na MAC sąsiada na lokalnym łączu.'),
        one('c3','Który protokół przenosi Echo Request i Echo Reply?', ['HTTP','UDP','ICMP','Ethernet VLAN'],2,'Ping wykorzystuje komunikaty ICMP Echo Request/Reply.'),
        several('c4','Które zdania o TCP i UDP są poprawne?', ['TCP retransmituje brakujące dane','UDP zachowuje granice datagramów','UDP zawsze prowadzi trójetapowy handshake','Samo TCP nie szyfruje treści'],[0,1,3],'TCP oferuje niezawodny strumień, UDP datagramy; szyfrowanie HTTPS wymaga TLS.'),
    ], 'Rozpoznajesz role podstawowych protokołów i przebieg połączenia.'),
    'foundation-02-05': q('foundation-02-05', 'DHCP, DNS i NAT/PAT', 'zaawansowany',
        'Pracownik otwiera portal przez HTTPS po podłączeniu laptopa do nowej sieci.', [
        order('c1','Ułóż podstawową wymianę DHCPv4 DORA.', ['ACK','Offer','Discover','Request'],[2,1,3,0],'W uproszczeniu: klient Discover, serwer Offer, klient Request, serwer ACK.'),
        one('c2','Co określa TTL odpowiedzi DNS w pamięci podręcznej?', ['Jak długo może być wykorzystywana zapisana odpowiedź','Maksymalną długość kabla','Numer portu TCP','Czas dzierżawy DHCP'],0,'TTL DNS dotyczy ważności zapamiętanego wyniku i nie jest czasem dzierżawy DHCP.'),
        one('c3','Co pozwala wielu komputerom współdzielić publiczny adres IP przy PAT?', ['Mapowanie portów i protokołu w połączeniach','Zmiana nazw domen przy każdym pakiecie','Szyfrowanie haseł w ramce','Zastąpienie adresów IP przez MAC'],0,'PAT rozróżnia połączenia mapowaniem adresu i portu z uwzględnieniem protokołu.'),
        several('c4','Które stwierdzenia o usługach są poprawne?', ['DNS wykorzystuje rekord A dla IPv4','DHCPv4 używa UDP/67 i UDP/68','HTTPS przez TCP typowo używa portu 443','NAT automatycznie szyfruje transmisję'],[0,1,2],'DHCP dostarcza konfigurację, DNS rozwiązuje nazwy, NAT/PAT tłumaczy adresy/porty, a HTTPS używa TLS.'),
    ], 'Potrafisz prześledzić konfigurację IP, DNS, translację i dostęp do portalu.'),
    'foundation-03-01': q('foundation-03-01', 'Triada CIA i ciągłość działania', 'podstawowy',
        'Sklep internetowy doświadczył trzech różnych problemów: wycieku danych, zmiany zamówienia i awarii płatności.', [
        one('c1','Osoba nieuprawniona widzi adres dostawy klienta. Który cel bezpieczeństwa ucierpiał?', ['Dostępność','Poufność','Integralność','Skalowalność'],1,'Poufność oznacza ochronę informacji przed nieuprawnionym dostępem.'),
        one('c2','Potwierdzenie podaje 2 sztuki, a baza danych błędnie zawiera 20. Co jest naruszone?', ['Integralność','Dostępność','Poufność','Routing'],0,'Integralność odnosi się do poprawności i niezmienności danych bez uprawnienia.'),
        one('c3','Klient nie może zakończyć płatności mimo działania strony głównej. Jaki cel ucierpiał?', ['Poufność','Integralność','Dostępność','Uwierzytelnianie'],2,'Dostępność należy oceniać dla całej usługi, a nie tylko strony startowej.'),
        several('c4','Które stwierdzenia o RTO i RPO są poprawne?', ['RTO określa docelowy czas przywrócenia usługi','RPO określa dopuszczalny odstęp utraconego stanu danych','RPO jest automatycznie równe liczbie zamówień','Po odtworzeniu trzeba zweryfikować dane i działanie usług'],[0,1,3],'RTO dotyczy czasu odtworzenia, RPO granicy danych; po odtworzeniu niezbędna jest weryfikacja.'),
    ], 'Rozpoznajesz trzy cele bezpieczeństwa oraz RTO i RPO.'),
    'foundation-03-02': q('foundation-03-02', 'Zagrożenia, podatności i analiza ryzyka', 'sredni',
        'Dwa działy korzystają z identycznego przełącznika; awaria zasilania ma dla nich inne skutki.', [
        one('c1','Co jest w tej sytuacji zagrożeniem?', ['Możliwa przerwa w zasilaniu przełącznika','Brak dokumentu w przeglądarce','Nazwa pliku z raportem','Kolor przełącznika'],0,'Zagrożenie to zdarzenie mogące spowodować szkodę, np. awaria zasilania.'),
        one('c2','Co może być podatnością zwiększającą skutek tego zagrożenia?', ['Brak zasilania awaryjnego dla kluczowego urządzenia','Dodatkowy sprawny UPS','Regularny test awaryjny','Dodatkowa droga transmisji'],0,'Brak zabezpieczenia lub redundancji może zwiększać podatność usługi na zagrożenie.'),
        one('c3','W uproszczonej macierzy P × S prawdopodobieństwo wynosi 2, a skutek 3. Jaki jest wynik?', ['5','6','8','9'],1,'W pomocniczej macierzy 2 × 3 = 6. Wynik należy rozpatrywać razem z opisem konsekwencji.'),
        several('c4','Jakie dane pomagają sensownie ocenić ryzyko przestoju?', ['Częstość i czas wcześniejszych awarii','Skutki dla kluczowych procesów','Zależności od przełącznika i routera','Sam iloczyn w macierzy bez opisu konsekwencji'],[0,1,2],'Analiza ryzyka uwzględnia częstość, wpływ na usługi i zależności, nie tylko jedną liczbę.'),
    ], 'Rozróżniasz zagrożenie, podatność, skutki i uproszczoną ocenę ryzyka.'),
    'foundation-03-03': q('foundation-03-03', 'Tożsamość i minimalne uprawnienia', 'zaawansowany',
        'Pracownica działu kadr przez pięć dni zastępuje kolegę i zatwierdza wnioski urlopowe jego zespołu.', [
        one('c1','Który mechanizm najpierw sprawdza, kim jest zalogowana osoba?', ['Uwierzytelnianie','Autoryzacja','NAT','ARP'],0,'Uwierzytelnienie potwierdza tożsamość, autoryzacja rozstrzyga dostęp do zasobu.'),
        one('c2','Co oznacza zasada najmniejszych uprawnień dla tego zastępstwa?', ['Dostęp tylko do wniosków określonego zespołu na potrzebny okres','Pełny dostęp do wszystkich list płac','Wspólne konto wszystkich pracowników','Uprawnienia bez daty końcowej'],0,'Uprawnienia mają odpowiadać konkretnym zadaniom, zasobom i czasowi.'),
        one('c3','Po upływie pięciu dni sesja nadal jest aktywna. Czy backend powinien przyjąć kolejne zatwierdzenie?', ['Tak, bo nadal widać przycisk','Nie, powinien ponownie sprawdzić aktualną autoryzację','Tak, jeśli pracownik zna hasło','Tak, jeśli sieć ma VPN'],1,'Ważna sesja nie zastępuje kontroli uprawnień dla konkretnej operacji.'),
        several('c4','Co wzmacnia rozliczalność i kontrolę dostępu?', ['Osobne konto pracownika','Logi operacji wraz z czasem i zasobem','Sprawdzanie uprawnień przez serwer','Ukrycie przycisku w React jako jedyne zabezpieczenie'],[0,1,2],'Decyzję o dostępie egzekwuje backend; audyt wiąże działanie z użytkownikiem, zasobem i czasem.'),
    ], 'Rozumiesz uwierzytelnianie, autoryzację, czasowość dostępu i rozliczalność.'),
}
