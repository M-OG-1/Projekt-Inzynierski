import {useState} from 'react'
import {Chapter, Panel, Select, Finding, Inspect, Sequence, Ledger} from '../../wspolne/teoria/Learning.jsx'
import {incidentResponseTheory} from '../teoria.js'

const records = [
    ['08:01 UTC', 'Tożsamość', 'Kilka nieudanych logowań do panelu', 'Możliwa pomyłka użytkownika. Sam licznik błędów nie potwierdza przejęcia.'],
    ['08:04 UTC', 'Dostęp', 'Nowa sesja tego samego konta', 'Czas i identyfikator konta łączą zapisy. Sprawdź, czy właściciel rozpoznaje sesję.'],
    ['08:07 UTC', 'Aplikacja', 'Eksport raportu w nowej sesji', 'Eksport jest widoczny w dzienniku. Trzeba ustalić uprawnienia, zakres i cel operacji.'],
    ['08:12 UTC', 'Właściciel', 'Użytkownik nie rozpoznaje sesji ani eksportu', 'Potraktuj sprawę jako podejrzenie nieuprawnionego dostępu. Uruchom eskalację i zachowaj zapisy.']
]

function Timeline() {
    const [i, set] = useState(0)
    return <Panel title="Jak zmienia się ocena po kolejnych zdarzeniach?"
                  lead="Przesuń znacznik czasu. Widzisz tylko informacje dostępne do wskazanej chwili w fikcyjnym incydencie.">
        <label>Stan wiedzy · {records[i][0]}<input type="range" min="0" max="3" value={i} aria-valuetext={records[i][0]}
                                                   onChange={e => set(Number(e.target.value))}/></label>
        <Ledger caption="Chronologia · czas ujednolicony do UTC" headers={['Czas', 'Źródło', 'Obserwacja']}
                rows={records.slice(0, i + 1).map(r => r.slice(0, 3))} marked={[i]}/>
        <Finding title={'Dostępne obserwacje · ' + (i + 1)}>{records[i][3]}</Finding>
    </Panel>
}

function Triage() {
    const [asset, A] = useState(0), [spread, S] = useState(0), [ongoing, O] = useState(0)
    const priority = ongoing || asset && spread ? 'Pilna eskalacja' : asset || spread ? 'Podwyższony' : 'Standardowy'
    return <Panel title="Jak ustalić kolejność reakcji?"
                  lead="Przykładowa procedura firmy traktuje trwający eksport lub szeroki wpływ na krytyczną usługę jako przesłankę do pilnej eskalacji.">
        <Select label="Zasób" items={['Konto testowe', 'System finansowy']} value={asset} set={A}/>
        <Select label="Zasięg" items={['Jedno konto', 'Wiele kont']} value={spread} set={S}/>
        <Select label="Eksport" items={['Zakończony', 'Nadal trwa']} value={ongoing} set={O}/>
        <Finding
            title={priority}>{ongoing ? 'Ograniczenie trwającego transferu wymaga szybkiej koordynacji z właścicielem usługi.' : asset && spread ? 'Zdarzenie obejmuje wiele kont w systemie finansowym. Powiadom koordynatora i właściciela procesu.' : asset || spread ? 'Rozszerz analizę na zależności usługi i inne konta.' : 'Zachowaj ślady, zweryfikuj zdarzenie i ustal termin ponownej oceny.'}</Finding>
    </Panel>
}

