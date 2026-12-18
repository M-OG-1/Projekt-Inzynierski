import {useState} from 'react'
import {Chapter, Panel, Select, Route, Finding, Inspect, Sequence, Ledger} from '../../wspolne/teoria/Learning.jsx'

const groups = ['Pracownik', 'Administrator', 'Gość']
const resources = ['Portal', 'DNS', 'Zarządzanie', 'Publiczny WWW']
const endpoints = ['50.10', '50.53', '50.20', '60.10']
const protocols = ['TCP/443', 'UDP/53', 'TCP/22']
const required = [[0, 0, 0], [0, 1, 1], [1, 2, 2], [2, 3, 0]]
const permits = (g, r, p) => required.some(([a, b, c]) => a === g && b === r && c === p)

function MapView({start}) {
    const [g, G] = useState(start), [r, R] = useState(start === 2 ? 3 : 0), [p, P] = useState(0)
    const ok = permits(g, r, p)
    const expected = required.find(([a, b]) => a === g && b === r)
    return <Panel title="Droga między strefami"
                  lead="W tej firmie poza czterema wymaganymi przepływami obowiązuje DENY. Kierunek dotyczy inicjowania połączenia.">
        <Select label="Nadawca" items={groups} value={g} set={G}/>
        <Select label="Zasób" items={resources} value={r} set={R}/>
        <Select label="Usługa" items={protocols} value={p} set={P}/>
        <Route
            nodes={[groups[g] + ' · 10.55.' + (g + 1) + '0.25', protocols[p], ok ? 'ALLOW' : 'DENY', (r === 3 ? 'DMZ' : 'Serwery') + ' · 10.55.' + endpoints[r]]}
            active={2}/>
        <Finding ok={ok}
                 title={ok ? 'Dopuszczono wymagany przepływ' : 'Zablokowano na granicy stref'}>{!expected ? 'Brak uzasadnionego dostępu tej grupy do zasobu.' : ok ? 'Zgadzają się strefa, adres docelowy i usługa.' : 'Dla tej pary przewidziano tylko ' + protocols[expected[2]] + '.'}</Finding>
    </Panel>
}

function Matrix() {
    const [cell, choose] = useState([2, 3])
    const [g, r] = cell
    const row = required.find(([a, b]) => a === g && b === r)
    return <Panel title="Macierz dostępu firmy"
                  lead="Wybierz komórkę tabeli. Zobaczysz, która reguła odpowiada relacji między grupą i zasobem.">
        <Ledger caption="Usługi dozwolone z poszczególnych stref" headers={['Strefa', ...resources]}
                rows={groups.map((name, i) => [name, ...resources.map((res, j) => {
                    const access = required.find(([a, b]) => a === i && b === j)
                    const label = access ? protocols[access[2]] : 'DENY'
                    return <button type="button" aria-label={name + ' → ' + res + ' · ' + label}
                                   aria-pressed={i === g && j === r} key={res}
                                   onClick={() => choose([i, j])}>{label}</button>
                })])}/>
        <Finding ok={!!row}
                 title={groups[g] + ' → ' + resources[r]}>{row ? 'ALLOW · 10.55.' + (g + 1) + '0.0/24 → 10.55.' + endpoints[r] + '/32 · ' + protocols[row[2]] : 'Brak wyjątku. Domyślna blokada obejmuje wszystkie usługi tej pary.'}</Finding>
    </Panel>
}

function Boundary() {
    const [wide, set] = useState(0)
    const [host, H] = useState(1)
    const ips = ['10.55.50.10', '10.55.50.11', '10.55.60.10']
    const ok = host === 0 || (wide === 1 && host === 1)
    return <Panel title="Co zmienia granica prefiksu?"
                  lead="Rozpatrz jeden wyjątek HTTPS z sieci pracowników. Sprawdź host docelowy, jego sąsiada i adres w innej podsieci.">
        <Select label="Cel reguły" items={['10.55.50.10/32', '10.55.50.0/24']} value={wide} set={set}/>
        <Select label="Adres" items={ips} value={host} set={H}/>
        <Finding title={ok ? 'ALLOW' : 'DENY'}
                 ok={ok === !host}>{host === 2 ? 'DMZ nie mieści się w żadnym z tych zakresów.' : !host ? 'Wymagany portal mieści się w obu zakresach.' : ok ? 'Sąsiedni serwer zyskał nieplanowany dostęp przez /24.' : 'Prefiks /32 obejmuje tylko portal.'}</Finding>
    </Panel>
}

function DMZ() {
    const [leg, L] = useState(0), [service, S] = useState(0)
    const allowed = (leg === 0 && service === 0) || (leg === 2 && service === 1)
    return <Panel title="Oddziel publikację od zarządzania"
                  lead="Wybierz drogę między strefami. Serwer publiczny nie dziedziczy praw gościa ani administratora.">
        <Select label="Kierunek" items={['Gość → DMZ', 'DMZ → LAN', 'Admin → zarządzanie']} value={leg} set={L}/>
        <Select label="Usługa" items={['HTTPS', 'SSH']} value={service} set={S}/>
        <Route
            nodes={[['Gość', 'Serwer DMZ', 'Administrator'][leg], protocols[service], ['10.55.60.10', '10.55.50.10', '10.55.50.20'][leg]]}
            active={1}/>
        <Finding ok={allowed}
                 title={allowed ? 'ALLOW' : 'DENY'}>{leg === 1 ? 'Połączenie z DMZ do wnętrza sieci wymaga własnego wyjątku. W tym planie go nie ma.' : leg === 0 ? 'Goście mają prawo wyłącznie do publicznego HTTPS.' : 'Dla tej relacji przewidziano tylko zarządzanie przez SSH.'}</Finding>
    </Panel>
}

