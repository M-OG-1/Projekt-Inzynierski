"""Version 0.1 of the proposed firewall learning path.

All lesson descriptions and exercise requirements are DRAFTS.
They are not yet full lesson texts or runnable task implementations.
"""
from __future__ import annotations

from .curriculum import Curriculum, Difficulty, ExerciseKind, ExerciseSpec, Lesson, Section


def lesson(id: str, title: str, overview: str, *objectives: str,
           prerequisites: tuple[str, ...] = ()) -> Lesson:
    return Lesson(id, title, overview, objectives, prerequisites)


def exercise(id: str, title: str, difficulty: Difficulty, kind: ExerciseKind,
             scenario: str, lesson_ids: tuple[str, ...],
             criteria: tuple[str, ...], minutes: int) -> ExerciseSpec:
    return ExerciseSpec(id, title, difficulty, kind, scenario, lesson_ids, criteria, minutes)


B, I, A = Difficulty.BASIC, Difficulty.INTERMEDIATE, Difficulty.ADVANCED
K, C, D = ExerciseKind.KNOWLEDGE, ExerciseKind.CONFIGURATION, ExerciseKind.DIAGNOSTICS


FIREWALL_CURRICULUM = Curriculum(
    id="firewall-v1",
    title="Konfiguracja i analiza działania zapór sieciowych",
    description=(
        "Ścieżka edukacyjna od podstaw komunikacji sieciowej do projektowania "
        "i diagnozowania polityk filtrowania ruchu. "
        "Plan nauczania: teoria, przykłady, ćwiczenia i informacja zwrotna."
    ),
    sections=(
        Section(
            "s01", "Adresacja i podstawy komunikacji", 
            "Rozpoznawanie ruchu i zależności między adresacją a filtracją.",
            (
                lesson("s01-l01", "Adres IPv4 i maska CIDR", "Struktura adresu IPv4, maska, sieć i host.",
                       "Oblicza adres sieci dla podanego prefiksu.",
                       "Rozpoznaje adres hosta i adres rozgłoszeniowy w typowych podsieciach."),
                lesson("s01-l02", "Podsieci i komunikacja", "Kiedy pakiet pozostaje w podsieci, a kiedy trafia do routera.",
                       "Odróżnia komunikację lokalną od routowanej.",
                       "Wyjaśnia znaczenie bramy domyślnej.", prerequisites=("s01-l01",)),
                lesson("s01-l03", "Model przepływu pakietu", "Adres źródłowy, docelowy i kierunek ruchu.",
                       "Określa źródło i cel połączenia.",
                       "Odczytuje podstawowe parametry pakietu.", prerequisites=("s01-l02",)),
            ),
            (
                exercise("s01-e01", "Identyfikacja podsieci", B, K,
                         "Dla adresu 192.168.10.25/24 wskaż adres sieci i rozpoznaj, które hosty należą do tej samej podsieci.",
                         ("s01-l01",),
                         ("Prawidłowo wyznaczona sieć na podstawie adresu IPv4 i prefiksu CIDR.", "Poprawnie sklasyfikowane przykładowe adresy hostów."), 10),
                exercise("s01-e02", "Czy ruch przejdzie przez router?", I, D,
                         "Oceń ścieżkę komunikacji między kilkoma hostami z różnych podsieci.",
                         ("s01-l01", "s01-l02"),
                         ("Poprawna klasyfikacja ruchu lokalnego i routowanego.", "Wskazanie potrzebnej bramy dla komunikacji między podsieciami."), 15),
                exercise("s01-e03", "Projekt adresacji trzech stref", A, C,
                         "Zaprojektuj w puli 10.42.0.0/24 rozłączne podsieci VLSM dla pracowników "
                         "(50 hostów), serwerów (25 hostów) i administracji (10 hostów).",
                         ("s01-l01", "s01-l02", "s01-l03"),
                         ("Każda podsieć jest podana jako adres sieci w jawnej notacji CIDR "
                          "i zapewnia wymaganą liczbę adresów hostów.",
                          "Wszystkie podsieci mieszczą się w 10.42.0.0/24 i nie nakładają się."), 25),
            ),
        ),
        Section(
            "s02", "Protokoły, porty i usługi",
            "Rozpoznawanie usług i parametrów wymaganych przez reguły zapory.",
            (
                lesson("s02-l01", "TCP, UDP i ICMP", "Przeznaczenie najważniejszych protokołów transportowych i kontrolnych.",
                       "Odróżnia role TCP, UDP i ICMP.", "Dobiera protokół do charakteru transmisji.", prerequisites=("s01-l03",)),
                lesson("s02-l02", "Usługi sieciowe", "HTTP, HTTPS, DNS i SSH oraz typowe porty.",
                       "Rozpoznaje typowe porty usług.", "Rozróżnia port źródłowy od docelowego.", prerequisites=("s02-l01",)),
                lesson("s02-l03", "Przepływ żądania i odpowiedzi", "Kierunek ruchu, inicjacja połączenia i ruch powrotny.",
                       "Wskazuje inicjatora połączenia.", "Wyjaśnia potrzebę odpowiedzi serwera.", prerequisites=("s02-l02",)),
            ),
            (
                exercise("s02-e01", "Rozpoznaj usługę", B, K,
                         "Rozpoznaj typowe usługi sieciowe na podstawie protokołu i numeru portu docelowego.",
                         ("s02-l01", "s02-l02"),
                         ("Poprawna klasyfikacja pięciu przykładów ruchu sieciowego.", "Rozróżnienie usług korzystających z tego samego portu przy różnych protokołach."), 10),
                exercise("s02-e02", "Wybór parametrów filtrowania", I, C,
                         "Zaproponuj parametry ruchu dla dostępu klienta do wybranej usługi firmowej.",
                         ("s02-l01", "s02-l02", "s02-l03"),
                         ("Zgadza się protokół i port docelowy.", "Nie pomylono źródła i celu połączenia."), 15),
                exercise("s02-e03", "Analiza ruchu aplikacji", A, D,
                         "Przeanalizuj zestaw połączeń DNS, HTTPS i SSH; wskaż ruch konieczny i nadmiarowy.",
                         ("s02-l01", "s02-l02", "s02-l03"),
                         ("Rozpoznano wszystkie wymagane przepływy.", "Wskazano usługi, które nie powinny być dostępne z danej strefy."), 25),
            ),
        ),
        Section(
            "s03", "Zasady działania zapory",
            "Rozumienie polityki bezpieczeństwa i decyzji dopuszczających oraz blokujących.",
            (
                lesson("s03-l01", "Co robi firewall?", "Zapora na granicy sieci, reguły i decyzja filtrowania.",
                       "Wyjaśnia cel filtrowania ruchu.", "Rozróżnia dopuszczenie i odrzucenie pakietu.", prerequisites=("s02-l03",)),
                lesson("s03-l02", "Polityka domyślna", "Podejście allowlist, denylist i default deny.",
                       "Wyjaśnia znaczenie polityki domyślnej.", "Ocena wpływu zbyt szerokich wyjątków.", prerequisites=("s03-l01",)),
                lesson("s03-l03", "Stanowe i bezstanowe filtrowanie", "Rola informacji o stanie połączenia w decyzjach zapory.",
                       "Rozróżnia modele stanowy i bezstanowy.", "Opisuje konsekwencje dla ruchu powrotnego.", prerequisites=("s03-l02",)),
            ),
            (
                exercise("s03-e01", "Decyzja zapory", B, K,
                         "Dla prostych reguł i domyślnej polityki wskaż, czy dane pakiety przejdą.",
                         ("s03-l01", "s03-l02"),
                         ("Każdemu testowemu pakietowi przypisano właściwą decyzję.", "Uzasadniono wpływ polityki domyślnej."), 10),
                exercise("s03-e02", "Minimalny dostęp HTTPS", I, C,
                         "Skonfiguruj dostęp klienta do serwera WWW przy polityce domyślnej DENY.",
                         ("s03-l01", "s03-l02", "s03-l03"),
                         ("Połączenie do wymaganego serwera na TCP/443 jest dozwolone.", "Niepożądane porty pozostają zablokowane."), 20),
                exercise("s03-e03", "Zaprojektuj politykę minimalnych uprawnień", A, D,
                         "Dla firmy z kilkoma rolami określ, jakie połączenia są niezbędne i powinny być zablokowane.",
                         ("s03-l01", "s03-l02", "s03-l03"),
                         ("Wymagane usługi są dostępne dla uprawnionych ról.", "Polityka nie dopuszcza nadmiarowych połączeń."), 30),
            ),
        ),
        Section(
            "s04", "Konfiguracja i kolejność reguł",
            "Praktyczne stosowanie reguł filtrujących pakiety w symulatorze.",
            (
                lesson("s04-l01", "Budowa reguły", "Adresy i podsieci, protokół, port oraz akcja.",
                       "Konstruuje regułę odpowiadającą wymaganiu.", "Rozpoznaje zakres oddziaływania reguły.", prerequisites=("s03-l02",)),
                lesson("s04-l02", "Kolejność i konflikty", "Dopasowanie pierwszej reguły i reguły przesłaniające inne.",
                       "Wykrywa konflikt i przesłonięcie reguły.", "Ustala skuteczną kolejność reguł.", prerequisites=("s04-l01",)),
                lesson("s04-l03", "Wyjątki i zasada najmniejszych uprawnień", "Wąskie reguły zezwalające, odmowy i wyjątki.",
                       "Minimalizuje zakres dopuszczonego ruchu.", "Weryfikuje zachowanie również dla przypadków negatywnych.", prerequisites=("s04-l02",)),
            ),
            (
                exercise("s04-e01", "Zablokuj jeden host", B, C,
                         "Zablokuj ruch do 192.168.10.50, pozostawiając dostęp do 192.168.10.20.",
                         ("s04-l01",),
                         ("Ruch do 192.168.10.50 jest blokowany.", "Wymagany ruch do 192.168.10.20 nadal jest dozwolony."), 15),
                exercise("s04-e02", "Napraw kolejność reguł", I, D,
                         "Istniejąca reguła ogólna przesłania wyjątek. Znajdź i popraw błąd.",
                         ("s04-l01", "s04-l02"),
                         ("Wyjątek jest skuteczny dla wskazanego ruchu.", "Pozostałe niepożądane połączenia nadal są blokowane."), 20),
                exercise("s04-e03", "Polityka kilku usług", A, C,
                         "Zezwól pracownikom 10.10.10.0/24 na HTTPS do 10.10.100.10 oraz DNS (TCP/UDP) do 10.10.100.53; nie otwieraj SSH ani usług dla gości.",
                         ("s04-l01", "s04-l02", "s04-l03"),
                         ("Wymagany HTTPS i DNS (TCP/UDP) działa dla pracowników.", "Testy SSH, ruchu gości i innych portów pozostają zablokowane.",
                          "Testy nie wykrywają nieplanowanego dostępu do innych hostów."), 35),
            ),
        ),
        Section(
            "s05", "Segmentacja i ochrona zasobów",
            "Projektowanie kontroli dostępu między strefami sieci.",
            (
                lesson("s05-l01", "Strefy użytkowników i serwerów", "Role hostów i znaczenie separacji zasobów.",
                       "Dzieli system na logiczne strefy.", "Uzasadnia ograniczenia przepływu między strefami.", prerequisites=("s04-l03",)),
                lesson("s05-l02", "DMZ i sieć gościnna", "Wydzielone strefy o różnych poziomach zaufania.",
                       "Opisuje cele DMZ i sieci gościnnej.", "Określa dozwolone kierunki przepływów.", prerequisites=("s05-l01",)),
                lesson("s05-l03", "Macierz dostępu", "Dokumentowanie dostępu między rolami i usługami.",
                       "Tworzy macierz dostępów.", "Wykrywa odstępstwa od polityki bezpieczeństwa.", prerequisites=("s05-l02",)),
            ),
            (
                exercise("s05-e01", "Oddziel ruch gości", B, C,
                         "Ogranicz gościom dostęp do podsieci administracyjnej.",
                         ("s05-l01", "s05-l02"),
                         ("Goście nie łączą się z podsiecią administracyjną.", "Ruch do jawnie dozwolonych usług pozostaje dostępny."), 15),
                exercise("s05-e02", "Dostęp do serwera aplikacji", I, C,
                         "Udostępnij usługę WWW pracownikom i ogranicz dostęp do zarządzania tylko administratorom.",
                         ("s05-l01", "s05-l02", "s05-l03"),
                         ("Pracownicy łączą się z usługą WWW.", "Dostęp administracyjny przysługuje wyłącznie właściwej strefie."), 25),
                exercise("s05-e03", "Wielostrefowa polityka firmy", A, C,
                         "Zrealizuj macierz dostępów dla stref pracowniczej, administracyjnej, gościnnej i serwerowej.",
                         ("s05-l01", "s05-l02", "s05-l03"),
                         ("Każdy dozwolony przepływ z macierzy przechodzi.", "Żaden przepływ zabroniony przez macierz nie przechodzi.",
                          "Zachowano zasadę najmniejszych uprawnień."), 40),
            ),
        ),
        Section(
            "s06", "Diagnostyka i analiza błędów",
            "Analiza wyniku filtrowania, wykrywanie błędów i dokumentowanie poprawek.",
            (
                lesson("s06-l01", "Dziennik decyzji zapory", "Logi decyzji ALLOW/DENY i ich pola.",
                       "Odczytuje powód odrzucenia pakietu.", "Wiąże wynik z regułą lub polityką domyślną.", prerequisites=("s04-l02",)),
                lesson("s06-l02", "Diagnoza niedostępnych usług", "Błędy portów, adresów i kolejności reguł.",
                       "Lokalizuje przyczynę blokowania usługi.", "Proponuje poprawkę ograniczoną do potrzebnego ruchu.", prerequisites=("s06-l01",)),
                lesson("s06-l03", "Weryfikacja po zmianie", "Testy pozytywne, negatywne i regresyjne.",
                       "Projektuje zestaw testów po zmianie polityki.", "Sprawdza, że naprawa nie osłabiła pozostałych reguł.", prerequisites=("s06-l02",)),
            ),
            (
                exercise("s06-e01", "Zrozum log", B, D,
                         "Na podstawie logu wskaż regułę odpowiedzialną za blokadę połączenia.",
                         ("s06-l01",),
                         ("Poprawnie wskazano przyczynę decyzji DENY.", "Wskazano odpowiedni adres, protokół i port."), 10),
                exercise("s06-e02", "Dlaczego HTTPS nie działa?", I, D,
                         "Znajdź błąd w konfiguracji i przywróć HTTPS, nie otwierając SSH.",
                         ("s06-l01", "s06-l02"),
                         ("HTTPS działa dla uprawnionej strefy.", "SSH nadal jest zablokowane dla nieuprawnionych."), 25),
                exercise("s06-e03", "Audyt polityki po zmianie", A, D,
                         "Przeanalizuj wiele zgłoszeń i logów, popraw politykę, a następnie sprawdź regresję.",
                         ("s06-l01", "s06-l02", "s06-l03"),
                         ("Wskazano pierwotne przyczyny nieprawidłowości.", "Po zmianie wszystkie testy wymaganych połączeń są poprawne.",
                          "Testy negatywne potwierdzają brak nieuprawnionego dostępu."), 45),
            ),
        ),
    ),
)

# Catch curriculum mistakes at import time rather than publishing broken metadata.
FIREWALL_CURRICULUM.validate()
