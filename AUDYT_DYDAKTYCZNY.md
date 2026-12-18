# Audyt dydaktyczny — teoria i ćwiczenia (14.12.2026)

## Źródło i zakres

Analiza opiera się na archiwum `Projekt-Inzynierski-main 2.zip` oraz nakładanych po nim paczkach przygotowanych podczas tej rozmowy: etapach symulatora, kompletnej wersji symulatora, modułach 07/09 i poprawce administratora. Nie obejmuje nieprzesłanych późniejszych lokalnych zmian. Analizowano zarówno teksty w React, jak i źródłowy bank zadań w Pythonie, który generuje zadania i oblicza ocenę.

**Zasada audytu:** zadanie musi dać się rozwiązać po zapoznaniu się z przypisaną teorią — lekcja wyjaśnia pojęcia, sposób analizy i co najmniej podobny przykład, ale nie zdradza z góry konkretnych wyborów odpowiedzi.

**Zakres widoczny uczniowi:** 27 działających ćwiczeń w modułach 01, 02, 04, 05, 06, 07, 08 i 09. Moduł 03 (`security-basics`) ma trzy lekcje, ale nie zawiera jeszcze ćwiczeń. W module 01 „Test modułowy 1” ma status planowanego elementu, a nie funkcjonalnego testu.

## Macierz teoria → zadanie

| Moduł | Ćwiczenie | Lekcja/lekcje przygotowujące | Konkretna wiedza potrzebna do rozwiązania | Ocena po poprawce |
|---|---|---|---|---|
| 01 | Dopasowanie warstw OSI | Model OSI i TCP/IP | Funkcje warstw 1–7, w tym prezentacji i sesji | Zgodne |
| 01 | Enkapsulacja PDU | Model OSI i TCP/IP | Dane → segment → pakiet → ramka → bity, nagłówki i FCS | Zgodne |
| 01 | Rozpoznawanie topologii | Topologie sieciowe | Gwiazda, magistrala, pierścień i pełna siatka; rozpoznawanie po połączeniach | Zgodne |
| 01 | Identyfikacja urządzeń | Urządzenia sieciowe | Hub L1, switch L2, router L3; MAC/IP, domeny kolizyjne | Zgodne |
| 02 | Kalkulacja IPv4/CIDR | Adresacja IPv4 | Maska, sieć, broadcast, pierwszy i ostatni host, liczba hostów | Zgodne |
| 02 | Projekt VLSM | Podział na podsieci | Obliczanie prefiksu z liczby hostów, wyrównanie bloków, /30 dla klasycznego WAN | Zgodne |
| 02 | IPv6: skracanie i walidacja | Adresacja IPv6 | Osiem hekstetów, reguła `::`, cyfry szesnastkowe, postać kanoniczna | Zgodne |
| 02 | Protokoły, porty, TCP | Protokoły sieciowe i transportowe | Role TCP/UDP/ARP/ICMP, typowe porty, SYN → SYN/ACK → ACK | Zgodne |
| 02 | DHCP, DNS i PAT | Usługi sieciowe | DORA, A/AAAA/CNAME/MX, mapowanie portów zewnętrznych na LAN | Zgodne |
| 04 | Decyzja zapory | Co robi firewall?; Polityka domyślna | Pierwsze dopasowanie, ALLOW/DENY i default allow/deny | Zgodne |
| 04 | Minimalny dostęp HTTPS | Co robi firewall?; Polityka domyślna; Filtrowanie stanowe/bezstanowe | Precyzyjne CIDR i TCP/443, decyzja domyślna, rola ruchu powrotnego | Zgodne |
| 04 | Polityka minimalnych uprawnień | Wszystkie trzy lekcje | Macierz ruchu, ograniczanie wyjątków, testy negatywne | Zgodne |
| 05 | Zablokuj jeden host | Budowa reguły | `/32`, protokół ANY, domyślne ALLOW i DENY dla konkretnego celu | Zgodne |
| 05 | Napraw kolejność reguł | Budowa reguły; Kolejność i konflikty | Shadowing, first match, selektywny wyjątek HTTPS | Zgodne |
| 05 | Polityka kilku usług | Wszystkie trzy lekcje | DNS po UDP i TCP, WWW, odmowa SSH i gości, audyt negatywny | Zgodne |
| 06 | Oddziel ruch gości | Strefy użytkowników i serwerów; DMZ i sieć gościnna | Reguła strefa gości → administracja, przy zachowaniu usług publicznych | Zgodne |
| 06 | Dostęp do serwera aplikacji | Strefy użytkowników i serwerów; DMZ i sieć gościnna | Wąskie reguły HTTPS dla pracowników i SSH dla administratorów | Zgodne |
| 06 | Wielostrefowa polityka firmy | Wszystkie trzy lekcje | Macierz dostępu, reguły dla DMZ, gości i serwerów, testy regresji | Zgodne |
| 07 | HTTPS i TLS | HTTPS i TLS; Certyfikaty i PKI | Poufność, integralność, certyfikat, kolejność TLS 1.3 i komunikat ostrzegawczy | Zgodne po korekcie |
| 07 | Certyfikaty i zdalny dostęp | Certyfikaty i PKI; VPN | Weryfikacja/odnowienie certyfikatu, MFA, split tunneling, kolejność wdrożenia | Zgodne po korekcie |
| 07 | Audyt komunikacji | Wszystkie cztery lekcje | TLS również za proxy, IPsec, minimalna ekspozycja, procedura audytu | Zgodne po korekcie |
| 08 | Zrozum log | Dziennik decyzji zapory | Odczyt logu, reguła dopasowana i polityka domyślna | Zgodne |
| 08 | Dlaczego HTTPS nie działa? | Dziennik decyzji; Diagnoza niedostępnych usług | Przesłonięty wyjątek, wąska naprawa, zachowanie blokady SSH | Zgodne |
| 08 | Audyt polityki po zmianie | Wszystkie trzy lekcje | Diagnoza trzech usterek, ograniczenie DNS, wyjątek SSH i regresja | Zgodne |
| 09 | Rozpoznawanie incydentów | Wykrywanie incydentów i analiza alertów | Różnica alert–incydent, false positive/negative, triage, kolejność pierwszych czynności | Zgodne po korekcie |
| 09 | Reagowanie na przejęcie konta | Wykrywanie; Triage i ograniczanie; Odzyskiwanie | Sesje/tokeny/hasła, dowody, kolejność ograniczania i powrotu do pracy | Zgodne po korekcie |
| 09 | Analiza incydentu i odzyskiwanie | Wszystkie cztery lekcje | Izolacja, logi, bezpieczne kopie, odtwarzanie i raport | Zgodne po korekcie |