function Review() {
    const [profile, set] = useState(0)
    const cases = [['Pracownik', '10.55.50.10', true], ['Gość', '10.55.50.10', false], ['Pracownik', '10.55.50.11', false]]
    const received = [true, profile === 1, profile === 2]
    return <Panel title="Kontrola granic reguły HTTPS">
        <Select label="Wersja" items={['Zgodna z macierzą', 'Źródło /0', 'Cel /24']} value={profile} set={set}/>
        <Ledger caption="Zmiana pojedynczego pola" headers={['Kto', 'Dokąd', 'Oczekiwano', 'Otrzymano']}
                marked={profile ? [profile] : []}
                rows={cases.map(([a, b, c], i) => [a, b, c ? 'ALLOW' : 'DENY', received[i] ? 'ALLOW' : 'DENY'])}/>
        <Finding ok={!profile}
                 title={['Trzy wyniki zgodne', 'Nowy nadawca', 'Nowy odbiorca'][profile]}>{['Dostęp do wybranego portalu działa wyłącznie dla pracownika w tej próbce.', 'Prefiks /0 obejmuje też sieć gości.', 'Cel /24 dopuszcza tego samego pracownika do sąsiedniego serwera.'][profile]}</Finding>
    </Panel>
}

const topics = [
    [['Użytkownicy', '10.55.10.0/24', 'Pracownicy korzystają z portalu i firmowego DNS. Odrębna strefa ułatwia określenie źródła ruchu.'], ['Administracja', '10.55.20.0/24', 'Ruch do zarządzania pochodzi z wydzielonej sieci. Adres IP sam nie potwierdza tożsamości.'], ['Zasoby', '10.55.50.0/24', 'Serwery mają różne funkcje. Uprawnienie do jednej aplikacji nie obejmuje automatycznie pozostałych.']],
    [['DMZ', 'Publikacja usług', 'Publiczny serwer WWW znajduje się w oddzielnej strefie, z kontrolowanym dostępem do zaplecza.'], ['Goście', '10.55.30.0/24', 'Użytkownicy zewnętrzni korzystają z opublikowanej usługi bez dostępu do wewnętrznego portalu.'], ['Zarządzanie', 'Osobny kanał', 'Dostęp serwisowy jest ograniczony do wskazanych źródeł i konkretnego celu.']],
    [['Wiersz', 'Nadawca', 'Wiersz opisuje potrzeby jednej grupy inicjującej ruch.'], ['Kolumna', 'Zasób', 'Kolumna pokazuje, kto może korzystać z danego serwera.'], ['Komórka', 'Usługa', 'Wpis określa dozwolony protokół i port. Pozostałe przypadki obejmuje polityka domyślna.']]
]
export default function Zones({lesson}) {
    const i = Number(lesson.id.slice(-1)) - 1
    const panels = [
        [<MapView key="m" start={0}/>, <Boundary key="b"/>,
            <Inspect key="i" title="Czy ruch dotrze do zapory?" label="Lokalizacja" options={[
                ['Wspólny VLAN', 'Ruch lokalny', 'Przy wspólnej podsieci i zwykłym przełączaniu ramki omijają bramę. Dodatkową kontrolę może zapewnić zapora hosta.', ['Laptop', 'Przełącznik', 'Drugi laptop']],
                ['Osobna strefa', 'Ruch routowany', 'W tej topologii rolę bramy pełni zapora. To tu może ocenić ruch między strefami.', ['Pracownik', 'Brama i filtr', 'Portal']]
            ]}/>],
        [<DMZ key="m"/>, <Inspect key="i" title="Kolejność w polityce gości" label="Pierwszy wpis" options={[
            ['Blokada /16', 'DENY także dla publicznej strony', '10.55.60.10 mieści się w 10.55.0.0/16. Szeroka blokada obejmuje również DMZ.', ['Gość', 'DENY /16', 'Wyjątek pominięty']],
            ['Wyjątek WWW', 'ALLOW tylko dla publicznej usługi', 'Najpierw dopuszczamy HTTPS do jednego hosta w DMZ. Pozostały ruch do /16 pozostaje zablokowany.', ['Gość', 'TCP/443', 'WWW w DMZ']]
        ]}/>, <Sequence key="s" title="Dwie granice dostępu administracyjnego" steps={[
            ['Strefa', 'Źródło · 10.55.20.0/24', 'Zwykły komputer pracownika nie należy do sieci administracyjnej.'],
            ['Usługa', 'Cel · 10.55.50.20/32, TCP/22', 'Zgoda dotyczy tylko serwera zarządzania. Dostęp do WWW jest osobną potrzebą.'],
            ['Tożsamość', 'Serwer nadal weryfikuje administratora', 'Dopuszczenie połączenia do SSH nie przyznaje uprawnień użytkownika na serwerze.']
        ]}/>],
        [<Matrix key="x"/>, <Inspect key="s" title="Jak czytać pustą komórkę?" label="Przypadek" options={[
            ['Brak wyjątku', 'Domyślne DENY', 'Gość nie otrzymuje dostępu do wewnętrznego DNS. Brak wpisu w macierzy oznacza brak potrzeby dostępu.'],
            ['Odwrotny kierunek', 'Nowe połączenie wymaga osobnego uzasadnienia', 'Zgoda dla klienta na HTTPS nie upoważnia portalu do inicjowania nowych połączeń z komputerem pracownika.'],
            ['Inny protokół', 'Porównaj także transport', 'W tej uproszczonej macierzy podano tylko UDP/53. Jeśli resolver potrzebuje TCP, dopisz osobne wymaganie.']
        ]}/>, <Review key="b"/>]
    ]
    return <Chapter lesson={lesson} topics={topics[i]} panels={panels[i]}/>
}
