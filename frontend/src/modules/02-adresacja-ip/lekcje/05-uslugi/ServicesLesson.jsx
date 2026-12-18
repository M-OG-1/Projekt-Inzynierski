import {Introduction, Reading, Guide, WrapUp} from '../../../wspolne/teoria/LessonGuide.jsx'
import {ipTheory} from '../../teoria.js'
import {useState} from 'react'
import {ArrowRight, Globe, Monitor, Router, Server} from 'lucide-react'
import Sequence from '../../wspolne/Sequence.jsx'
import './ServicesLesson.css'

const lesson = ipTheory['adresacja-lab']

const dora = [
    {
        name: 'Discover · wyszukanie serwera', direction: 'send',
        packet: '0.0.0.0:68 → 255.255.255.255:67',
        note: 'Klient nie ma jeszcze adresu IPv4. Wysyła rozgłoszenie DHCPDISCOVER, żeby znaleźć serwery DHCP w swoim segmencie sieci.',
    },
    {
        name: 'Offer · propozycja konfiguracji', direction: 'back',
        packet: 'UDP 67 → 68 · 192.168.10.15/24',
        note: 'Serwer proponuje wolny adres, maskę 255.255.255.0 i bramę 192.168.10.1. Klient może otrzymać oferty od kilku serwerów.',
    },
    {
        name: 'Request · wybór oferty', direction: 'send',
        packet: 'UDP 68 → 67 · Broadcast · 192.168.10.15',
        note: 'Klient rozgłasza DHCPREQUEST. Wskazuje wybrany serwer i adres, o który prosi. Pozostałe serwery mogą zwolnić swoje rezerwacje.',
    },
    {
        name: 'ACK · potwierdzenie dzierżawy', direction: 'back',
        packet: 'UDP 67 → 68 · 192.168.10.15/24 · 8 h',
        note: 'Serwer potwierdza dzierżawę na 8 godzin. Klient może używać przydzielonych parametrów i przed wygaśnięciem dzierżawy poprosi o jej odnowienie.',
    },
]

const path = [
    [Monitor, 'Komputer', 'www.firma.example', 'Przeglądarka potrzebuje adresu IP. Jeśli system nie ma go w pamięci podręcznej, wysyła zapytanie o rekord A do skonfigurowanego resolvera.'],
    [Server, 'Resolver', 'Lokalny DNS', 'Resolver szuka ważnej odpowiedzi w pamięci podręcznej. W tym przykładzie jej nie ma, więc sam odpytuje kolejne serwery.'],
    [Globe, 'Serwer główny', 'Root (.)', 'Serwer główny wskazuje resolverowi serwery odpowiedzialne za domenę najwyższego poziomu .example.'],
    [Globe, 'Serwer TLD', '.example', 'Serwer strefy .example zwraca delegację, czyli informację o serwerach nazw obsługujących strefę firma.example.'],
    [Server, 'Autorytatywny', 'firma.example', 'Serwer autorytatywny zwraca rekord A dla www.firma.example. Resolver przekazuje komputerowi adres 192.0.2.80 i przechowuje wynik przez czas określony w TTL.'],
]

const records = [
    ['A', 'Adres IPv4', 'www → 192.0.2.80'],
    ['AAAA', 'Adres IPv6', 'www → 2001:db8::80'],
    ['CNAME', 'Alias innej nazwy', 'portal → www.firma.example.'],
    ['MX', 'Serwer poczty i priorytet', '10 mail.firma.example.'],
]

