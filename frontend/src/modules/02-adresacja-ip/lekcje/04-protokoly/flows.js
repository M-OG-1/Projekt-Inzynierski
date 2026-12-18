const send = (name, packet, note) => ({name, packet, note, direction: 'send'})
const back = (...args) => ({...send(...args), direction: 'back'})
const local = (...args) => ({...send(...args), direction: 'local'})
const lost = (...args) => ({...send(...args), direction: 'lost'})

const syn = send('SYN', '51234 → 443 · Seq 100', 'Klient wybiera numer początkowy. Flaga SYN zajmuje jeden numer sekwencyjny.')
const data = send('Pierwsze 100 B', 'Seq 101 · Len 100', 'W otwartym połączeniu ten segment przenosi bajty 101–200.')
const ack = back('Potwierdzenie', 'ACK 201', 'Serwer czeka na bajt 201. ACK wskazuje następny oczekiwany bajt, a nie numer segmentu.')
const audio = n => send('Dźwięk ' + n, 'UDP 5000 → 5004 · RTP #' + n, 'Numer pochodzi z RTP. Sam nagłówek UDP nie zawiera numeru sekwencyjnego.')
const query = send('ARP Request', 'FF:FF:FF:FF:FF:FF', 'Kto ma 192.168.1.50? Wszystkie stacje w tej domenie rozgłoszeniowej otrzymują ramkę.')
const echo = send('Echo Request', 'Typ 8 · Kod 0 · ID 42 · Seq 1', 'Ping wysyła żądanie ICMPv4. Identyfikator i numer sekwencji pozwolą dopasować odpowiedź.')
const server = 'Serwer · .50'