function Recovery() {
    const [copy, C] = useState(1), [cause, A] = useState(0), [test, T] = useState(0)
    const reasons = [copy === 1 && 'Kopia z 09:00 powstała po pierwszej znanej anomalii. Wymaga odrębnej analizy.', !cause && 'Przyczyna incydentu pozostaje aktywna.', !test && 'Nie potwierdzono poprawności danych i funkcji usługi.'].filter(Boolean)
    return <Panel title="Czy można rozpocząć stopniowy powrót?"
                  lead="W tym osobnym przykładzie pierwszą anomalię wykryto o 08:00 UTC. Wszystkie godziny podano w UTC. Zespół potwierdził czystość kopii z 06:00. Sama godzina wykonania kopii nie wystarcza do takiej oceny.">
        <Select label="Kopia" items={['06:00 · zweryfikowana', '09:00 · niepewna']} value={copy} set={C}/>
        <Select label="Przyczyna" items={['Nadal obecna', 'Usunięta']} value={cause} set={A}/>
        <Select label="Próba odtworzenia" items={['Brak wyniku', 'Sprawdzona']} value={test} set={T}/>
        <Finding ok={!reasons.length}
                 title={reasons.length ? 'Wstrzymaj powrót' : 'Możliwy pilotaż po zgodzie właściciela'}>{reasons.join(' ') || 'Włącz ograniczoną grupę użytkowników, obserwuj działanie usługi i zachowaj możliwość wycofania zmiany.'}</Finding>
    </Panel>
}

function Report() {
    const [audience, set] = useState(0)
    const [status, S] = useState(0)
    const copy = [
        ['Konto i sesja', 'Dzienniki potwierdzają eksport o 08:07 UTC. Powiąż zdarzenie z sesją z 08:04 i zachowaj dowody.', 'Sesję zakończono, a dostęp ograniczono. Porównaj dzienniki aplikacji i tożsamości po zmianie.'],
        ['Wpływ na pracę', 'Trwa weryfikacja nietypowego eksportu. Ustal, które procesy zależą od konta i kto może je przejąć.', 'Konto czasowo zablokowano. Właściciel procesu potwierdził zastępstwo. Trwa ocena zakresu danych.'],
        ['Decyzje organizacyjne', 'Badamy podejrzenie nieuprawnionego dostępu. Zakres i skutki pozostają nieustalone. Potrzebny jest koordynator.', 'Dostęp ograniczono. Trwa ustalanie wpływu. Kolejna aktualizacja o 09:00 UTC.']
    ][audience]
    return <Panel title="Jeden incydent, trzy komunikaty"
                  lead="Zmień odbiorcę oraz etap reakcji. Porównaj zakres szczegółów przy tych samych ustaleniach.">
        <Select label="Odbiorca" items={['Zespół techniczny', 'Właściciel usługi', 'Kierownictwo']} value={audience}
                set={set}/>
        <Select label="Etap" items={['Weryfikacja', 'Dostęp ograniczony']} value={status} set={S}/>
        <Finding title={copy[0]}>{copy[1 + status]}</Finding>
    </Panel>
}

