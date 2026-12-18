import {useState} from 'react'
import {Chapter, Panel, Select, Route, Finding, Inspect, Sequence, Ledger} from '../../wspolne/teoria/Learning.jsx'

const events = [
    ['09:12:04', '10.66.30.25', '10.66.50.20', 'TCP/22', 'DENY', '1', 'Gość nie potrzebuje dostępu do zarządzania. Odrzucenie jest zgodne z wymaganiem.'],
    ['09:12:07', '10.66.10.25', '10.66.50.10', 'TCP/443', 'DENY', '2', 'Pracownik powinien dotrzeć do WWW. Ogólna blokada TCP przesłania wyjątek.'],
    ['09:12:09', '10.66.10.25', '10.66.50.53', 'UDP/53', 'ALLOW', '4', 'Filtr przepuścił zapytanie. Wpis nie zawiera odpowiedzi resolvera.'],
    ['09:12:12', '10.66.10.25', '10.66.50.10', 'TCP/80', 'DENY', '2', 'Polityka dopuszcza tylko HTTPS. Odmowa dla portu 80 jest oczekiwana.']
]

function Journal() {
    const [selection, set] = useState(0), [filter, F] = useState(0)
    const shown = events.filter(e => !filter || e[4] === ['', 'DENY', 'ALLOW'][filter])
    const [time, ip, dst, svc, verdict, rule, note] = shown[selection]
    return <Panel title="Dziennik jednej minuty"
                  lead="Wybierz godzinę zdarzenia. Wpisy są fikcyjne, a identyfikatory reguł dotyczą tylko tego dziennika.">
        <Select label="Filtr" items={['Wszystkie', 'DENY', 'ALLOW']} value={filter} set={i => {
            F(i);
            set(0)
        }}/>
        <Ledger caption="Zdarzenia · czas lokalny" headers={['Czas', 'Źródło', 'Cel', 'Usługa', 'Decyzja', 'Nr']}
                marked={[selection]}
                rows={shown.map((e, i) => [<button key={e[0]} type="button" aria-pressed={i === selection}
                                                   onClick={() => set(i)}>{e[0]}</button>, ...e.slice(1, 6)])}/>
        <Route nodes={[ip, svc, 'Reguła ' + rule, dst]} active={2}/>
        <Finding title={time + ' · ' + verdict}>{note}</Finding>
    </Panel>
}

// Każdy wariant zawiera wyłącznie odstępstwa od wymagań danej próby.
const probes = [
    {label: 'Portal', who: 'Pracownik', want: true, before: false},
    {label: 'DNS · UDP/53', who: 'Pracownik', want: true, noDns: false},
    {label: 'Portal', who: 'Gość', want: false},
    {label: 'DNS · UDP/53', who: 'Gość', want: false},
    {label: 'SSH', who: 'Pracownik', want: false},
    {label: 'Sąsiedni serwer', who: 'Pracownik', want: false},
    {label: 'SSH', who: 'Administrator', want: true}
]
const versions = [
    p => p.before ?? p.want,
    p => p.want,
    () => true,
    p => p.noDns ?? p.want
]
const names = ['Przed', 'Wąski wyjątek', 'Szeroka zgoda', 'Bez DNS']
const decision = v => v ? 'ALLOW' : 'DENY'

function Diff({initial = 1}) {
    const [v, set] = useState(initial)
    const misses = probes.flatMap((p, i) => p.want === versions[v](p) ? [] : [i])
    return <Panel title="Porównaj decyzje przed zmianą i po niej"
                  lead="Wersja początkowa blokuje portal pracownika. Wybierz poprawkę i odróżnij zmianę decyzji od niezgodności z wymaganiem.">
        <Select label="Konfiguracja" items={names} value={v} set={set}/>
        <Ledger caption="Wyróżniono niezgodności z wymaganiem"
                headers={['Usługa', 'Źródło', 'Wymaganie', 'Przed', 'Wybrana wersja']} marked={misses}
                rows={probes.map(p => [p.label, p.who, decision(p.want), decision(versions[0](p)), decision(versions[v](p))])}/>
        <Finding ok={!misses.length}
                 title={'Niezgodności · ' + misses.length}>{['Portal nadal jest blokowany.', 'W tej próbce zmieniła się tylko decyzja dla wymaganego portalu.', 'Portal działa, ale zapora przepuszcza również wszystkie zabronione połączenia z próbki.', 'Dostęp do WWW wrócił kosztem DNS. Klient może nie uzyskać adresu serwera.'][v]}</Finding>
    </Panel>
}

function Trace({initial}) {
    const [i, set] = useState(initial)
    return <Panel title="Odtworzenie decyzji dla HTTPS"
                  lead="Osobny przykład obejmuje wyłącznie dwie reguły. Obie pasują do pakietu z 10.66.10.25 do 10.66.50.10 na TCP/443.">
        <Select label="Na górze" items={['DENY dla /16', 'ALLOW dla /24']} value={i} set={set}/>
        <Ledger caption="Lista reguł od góry" headers={['Pozycja', 'Źródło', 'Usługa', 'Decyzja', 'Stan']}
                rows={[i, 1 - i].map((id, j) => [j + 1, id ? '10.66.10.0/24' : '10.66.0.0/16', id ? 'TCP/443' : 'Cały TCP', decision(id), j ? 'Pominięta' : 'Wybrana'])}
                marked={[0]}/>
        <Finding title={decision(i) + ' · pierwszy wpis'}
                 ok={!!i}>{i ? 'Wyjątek jest osiągalny. Pozostałe porty TCP wciąż obejmuje blokada.' : 'Adres pracownika należy też do /16. Zapora zatrzymuje się przed wyjątkiem.'}</Finding>
    </Panel>
}