„Zgodne” oznacza **spójność treści i modelu ćwiczenia na poziomie przeglądu kodu**, a nie że przeprowadzono badanie z udziałem początkujących użytkowników.

## Wykryte luki i poprawki w tej paczce

1. **Moduł 01:** teoria wymieniała role warstw 5–7 i proces enkapsulacji, ale nie wprost wszystkie dokładne etykiety, które uczeń dopasowuje. Doprecyzowano warstwę prezentacji/sesji i nazwy PDU wraz z kolejnością enkapsulacji.
2. **Moduł 02:** doprecyzowano, co znaczą liczby wymaganych adresów w ćwiczeniu VLSM i dlaczego klasyczne łącze WAN z dwoma hostami otrzymuje /30.
3. **Moduł 07:** skorygowano uproszczone zadanie z kolejności TLS 1.3. W pierwotnej wersji sugerowało, że klucze powstają dopiero po walidacji certyfikatu, co nie oddaje rzeczywistej kolejności TLS 1.3. Teraz zadanie i lekcja używają poprawnego opisu: ClientHello → ServerHello → uwierzytelnienie i walidacja → Finished → HTTP. Dodano konkretne sekwencje przygotowania VPN i audytu między oddziałami.
4. **Moduł 09:** zdefiniowano dosłownie `false positive` i `false negative`. Dodano szkoleniową sekwencję triage oraz postępowania po przejęciu konta. Zaznaczono, że w realnym incydencie zabezpieczanie dowodów i ograniczanie szkód mogą przebiegać równocześnie.
5. **UI teorii:** materiał „Pełna teoria, przykłady i materiały źródłowe” otwiera się domyślnie także w starszych modułach Firewall. Uczeń nadal może go zwinąć.
6. **UI ćwiczeń:** dodano „Przed ćwiczeniem powtórz teorię” i odnośniki do konkretnych wymaganych lekcji przy wszystkich 27 działających ćwiczeniach. Dzięki temu łatwo wrócić z zadania do materiału.

## Czego ta poprawka nie robi

- Nie dopisuje brakujących trzech ćwiczeń do modułu 03. Ten moduł wymaga osobnego etapu dydaktycznego.
- Nie uruchamia planowanego testu modułowego w module 01.
- Nie przenosi lokalnego oceniania modułów 01–02 na backend i nie dodaje trwałego zapisu wyników w SQLite.
- Nie przebudowuje symulatora Firewall ani jego czterech misji.
- Nie weryfikuje zachowania w przeglądarce ani jakości nauczania na grupie testowej.

## Weryfikacja techniczna

- Python: **41/41 testów** (w tym wszystkie 6 nowych ćwiczeń modułów 07 i 09).
- JavaScript: **6/6 testów** (3 dotychczasowe animacji, 3 nowe testy powiązania ćwiczeń z teorią).
- ESLint zmienionych plików: **bez błędów**.
- Build Vite i ręczny test UI na Windows: **pozostają do wykonania po instalacji**.

## Pliki zmieniane przez paczkę

- `frontend/src/modules/01-podstawy-sieci/teoria.js`
- `frontend/src/modules/02-adresacja-ip/teoria.js`
- `frontend/src/modules/07-bezpieczna-komunikacja/teoria.js`
- `frontend/src/modules/09-reagowanie-na-incydenty/teoria.js`
- `projekt_inzynierski/modules/security_training/content.py`
- `frontend/src/modules/wspolne/teoria/Theory.jsx`
- `frontend/src/modules/wspolne/widok/ModulePage.jsx`
- `frontend/src/modules/wspolne/widok/ModulePage.css`
- `frontend/src/modules/wspolne/widok/exercisePrerequisites.js` (nowy)
- `frontend/tests/educationalPrerequisites.test.mjs` (nowy)

Przed instalacją zalecana jest kopia całego projektu. Paczka nie zawiera bazy ani plików symulatora, ale **nadpisuje wymienione pliki**; jeśli były lokalnie zmieniane po ostatniej paczce, trzeba je najpierw porównać.
