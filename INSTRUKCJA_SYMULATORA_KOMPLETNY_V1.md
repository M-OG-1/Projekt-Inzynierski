# Symulator bezpieczeństwa sieci — pakiet zbiorczy v1

## Dla jakiej wersji?

Nakładka do najnowszego projektu `projekt_nowy/Projekt-Inzynierski-main` po instalacji wcześniejszych etapów 1 i 2 (symulator jest już widoczny na stronie `/home?view=simulation`). Nie zastępuje całego projektu i NIE zawiera pliku `Dashboard.jsx` — pozostawiamy obecne zmiany zespołu w nawigacji. Jeśli menu „Symulator sieci” działa, nie trzeba robić nic więcej.

## Zawartość

* Cztery misje na wspólnej topologii z sześcioma strefami i ośmioma lub dziewięcioma fikcyjnymi urządzeniami: 01 baza danych, 02 DMZ, 03 ruch boczny, 04 usługi TCP/UDP/ICMP.
* Łącznie 84 przygotowane próby ruchu: 15 + 22 + 23 + 24.
* Własna polityka startowa każdej misji, przygotowane błędne konfiguracje, cele, opis i cztery zbiory syntetycznych incydentów.
* Edytor reguł ALLOW/DENY, przesuwanie, usuwanie, polityka domyślna, pierwsze dopasowanie, maks. 16 reguł.
* Animowana wizualizacja wybranego pakietu przez centralny firewall; ALLOW do celu, DENY kończy się na zaporze.
* Dziennik syntetycznych zdarzeń powiązany z wynikiem symulacji (nie udaje logów realnego IDS).
* Oddzielny test własnego pakietu IPv4 z parametrami źródło, cel, protokół, port; nie wpływa na punktację misji.
* Raport wyników z filtrowaniem, dopasowaną regułą, liczbą wykorzystań reguł w przygotowanych próbach, ostrzeżeniami i oceną.
* Eksport/import polityki JSON i eksport raportu JSON. Bez zapisu do SQLite.

## Instalacja (Windows, Git Bash)

1. Pobierz `symulator_bezpieczenstwa_sieci_KOMPLETNY_v1.zip` do Pobrane/Downloads.
2. Zatrzymaj backend skrótem Ctrl+C; frontend może działać, ale po instalacji warto go zrestartować.
3. Wykonaj w Git Bash:

```bash
cd ~/Desktop/projekt_nowy/Projekt-Inzynierski-main
mkdir -p backup_symulator_przed_v1
cp projekt_inzynierski/modules/firewall/api.py backup_symulator_przed_v1/api.py
cp projekt_inzynierski/modules/firewall/network_lab.py backup_symulator_przed_v1/network_lab.py
cp frontend/src/modules/symulacja-sieci/NetworkSimulator.jsx backup_symulator_przed_v1/NetworkSimulator.jsx
cp frontend/src/modules/symulacja-sieci/NetworkSimulator.css backup_symulator_przed_v1/NetworkSimulator.css
python -m zipfile -e ~/Downloads/symulator_bezpieczenstwa_sieci_KOMPLETNY_v1.zip .
```

4. Uruchom backend (pierwszy terminal):

```bash
cd ~/Desktop/projekt_nowy/Projekt-Inzynierski-main
source ~/Desktop/projekt-inzynierski-venv/Scripts/activate
python local_firewall_server.py
```

Jeśli Twoje środowisko venv jest w innym folderze, aktywuj właściwy plik `Scripts/activate` z tego środowiska.

5. Uruchom frontend (drugi terminal):

```bash
cd ~/Desktop/projekt_nowy/Projekt-Inzynierski-main/frontend
npm run dev
```

6. W przeglądarce otwórz `http://127.0.0.1:3000/home?view=simulation`. Zaloguj się.

## Pierwsze oczekiwane wyniki

| Misja | Pakiety | Wynik początkowy | Wynik po poprawnej konfiguracji |
|---|---:|---:|---:|
| 01 Bezpieczna baza danych | 15 | 11/15 | 15/15 |
| 02 Ochrona DMZ | 22 | 18/22 | 22/22 |
| 03 Ruch boczny | 23 | 16/23 | 23/23 |
| 04 Usługi i protokoły | 24 | 13/24 | 24/24 |

