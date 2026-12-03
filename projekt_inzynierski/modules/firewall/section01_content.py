"""Sekcja S01: autorskie materiały dydaktyczne (wersja 1.0).

Treści są niezależne od silnika oceniania i nie zawierają odpowiedzi
przypisanych do konkretnych ćwiczeń. Można je udostępnić uczniowi.
"""

SECTION_01_LESSONS = {
    "s01-l01": {
        "id": "s01-l01",
        "title": "Adres IPv4 i maska CIDR",
        "estimated_minutes": 20,
        "introduction": (
            "Adres IPv4 określa interfejs logiczny w sieci. Żeby poprawnie filtrować ruch, "
            "trzeba umieć rozpoznać, którą część adresu opisuje prefiks sieciowy, "
            "a którą identyfikator hosta."
        ),
        "blocks": [
            {
                "heading": "Struktura adresu IPv4",
                "paragraphs": [
                    "Adres IPv4 składa się z 32 bitów, które zapisuje się najczęściej jako cztery liczby dziesiętne od 0 do 255 rozdzielone kropkami, np. 192.168.10.25. Sam adres nie mówi jednak, jak duża jest podsieć; do tego potrzebna jest maska lub długość prefiksu.",
                    "Zapis 192.168.10.25/24 oznacza 24 bity części sieciowej i 8 bitów części hosta. Odpowiada mu maska 255.255.255.0. Adres sieci jest wyznaczany przez wyzerowanie bitów części hosta, a adres rozgłoszeniowy przez ustawienie ich na 1."
                ],
                "example": {
                    "title": "Przykład krok po kroku: 192.168.10.25/24",
                    "steps": [
                        "Maska /24 wskazuje, że pierwsze 24 bity identyfikują podsieć.",
                        "Zerowanie ośmiu bitów części hosta daje adres sieci 192.168.10.0.",
                        "Ustawienie tych ośmiu bitów na 1 daje adres rozgłoszeniowy 192.168.10.255.",
                        "W typowej sieci /24 adresy hostów to 192.168.10.1–192.168.10.254."
                    ]
                },
                "note": "Nie przypisuj adresu sieci ani rozgłoszeniowego zwykłemu hostowi w typowej podsieci /24. Podsieci /31 i trasy /32 mają specjalne zastosowania i nie podlegają temu uproszczeniu."
            },
            {
                "heading": "Sprawdzanie przynależności do podsieci",
                "paragraphs": [
                    "Dwa adresy należą do tej samej podsieci wtedy, gdy po zastosowaniu odpowiedniego prefiksu otrzymujemy ten sam adres sieci. Nie wystarczy porównać pierwszych trzech oktetów: w sieciach /26, /27 i /28 granica może przebiegać w obrębie czwartego oktetu.",
                    "Dla adresu 10.0.5.70/26 sieć rozpoczyna się od 10.0.5.64, a kończy adresem rozgłoszeniowym 10.0.5.127. Adres 10.0.5.130 należy już do innej podsieci, mimo że pierwsze trzy oktety są identyczne."
                ],
                "example": {
                    "title": "Przykład z /26",
                    "steps": [
                        "Prefiks /26 pozostawia 6 bitów dla hostów, czyli 64 adresy w bloku.",
                        "Bloki czwartego oktetu rozpoczynają się od 0, 64, 128 i 192.",
                        "Adres 10.0.5.70 mieści się w bloku 64–127, zatem ma adres sieci 10.0.5.64/26."
                    ]
                },
                "note": "Liczba adresów w podsieci to 2^(32−prefiks). Liczba zwykłych adresów hostów to zazwyczaj o dwa mniej, ale nie stosuj tej reguły bez wyjątku do /31 i /32."
            }
        ],
        "summary": [
            "IPv4 ma 32 bity; długość prefiksu CIDR określa część sieciową.",
            "Adres sieci i broadcast należy obliczać z maski, a nie odgadywać po wyglądzie IP.",
            "Adresy tej samej podsieci porównuj po wyznaczeniu adresu sieci."
        ],
        "references": ["RFC 791 — Internet Protocol", "RFC 4632 — Classless Inter-domain Routing (CIDR)", "RFC 3021 — /31 Point-to-Point Links"]
    },
    "s01-l02": {
        "id": "s01-l02",
        "title": "Podsieci i komunikacja",
        "estimated_minutes": 20,
        "introduction": (
            "Adresacja decyduje o tym, czy nadawca traktuje adres odbiorcy jako lokalny, "
            "czy też kieruje pakiet do bramy. Ten wybór poprzedza filtrowanie na urządzeniu pośredniczącym."
        ),
        "blocks": [
            {
                "heading": "Ruch lokalny a ruch routowany",
                "paragraphs": [
                    "Host porównuje docelowy adres IPv4 z własnymi trasami. W uproszczonej sieci laboratoryjnej z jedną podsiecią i domyślną bramą: jeśli odbiorca należy do podsieci lokalnej, host może próbować dostarczenia bezpośrednio; jeśli należy do innej, wybiera bramę domyślną.",
                    "W rzeczywistych systemach decyzja wynika z tablicy routingu i reguły najdłuższego dopasowania prefiksu. Dlatego sama przynależność do podsieci jest użytecznym modelem dydaktycznym, ale nie zastępuje analizy tras statycznych i dynamicznych."
                ],
                "example": {
                    "title": "Przykład: stacja 192.168.30.10/27",
                    "steps": [
                        "Host należy do sieci 192.168.30.0/27, obejmującej adresy 192.168.30.0–31.",
                        "Połączenie do 192.168.30.20 jest lokalne.",
                        "Połączenie do 192.168.30.40 wymaga trasy do innej sieci, w uproszczonym modelu przez bramę domyślną.",
                        "Sam fakt wysłania pakietu do bramy nie oznacza, że router posiada dalszą trasę lub że firewall dopuści ruch."
                    ]
                },
                "note": "Rozróżniaj 'pakiet zostanie skierowany do bramy' od 'połączenie się powiedzie'. To dwa odrębne stwierdzenia."
            },
            {
                "heading": "Zadania bramy i urządzenia filtrującego",
                "paragraphs": [
                    "Brama przekazuje ruch między podsieciami zgodnie z tablicą routingu. Zapora sieciowa może dodatkowo zezwalać, odrzucać lub blokować określone przepływy. Te funkcje mogą działać w jednym urządzeniu, ale pojęciowo nie są tożsame.",
                    "Podczas analizy problemu należy ustalić kolejno: adres źródłowy, maskę, adres docelowy, trasę wybraną przez nadawcę, możliwość przekazania pakietu i ewentualne reguły bezpieczeństwa na ścieżce."
                ],
                "example": {
                    "title": "Diagnostyka niedostępnego serwera",
                    "steps": [
                        "Sprawdź, czy adres i prefiks hosta są poprawne.",
                        "Ustal, czy adres serwera jest lokalny czy zdalny względem hosta.",
                        "Jeśli serwer jest w innej sieci, sprawdź konfigurację bramy oraz trasę.",
                        "Dopiero następnie analizuj reguły zapory i usługę docelową."
                    ]
                }
            }
        ],
        "summary": [
            "Ruch do innej podsieci w prostym modelu jest kierowany do bramy.",
            "Przekazanie do bramy nie gwarantuje dostarczenia pakietu.",
            "Routing i filtrowanie bezpieczeństwa są osobnymi etapami analizy."
        ],
        "references": ["RFC 1812 — Requirements for IP Version 4 Routers", "RFC 4632 — CIDR"]
    },
    "s01-l03": {
        "id": "s01-l03",
        "title": "Model przepływu pakietu",
        "estimated_minutes": 25,
        "introduction": (
            "Reguły zapory analizują wybrane pola ruchu. Zanim użytkownik skonfiguruje firewall, "
            "musi wiedzieć, jakie dane opisują komunikację i gdzie mogą być sprawdzane."
        ),
        "blocks": [
            {
                "heading": "Pola opisujące przepływ",
                "paragraphs": [
                    "Minimalny opis pakietu IPv4 obejmuje adres źródłowy, adres docelowy oraz numer protokołu, np. TCP, UDP albo ICMP. Gdy mamy TCP lub UDP, można dodatkowo określić port źródłowy i port docelowy. Numer portu nie występuje w nagłówku samego IPv4.",
                    "W typowym połączeniu klient–serwer klient używa portu źródłowego przydzielonego dla sesji, a serwer nasłuchuje na porcie usługi. Dla HTTPS jest to zwykle TCP/443, ale sam port nie stanowi dowodu, że transmisja jest rzeczywiście szyfrowana protokołem HTTPS."
                ],
                "example": {
                    "title": "Przepływ klienta do serwera WWW",
                    "steps": [
                        "Klient 192.168.10.20 inicjuje połączenie do 192.168.20.10.",
                        "Pakiet TCP może mieć port źródłowy 53000 i docelowy 443.",
                        "Reguła zapory może dopuszczać ruch z sieci klientów do 192.168.20.10 na TCP/443.",
                        "Kierunek odpowiedzi jest odwrotny: z serwera do klienta. Zapora stanowa może rozpoznać ruch odpowiedzi jako element rozpoczętego połączenia."
                    ]
                },
                "note": "Nie dodawaj 'portu ICMP' — ICMP nie używa pól portów TCP/UDP. Nie zakładaj też, że ruch powrotny jest zawsze automatycznie dozwolony: zależy to od modelu zapory."
            },
            {
                "heading": "Kolejność analizy połączenia",
                "paragraphs": [
                    "Najpierw identyfikujemy nadawcę i odbiorcę, potem wybieramy trasę, a na punktach filtrujących rozpatrujemy reguły. Ostateczny wynik wymaga również działającej usługi i poprawnej drogi powrotnej.",
                    "Dla celów dydaktycznych można oddzielić analizę topologii i adresacji (sekcja 1) od egzekwowania reguł ALLOW/DENY (kolejne sekcje). Pozwala to odróżnić błąd routingu od celowego zablokowania połączenia przez firewall."
                ],
                "example": {
                    "title": "Lista kontrolna analityka ruchu",
                    "steps": [
                        "Zapisz adres źródłowy i adres docelowy.",
                        "Sprawdź prefiks i ustal, czy adres docelowy jest lokalny.",
                        "Określ protokół i — jeśli dotyczy — porty.",
                        "Rozdziel decyzję routingu, decyzję zapory i stan usługi."
                    ]
                }
            }
        ],
        "summary": [
            "Adres IP i protokół należą do warstwy sieciowej, porty TCP/UDP do warstwy transportowej.",
            "Źródło i cel zamieniają się rolami w ruchu odpowiedzi.",
            "Analiza adresacji jest koniecznym, ale niewystarczającym etapem oceny dostępu."
        ],
        "references": ["RFC 791 — Internet Protocol", "RFC 9293 — Transmission Control Protocol", "RFC 768 — User Datagram Protocol"]
    }
}
