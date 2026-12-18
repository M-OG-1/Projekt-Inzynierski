# Symulator bezpieczeństwa sieci — etap 1

Wersja bazowa: `Projekt-Inzynierski-main 2.zip` z 14 grudnia 2026.

## Cel

Uruchomić pierwsze laboratorium zarządzania bezpieczeństwem **wirtualnej** sieci firmowej w ramach obecnego projektu.

- 6 stref sieci logicznej i 8 urządzeń ze stałymi adresami IPv4;
- 15 zdefiniowanych prób komunikacji (ruch wymagany i niedozwolony);
- edytor do 16 reguł `ALLOW/DENY` z przestawianiem kolejności i polityką domyślną;
- ocena zachowania polityki przez istniejący silnik `simulator.py`;
- dziennik dopasowań, zestawienie dostępności i bezpieczeństwa, podstawowa analiza szerokich i przesłoniętych reguł;
- dostęp z panelu ucznia: `/home?view=simulation`.

**Ograniczenia:** brak rzeczywistego ruchu sieciowego, TCP state tracking, NAT, routingu, ARP, VPN, IDS i automatycznych odpowiedzi pakietów. Testy są reprezentatywnymi próbkami; wynik 15/15 **nie stanowi dowodu, że sieć jest bezpieczna**. Wyniki nie są zapisywane do SQLite i nie wpływają na ukończenie innych ćwiczeń.

## Instalacja — Windows / Git Bash

1. Zrób kopię bezpieczeństwa dwóch zmienianych plików:

   ```bash
   cd ~/Desktop/Projekt-Inzynierski
   cp projekt_inzynierski/modules/firewall/api.py projekt_inzynierski/modules/firewall/api.py.bak
   cp frontend/src/dashboard/Dashboard.jsx frontend/src/dashboard/Dashboard.jsx.bak
   ```

   Jeśli folder ma inną nazwę, przejdź do **katalogu projektu, gdzie są** `local_firewall_server.py` **oraz** `frontend/`.

2. Umieść ZIP w katalogu `Downloads` i rozpakuj jego zawartość w folderze projektu:

   ```bash
   python -m zipfile -e ~/Downloads/firewall_symulator_sieci_etap_1.zip .
   ```

   Rozpakowanie zastępuje dwa zmieniane pliki i dodaje pozostałe. Nie modyfikuje `data.db` ani konfiguracji kont.

3. Backend — pierwszy Git Bash:

   ```bash
   cd ~/Desktop/Projekt-Inzynierski
   source ../projekt-inzynierski-venv/Scripts/activate
   python local_firewall_server.py
   ```

4. Frontend — drugi Git Bash:

   ```bash
   cd ~/Desktop/Projekt-Inzynierski/frontend
   npm run dev
   ```

5. Zaloguj się i wejdź na:

   `http://127.0.0.1:3000/home?view=simulation`

   Albo wybierz **Symulator sieci** w górnym menu dashboardu.

## Testy — trzeci Git Bash

```bash
cd ~/Desktop/Projekt-Inzynierski
source ../projekt-inzynierski-venv/Scripts/activate
python -m unittest discover -s tests -p "test_network_lab*.py" -v
cd frontend
npm run lint
npm run build
```

## Pierwsze ćwiczenie — napraw politykę

1. Kliknij **Uruchom symulację**. Początkowa polityka daje **11/15** poprawnych prób; błędna reguła 3 przepuszcza ruch do bazy z dowolnej podsieci.
2. Usuń regułę 3 (`ALLOW`, źródło `0.0.0.0/0`, cel `10.10.40.20/32`, port `5432`). Bezpieczna reguła aplikacja → baza, która wcześniej była przesłonięta, pozostaje.
3. Dodaj regułę zezwalającą pracownikom na publiczną stronę WWW:
   - źródło `10.10.10.0/24`
   - cel `203.0.113.80/32`
   - protokół `TCP`, port `443`, akcja `ALLOW`.
4. Pozostaw domyślną politykę `DENY` i uruchom ponownie. Oczekiwane **15/15**.
5. Zmień kolejność reguł i zobacz, kiedy pierwsza pasująca blokuje wcześniej działającą usługę.

## Zmodyfikowane / dodane pliki

- ZMIENIONY: `projekt_inzynierski/modules/firewall/api.py`
- ZMIENIONY: `frontend/src/dashboard/Dashboard.jsx`
- NOWY: `projekt_inzynierski/modules/firewall/network_lab.py`
- NOWY: `frontend/src/modules/symulacja-sieci/NetworkSimulator.jsx`
- NOWY: `frontend/src/modules/symulacja-sieci/NetworkSimulator.css`
- NOWY: `tests/test_network_lab.py`
- NOWY: `tests/test_network_lab_api.py`
- NOWY: `INSTRUKCJA_SYMULATORA_ETAP_1.md`

## Uzgodnienia na kolejny etap

Następny etap może dodać tryby scenariuszy, animowany przepływ, połączenia i incydenty, a potem zapisywanie wyników na kontach. Przed dołączeniem większej ilości logiki komunikacji rozważamy oddzielny model routingu i śledzenia sesji, zamiast przedstawiać go jako istniejącą funkcję.
