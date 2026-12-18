# AKTUALIZACJA SYMULATORA — Scoring v2 (18.12.2026)

Paczka jest dodatkiem do istniejącego projektu `Projekt-Inzynierski-KOMPLETNY 1/Projekt-Inzynierski-main`, z działającymi 9 modułami edukacyjnymi. Nie jest pełną kopią platformy.

## Co zmienia

1. **Dwa niezależne wyniki:** liczba poprawnych prób pakietowych i wynik analitycznego audytu polityki.
2. **Bez fałszywego zaliczenia:** 15/15, 22/22, 23/23, 24/24 *nie wystarczą*, jeśli audyt wykrywa nieautoryzowany dostęp lub blokowanie wymaganej usługi w nieprzetestowanej części modelu.
3. **Zaliczenie tylko przy pełnej zgodności decyzji w modelu:** oceniane jest zachowanie dla całej przestrzeni IPv4 × TCP/UDP/ICMP × port docelowy, a nie tekstowa identyczność reguł. Równoważne zestawy reguł są akceptowane.
4. **Warunki obowiązkowe:** w misji 04 musi być dosłownie ustawiona polityka domyślna DENY, nawet gdy dodatkowa reguła DENY sprawia, że decyzje pakietowe są równoważne.
5. **Kontrprzykłady:** gdy audyt wykryje odstępstwo, pokaże pierwszy przykładowy pakiet, regułę, wynik ALLOW/DENY i oczekiwane zachowanie; przycisk pozwala odtworzyć go w testerze pakietów.
6. **Kontrola niepełna:** gdy audyt przekroczy limit złożoności, status jest „nie można potwierdzić zaliczenia” — nigdy sukces.
7. **UI:** poprawione błędne oznaczenie „Wymagane DENY” → „Błędne DENY”, wyczyszczenie wyniku testu przy zmianie pól, blokada edycji reguł podczas analizy, ignorowanie nieaktualnych odpowiedzi.
8. **Topologia:** wyraźnie opisano, że to **logiczny model polityki**, nie fizyczny routing przez centralny firewall. Dotyczy również pakietów między urządzeniami z tej samej podsieci.
9. **Zdarzenia:** poprawiono nazwę na „Syntetyczne zdarzenia scenariusza”, aby nie sugerować prawdziwego systemu detekcji zagrożeń.

**Bez zmian:** baza SQLite, rejestracja użytkowników, 9 modułów, materiały teorii, oceniane ćwiczenia, format reguł, punktacja próbek, lista misji, fizyczne urządzenia, dane symulacyjne i ich początkowe polityki. Wyniki nie zapisują się jeszcze w bazie użytkowników.

## Instalacja — Git Bash / Windows

1. Pobierz ZIP do `C:\Users\makar\Downloads`.
2. Zatrzymaj backend i frontend kombinacją `Ctrl+C` w obu terminalach.
3. Otwórz Git Bash i przejdź do właściwego katalogu:

```bash
cd "$HOME/Desktop/Projekt-Inzynierski-KOMPLETNY 1/Projekt-Inzynierski-main"
ls frontend/package.json local_firewall_server.py
```

4. Zrób kopię bezpieczeństwa:

```bash
BACKUP="$HOME/Desktop/KOPIA_SYMULATOR_PRZED_V2"
mkdir -p "$BACKUP/backend" "$BACKUP/frontend"
cp projekt_inzynierski/modules/firewall/extended_lab.py "$BACKUP/backend/"
cp frontend/src/modules/symulacja-sieci/NetworkSimulator.jsx "$BACKUP/frontend/"
cp frontend/src/modules/symulacja-sieci/NetworkSimulator.css "$BACKUP/frontend/"
cp frontend/src/modules/symulacja-sieci/PacketFlowOverlay.jsx "$BACKUP/frontend/"
```

5. Rozpakuj ZIP **w głównym folderze projektu**:

```bash
python -m zipfile -e "$HOME/Downloads/AKTUALIZACJA_SYMULATOR_SCORING_V2_18_12_2026.zip" .
```

6. Sprawdź testy Python:

```bash
python -m unittest -v tests.test_extended_network_lab tests.test_network_lab tests.test_network_lab_scoring_v2
```

7. Uruchom backend (pierwszy terminal):

```bash
cd "$HOME/Desktop/Projekt-Inzynierski-KOMPLETNY 1/Projekt-Inzynierski-main"
source .venv-local/Scripts/activate
python local_firewall_server.py
```

Gdy środowiska `.venv-local` nie ma, utwórz je i doinstaluj zależności: `python -m venv .venv-local`, `source .venv-local/Scripts/activate`, `python -m pip install -r requirements.txt`.

8. Uruchom frontend (drugi terminal):

```bash
cd "$HOME/Desktop/Projekt-Inzynierski-KOMPLETNY 1/Projekt-Inzynierski-main/frontend"
npm run dev
```

9. Otwórz `http://127.0.0.1:3000/home?view=simulation`, naciśnij `Ctrl+Shift+R`.

## Jak sprawdzić, czy luka została naprawiona

1. Wybierz **Misję 01** i uruchom symulację ze startową konfiguracją. Wynik powinien wynosić **11/15**, misja niezaliczona.
2. Usuń z polityki startowej **trzecią (zbyt szeroką) regułę ALLOW dla bazy danych**.
3. Dodaj na końcu regułę: `10.10.10.0/24 → 203.0.113.80/32, TCP/443, ALLOW` (pozwolenie pracownikom na publiczne HTTPS).
4. Uruchom symulację ponownie. Powinno być **15/15 i misja zaliczona**.
5. Dodaj kolejną regułę: `10.10.20.21/32 → 10.10.40.20/32, TCP/5432, ALLOW`.
6. Uruchom symulację: nadal jest **15/15 prób**, ale **misja niezaliczona** z kontrprzykładem nieautoryzowanego dostępu. Kliknij **Sprawdź pakiet** obok kontrprzykładu — tester zostanie uzupełniony odpowiednimi polami.

## Przywrócenie poprzedniej wersji

```bash
cd "$HOME/Desktop/Projekt-Inzynierski-KOMPLETNY 1/Projekt-Inzynierski-main"
BACKUP="$HOME/Desktop/KOPIA_SYMULATOR_PRZED_V2"
cp "$BACKUP/backend/extended_lab.py" projekt_inzynierski/modules/firewall/
cp "$BACKUP/frontend/NetworkSimulator.jsx" frontend/src/modules/symulacja-sieci/
cp "$BACKUP/frontend/NetworkSimulator.css" frontend/src/modules/symulacja-sieci/
cp "$BACKUP/frontend/PacketFlowOverlay.jsx" frontend/src/modules/symulacja-sieci/
```

Nowy test regresji można zostawić, nawet po przywróceniu (w starszej wersji nie przejdzie — wtedy usuń `tests/test_network_lab_scoring_v2.py`).

## Zakres techniczny i ograniczenia

Ocena porównuje *decyzje w modelu*, a nie wszystkie aspekty bezpieczeństwa realnej sieci. Nie modeluje sesji, aplikacji, odpowiedzi TCP, trasowania, NAT, portów źródłowych ani IPv6. Gdy porównanie wymaga więcej niż dopuszczona liczba fragmentów/porównań, wynik jest niekonkluzywny, a misja nie jest zaliczana.

**Uwaga dotycząca testów:** Testy logiki Pythona i testy JS wykonano na kodzie źródłowym; pełen build Vite i test wizualny należy wykonać na komputerze z kompletnym środowiskiem npm/Flask.
