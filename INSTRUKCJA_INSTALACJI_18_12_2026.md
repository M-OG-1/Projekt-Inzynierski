# Jak wgrać aktualizację dydaktyczną na Windows

Paczka zakłada zainstalowaną aktualizację modułów 01–09 z 18 grudnia.

1. Pobierz ZIP do folderu Pobrane.
2. Zatrzymaj backend i frontend w ich terminalach (`Ctrl+C`).
3. Uruchom Git Bash i przejdź do katalogu projektu:

```bash
cd "$HOME/Desktop/Projekt-Inzynierski-KOMPLETNY 1/Projekt-Inzynierski-main" || exit 1
ls frontend/package.json local_firewall_server.py
```

4. Zrób kopię plików, które zostaną zmienione (wklej cały blok):

```bash
BACKUP="$HOME/Desktop/KOPIA_PRZED_POPRAWKA_DYDAKTYCZNA"
mkdir -p "$BACKUP"
for f in \
  frontend/src/modules/01-podstawy-sieci/teoria.js \
  frontend/src/modules/wspolne/cwiczenia/learningExercises.js \
  projekt_inzynierski/modules/security_training/foundation_content.py \
  projekt_inzynierski/modules/firewall/catalog.py \
  MAPA_30_CWICZEN_TEORIA.md
do
  mkdir -p "$BACKUP/$(dirname "$f")"
  cp "$f" "$BACKUP/$f" || exit 1
done
```

5. Rozpakuj ZIP do katalogu projektu:

```bash
python -m zipfile -e "$HOME/Downloads/POPRAWKA_TEORIA_CWICZENIA_30_ZADAN_18_12_2026.zip" .
```

6. Uruchom backend ze środowiska Python zainstalowanego w projekcie. Przykład, jeśli masz `.venv-local`:

```bash
source .venv-local/Scripts/activate
python local_firewall_server.py
```

Jeśli Twoje środowisko ma inną nazwę, aktywuj je zgodnie z konfiguracją aktualnego projektu.

7. W drugim terminalu uruchom frontend:

```bash
cd "$HOME/Desktop/Projekt-Inzynierski-KOMPLETNY 1/Projekt-Inzynierski-main/frontend"
npm run dev
```

8. W przeglądarce otwórz `http://127.0.0.1:3000/home`, odśwież `Ctrl+Shift+R` i sprawdź ćwiczenia 1.1, 1.2, 4.2, 7.3 oraz 9.3.

## Testy (opcjonalne)

W katalogu głównym projektu:

```bash
python -m unittest discover -s tests -p "test_pedagogy_consistency.py" -v
cd frontend
node --test tests/*.test.mjs
npm run lint
```

W razie problemu w Git Bash nie kontynuuj kolejnych poleceń, tylko sprawdź dokładny komunikat błędu.
