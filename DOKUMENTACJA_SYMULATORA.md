# Moduł firewall — etap 4: symulator i sekcja S04

## Zakres

Etap realizuje deterministyczny, bezstanowy symulator zapory IPv4. Nie kontaktuje
się z żadnym fizycznym ani wirtualnym urządzeniem sieciowym. To istotne przy
przedstawianiu projektu inżynierskiego: symulacja **decyzji filtrowania pojedynczego
pakietu** to nie pełna wirtualizacja sieci, działająca sesja TCP ani realna zapora.

Rozwiązanie zawiera trzy wykonane ćwiczenia S04 oraz trzy pełne lekcje o regułach,
priorytetach i zasadzie najmniejszych uprawnień. Poprzednie ćwiczenia S01 nadal działają.

## Model

Pakiet: adres źródłowy i docelowy IPv4, protokół `TCP|UDP|ICMP`, port docelowy dla TCP/UDP.
Reguła: sieć źródłowa i docelowa w kanonicznym CIDR, protokół `ANY|TCP|UDP|ICMP`,
port docelowy (opcjonalny tylko w TCP/UDP), decyzja `ALLOW|DENY`.

Przetwarzanie:

1. Reguły badane kolejno od góry.
2. Pierwsza dopasowana reguła zwraca swoją akcję (`first match`).
3. Jeśli żadna nie pasuje, stosowana jest polityka domyślna scenariusza.
4. Zwracany jest numer reguły lub informacja o polityce domyślnej.

### Świadome ograniczenia

Brak NAT, routingu, ARP, VLAN, śledzenia stanu połączeń, automatycznych odpowiedzi,
portu źródłowego i analizy warstwy aplikacyjnej. Sam fakt `ALLOW` **nie gwarantuje**
działania usługi. Punkty sprawdzają skończony zestaw reprezentatywnych próbek pakietów,
a nie matematyczny dowód zgodności polityki dla każdego możliwego wejścia.

## Ćwiczenia

- **s04-e01, 15 pkt:** blokada pojedynczego hosta, zachowanie dostępności innych.
  Domyślnie ALLOW.
- **s04-e02, 20 pkt:** poprawa przesłoniętego wyjątku HTTPS; negatywne testy portów,
  hostów i źródłowych podsieci. Domyślnie DENY; startowe reguły są błędnie uporządkowane.
- **s04-e03, 35 pkt:** polityka kilku usług dla pracowników i separacja gości.
  Domyślnie DENY; oddzielne testy HTTPS, DNS/UDP, DNS/TCP i przypadków zabronionych.

Rozwiązania oceniamy na podstawie zachowania policy. **Nie** porównujemy ich tekstowo
z jedną listą poprawnych reguł. Równoważne konfiguracje mogą otrzymać pełną punktację.
Każde kryterium grupowe dostaje punkty tylko wtedy, gdy przejdą wszystkie jego próby.

## Architektura i własność kodu

`projekt_inzynierski/core/module.py` pozostaje bez zmian. Klasy ćwiczeń S04 dziedziczą
po bazowej `Task` Mikołaja i implementują `submit()` oraz bogatszą metodę `evaluate()`.

- `simulator.py` — modele pakietu i reguły, parser/walidacja, first-match;
- `section04_tasks.py` — reguły ćwiczeń, próby pozytywne i negatywne, ocena;
- `section04_content.py` — materiały dydaktyczne;
- `api.py` — dostosowanie istniejących endpointów do S04 + endpoint `/simulate`;
- `FirewallRuleEditor.jsx` — edytor, zmiana kolejności, próba pakietu;
- `FirewallCatalog.jsx` — zachowuje S01, wyświetla S04;
- testy — poprawność mechaniki i kontroli dostępu.

Wszystkie nowe odpowiedzi API zachowują ustalony kontrakt:

```json
{"api_status":"OK", "data":{}}
```

Błędy zwracają `{"api_status":"ERROR", "data":{"message":"..."}}`
z odpowiednim statusem HTTP.

## Plan rozwoju

Po potwierdzeniu etapów S01 i S04 w interfejsie: dalsze ćwiczenia oparte na tym samym
silniku (sekcja S03, S05, S06), zestawy zadań z wariantami danych, zapis prób do bazy
i oddzielny interfejs ucznia. Śledzenie stanu połączeń wymaga osobnego, jawnie
zaprojektowanego rozszerzenia symulatora.
