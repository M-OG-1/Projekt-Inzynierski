# Moduły 07 i 09 — instalacja i testy

Paczka przygotowana dla projektu z folderu `~/Desktop/projekt_nowy/Projekt-Inzynierski-main`, po instalacji symulatora bezpieczeństwa sieci v1.0.

## Zawartość

- **Moduł 07 — Bezpieczna komunikacja sieciowa:** cztery lekcje (TLS/HTTPS, certyfikaty/PKI, VPN, projektowanie bezpiecznej komunikacji) oraz trzy ćwiczenia (podstawowe, średnie, zaawansowane).
- **Moduł 09 — Reagowanie na incydenty bezpieczeństwa:** cztery lekcje (wykrywanie, ograniczanie skutków, przywracanie usług, raportowanie) i trzy ćwiczenia (podstawowe, średnie, zaawansowane).
- Łącznie **8 lekcji, 6 ćwiczeń, 30 punktowanych kryteriów**. Każde ćwiczenie ma maks. 100 pkt i próg zaliczenia 80 pkt.
- Zadania jednokrotnego i wielokrotnego wyboru oraz ustalanie kolejności działań. Punkty częściowe i informacja zwrotna po wysłaniu.
- Ocena i klucze odpowiedzi pozostają w Pythonie, a nie w dostępnym publicznie kodzie JavaScript.
- Integracja z katalogiem React i lokalnym śledzeniem zaliczeń w istniejącym mechanizmie `localStorage`.

**Nie zmieniamy:** plików silnika Firewall, scenariuszy symulatora sieci, bazy SQLite, kont użytkowników i istniejących ćwiczeń 01–06 oraz 08.

## 1. Kopia bezpieczeństwa (Git Bash)

```bash
cd ~/Desktop/projekt_nowy/Projekt-Inzynierski-main
mkdir -p backup_przed_modulami_07_09
cp local_firewall_server.py backup_przed_modulami_07_09/
cp frontend/src/dashboard/Dashboard.jsx backup_przed_modulami_07_09/
cp frontend/src/modules/wspolne/widok/ModulePage.jsx backup_przed_modulami_07_09/
cp frontend/src/modules/wspolne/teoria/Theory.jsx backup_przed_modulami_07_09/
```

## 2. Rozpakowanie paczki

Pobierz `moduly_07_09_kompletne.zip` do folderu Pobrane/Downloads:

```bash
cd ~/Desktop/projekt_nowy/Projekt-Inzynierski-main
python -m zipfile -e ~/Downloads/moduly_07_09_kompletne.zip .
```

Jeżeli Windows doda do nazwy pobranego pliku `(1)`, zmień nazwę w komendzie.

## 3. Uruchomienie

**Terminal backendu:**

```bash
cd ~/Desktop/projekt_nowy/Projekt-Inzynierski-main
source ~/Desktop/projekt-inzynierski-venv/Scripts/activate
python local_firewall_server.py
```

**Terminal frontendu:**

```bash
cd ~/Desktop/projekt_nowy/Projekt-Inzynierski-main/frontend
npm run dev
```

Otwórz `http://127.0.0.1:3000/home`. W katalogu modułów wybierz **07 — Bezpieczna komunikacja sieciowa** albo **09 — Reagowanie na incydenty bezpieczeństwa**.

## 4. Automatyczne testy

W terminalu z aktywnym środowiskiem Python:

```bash
cd ~/Desktop/projekt_nowy/Projekt-Inzynierski-main
python -m unittest discover -s tests -p "test_security_training.py" -v
```

We frontendzie:

```bash
cd ~/Desktop/projekt_nowy/Projekt-Inzynierski-main/frontend
npm run lint
npm run build
```

Testy end-to-end wykonaj również w przeglądarce: otwórz każdą lekcję, wyślij błędne i poprawne odpowiedzi, sprawdź uzyskanie punktów częściowych oraz ponowne otwarcie zaliczonego zadania.

## 5. Ważne ograniczenia

- Wyniki sprawdzane są na serwerze i pokazywane w aplikacji. Zaliczenia w katalogu nadal wykorzystują dotychczasowe `localStorage` przeglądarki; pełny trwały zapis ocen do SQLite **nie jest jeszcze zintegrowany**.
- Prawidłowości w pełnej przeglądarce i buildu Vite nie można było potwierdzić w środowisku autora paczki, ponieważ dołączone natywne biblioteki frontendu pochodzą z Windows. Weryfikacja statyczna kodu i testy jednostkowe/API przeszły.
- Ćwiczenia opierają się na **syntetycznych scenariuszach dydaktycznych**, a nie na analizie prawdziwych incydentów.
- Paczka nie dodaje zewnętrznych bibliotek npm ani zależności Python ponad wymagania obecnego projektu.

## 6. Pliki zmieniane / nadpisywane przez paczkę

- `local_firewall_server.py` — rejestracja nowego API (bez zmian w dotychczasowym API firewall).
- `frontend/src/dashboard/Dashboard.jsx` — widoczność nowych modułów i śledzenie lokalnych postępów.
- `frontend/src/modules/wspolne/widok/ModulePage.jsx` — wyświetlanie nowych ćwiczeń i teorii.
- `frontend/src/modules/wspolne/teoria/Theory.jsx` — dołączenie nowych źródeł lekcji.

Pozostałe pliki są dodawane w nowych katalogach `07-bezpieczna-komunikacja`, `09-reagowanie-na-incydenty`, `wspolne/cwiczenia`, `security_training` i `tests`.