export const flows = {
    TCP: {
        title: 'Transmission Control Protocol',
        facts: 'Warstwa 4 · numer protokołu 6 · nagłówek 20–60 B',
        intro: 'TCP dostarcza aplikacji uporządkowany strumień bajtów. Okno odbiorcy ogranicza ilość danych w locie, a kontrola przeciążenia dostosowuje tempo do warunków w sieci.',
        fields: 'Porty, Seq, ACK, flagi, okno, suma kontrolna i opcje. HTTPS przez TCP używa zwykle portu 443, a SSH portu 22. Szyfrowanie HTTPS zapewnia TLS.',
        cases: [
            ['Nawiązanie połączenia · 3-way handshake', server, [syn,
                back('SYN + ACK', 'Seq 300 · ACK 101', 'Serwer potwierdza SYN klienta i podaje własny numer początkowy.'),
                send('ACK', 'Seq 101 · ACK 301', 'Po otrzymaniu ACK serwer przechodzi do stanu ESTABLISHED. Obie strony mogą przesyłać dane.'),
            ]],
            ['Utrata segmentu', server, [
                data, ack,
                lost('Utrata 100 B', 'Seq 201 · Len 100', 'Segment ginie po drodze. Serwer nie może potwierdzić brakujących bajtów.'),
                local('Upływa czas oczekiwania', 'RTO', 'Nadawca nie otrzymał potwierdzenia na czas. W tym przykładzie uruchamia retransmisję po upływie limitu.'),
                send('Retransmisja', 'Seq 201 · Len 100', 'TCP ponawia wysyłkę tych samych bajtów z tym samym numerem.'),
                back('Dostarczono 200 B', 'ACK 301', 'Odbiorca ma już wszystkie bajty do 300 włącznie. Porównaj to z utratą datagramu w UDP.'),
            ]],
            ['Zamknięcie', server, [
                send('FIN + ACK', 'Seq 301 · ACK 301', 'Klient kończy wysyłanie, ale nadal może odbierać dane. FIN zużywa jeden numer.'),
                back('ACK', 'Seq 301 · ACK 302', 'Serwer potwierdza koniec strumienia klienta.'),
                back('FIN + ACK', 'Seq 301 · ACK 302', 'Serwer także kończy wysyłanie danych.'),
                send('Ostatni ACK', 'Seq 302 · ACK 302', 'Klient pozostaje chwilowo w TIME_WAIT. Nagłe przerwanie sesji sygnalizuje flaga RST.'),
            ]],
        ],
    },
    UDP: {
        title: 'User Datagram Protocol',
        facts: 'Warstwa 4 · numer protokołu 17 · nagłówek 8 B',
        intro: 'UDP zachowuje granice wiadomości. Wysyła datagramy bez uzgadniania połączenia i nie gwarantuje dostarczenia ani kolejności.',
        fields: 'Port źródłowy, port docelowy, długość i suma kontrolna. Każde pole ma 16 bitów. Przykłady to DNS, DHCP (67/68) i QUIC (np. HTTP/3 na porcie 443).',
        cases: [
            ['Utrata datagramu', server, [audio(1),
                lost('Brak fragmentu 2', 'RTP #2 · utrata', 'UDP nie oczekuje ACK i sam nie ponowi wysyłki.'),
                audio(3), local('Odtwarzanie', '1 · luka · 3', 'Aplikacja może zamaskować przerwę. W rozmowie na żywo spóźniony fragment bywa bezużyteczny.'),
            ]],
            ['Zmiana kolejności', server, [audio(1), audio(3), audio(2),
                local('Bufor odbiorcy', '1, 3, 2 → 1, 2, 3', 'Bufor aplikacji może odtworzyć kolejność według numerów RTP, o ile dane dotrą przed terminem odtworzenia.'),
            ]],
            ['DNS', 'DNS · .50', [
                send('Zapytanie A', '53001 → 53 · ID 17', 'Klient pyta o adres IPv4 dla hosta lab.example. To przykład DNS przez UDP.'),
                back('Odpowiedź DNS', '53 → 53001 · ID 17', 'Odpowiedź zawiera 192.0.2.15. ID dopasowuje wiadomości DNS. To odpowiedź aplikacji, nie potwierdzenie UDP. DNS może również korzystać z TCP.'),
            ]],
        ],
    },
    ARP: {
        title: 'Address Resolution Protocol',
        facts: 'Łącze lokalne · EtherType 0x0806 · bez portów',
        intro: 'W sieci Ethernet ARP ustala adres MAC następnego skoku dla IPv4. Host najpierw sprawdza trasę i pamięć podręczną. IPv6 używa do tego NDP.',
        fields: 'Zapytanie i odpowiedź zawierają adresy sprzętowe i protokołowe oraz kod operacji. ARP działa bezpośrednio w ramce Ethernet. Router nie przekazuje lokalnego rozgłoszenia ARP dalej.',
        cases: [
            ['W tej samej sieci', 'Host · .50', [query,
                back('ARP Reply', '192.168.1.50 → 02:00:00:00:00:50', 'Właściciel adresu odpowiada bezpośrednio klientowi. Klient zapisuje powiązanie w pamięci ARP.'),
                send('Ramka do hosta', 'MAC …:50 · IP 192.168.1.50', 'Adres IP i docelowy MAC wskazują tę samą stację.'),
            ]],
            ['Poza podsiecią', 'Brama · .1', [
                local('Wybór trasy', 'Cel 192.0.2.15', 'Cel leży poza 192.168.1.0/24. W tej symulacji pasuje trasa domyślna przez 192.168.1.1.'),
                send('ARP Request · broadcast', 'Kto ma 192.168.1.1?', 'Klient szuka MAC bramy, bo do niej musi wysłać pierwszą ramkę.'),
                back('ARP Reply · unicast', '192.168.1.1 → 02:00:00:00:00:01', 'Brama odpowiada adresem swojego interfejsu LAN.'),
                send('Ramka do bramy', 'MAC …:01 · IP 192.0.2.15', 'Adres IP pozostaje adresem zdalnego celu. Router zbuduje nową ramkę na kolejnym łączu.'),
            ]],
            ['Wpis w pamięci', 'Host · .50', [
                local('Trafienie w pamięci ARP', '.50 → 02:00:00:00:00:50', 'Ważny wpis pozwala pominąć zapytanie rozgłoszeniowe.'),
                send('Wysyłka bez zapytania', 'MAC …:50 · IP 192.168.1.50', 'Po wygaśnięciu wpisu host może ponownie sprawdzić powiązanie.'),
            ]],
        ],
    },
    ICMP: {
        title: 'Internet Control Message Protocol',
        facts: 'Warstwa 3 · numer protokołu IPv4 1 · bez portów',
        intro: 'ICMPv4 przenosi komunikaty kontrolne i błędy wewnątrz IPv4. Ping mierzy czas w obie strony (RTT). Odpowiedź nie potwierdza dostępności konkretnej usługi.',
        fields: 'Typ określa komunikat, kod doprecyzowuje przyczynę, a suma kontrolna pomaga wykryć uszkodzenia. Typ 3 oznacza nieosiągalność celu, np. kod 3 dotyczy portu UDP.',
        cases: [
            ['Ping', server, [echo,
                back('Echo Reply', 'Typ 0 · Kod 0 · ID 42 · Seq 1', 'Odpowiedź pasuje do żądania. Symulowany RTT wynosi 12 ms.'),
            ]],
            ['Wyczerpany TTL', 'Brama · .1', [
                send('Pakiet do 192.0.2.15', 'Echo Request · TTL 1', 'Pierwszy router przed przekazaniem pakietu zmniejsza TTL o jeden.'),
                back('Time Exceeded', 'Typ 11 · Kod 0', 'TTL spadł do zera. Router odrzuca pakiet i informuje nadawcę. Traceroute wykorzystuje tę zasadę do wykrywania kolejnych skoków.'),
            ]],
            ['Brak odpowiedzi', server, [echo,
                local('Limit czasu', 'Wysłano 1 · odebrano 0', 'Przyczyną może być filtr ICMP, utrata pakietu lub niedostępność hosta. Sam wynik nie rozstrzyga, czy działa serwer WWW.'),
            ]],
        ],
    },
}