const views = {
    'incident-detection': () => [
        <Inspect key="a" title="Od obserwacji do decyzji" label="Sygnał" options={[
            ['Zdarzenie', 'Próba logowania zakończona błędem', 'Zapis wskazuje wynik operacji, bez przypisania intencji.'],
            ['Alert', 'Wzrost liczby błędów', 'Zadziałała reguła monitorowania. Sprawdź typowy poziom błędów i planowane zmiany.'],
            ['Incydent', 'Potwierdzono nieuprawnione użycie sesji', 'Zespół rejestruje incydent według procedury i przydziela odpowiedzialność.']
        ]}/>,
        <Inspect key="b" title="Co można ustalić ze źródła?" label="Dziennik" options={[
            ['Tożsamość', 'Wynik uwierzytelnienia', 'Udane logowanie nie wskazuje jeszcze, które dokumenty otwarto.'],
            ['Aplikacja', 'Operacja na zasobie', 'Powiąż identyfikator sesji z logowaniem. Pojedynczy wpis nie identyfikuje osoby przy klawiaturze.'],
            ['Sieć', 'Kierunek, czas i rozmiar', 'Wielkość transmisji nie potwierdza zawartości eksportu.']
        ]}/>, null, <Timeline key="d"/>
    ],
    'incident-containment': () => [
        <Triage key="t"/>,
        <Inspect key="c" title="Ograniczanie skutków i koszt dla firmy" label="Działanie" options={[
            ['Wycofanie sesji', 'Przerwanie aktywnego dostępu', 'Sprawdź, czy aplikacja uwzględniła unieważnienie sesji. Oceń możliwość ponownego logowania.'],
            ['Blokada konta', 'Wstrzymanie nowych logowań', 'Sprawdź oddzielnie istniejące sesje i zależności konta. Ustal zastępstwo dla procesu.'],
            ['Izolacja hosta', 'Ograniczenie komunikacji urządzenia', 'Koordynuj decyzję z zespołem reagowania. Zachowaj możliwość bezpiecznego zbadania urządzenia.']
        ]}/>,
        <Sequence key="e" title="Historia przekazania materiału" steps={[
            ['Pozyskanie', '08:14 UTC · analityk', 'Zapisz źródło, przedział czasowy, osobę i metodę pozyskania.'],
            ['Zabezpieczenie', '08:18 UTC · repozytorium dowodowe', 'Ogranicz dostęp do oryginału, odnotuj sumę kontrolną i pracuj na kopii.'],
            ['Przekazanie', '08:25 UTC · koordynator', 'Odnotuj odbiorcę, cel i czas przekazania. Sama suma kontrolna nie dokumentuje historii dostępu.']
        ]}/>, null
    ],
    'incident-recovery': () => [
        <Inspect key="a" title="Czy przyczyna została usunięta?" label="Działanie" options={[
            ['Restart', 'Objaw chwilowo zniknął', 'Restart nie wyjaśnia źródła zdarzenia. Przed powrotem potrzebne są potwierdzenie przyczyny i weryfikacja naprawy.'],
            ['Odbudowa', 'Środowisko ze sprawdzonego obrazu', 'Zastosuj poprawioną konfigurację i zweryfikuj zależności. Odtworzenie starej konfiguracji może odtworzyć usterkę.']
        ]}/>, <Recovery key="r"/>, null,
        <Sequence key="b" title="Powrót w etapach" steps={[
            ['Izolacja', 'Kontrola spójności', 'Porównaj liczbę i treść kluczowych rekordów z zatwierdzonym punktem odniesienia.'],
            ['Pilotaż', 'Ograniczona grupa', 'Potwierdź dostęp użytkowników, odmowy dla nieuprawnionych ról i działanie logowania zdarzeń.'],
            ['Obserwacja', 'Decyzja o zwiększeniu ruchu', 'Przy powrocie anomalii zatrzymaj rozszerzanie dostępu i ponownie oceń przyczynę.']
        ]}/>
    ],
    'incident-report': () => [
        <Inspect key="a" title="Fakt, hipoteza czy brak danych?" label="Zapis" options={[
            ['Fakt', 'Eksport zarejestrowano o 08:07 UTC', 'Wskaż dziennik i identyfikator zdarzenia w chronionej dokumentacji.'],
            ['Hipoteza', 'Sesji mogła użyć inna osoba', 'Zapisz przesłanki i sposób dalszej weryfikacji. Nie przypisuj odpowiedzialności bez potwierdzenia.'],
            ['Brak danych', 'Nie ustalono odbiorcy', 'Wyznacz osobę odpowiedzialną za ustalenie zakresu i termin aktualizacji.']
        ]}/>, <Report key="r"/>,
        <Inspect key="b" title="Jak rozliczyć działanie po incydencie?" label="Zalecenie" options={[
            ['Ogólne', '„Poprawić monitoring”', 'Brakuje właściciela, terminu i warunku zamknięcia.'],
            ['Mierzalne', 'Zespół monitoringu · 7 dni', 'Dodać alarm nietypowego eksportu. Zakończenie potwierdza kontrolowany test i udokumentowane odebranie alertu przez dyżurnego.']
        ]}/>, null
    ]
}
export default function Incidents({item}) {
    return <Chapter item={item} lesson={incidentResponseTheory[item.id]} panels={views[item.id]()}/>
}
