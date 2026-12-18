# Mapa modułów edukacyjnych

Numer folderu odpowiada pozycji w katalogu. Identyfikator sekcji jest stały i służy do odczytu danych, nawigacji oraz zapisu postępu. Zmiana kolejności kart nie wymaga zmiany ID.

| Folder | ID | Zawartość |
| --- | --- | --- |
| 01-podstawy-sieci | podstawy-sieci | Lekcje i materiały teoretyczne |
| 02-adresacja-ip | s02 | Lekcje i materiały teoretyczne |
| 03-podstawy-bezpieczenstwa | security-basics | Lekcje i materiały teoretyczne |
| 04-zasady-zapory | s03 | Lekcje i materiały teoretyczne |
| 05-konfiguracja-regul | s04 | Lekcje i materiały teoretyczne |
| 06-segmentacja | s05 | Lekcje i materiały teoretyczne |
| 07-bezpieczna-komunikacja | secure-communication | Lekcje i materiały teoretyczne |
| 08-diagnostyka | s06 | Lekcje i materiały teoretyczne |
| 09-reagowanie-na-incydenty | incident-response | Lekcje i materiały teoretyczne |

## Gdzie edytować materiał

- Plik learningPath.js ustala wspólną kolejność i źródła danych dla ucznia i administratora. Identyfikator s01 pozostaje aliasem pierwszego modułu. Dla s02 używany jest lokalny plan.
- Moduły 1, 2, 3, 7 i 9 mają lokalne plany w modul.js i treści w teoria.js. Dla 7 i 9 pole overview zawiera wstęp. Dla 1–3 wstęp pochodzi z intro w teorii.
- Moduły 4, 5, 6 i 8 pobierają odpowiednio s03, s04, s05 i s06. Edytuj section03_content.py do section06_content.py w projekt_inzynierski/modules/firewall. Po zmianach uruchom ponownie serwer.
- Wspólny widok wspolne/widok/ModulePage.jsx wybiera komponent według ID. Wspólne pobieranie treści obsługuje wspolne/katalog/FullLesson.jsx. ModuleCatalog.jsx to katalog techniczny administratora.
- W Chapter kolejność paneli odpowiada kolejności bloków. Przy zmianie kolejności sprawdź każdy nagłówek i panel. Wspólne źródła dokumentów są w sourceKey.js i SourceLinks.jsx.
- Dashboard zapisuje unikatowe otwarcia i zaliczenia ćwiczeń lokalnie w przeglądarce. Oceny liczy backend Python; trwały zapis w SQLite wymaga dalszej integracji. Zmiana lekcji aktualizuje parametr item, a powrót przeglądarką prowadzi do poprzedniej strony.

## Weryfikacja

1. W frontend uruchom npm run lint, node --test oraz npm run build.
2. Z katalogu głównego uruchom python -m unittest discover -s tests w środowisku projektu.
3. Porównaj katalogi, sprawdź oba motywy, nieudane pobranie i ponowienie oraz odświeżenie lekcji.
4. AppServer z core/server.py serwuje frontend/dist. Aktualny build Vite trafia tam automatycznie. Starsze instrukcje instalacji paczek dotyczą historycznych układów projektu.

## Ćwiczenia oceniane — moduły 01–09 (18.12.2026)

- Wspólny katalog ćwiczeń wszystkich dziewięciu modułów: `wspolne/cwiczenia/learningExercises.js`.
- Jeden interfejs do rozwiązywania i uzyskiwania oceny: `wspolne/cwiczenia/ExercisePanel.jsx`.
- Wspólna lista modułów ucznia i administratora: `learningPath.js`.
- Moduły 01–03: klucze oceniania wyłącznie w backendzie `projekt_inzynierski/modules/security_training/foundation_content.py`.
- Moduły 07 i 09: ćwiczenia w backendzie `security_training/content.py`.
- Moduły 04, 05, 06 i 08: ćwiczenia w `projekt_inzynierski/modules/firewall/section03_tasks.py` do `section06_tasks.py`.
- Dawne sekcje `s01/s02` w pakiecie `firewall` są historyczną częścią innego układu dydaktycznego. Nie należy ich mylić z modułami 01 i 02 na dashboardzie.

**Uwaga:** sześć sekcji w `projekt_inzynierski/modules/firewall/` nie oznacza braku modułów 07–09. To odrębny silnik edukacyjny, a nie katalog wszystkich dziewięciu modułów.
