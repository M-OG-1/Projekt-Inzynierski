# Poprawka panelu administratora — katalog 01–09

Ta paczka jest DODATKIEM do zainstalowanych wcześniej modułów 07 i 09.
Nie należy jej instalować bez paczki moduly_07_09_kompletne.zip.

## Instalacja (Git Bash, Windows)

cd ~/Desktop/projekt_nowy/Projekt-Inzynierski-main
mkdir -p backup_admin_przed_01_09
cp frontend/src/admin/AdminDashboard.jsx backup_admin_przed_01_09/
python -m zipfile -e ~/Downloads/poprawka_panel_administratora_moduly_01_09.zip .

## Sprawdzenie

1. Odśwież /admin (Ctrl+Shift+R; przy uruchomionym npm run dev).
2. W zakładce Moduły zobaczysz 9 kart i wybierzesz moduł 07 lub 09.
3. Kliknij Otwórz lekcję / Otwórz ćwiczenie — przejdziesz do standardowego podglądu modułu.
4. Starszy techniczny podgląd Firewall jest teraz w zakładce Katalog Firewall (API).
5. Na dole jest odnośnik do symulatora sieci.

Uwaga: to podgląd materiałów, bez funkcji edycji treści i bez zapisu ocen do bazy.
Modyfikowane są tylko pliki panelu administratora. Brak zmian w backendzie, SQLite i symulatorze.