const topics = [
    [['Zdarzenie', 'Czas', 'Ustal strefę czasową i źródło zapisu, zanim zestawisz go z innym dziennikiem.'], ['Przepływ', 'Kierunek', 'Adresy i usługa identyfikują obserwowaną próbę. Odpowiedź może mieć osobny wpis.'], ['Decyzja', 'Numer wpisu', 'Odszukaj regułę w wersji polityki obowiązującej w chwili zdarzenia.']],
    [['Objaw', 'Perspektywa klienta', 'Komunikat o błędzie strony nie identyfikuje jeszcze uszkodzonej warstwy.'], ['Przyczyna', 'Dowód', 'Zestaw próbę z dziennikiem i oczekiwaną decyzją dla tej samej usługi.'], ['Poprawka', 'Minimalny zakres', 'Zmień jeden warunek i sprawdź wpływ na sąsiednie usługi.']],
    [['Wymaganie', 'Punkt odniesienia', 'Ustal, które połączenia mają działać, a które muszą zostać zablokowane.'], ['Różnica', 'Przed i po', 'Zmiana z DENY na ALLOW może oznaczać naprawę albo zbędny dostęp.'], ['Decyzja', 'Wdrożenie', 'Porównaj wynik z wymaganiem i zachowaj drogę powrotu do wcześniejszej wersji.']]
]
export default function Diagnosis({lesson}) {
    const i = Number(lesson.id.slice(-1)) - 1
    const panels = [
        [<Journal key="j"/>, <Sequence key="o" title="Która reguła zostawiła ślad o 09:12:07?" steps={[
            ['Wpis 1', 'Odmowa dla gości', 'Pakiet pochodzi z 10.66.10.25. Pierwsza reguła dla gości z 10.66.30.0/24 go pomija.'],
            ['Wpis 2', 'Ogólna blokada TCP do portalu', 'Sieć 10.66.0.0/16 obejmuje pracownika. W logu pojawia się numer 2 i decyzja DENY.'],
            ['Wpis 3', 'Wyjątek nie został użyty', 'Zgoda na HTTPS jest niżej. Wpis 3 nie generuje drugiego zdarzenia dla tego samego pakietu.']
        ]}/>, <Inspect key="s" title="Czego dowodzi pojedynczy wpis?" label="Zapis" options={[
            ['ALLOW', 'Tylko decyzja filtra', 'Brakuje informacji o odpowiedzi usługi. Sprawdź dziennik serwera i kierunek powrotny.'],
            ['DENY', 'Zatrzymanie danego pakietu', 'Porównaj z wymaganiem. Odmowa dla gościa może oznaczać poprawne działanie.'],
            ['Brak wpisu', 'Brak obserwacji', 'Zweryfikuj czas, trasę i zakres rejestrowania. Brak logu nie potwierdza braku ruchu.']
        ]}/>],
        [<Inspect key="i" title="Ta sama niedostępna strona, trzy przyczyny" label="Objaw" options={[
            ['Brak adresu', 'Zacznij od DNS', 'Klient nie uzyskał adresu. Brak próby TCP do portalu jest w tej sytuacji spodziewany.', ['Nazwa', 'Brak odpowiedzi DNS', 'Brak połączenia']],
            ['DENY dla 443', 'Sprawdź kolejność', 'Host ma właściwy adres, ale pierwszy wpis blokuje HTTPS.', ['DNS działa', 'DENY', 'Brak żądania WWW']],
            ['HTTP 503', 'Sprawdź aplikację', 'Klient otrzymał odpowiedź HTTP. Sprawdź dostępność zaplecza i dziennik pośrednika.', ['TLS działa', 'Proxy', 'HTTP 503']]
        ]}/>, <Trace key="t" initial={0}/>, <Sequence key="s" title="Notatka ze zmiany" steps={[
            ['Powód', '09:12 · portal niedostępny', 'Odnotowano DENY dla pracownika korzystającego z HTTPS.'],
            ['Zakres', '09:21 · wąski wyjątek', 'Zespół sieci przesuwa zgodę na TCP/443 przed blokadę. Zachowuje poprzednią konfigurację.'],
            ['Potwierdzenie', '09:27 · kontrola skutków', 'Właściciel usługi potwierdza działanie portalu. Dostęp gości i SSH pozostaje zablokowany.']
        ]}/>],
        [<Inspect key="a" title="Które przypadki muszą pozostać w zestawie?" label="Rodzaj" options={[
            ['Pozytywny', 'Pracownik → DNS · UDP/53', 'Zmiana reguł WWW nie może wyłączyć wymaganej usługi nazw.'],
            ['Negatywny', 'Gość → portal wewnętrzny', 'Brak dostępu jest częścią wymagań i powinien zostać zachowany.'],
            ['Graniczny', 'Pracownik → sąsiedni host', 'Adres obok właściwego serwera wykrywa zbyt szeroki prefiks celu.']
        ]}/>, <Diff key="d" initial={3}/>, <Sequence key="b" title="Przegląd zmiany złożonej" steps={[
            ['Wersja A', 'Utrwal wyniki początkowe', 'Zapisz listę reguł, politykę domyślną i ten sam zestaw prób dla obu wersji.'],
            ['Wersja B', 'Oceń każdą różnicę', 'Zanotuj zamierzone odblokowanie portalu i osobno niezamierzoną utratę DNS.'],
            ['Decyzja', 'Wstrzymaj wersję z regresją', 'Przywróć poprzednią wersję, jeśli zmiana już działa. Po korekcie ponów cały zestaw.']
        ]}/>]
    ]
    return <Chapter lesson={lesson} topics={topics[i]} panels={panels[i]}/>
}