function DnsPath() {
    const [stage, setStage] = useState(0)
    return <section>
        <h3>DNS — od nazwy do adresu IP</h3>
        <p>Wybierz etap, aby zobaczyć, skąd resolver uzyskuje odpowiedź. Schemat pokazuje kolejność zapytań przy pustej
            pamięci podręcznej.</p>
        <div className="protocol-panel svc-panel">
            <div className="svc-path" role="group" aria-label="Etapy wyszukiwania DNS">
                {path.map(([Icon, name, value], i) => <button key={name} type="button"
                                                              aria-pressed={i === stage} onClick={() => setStage(i)}>
                    <Icon aria-hidden="true" size={22}/>
                    <strong>{i + 1}. {name}</strong><small>{value}</small>
                </button>)}
            </div>
            <div className="protocol-detail" aria-live="polite">
                <h4>{path[stage][1]} · {path[stage][2]}</h4>
                <p>{path[stage][3]}</p>
            </div>
        </div>
        <Guide>{stage === 0 ? 'Na tym etapie komputer zna nazwę i adres swojego resolvera.'
            : stage === 1 ? 'Gdyby wpis w pamięci był nadal ważny, resolver mógłby odpowiedzieć już teraz.'
                : stage < 4 ? 'Otrzymana delegacja wskazuje, kogo zapytać dalej. To jeszcze nie jest adres strony.'
                    : 'Dopiero teraz resolver zna adres serwera. Otwarcie strony wymaga jeszcze komunikacji z samą usługą.'}</Guide>
        <dl className="protocol-ports svc-records">
            {records.map(([type, label, value]) => <div key={type}>
                <dt>{type}</dt>
                <dd>{label}</dd>
                <dd><code>{value}</code></dd>
            </div>)}
        </dl>
    </section>
}

function Translation() {
    const [reply, setReply] = useState(false)
    const local = '192.168.10.15:51234'
    const external = '203.0.113.5:40001'
    const route = [
        [Monitor, 'Komputer', local],
        [Router, 'Router · PAT', external],
        [Server, 'Serwer HTTPS', '192.0.2.80:443'],
    ]
    return <section>
        <h3>NAT i PAT — jak router przekazuje odpowiedź do komputera?</h3>
        <p>NAT zmienia adres IP w pakiecie. PAT wykorzystuje też numery portów, dzięki czemu wiele urządzeń może
            korzystać z jednego adresu publicznego. Prześledź jedno połączenie komputera z serwerem HTTPS.</p>
        <div className="protocol-panel svc-panel">
            <div className="svc-options">
                <div role="group" aria-label="Kierunek transmisji">
                    {['Żądanie', 'Odpowiedź'].map((name, i) => <button key={name} type="button"
                                                                       aria-pressed={reply === Boolean(i)}
                                                                       onClick={() => setReply(Boolean(i))}>{name}</button>)}
                </div>
            </div>
            <div className="svc-route" aria-live="polite">
                {(reply ? [...route].reverse() : route).map(([Icon, label, value], i) =>
                    <div key={label}>
                        {i > 0 && <ArrowRight className="svc-arrow" size={20} aria-hidden="true"/>}
                        <Icon size={24} aria-hidden="true"/><strong>{label}</strong><code>{value}</code>
                    </div>)}
            </div>
            <div className="protocol-detail" aria-live="polite">
                <h4>{reply ? 'Zmiana adresu i portu docelowego' : 'Zmiana adresu i portu źródłowego'}</h4>
                <p>{reply
                    ? 'Router odczytuje zapisane powiązanie i zmienia adres oraz port docelowy odpowiedzi.'
                    : 'Router zapisuje powiązanie i zmienia adres oraz port źródłowy żądania.'}</p>
                <code>{reply ? external : local} → {reply ? local : external}</code>
                <p>{reply
                    ? 'Odpowiedź trafia na port 51234 komputera, który nawiązał połączenie.'
                    : 'Serwer widzi adres routera i port 40001. Port docelowy HTTPS pozostaje równy 443.'}</p>
            </div>
        </div>
    </section>
}

export default function ServicesLesson() {
    return <div className="protocol-lesson pl-lab svc-lesson">
        <Introduction lesson={lesson}/>
        <section>
            <h3>DHCP — automatyczna konfiguracja hosta</h3>
            <p>Proces DORA opisuje pierwsze uzyskanie dzierżawy IPv4. Klient korzysta z portu UDP 68, a serwer z UDP
                67.</p>
            <div className="protocol-panel protocol-simulator">
                <Sequence client="Klient DHCP" peer="Serwer DHCP" network="192.168.10.0/24" steps={dora}/>
                <div className="pl-foot"><strong>Po potwierdzeniu dzierżawy</strong> · IPv4 192.168.10.15/24 · Brama
                    192.168.10.1 · DNS 192.168.10.2
                </div>
            </div>
        </section>
        <Reading lesson={lesson} parts={[0, 1]}/>
        <DnsPath/>
        <Reading lesson={lesson} parts={[2, 3]}/>
        <Translation/>
        <Reading lesson={lesson} context/>
        <WrapUp lesson={lesson}/>
    </div>
}
