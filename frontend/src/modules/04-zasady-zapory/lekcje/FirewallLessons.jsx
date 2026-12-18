import {useState} from 'react'
import {History, FileSearch, ScanLine} from 'lucide-react'
import {Choices, Lesson, Decision} from './FirewallParts.jsx'

import './PolicyComparison.css'

const roles = [
    [FileSearch, 'Filtr bezstanowy', 'Każdy pakiet musi sam spełnić warunki polityki. Odpowiedź wraca do innego portu niż żądanie.', 'Pojedynczy pakiet'],
    [History, 'Filtr stanowy', 'Zapora kojarzy obie strony komunikacji. Może rozpoznać odpowiedź należącą do dozwolonego połączenia.', 'Historia przepływu'],
    [ScanLine, 'Kontrola aplikacji', 'Znajomość stanu TCP nie pozwala sama w sobie stwierdzić, co znajduje się w przesyłanej wiadomości.', 'Osobna funkcja']
]
const client = '10.31.10.25'
const server = '10.31.50.10'
const stages = ['Żądanie', 'Odpowiedź', 'Po wygaśnięciu', 'Inny port klienta']
const evidence = [
    ['Port 443', 'Nagłówek TCP wskazuje port docelowy 443.', 'To typowy port HTTPS. Sam numer portu nie potwierdza użycia TLS ani poprawności certyfikatu.'],
    ['Stan TCP', 'Zapora powiązała pakiet z aktywnym przepływem.', 'Zgodność z wpisem stanu nie potwierdza, że użytkownik ma dostęp do dokumentu.'],
    ['Wynik aplikacji', 'Serwer WWW po zestawieniu połączenia zwrócił HTTP 403.', 'Żądanie dotarło do aplikacji, która odmówiła dostępu. Sprawdź uprawnienia użytkownika w portalu.']
]
const faults = [
    ['Brak odpowiedzi', 'Pakiet do TCP/443 przeszedł. Filtr bezstanowy odrzucił pakiet do TCP/53000.', 'Sprawdź regułę dla kierunku od serwera do klienta. Reguła dla portu docelowego 443 nie obejmuje tej odpowiedzi.'],
    ['Wygasły wpis', 'Odpowiedź dotarła po usunięciu wpisu sesji. Obowiązuje domyślne DENY.', 'Porównaj czas odpowiedzi z czasem życia wpisu i sprawdź, czy obie strony przepływu przechodzą przez ten sam punkt kontroli.'],
    ['Inny przepływ', 'W tabeli widnieje port klienta 53000. Pakiet wraca na 53001.', 'To inna para punktów końcowych. Poszukaj osobnego żądania z portu 53001, zanim powiążesz ten pakiet z sesją.']
]

export default function Tracking({lesson}) {
    const [back, setBack] = useState(0)
    const [stage, setStage] = useState(1)
    const [layer, setLayer] = useState(0)
    const [fault, setFault] = useState(0)
    const endpoint = client + (stage === 3 ? ':53001' : ':53000')
    const web = server + ':443'
    const status = ['Nowy wpis', 'Zgodny wpis', 'Wpis wygasł', 'Inny port'][stage]
    const stateful = stage < 2
    const independent = stage === 0 || Boolean(back) && stage !== 3
    return <Lesson lesson={lesson} roles={roles}>
        {null /* Pierwszy blok zawiera tylko teorię. */}
        <section className="fi-box">
            <h3>Jeden pakiet, dwa sposoby oceny</h3>
            <p>Oba filtry pozwalają rozpocząć połączenie HTTPS i domyślnie blokują pozostały ruch.
                Wybierz odpowiedź serwera i dodaj regułę powrotną. Następnie sprawdź, co zmieni wygaśnięcie sesji.</p>
            <Choices title="Pakiet" items={stages} value={stage} onChange={setStage}/>
            <div className="fw-packet">
                <strong>TCP</strong>
                <code>{stage ? web : endpoint} → {stage ? endpoint : web}</code>
            </div>
            <div className="fw-pair" aria-live="polite">
                <section className="fw-verdict" data-allow={stateful}>
                    <h4><History size={20}/>Filtr stanowy <Decision allow={stateful}/></h4>
                    <p>{[
                        'Reguła HTTPS pozwala rozpocząć połączenie. Zapora zapisuje oba końce przepływu TCP.',
                        'Adresy i porty odpowiadają aktywnej sesji w kierunku powrotnym. Zapora rozpoznaje odpowiedź.',
                        'Po wygaśnięciu wpisu zapora nie rozpoznaje odpowiedzi. Pakiet nie pasuje też do reguły inicjującej.',
                        'Sesja dotyczy portu 53000. Pakiet do portu 53001 nie należy do tego połączenia.'
                    ][stage]}</p>
                    <div className="fw-session">
                        <strong>Tabela stanów TCP</strong><b>{status}</b>
                        {stage === 2 ? <span>Brak aktywnych połączeń</span> : <>
                            <span>Klient</span><code>{client}:53000</code>
                            <span>Serwer</span><code>{web}</code>
                        </>}
                    </div>
                </section>
                <section className="fw-verdict" data-allow={independent}>
                    <h4><FileSearch size={20}/>Filtr bezstanowy <Decision allow={independent}/></h4>
                    <p>{stage === 0 ? 'Pakiet jest skierowany do portu TCP/443 serwera. Pasuje reguła dla HTTPS.' :
                        stage === 3 ? 'Brakuje zezwolenia na port 53001. Reguła dla portu 53000 nie obejmuje tego pakietu.' :
                        independent ? 'Pakiet pasuje do reguły powrotnej na TCP/53000. Filtr nie sprawdza, czy sesja nadal istnieje.' :
                        'Odpowiedź wraca na port 53000 klienta. Bez reguły powrotnej obowiązuje domyślne DENY.'}</p>
                    <Choices title="Reguła powrotna" items={['Brak', 'Do klienta na TCP/53000']}
                             value={back} onChange={setBack}/>
                </section>
            </div>
        </section>
        <section className="fi-box">
            <h3>Co można wywnioskować z obserwacji?</h3>
            <Choices title="Źródło informacji" items={evidence.map(e => e[0])} value={layer} onChange={setLayer}/>
            <div aria-live="polite"><strong>{evidence[layer][1]}</strong><p>{evidence[layer][2]}</p></div>
        </section>
        <section className="fi-box">
            <h3>Diagnoza na podstawie dziennika</h3>
            <Choices title="Przypadek" items={faults.map(f => f[0])} value={fault} onChange={setFault}/>
            <div aria-live="polite"><code>{faults[fault][1]}</code><p>{faults[fault][2]}</p></div>
        </section>
    </Lesson>
}
