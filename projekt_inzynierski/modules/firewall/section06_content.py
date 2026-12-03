"""Sekcja S06: logi, diagnoza niedostępności i regresja zasad filtrowania.

Przykłady nie pochodzą z rzeczywistych urządzeń ani nie zawierają
rzeczywistych adresów publicznych klientów.
"""


def _block(heading, paragraphs, title, steps, note):
    return {'heading':heading, 'paragraphs':paragraphs,
            'example':{'title':title, 'steps':steps}, 'note':note}


def _lesson(id_, title, introduction, blocks, summary, references, minutes=35):
    return {'id':id_,'title':title,'estimated_minutes':minutes,
            'introduction':introduction,'blocks':blocks,'summary':summary,
            'references':references}


SECTION_06_LESSONS = {
    's06-l01': _lesson(
        's06-l01', 'Dziennik decyzji zapory',
        'Log zapory jest śladem decyzji podejmowanych dla ruchu sieciowego. Nauczysz się odróżniać informację, że pakiet został zablokowany, od faktycznej przyczyny blokady, a następnie odtwarzać dopasowanie reguły w naszym bezstanowym modelu IPv4.',
        [
            _block('Jakie pola można znaleźć w logu?', [
                'Typowy zapis może zawierać czas, interfejs, adres źródłowy, adres docelowy, protokół, port docelowy, akcję i identyfikator reguły. Różne produkty zapisują różne szczegóły. Nasz symulator pokazuje decyzję ALLOW albo DENY oraz numer pierwszej pasującej reguły, jeśli taki wpis istnieje.',
                'Jeżeli żaden wpis nie pasuje, wynika z tego decyzja polityki domyślnej. Nie należy mylić tego przypadku z jawną regułą DENY. Oba mogą zablokować pakiet, ale wskazują różne przyczyny i wymagają innego sposobu zmiany konfiguracji.'
            ], 'Zapis modelowego zdarzenia', [
                'Źródło: 10.66.30.25; cel: 10.66.50.20; protokół TCP; port 22.',
                'Akcja: DENY; identyfikator pierwszej pasującej reguły: 1.',
                'Wniosek: istnieje jawny zakaz obejmujący ten konkretny ruch.',
                'Nie zmieniaj reguły, dopóki nie sprawdzisz, czy dostęp w ogóle był wymagany.'
            ], 'Brak wpisu w logu nie dowodzi, że pakiet nie trafił do zapory; zależy to od ustawień rejestrowania.'),
            _block('Pierwsze dopasowanie i reguły zasłaniające', [
                'W laboratorium reguły są sprawdzane od góry: wygrywa pierwsze dopasowanie. Jeśli wpis 1 blokuje ruch całej podsieci, późniejszy wyjątek ALLOW dla konkretnego portu może nie zostać osiągnięty. Log należy więc czytać wraz z numerem i kolejnością reguł.',
                'Przy diagnostyce nie wystarczy wskazać „jest reguła HTTPS”. Należy sprawdzić, czy przed nią nie występuje szerszy zakaz. Przy brakującym dopasowaniu rozstrzyga natomiast polityka domyślna.'
            ], 'Porównanie dwóch blokad', [
                'DENY z reguły nr 1: konkretna blokada jest wprost zapisana w polityce.',
                'DENY z polityki domyślnej: żaden wpis nie pasował.',
                'Przed dodaniem ALLOW sprawdź, czy przesłoni go wcześniejszy DENY.',
                'Powtórz test po zmianie, aby potwierdzić właściwą przyczynę decyzji.'
            ], 'Wynik ALLOW nie oznacza, że usługa serwera rzeczywiście odpowiedziała.'),
            _block('Rozróżnienie objawu i przyczyny', [
                'Komunikat „nie działa HTTPS” opisuje objaw, nie przyczynę. Może odpowiadać blokadzie portu TCP/443, błędnemu adresowi celu, braku trasy, niedostępności usługi, DNS lub problemowi z odpowiedzią. Logi zapory są jednym źródłem dowodów, a nie pełnym obrazem sieci.',
                'Dobry raport powinien zawierać powtarzalny przykład pakietu, obserwowaną decyzję, oczekiwaną decyzję, wskazanie reguły oraz uzasadnienie. W ćwiczeniu nie wykonujemy rzeczywistych zapytań do serwera; odtwarzamy logiczne decyzje symulatora.'
            ], 'Mini-procedura', [
                'Zapisz źródło, cel, protokół i port zgłoszonej próby.',
                'Przejdź po regułach w ich obowiązującej kolejności.',
                'Wskaż regułę pierwszego dopasowania albo politykę domyślną.',
                'Sprawdź, czy obserwowana blokada jest zgodna z macierzą dostępów.'
            ], 'Logi mogą zawierać dane wrażliwe, więc w produkcji wymagają kontroli dostępu i retencji.')
        ],
        ['Log pozwala odtworzyć źródło, cel, protokół, port i decyzję.',
         'Jawny DENY i blokada przez politykę domyślną to różne przyczyny.',
         'Numer pierwszej pasującej reguły pomaga wykryć przesłonięte wyjątki.',
         'ALLOW nie dowodzi pełnej dostępności aplikacji.'],
        ['NIST SP 800-92 — Guide to Computer Security Log Management',
         'NIST SP 800-41 Rev. 1 — Firewalls and Firewall Policy'], 35),
    's06-l02': _lesson(
        's06-l02', 'Diagnoza niedostępnych usług',
        'Celem diagnostyki jest przywrócenie wymaganego połączenia bez otwierania niepotrzebnych zasobów. Przeanalizujemy konflikty reguł, niewłaściwe porty i granice podsieci, a następnie przygotujemy bezpieczną poprawkę.',
        [
            _block('Wyszukiwanie przyczyny krok po kroku', [
                'Najpierw ustal konkretny przepływ: kto inicjuje połączenie, do jakiego hosta, po którym protokole i porcie. Następnie sprawdź politykę domyślną oraz wpisy od pierwszego do ostatniego. W modelu first match późniejszy ALLOW nie pomoże, jeśli wcześniej pasuje ogólny DENY.',
                'Zdarza się, że administrator w reakcji na błąd dodaje regułę ALLOW 0.0.0.0/0 → cały zakres serwerów. Taka poprawka może usunąć zgłoszony objaw, lecz naruszy zasadę najmniejszych uprawnień. Zamiast tego należy ograniczyć wyjątek do uprawnionej podsieci, jednego serwera i potrzebnej usługi.'
            ], 'Awaria HTTPS wskutek złej kolejności', [
                'Reguła 1: DENY 10.66.0.0/16 → 10.66.50.10/32, TCP z dowolnym portem.',
                'Reguła 2: ALLOW 10.66.10.0/24 → 10.66.50.10/32, TCP/443.',
                'Pakiet pracownika na TCP/443 jest przechwytywany przez regułę 1.',
                'Bezpieczne rozwiązanie zachowuje blokady innych portów i źródeł, przywracając tylko wymagany HTTPS.'
            ], 'Zmiana kolejności może mieć konsekwencje także dla innych wpisów; zawsze wykonaj regresję.'),
            _block('Weryfikacja zakresu poprawki', [
                'Przy projektowaniu wyjątku sprawdzamy pełny zakres CIDR. Prefiks 10.66.10.0/23 dopuszcza także 10.66.11.0/24, więc jest szerszy niż podsieć pracowników 10.66.10.0/24. Kilka poprawnych próbek nie daje gwarancji, że dodatkowy fragment nie zostanie otwarty.',
                'Ważny jest także port docelowy. Reguła z TCP bez portu może zezwolić na SSH/22, HTTP/80 i HTTPS/443 do tego samego hosta. Rozwiązanie powinno zachowywać wymagane blokady, a nie tylko przywrócić jedną usługę.'
            ], 'Granice poprawki HTTPS', [
                'Poprawne źródło: 10.66.10.0/24.',
                'Poprawny cel: host 10.66.50.10/32.',
                'Poprawny protokół i port: TCP/443.',
                'Zamień testowy adres pracownika na adres gościa i sprawdź, że wynik pozostaje DENY.'
            ], 'Reguła ACCEPT/ALLOW w modelu nie śledzi sesji; w prawdziwym wdrożeniu trzeba zweryfikować również przepływ odpowiedzi.'),
            _block('Plan naprawczy i dokumentacja', [
                'Dobra zmiana zaczyna się od hipotezy o przyczynie, następnie proponuje najmniejszą korektę, przewiduje jej rezultat i definiuje testy. Jeśli regresja pokaże nieplanowany dostęp, poprawkę należy wycofać albo zawęzić.',
                'W opisie incydentu przechowuj reguły przed i po zmianie, datę, właściciela decyzji i wyniki testów. W naszym laboratorium ocenę wykonuje backend na danych formularza, bez zmian w systemowym firewallu.'
            ], 'Lista kontrolna', [
                'Udokumentuj pierwotną blokadę i pasującą regułę.',
                'Zmień tylko konieczny zakres lub kolejność.',
                'Uruchom pozytywny test usługi HTTPS.',
                'Uruchom negatywne testy SSH, innych podsieci i portów.'
            ], 'Nie traktuj diagnozy modelu jako instrukcji zmiany reguł na urządzeniu produkcyjnym bez planu wdrożenia.')
        ],
        ['Ustalaj konkretny pakiet i pierwszą pasującą regułę.',
         'Naprawiaj najmniejszą możliwą część polityki.',
         'Ruch do innych portów i serwerów musi pozostać bez zmian.',
         'Po poprawce wykonuj testy pozytywne i negatywne.'],
        ['NIST SP 800-41 Rev. 1', 'NIST SP 800-115 — Technical Guide to Information Security Testing'], 40),
    's06-l03': _lesson(
        's06-l03', 'Weryfikacja po zmianie',
        'Naprawa jednej awarii nie powinna otworzyć całej sieci. Ta lekcja pokazuje, jak tworzyć zestaw testów regresyjnych, porównywać decyzje przed i po zmianie oraz jak wykrywać nowe luki w polityce.',
        [
            _block('Zestaw testowy to kontrakt bezpieczeństwa', [
                'Zanim zmienisz regułę, przygotuj listę przepływów, które muszą być dozwolone, oraz takich, które muszą pozostać zablokowane. Sam zielony wynik dla naprawianej usługi nie wystarcza: reguła ALLOW może mieć zbyt szerokie źródło, cel, protokół lub port.',
                'W scenariuszu firmowym wymagamy HTTPS od pracowników, DNS/UDP od pracowników i SSH od administratorów. Ruch gości do usług wewnętrznych pozostaje zabroniony. To wprost definiuje, co powinien sprawdzić test regresyjny.'
            ], 'Minimalna lista regresji', [
                'Pracownik → firmowy WWW TCP/443: ALLOW.',
                'Pracownik → DNS UDP/53: ALLOW.',
                'Administrator → SSH TCP/22: ALLOW.',
                'Gość → firmowy WWW TCP/443 i DNS UDP/53: DENY.'
            ], 'Testy na kilku adresach są przydatne, ale nie zawsze wykryją zbyt szerokie zakresy CIDR.'),
            _block('Odczyt różnicy między dwiema politykami', [
                'Polityka sprzed zmiany oraz oczekiwany model mogą być porównane dla tych samych pakietów. Jeśli po zmianie poprzednio zabroniony ruch staje się dozwolony, mamy potencjalną regresję bezpieczeństwa. Jeśli wymagany ruch nadal jest blokowany, naprawa jest niepełna.',
                'Symboliczne porównanie dostępne w naszym silniku audytu dzieli przestrzeń adresów, portów i protokołów na rozłączne obszary o jednakowej decyzji. Pozwala wykryć różnicę niewidoczną w kilku ręcznych testach, ale może zakończyć się wynikiem niejednoznacznym po przekroczeniu limitu złożoności; wtedy nie wolno ogłaszać sukcesu.'
            ], 'Niewidoczna dla jednego testu usterka', [
                'Dozwolony DNS pracowników: 10.66.10.0/24 → serwer DNS na UDP/53.',
                'Zbyt szerokie źródło 0.0.0.0/0 obejmuje również gości.',
                'Próbka z adresu pracownika da wynik ALLOW dla obu reguł.',
                'Negatywny test gościa lub audyt zakresu ujawni nowy problem.'
            ], 'Audyt dotyczy uproszczonej bezstanowej przestrzeni IPv4, a nie rzeczywistej topologii czy systemu wykrywania intruzów.'),
            _block('Weryfikacja zmian złożonych', [
                'Przy kilku jednoczesnych błędach ważna jest niezależność działań: naprawienie przesłoniętego HTTPS nie powinno oznaczać automatycznego otwarcia DNS dla wszystkich. Każdą poprawkę testuj oddzielnie, a na końcu całość jako jedną politykę.',
                'Zalecane są również testy graniczne: pierwszy i ostatni adres w zakresie pracowników, sąsiednia podsieć, nieplanowany port oraz inny serwer. Wynik należy porównać z oczekiwanym kontraktem bezpieczeństwa i odnotować różnice.'
            ], 'Wieloetapowa diagnoza', [
                'Zidentyfikuj, dlaczego HTTPS nie działa mimo wpisu ALLOW.',
                'Ogranicz niebezpieczną regułę DNS do uprawnionej sieci.',
                'Przywróć potrzebny SSH tylko administratorom.',
                'Sprawdź wszystkie wymagane oraz zabronione przepływy po zmianach.'
            ], 'Zalecane zmiany najpierw sprawdza się w środowisku testowym oraz z planem wycofania.')
        ],
        ['Regresja bada zarówno zachowanie wymagane, jak i zakazane.',
         'Przykładowe pakiety uzupełniamy analizą zakresów i kolejności.',
         'Wynik niepełnego audytu nie jest równoznaczny z bezpieczeństwem.',
         'Dokumentuj przyczyny, poprawki i wyniki po zmianie.'],
        ['NIST SP 800-41 Rev. 1', 'NIST SP 800-115',
         'NIST SP 800-92 — Guide to Computer Security Log Management'], 45),
}
