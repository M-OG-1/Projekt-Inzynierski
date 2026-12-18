export const securityTheory = {
    'security-cia': {
        intro: 'Sklep internetowy przyjmuje zamówienia przez całą dobę. Klient oczekuje, że jego adres nie trafi do obcej osoby, liczba zamówionych produktów się nie zmieni, a strona zadziała podczas płatności. Każde z tych oczekiwań dotyczy innego celu bezpieczeństwa. Triada CIA pomaga opisać, co dokładnie straciliśmy podczas incydentu i po czym poznamy, że usługa znowu działa prawidłowo.',
        context: ['Jak odróżnić czas przestoju od utraty danych?', 'Wyobraź sobie dwa zegary. Pierwszy odmierza czas od awarii do chwili, gdy użytkownicy ponownie mogą pracować. Wynik porównujesz z RTO. Drugi odlicza wstecz od chwili awarii do najnowszego stanu, który potrafisz odzyskać. Ten odstęp porównujesz z RPO.',
            'Jeżeli po awarii o 12.00 odtwarzasz stan z 11.00, zagrożone są wpisy z ostatniej godziny. Nie wiadomo jeszcze, ile ich faktycznie brakuje. W tym czasie mogło powstać sto zamówień albo żadne. Dlatego weryfikacja obejmuje również porównanie zapisów z innym wiarygodnym źródłem.'],
        caseTitle: 'Zamówienia po awarii sklepu',
        caseLead: 'Sklep przywrócił działanie aplikacji. Obsługa porównuje panel klienta, dane magazynu i potwierdzenia płatności. Wybierz zgłoszenie, aby zobaczyć, co trzeba jeszcze zweryfikować.',
        cases: [
            ['Cudze zamówienie', 'Klient widzi poprawny adres dostawy, ale adres należy do innej osoby.', 'Naruszona została poufność. Sprawdź, czy aplikacja weryfikuje właściciela każdego zamówienia, również po odtworzeniu danych. Ustal, które rekordy były widoczne dla niewłaściwych kont.'],
            ['Błędna liczba sztuk', 'Potwierdzenie zakupu wskazuje dwie sztuki. Po przywróceniu bazy magazyn przygotowuje dwadzieścia.', 'Problem dotyczy integralności. Porównaj identyfikator zamówienia, historię zmian i potwierdzenie transakcji. Automatyczna ponowna wysyłka mogłaby utrwalić błąd.'],
            ['Niedostępna płatność', 'Katalog produktów działa, lecz klienci nie mogą dokończyć zakupu.', 'Ucierpiała dostępność procesu sprzedaży. Sprawdzenie samej strony głównej pomija usługę płatności. Przy ocenie czasu przywrócenia uwzględnij moment, w którym da się ponownie zakończyć zamówienie.']
        ],
        summary: ['Poufność dotyczy dostępu do informacji, integralność jej poprawności, a dostępność możliwości skorzystania z niej na czas.', 'RTO wyznacza cel czasowy przywrócenia usługi. RPO określa dopuszczalny odstęp między awarią a odzyskanym stanem danych.'],
        parts: [
            ['Najpierw określ, co chronisz', 'Zasobem może być informacja, urządzenie, konto lub usługa. W sklepie internetowym chronisz dane klientów, treść zamówień i możliwość dokonania zakupu. Triada CIA porządkuje wymagania wokół poufności (Confidentiality), integralności (Integrity) i dostępności (Availability).'],
            ['Poufność · kto widzi dane?', 'Poufność oznacza, że informacje trafiają wyłącznie do uprawnionych odbiorców. Trzeba określić, kto może zobaczyć rekord, przesłać go dalej lub wykonać kopię. Szyfrowanie transmisji chroni dane po drodze. Uprawnienia w aplikacji decydują o tym, co użytkownik zobaczy po zalogowaniu.'],
            ['Integralność · czy można zaufać danym?', 'Integralność wymaga ochrony przed nieuprawnioną zmianą lub zniszczeniem danych. Kontrola zakresu wartości pozwala odrzucić błędny import, a rejestr zmian pomaga ustalić autora i moment korekty. Skrót pliku wykrywa różnicę tylko wtedy, gdy masz wiarygodną wartość odniesienia. Podpis cyfrowy pozwala dodatkowo zweryfikować pochodzenie podpisanych danych.'],
            ['Dostępność · jak długo można czekać?', 'Dostępność oznacza terminowy dostęp uprawnionych osób do usługi. Zapasowy serwer może skrócić przerwę po awarii, ale może też skopiować błędną zmianę. Dlatego nadal potrzebne są wersjonowane kopie i testy odtwarzania.', 'RTO określa docelowy czas przywrócenia usługi, a RPO dopuszczalną utratę ostatnich danych wyrażoną w czasie. Oba cele ustala się z osobami korzystającymi z usługi.', 'Po odtworzeniu sklepu wykonaj próbny zakup od koszyka po potwierdzenie. Porównaj kwoty zamówień z potwierdzeniami płatności i sprawdź na dwóch kontach testowych, czy każdy klient widzi tylko swoje dane.'],
            ['Podsłuch i ingerencja w komunikację', 'Podsłuch jest bierny. Ktoś może poznać treść transmisji bez zmiany danych ani przerwy w pracy usługi. W ataku pośrednika (MitM) osoba trzecia może też zmienić przekazywaną wiadomość. TLS chroni treść i pozwala wykryć ingerencję. W HTTPS przeglądarka weryfikuje również certyfikat serwera.'],
            ['Dlaczego poprawne dane mogą być niedostępne?', 'W ataku DoS zasoby potrzebne do obsługi legalnych użytkowników zostają wyczerpane. DDoS oznacza rozproszony atak z wielu źródeł. Baza zamówień może pozostać nienaruszona, choć klienci nie mogą otworzyć koszyka ani zapłacić. Ochrona zależy od tego, czy ograniczeniem jest łącze, serwer czy sama aplikacja.'],
            ['Fałszywy adres i wiarygodność danych', 'Spoofing IP polega na podaniu fałszywego adresu źródłowego. Dotyczy przede wszystkim autentyczności pochodzenia. W pokazanym scenariuszu błędne przypisanie zdarzenia obniża wiarygodność zapisów w dzienniku zdarzeń. W innym kontekście skutki mogą dotyczyć również poufności lub dostępności.']
        ],
        example: ['Awaria sklepu o godzinie 12.00',
            'Firma ustaliła RTO na 2 godziny i RPO na 30 minut. Usługa powinna wrócić do 14.00, a odtworzone dane powinny obejmować stan co najmniej z 11.30.',
            'O 13.10 klienci znów mogą robić zakupy, ale ostatnia użyteczna kopia pochodzi z 11.00. Firma spełniła cel RTO, lecz przekroczyła RPO o 30 minut.',
            'Zespół skraca odstęp między kopiami i sprawdza odzyskanie brakujących zamówień z dziennika transakcji. Po odtworzeniu weryfikuje także uprawnienia do danych klientów.'],
        takeaway: 'Jedno zdarzenie może naruszyć kilka celów. Po odzyskaniu dostępu sprawdź jeszcze poprawność danych i to, kto może je odczytać.',
        refs: ['continuity', 'csf', 'controls', 8446, 2827, 'ddos']
    },
    'security-risk': {
        intro: 'Dwa oddziały firmy korzystają z identycznych przełączników. W pierwszym przerwa w sieci opóźnia wydruk raportu. W drugim zatrzymuje wydawanie paczek z magazynu. Nawet przy podobnej częstości awarii priorytet ochrony może być inny. Żeby go ustalić, prześledź zależności usługi i oszacuj, jak awaria wpłynie na pracę ludzi.',
        context: ['Skąd wziąć wartości do macierzy?', 'Zacznij od wspólnego okresu, na przykład jednego roku. Sprawdź, ile przerw zanotowano, ile trwały i które stanowiska straciły dostęp. Przy ocenie skutków ustal, przez jaki czas dział może pracować w trybie zastępczym i kiedy pojawiają się zaległości.',
            'Dwa zdarzenia mogą otrzymać wynik 3. Jedno występuje często i ma małe skutki, drugie występuje rzadko, ale zatrzymuje całą firmę. Zapisuj obie wartości oraz opis konsekwencji. Sam iloczyn nie wyznacza odpowiedniej decyzji.'],
        summary: ['Oddziel częstość zdarzenia od rozmiaru szkody. Zabezpieczenie może zmienić tylko jeden z tych czynników.', 'Przeniesienie części kosztów umową nie skraca automatycznie przerwy w działaniu usługi.'],
        parts: [
            ['Zagrożenie i podatność', 'Zagrożenie to potencjalna przyczyna szkody, np. awaria zasilania, pomyłka operatora lub nadużycie uprawnień. Podatność to słabość, przez którą zdarzenie może wywołać szkodę. Brak zapasowego zasilania zwiększa podatność usługi na przerwy w dostawie energii.'],
            ['Jak ocenić ryzyko?', 'Opisz konkretny scenariusz i jego następstwa dla ludzi, danych oraz ciągłości pracy. Oszacuj prawdopodobieństwo w określonym czasie i rozmiar skutków. Oprzyj ocenę na historii awarii, wynikach testów i zależnościach usługi. Zapisz założenia, których nie udało się potwierdzić.', 'Macierz ryzyka pozwala porównać sytuacje w tej samej skali. Iloczyn dwóch ocen porządkowych może pomóc ustalić kolejność prac, ale nie jest kwotą straty ani procentem szans. Rzadkie zdarzenie z bardzo poważnym skutkiem wymaga osobnego rozważenia.'],
            ['Co można zrobić z ryzykiem?', 'Organizacja może zrezygnować z ryzykownego działania, ograniczyć prawdopodobieństwo lub skutek, przenieść część konsekwencji umową albo świadomie zaakceptować ryzyko. Decyzja powinna mieć właściciela i termin ponownego przeglądu.'],
            ['Ryzyko po wdrożeniu ochrony', 'Zabezpieczenia prewencyjne ograniczają możliwość wystąpienia zdarzenia. Monitorowanie skraca czas do jego wykrycia, a procedura odtwarzania pomaga ograniczyć skutki. Ryzyko pozostałe po wdrożeniu tych działań nazywamy rezydualnym. Oceń je ponownie po teście, zmianie infrastruktury lub incydencie.', 'Administrator dokumentuje wyniki testu i jego ograniczenia. Właściciel ryzyka ocenia, czy pozostałe skutki są akceptowalne, i wyznacza termin kolejnego przeglądu.']
        ],
        takeaway: 'Dobry opis ryzyka wskazuje zasób, możliwe zdarzenie, podatność i skutek. Skuteczność zabezpieczenia oceń przez powtórzenie scenariusza w kontrolowanych warunkach.',
        refs: ['risk', 'csf']
    },
    'security-access': {
        intro: 'Anna z księgowości otwiera raport finansowy w biurze. Po przejściu do sieci zewnętrznej ponownie próbuje odczytać ten sam plik. Dlaczego serwer odmawia dostępu, skoro Anna nadal jest zalogowana?',
        context: ['Dlaczego ważna sesja może zakończyć się odmową?', 'Przy każdym żądaniu serwer sprawdza aktualne uprawnienia. Jeśli Anna zmieni sieć, kolejne pobranie raportu może zostać zablokowane. Otwarta karta przeglądarki nie gwarantuje dalszego dostępu.', 'Ukrycie przycisku pobierania w interfejsie nie wystarczy. Serwer musi egzekwować tę samą politykę także wtedy, gdy żądanie trafia bezpośrednio do API.'],
        summary: ['Uwierzytelnianie potwierdza tożsamość. Autoryzacja określa, co wolno zrobić z konkretnym zasobem.', 'Rola wyznacza zakres uprawnień, a warunki dostępu mogą go zawęzić. Dziennik pozwala odtworzyć przebieg decyzji.'],
        models: [
            {
                name: 'RBAC · Dostęp według roli',
                fullName: 'Role-Based Access Control',
                description: 'Uprawnienia przypisuje się do roli, a rolę do konta. System sprawdza, czy rola użytkownika pozwala wykonać daną operację.',
                example: 'Rola księgowej pozwala Annie odczytać raport finansowy. Sama rola administratora serwera nie daje tego prawa.'
            },
            {
                name: 'ABAC · Dostęp według atrybutów',
                fullName: 'Attribute-Based Access Control',
                description: 'System porównuje warunki zapisane w regule z cechami użytkownika, zasobu, operacji i otoczenia. Taką cechą może być dział, typ pliku lub sieć połączenia.',
                example: 'W tej firmie raporty finansowe można odczytać tylko z sieci firmowej. Dla dokumentów ogólnych sieć nie ma znaczenia.'
            }
        ],
        combination: 'W symulatorze oba warunki muszą być spełnione jednocześnie. Gdy Anna przechodzi do sieci zewnętrznej, zachowuje rolę księgowej, ale serwer odmawia jej odczytu raportu.',
        parts: [
            ['Od identyfikacji do rozliczalności', 'Identyfikacja wskazuje deklarowaną tożsamość, np. login. Uwierzytelnianie potwierdza ją za pomocą poświadczenia. Autoryzacja rozstrzyga, czy konkretna operacja na zasobie jest dozwolona. Rejestr zdarzeń pomaga później powiązać decyzję z użytkownikiem, czasem i wynikiem.', 'W rejestrze wystarczą identyfikator konta, czas, zasób, operacja i wynik decyzji. Nie zapisuj haseł, tokenów sesji ani treści dokumentów.'],
            ['Uwierzytelnianie wieloskładnikowe', 'Czynnik może opierać się na wiedzy, posiadaniu lub cesze użytkownika. Hasło i osobny PIN należą do tej samej kategorii. Hasło oraz potwierdzenie za pomocą zarejestrowanego klucza sprzętowego łączą dwie kategorie. Trzeba także bezpiecznie zaplanować odzyskanie dostępu po utracie klucza.'],
            ['Minimalne uprawnienia w sieci', 'Przyznaj tylko wymagane operacje, na właściwych zasobach i na potrzebny czas. Oddziel konto codzienne od administracyjnego. Przy zmianie stanowiska usuń stare role, a po zakończeniu współpracy odbierz dostęp i unieważnij aktywne sesje.', 'Segmentacja ogranicza osiągalność usług. Zapora może dopuścić ruch z danej strefy do konkretnego serwera i portu, natomiast aplikacja nadal musi sprawdzić, czy użytkownik może otworzyć wybrany plik. Sama obecność w sieci wewnętrznej nie potwierdza tożsamości.', 'Po zmianie stanowiska sprawdź, czy inna grupa nadal daje dostęp do dawnych plików. Powtórz próbę odczytu w istniejącej sesji i po ponownym logowaniu.']
        ],
        takeaway: 'Przy projektowaniu polityki rozdziel dwie decyzje. Najpierw ustal, kto może połączyć się z usługą. Potem określ, co wolno zrobić po zalogowaniu.',
        refs: ['controls', 'zero', 'auth', 'rbac', 'abac']
    }
}
