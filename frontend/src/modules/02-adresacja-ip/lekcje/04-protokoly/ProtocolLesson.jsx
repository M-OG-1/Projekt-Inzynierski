import {Introduction, Reading, Guide, WrapUp} from '../../../wspolne/teoria/LessonGuide.jsx'
import {ipTheory} from '../../teoria.js'
import {useState} from 'react'
import {Activity, Cable, Network, Radio} from 'lucide-react'
import Sequence from '../../wspolne/Sequence.jsx'
import {flows} from './flows.js'
import './ProtocolLesson.css'

const lesson = ipTheory['adresacja-protokoly']

const transports = [
    {
        name: 'TCP', fullName: 'Transmission Control Protocol', kind: 'Połączeniowy', Icon: Network,
        facts: ['Ustanawia połączenie przed przesłaniem danych.', 'Potwierdzenia ACK i retransmisje pomagają dostarczyć dane w kolejności.', 'Okno odbiorcy ogranicza ilość danych wysyłanych bez potwierdzenia.', 'Nagłówek ma co najmniej 20 bajtów.'],
        examples: 'HTTPS przez HTTP/1.1 lub HTTP/2 · SSH · SMTP'
    },
    {
        name: 'UDP', fullName: 'User Datagram Protocol', kind: 'Bezpołączeniowy', Icon: Radio,
        facts: ['Wysyła datagramy bez fazy ustanawiania połączenia.', 'Sam protokół nie gwarantuje dostarczenia ani kolejności.', 'Aplikacja może samodzielnie dodać potwierdzenia i retransmisje.', 'Nagłówek ma 8 bajtów.'],
        examples: 'DNS · DHCP · VoIP'
    },
]

const ports = [
    ['20/21 TCP', 'FTP'], ['22 TCP', 'SSH'], ['23 TCP', 'Telnet'], ['25 TCP', 'SMTP między serwerami'],
    ['53 UDP/TCP', 'DNS'], ['67/68 UDP', 'DHCPv4'], ['80 TCP', 'HTTP'], ['110 TCP', 'POP3'],
    ['143 TCP', 'IMAP'], ['443 TCP/UDP', 'HTTPS'],
]

const icons = {TCP: Network, UDP: Radio, ARP: Cable, ICMP: Activity}

const insights = {
    TCP: [
        'Każda strona potwierdza numer początkowy drugiej strony. SYN zajmuje jedną pozycję w numeracji, stąd wzrost numeru potwierdzenia o jeden.',
        'Odbiorca wskazuje następny oczekiwany bajt. Nadawca ponawia brakujący fragment, więc aplikacja może otrzymać uporządkowany strumień.',
        'Każdy kierunek transmisji zamyka się oddzielnie. Po wysłaniu FIN host nadal może odbierać dane od drugiej strony.'
    ],
    UDP: [
        'Brakujący datagram pozostawia lukę. Ewentualne ponowienie zależy od aplikacji.',
        'Aplikacja może użyć własnych numerów komunikatów. Sam UDP nie ustawia datagramów z powrotem w kolejności wysłania.',
        'Klient DNS rozpoznaje odpowiedź między innymi po identyfikatorze zapytania. Po upływie limitu czasu może sam ponowić próbę.'
    ],
    ARP: [
        'Lokalny adres IP należy do sąsiada. Odpowiedź dostarcza jego MAC, który trafi do ramki.',
        'Pakiet jest skierowany do odległego hosta. Na pierwszym łączu odbiorcą ramki jest brama.',
        'Ważny wpis pozwala wysłać ramkę bez kolejnego rozgłoszenia ARP.'
    ],
    ICMP: [
        'Odpowiedź potwierdza wymianę Echo w chwili pomiaru. Nie mówi, czy aplikacja przyjmuje połączenia.',
        'Router zmniejsza TTL i odrzuca pakiet, gdy wartość spada do zera. Komunikat Time Exceeded może wskazać miejsce zatrzymania.',
        'Upłynął czas oczekiwania. Bez dodatkowych obserwacji nie odróżnisz utraty pakietu od filtrowania lub awarii hosta.'
    ]
}

function ProtocolExamples() {
    const [protocol, setProtocol] = useState('TCP')
    const [variant, setVariant] = useState(0)
    const flow = flows[protocol]
    const [, peer, steps] = flow.cases[variant]
    return (
        <section className="pl-lab">
            <h3>Przebieg komunikacji krok po kroku</h3>
            <div className="pl-picker" role="group" aria-label="Wybierz protokół">
                {Object.entries(icons).map(([id, Icon], i) => <button key={id} type="button"
                                                                      aria-pressed={protocol === id} onClick={() => {
                    setProtocol(id);
                    setVariant(0)
                }}>
                    <strong><Icon size={20}/>{id}</strong>
                    <span>{['Strumień bajtów', 'Datagramy', 'IPv4 → MAC', 'Diagnostyka'][i]}</span>
                </button>)}
            </div>
            <div className="protocol-panel protocol-simulator">
                <div className="pl-head">
                    <div className="pl-row"><h4>{flow.title}</h4><small>{flow.facts}</small></div>
                    <p>{flow.intro}</p>
                    <div className="protocol-controls" role="group" aria-label="Przykład komunikacji">
                        {flow.cases.map(([label], i) => <button type="button" key={label} aria-pressed={variant === i}
                                                                onClick={() => setVariant(i)}>{label}</button>)}
                    </div>
                </div>
                <Sequence key={protocol + variant} peer={peer} steps={steps}/>
                <Guide>{insights[protocol][variant]}</Guide>
                <div className="pl-foot"><strong>Co zawiera nagłówek?</strong> {flow.fields}</div>
            </div>
        </section>
    )
}

export default function ProtocolLesson() {
    return (
        <div className="protocol-lesson">
            <Introduction lesson={lesson}/>
            <section>
                <h3>Protokoły warstwy transportowej</h3>
                <div className="protocol-cards">
                    {transports.map(({name, fullName, kind, facts, examples, Icon}) => (
                        <article key={name} className="protocol-panel protocol-card" data-transport={name}>
                            <h4><Icon size={21} aria-hidden="true"/> <span>{name} <small>{kind}</small></span></h4>
                            <p>{fullName}</p>
                            <ul>{facts.map(fact => <li key={fact}>{fact}</li>)}</ul>
                            <p className="protocol-examples">{examples}</p>
                        </article>
                    ))}
                </div>
                <p className="protocol-theory">TCP i UDP używają portów, aby dostarczyć dane do odpowiedniej aplikacji.
                    ARP pomaga znaleźć adres MAC w lokalnej sieci IPv4, a ICMP przenosi komunikaty diagnostyczne IP.
                    Komunikaty ARP i ICMP nie mają numerów portów.</p>
            </section>

            <Reading lesson={lesson} parts={[1, 2]}/>
            <Reading lesson={lesson} parts={[0]}/>
            <ProtocolExamples/>
            <Reading lesson={lesson} context/>

            <section>
                <h3>Najważniejsze porty</h3>
                <p>HTTPS zwykle używa TCP 443, a HTTP/3 przenosi HTTPS przez QUIC na UDP 443.</p>
                <dl className="protocol-ports">
                    {ports.map(([port, service]) => <div key={port}>
                        <dt><code>{port}</code></dt>
                        <dd>{service}</dd>
                    </div>)}
                </dl>
            </section>
            <Reading lesson={lesson} parts={[3]}/>
            <WrapUp lesson={lesson}/>
        </div>
    )
}