**Poprawnych konfiguracji może być wiele**; nie trzeba odtwarzać pojedynczej wzorcowej listy reguł. Wynik dotyczy przygotowanych próbek, a nie wszystkich możliwych adresów i protokołów. Polityka startowa jest celowo niepoprawna.

## Krótka lista funkcji do sprawdzenia po instalacji

* Widoczne 4 karty misji, po przełączeniu zmieniają się liczba prób i cele.
* Po kliknięciu „Uruchom symulację” pojawia się wynik oraz dynamiczne statusy zdarzeń.
* Nad topologią znajduje się wybór próby i przyciski animacji; kliknięcie zdarzenia wybiera odpowiadający mu pakiet.
* Zmiana reguły unieważnia stary wynik i wymaga ponownego uruchomienia symulacji.
* „Test własnego pakietu” pokazuje decyzję backendu bez zmiany punktacji.
* Przyciski eksportu zapisują pliki JSON; import akceptuje politykę w formacie `{"rules": [...], "default_action": "DENY"}`.

## Opcjonalne testy automatyczne

W trzecim terminalu (po aktywowaniu venv):

```bash
cd ~/Desktop/projekt_nowy/Projekt-Inzynierski-main
python -m unittest discover -s tests -p "test_*network_lab*.py" -v
cd frontend
node --test tests/packetTrace.test.mjs
npm run lint
npm run build
```

Testy Pythona korzystają z *tymczasowych* baz i nie modyfikują danych użytkowników w Twoim projekcie.

## Granice symulacji

To edukacyjny, deterministyczny model **bezstanowego filtrowania pojedynczych pakietów IPv4**. Animacja „przez firewall” jest poglądowa. Brak fizycznych lub wirtualnych maszyn, przechwytywania pakietów, NAT, routingu, automatycznego wykrywania intruzów, sesji TCP i prawdziwych opóźnień. Zdarzenia są przygotowanymi fikcyjnymi próbami, których skutek oblicza backend. Raport nie jest audytem rzeczywistej sieci.

## Zmiany w projekcie

**Podmienione:**

* `projekt_inzynierski/modules/firewall/api.py` — rozszerzone i zachowane istniejące endpointy Firewall.
* `projekt_inzynierski/modules/firewall/network_lab.py` — silnik scenariusza 1 z poprzedniego etapu, bez zmian funkcjonalnych.
* `frontend/src/modules/symulacja-sieci/NetworkSimulator.jsx` i `.css` — nowy scalony interfejs.
* `frontend/src/modules/symulacja-sieci/PacketFlowOverlay.jsx`, `packetTrace.js` — wizualizacja etapu 2.

**Dodane:**

* `projekt_inzynierski/modules/firewall/extended_lab.py` — cztery misje i test własnego pakietu.
* Dwa nowe zestawy testów `tests/test_extended_network_lab*.py` oraz dotychczasowe testy symulatora.
* Dokumentacja w tym pliku.

Nie modyfikuje `Dashboard.jsx`, kont, `database.py`, `data.db`, innych modułów nauki. Nie wgrywa `node_modules` ani `.venv`.

## Przywracanie poprzedniej wersji (jeśli potrzebne)

```bash
cd ~/Desktop/projekt_nowy/Projekt-Inzynierski-main
cp backup_symulator_przed_v1/api.py projekt_inzynierski/modules/firewall/api.py
cp backup_symulator_przed_v1/network_lab.py projekt_inzynierski/modules/firewall/network_lab.py
cp backup_symulator_przed_v1/NetworkSimulator.jsx frontend/src/modules/symulacja-sieci/NetworkSimulator.jsx
cp backup_symulator_przed_v1/NetworkSimulator.css frontend/src/modules/symulacja-sieci/NetworkSimulator.css
```

Nowy plik `extended_lab.py` może zostać nieużywany; nie trzeba go usuwać. Po przywróceniu zrestartuj Flask.
