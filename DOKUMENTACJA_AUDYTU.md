# Audyt polityki bezpieczeństwa — opis do dokumentacji inżynierskiej

## Cel

Dodatkowy moduł audytujący politykę filtrowania pakietów. Dotychczasowy mechanizm oceniania ćwiczeń sprawdzał określone, reprezentatywne próby połączeń. Taki test może nie wykryć innych, niezamierzonych wyjątków. Audyt analityczny porównuje *pełną* przestrzeń decyzji dwóch polityk w **ograniczonym modelu** zapory IPv4.

## Model

Pakiet: adres IPv4 źródła, adres IPv4 celu, protokół TCP/UDP/ICMP, docelowy port (dla TCP/UDP). Reguła: prefiks źródłowy, prefiks docelowy, protokół, ewentualny port docelowy i akcja ALLOW/DENY. Pierwsza dopasowana reguła ma pierwszeństwo, w przeciwnym razie obowiązuje decyzja domyślna. Nie modelujemy NAT, routingu, stanu połączeń, portów źródłowych ani odpowiedzi.

## Mechanizm

1. Reguła jest reprezentowana jako region wielu wymiarów: przedział źródłowych IPv4, przedział docelowych IPv4, protokół i przedział portów.
2. Funkcja przecięcia regionów ustala część wspólną.
3. Odejmowanie regionów rozbija pozostały obszar na rozłączne fragmenty, bez enumerowania pojedynczych adresów i portów.
4. Kolejne reguły dzielą przestrzeń decyzji (first match), a reszta otrzymuje decyzję domyślną.
5. Porównanie obszarów decyzji polityki użytkownika i zadanej polityki referencyjnej wykrywa niezamierzone dopuszczenia lub blokady.
6. Dla każdej niezgodności raport zawiera przykładowy pakiet, który powoduje różnicę w decyzjach.
7. Odrębnie wykrywane są reguły nieosiągalne (przesłonięte przez poprzednie), a także reguły zbędne (usuwalne bez zmiany zachowania).

## Kontrola złożoności

Dla przeciwdziałania nadmiernemu kosztowi obliczeń istnieje limit fragmentów i liczby porównań. Przy przekroczeniu limitu nie twierdzimy, że polityka jest poprawna, lecz zwracamy niekonkluzywny wynik. Ochrona ta nie oznacza formalnej gwarancji czasu przetwarzania dla dowolnych danych wejściowych, ale jest praktycznym ograniczeniem narzutów.

## Weryfikacja

Testy jednostkowe dotyczą: działania działań na przedziałach; przesłoniętych reguł w tym przesłonięcia przez sumę kilku wcześniejszych reguł; zbędnych reguł i wpływu reguł na wynik; wykrywania dodatkowych dostępów; brakujących wymagań; przykładowych pakietów odtwarzających konflikt; sytuacji przekroczenia limitu; oraz porównania podziału symbolicznego z silnikiem symulacji na 500 pakietach testowych. Cztery dodatkowe testy integracyjne obejmują API, uwierzytelnienie i format odpowiedzi.

## Zastrzeżenia metodologiczne

Analiza jest dokładna jedynie w granicach opisanego modelu bezstanowego. Nie dowodzi bezpieczeństwa rzeczywistej sieci, nie modeluje pełnego stosu TCP/IP ani nie zastępuje testów penetracyjnych. Uproszczone polityki wzorcowe w kodzie audytora powinny być aktualizowane razem z wymaganiami zadań.
