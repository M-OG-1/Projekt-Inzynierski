# Poprawka teorii i ćwiczeń — 18.12.2026

## Stan wejściowy
Projekt bazowy: `Projekt-Inzynierski-KOMPLETNY 1 3.zip` + nałożona wcześniej aktualizacja `AKTUALIZACJA_18_12_2026_9_MODULOW_I_CZYTELNOSC.zip`. Paczka jest **aktualizacją uzupełniającą**, nie zastępuje tamtej aktualizacji.

## Zmiany

1. **Moduł 01, ćwiczenie 1.1 (`foundation-01-01`)**: brakowało wyjaśnienia rozróżniania dwóch połączeń TCP do tego samego hosta/portu. Uzupełniono właściwą lekcję o pięć parametrów połączenia i przykład z dwoma portami źródłowymi. Pytanie c4 pozostaje praktycznym zastosowaniem zasad, nie wymagającym informacji spoza teorii.
2. **Moduł 01, ćwiczenie 1.2 (`foundation-01-02`)**: pytanie o odporność topologii nieprawidłowo zaliczało dokumentację jako zapewnienie redundancji. Przepisano pytanie i opcje, teraz poprawne są wyłącznie rozwiązania tworzące realną alternatywną ścieżkę. Zachowano wagę 25 punktów i punkty częściowe.
3. **Moduł 04, ćwiczenie 4.2 (`s03-e02`)**: dodano lekcję o filtracji stanowej i bezstanowej do wymaganych materiałów — zadanie pyta o ruch powrotny.
4. **Moduł 07, ćwiczenie 7.3 (`secure-07-03`)**: podano także lekcję TLS i PKI jako wymagane, ponieważ pytania dotyczą całej ścieżki komunikacji.
5. **Moduł 09, ćwiczenia 9.2 i 9.3**: uzupełniono listy wymaganych lekcji o wykrywanie, triage i izolację; ćwiczenie o odzyskiwaniu usług odsyła teraz również do teorii izolacji.
6. **Mapa dydaktyczna**: odświeżono `MAPA_30_CWICZEN_TEORIA.md` dla wszystkich 30 ćwiczeń.

## Zakres zmian w kodzie

- `frontend/src/modules/01-podstawy-sieci/teoria.js` — uzupełnienie teorii TCP.
- `projekt_inzynierski/modules/security_training/foundation_content.py` — poprawa pytania i klucza odpowiedzi.
- `projekt_inzynierski/modules/firewall/catalog.py` — lista wymaganych lekcji zadania 4.2.
- `frontend/src/modules/wspolne/cwiczenia/learningExercises.js` — odnośniki do właściwych lekcji dla modułów 07 i 09.
- `tests/test_pedagogy_consistency.py` i `frontend/tests/pedagogyPrerequisites.test.mjs` — testy regresji.

## Czego nie zmieniono

Nie zmieniono symulatora, mechanizmu oceniania, bazy SQLite, logowania, wyglądu panelu administratora ani interfejsu formularzy. Liczba ćwiczeń: **30**, łącznie dziewięć modułów. Prawidłowe odpowiedzi nadal przechowywane są po stronie backendu.

## Zakres weryfikacji

- 5 nowych testów Python — OK.
- 17 testów JavaScript — OK.
- 21 niezależnych testów silnika symulacji (11 bazowych + 10 rozszerzonych) — OK.
- ESLint — OK (uruchomiony bezpośrednio przez Node z powodu uprawnień wrappera w tym środowisku).
- Testów API wymagających Flask i pełnego buildu Vite nie można było tutaj potwierdzić. Na komputerze docelowym należy ponownie uruchomić backend i frontend, sprawdzić wyniki ćwiczeń oraz wszystkie odnośniki do teorii.

**Uwaga:** audyt treści oznacza spójność programu i udokumentowanie wymaganych wiadomości; nie dowodzi, że każda osoba bez wiedzy wstępnej rozwiąże każde zadanie. Zadania praktyczne wymagają aktywnego zastosowania przykładów, nie tylko odtworzenia tekstu.
