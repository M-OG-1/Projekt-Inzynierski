import {Introduction, Reading, Guide, WrapUp} from '../../../wspolne/teoria/LessonGuide.jsx'
import {networkTheory} from '../../teoria.js'
import {useState} from 'react'
import {Cable, Layers, Network, ShieldCheck, Wifi} from 'lucide-react'
import './EthernetLesson.css'

const standards = [
    {
        id: '802.3',
        title: 'Ethernet',
        icon: Cable,
        badge: 'Warstwy 1–2 · Przewodowa',
        description: 'Przesyłanie ramek po skrętce lub światłowodzie w sieci lokalnej.'
    },
    {
        id: '802.11',
        title: 'Wi-Fi',
        icon: Wifi,
        badge: 'Warstwy 1–2 · Bezprzewodowa',
        description: 'Przesyłanie danych drogą radiową w bezprzewodowej sieci lokalnej (WLAN).'
    },
    {
        id: '802.1Q',
        title: 'Sieci VLAN',
        icon: Layers,
        badge: 'Warstwa 2 · Tagowanie',
        description: 'Znacznik w ramce pozwala przenosić ruch wielu VLAN-ów jednym łączem.'
    },
    {
        id: '802.1X',
        title: 'Kontrola dostępu',
        icon: ShieldCheck,
        badge: 'Warstwa 2 · Uwierzytelnianie',
        description: 'Sprawdzanie tożsamości przed przyznaniem dostępu do sieci.'
    },
]

const frameFields = [
    {
        id: 'sync',
        label: 'Preambuła i SFD',
        bytes: '8',
        bits: '64',
        description: 'Preambuła synchronizuje odbiornik, a SFD oznacza początek ramki.',
        exam: 'Do długości ramki od MAC docelowego do FCS nie wlicza się preambuły ani SFD.'
    },
    {
        id: 'destination',
        label: 'MAC docelowy',
        bytes: '6',
        bits: '48',
        description: 'Adres odbiorcy na tym łączu. Switch odczytuje to pole, żeby zdecydować, dokąd przekazać ramkę.',
        exam: 'Adres rozgłoszeniowy MAC to ',
        examCode: 'FF:FF:FF:FF:FF:FF'
    },
    {
        id: 'source',
        label: 'MAC źródłowy',
        bytes: '6',
        bits: '48',
        description: 'Adres interfejsu wysyłającego ramkę.',
        exam: 'Switch uczy się adresu MAC źródłowego na porcie, z którego odebrał ramkę.'
    },
    {
        id: 'vlan',
        label: 'Znacznik VLAN',
        bytes: '4',
        bits: '32',
        description: 'Znacznik IEEE 802.1Q jest umieszczony za adresem źródłowym i zawiera identyfikator VLAN-u.',
        exam: 'Przy tej samej ilości danych dodanie znacznika zwiększa rozmiar przykładowej ramki o 4 bajty.'
    },
    {
        id: 'type',
        label: 'EtherType',
        bytes: '2',
        bits: '16',
        description: 'W Ethernet II wskazuje protokół przenoszony w polu danych.',
        exam: 'EtherType dla IPv4 to 0x0800, a dla IPv6 to 0x86DD.'
    },
    {
        id: 'payload',
        label: 'Dane i dopełnienie',
        bytes: '46–1500',
        bits: '368–12 000',
        description: 'Tu znajduje się np. pakiet IP.',
        exam: 'W ramce bez znacznika dopełnienie zapewnia co najmniej 46 bajtów w tym polu.'
    },
    {
        id: 'fcs',
        label: 'FCS',
        bytes: '4',
        bits: '32',
        description: 'Odbiorca porównuje FCS ze swoją sumą CRC-32.',
        exam: 'Różne wyniki oznaczają błąd transmisji. Odbiorca odrzuca uszkodzoną ramkę.'
    },
]

const scenarios = [
    {
        id: 'hub',
        title: 'Hub',
        mode: 'Półdupleks',
        hint: 'Jedno medium dla obu komputerów',
        icon: Cable,
        badge: 'Wykryto kolizję',
        result: 'Komputery współdzielą medium. CSMA/CD wykrywa kolizję, a urządzenia ponawiają nadawanie po losowej przerwie.',
    },
    {
        id: 'switch',
        title: 'Switch',
        mode: 'Pełny dupleks',
        hint: 'Osobne łącze dla każdego komputera',
        icon: Network,
        badge: 'Brak kolizji',
        result: 'Każdy komputer ma osobne łącze do switcha. W pełnym dupleksie można jednocześnie wysyłać i odbierać dane bez CSMA/CD.',
    },
]

const lesson = networkTheory['podstawy-ethernet']

export default function EthernetLesson() {
    const [activeId, setActiveId] = useState('destination')
    const [tagged, setTagged] = useState(false)
    const [link, setLink] = useState(null)
    const visibleFields = tagged ? frameFields : frameFields.filter(field => field.id !== 'vlan')
    const selectedField = visibleFields.find(field => field.id === activeId)
    const scenario = scenarios.find(option => option.id === link)

    function toggleVlan() {
        setActiveId(tagged ? 'type' : 'vlan')
        setTagged(!tagged)
    }

    return (
        <div className="ethernet-lesson">
            <Introduction lesson={lesson}/>
            <section aria-label="Najważniejsze standardy IEEE 802">
                <h3>Najważniejsze standardy IEEE 802</h3>
                <div className="ethernet-standards">
                    {standards.map(({id, title, icon: Icon, description, badge}) => (
                        <article key={id} className="ethernet-standard">
                            <h4><Icon size={20} aria-hidden="true"/> IEEE {id} · {title}</h4>
                            <p>{description}</p>
                            <span className="ethernet-pill">{badge}</span>
                        </article>
                    ))}
                </div>
            </section>

            <Reading lesson={lesson} parts={[0]}/>
            <section aria-label="Budowa ramki Ethernet II">
                <h3>Budowa ramki Ethernet II</h3>
                <div className="ethernet-panel">
                    <div className="ethernet-frame-heading">
                        <label className="ethernet-vlan">
                            <input type="checkbox" role="switch" checked={tagged} onChange={toggleVlan}/>
                            Dodaj znacznik VLAN (802.1Q)
                        </label>
                    </div>
                    <ol className="ethernet-fields">
                        {visibleFields.map(field => (
                            <li key={field.id}>
                                <button type="button" aria-pressed={field.id === activeId}
                                        onClick={() => setActiveId(field.id)}>
                                    <strong>{field.label}</strong>
                                    <span>{field.id === 'payload' && tagged ? 'Długość zmienna' : field.bytes + ' B'}</span>
                                </button>
                            </li>
                        ))}
                    </ol>
                    <div className="ethernet-detail" aria-live="polite">
                        <div className="ethernet-detail-header">
                            <h4>{selectedField.label}</h4>
                            <span className="ethernet-pill" aria-hidden="true">Wybrane</span>
                            <span className="ethernet-size">
                                {selectedField.id === 'payload' && tagged
                                    ? 'Długość zmienna'
                                    : selectedField.bytes + ' B · ' + selectedField.bits + ' bitów'}
                            </span>
                        </div>
                        <p>{selectedField.description}</p>
                        <p className="ethernet-exam">
                            <strong>Na egzamin</strong>{' '}{selectedField.exam}
                            {selectedField.examCode && <><code>{selectedField.examCode}</code>.</>}
                        </p>
                    </div>
                    <Guide>{tagged ? 'Dla pakietu 1500 B dodaj 14 B nagłówka, 4 B znacznika VLAN oraz 4 B FCS. Wynik to 1522 B. Rozmiar pakietu IP pozostaje taki sam.' : 'Bez znacznika do pakietu 1500 B dochodzi 14 B nagłówka i 4 B FCS. Preambuła oraz SFD są poza tym rachunkiem.'}</Guide>
                    <p className="ethernet-note">
                        Bez znacznika ramka ma <strong>64–1518 bajtów</strong>, licząc od MAC docelowego do FCS.
                        {' '}Przy 1500 bajtach danych ramka ma <strong>{tagged ? '1522' : '1518'} bajtów</strong>.
                    </p>
                </div>
            </section>

            <Reading lesson={lesson} parts={[1, 2]}/>
            <Reading lesson={lesson} context/>
            <section aria-label="Kolizje w sieci Ethernet">
                <h3>Czy dojdzie do kolizji?</h3>
                <div className="ethernet-panel">
                    <p>Dwa komputery zaczynają nadawać jednocześnie. Wybierz, jak są połączone.</p>
                    <div className="ethernet-link-options" role="group" aria-label="Typ połączenia">
                        {scenarios.map(({id, title, mode, hint, icon: Icon}) => (
                            <button key={id} type="button" aria-pressed={link === id} onClick={() => setLink(id)}>
                                <Icon size={21} aria-hidden="true"/>
                                <span><strong>{title} · {mode}</strong><small>{hint}</small></span>
                            </button>
                        ))}
                    </div>
                    <div className="ethernet-detail ethernet-result" role="status" data-scenario={scenario?.id}>
                        <p>{scenario?.result ?? 'Wybierz hub lub switch, żeby sprawdzić wynik.'}</p>
                        {scenario && <span className="ethernet-pill">{scenario.badge}</span>}
                    </div>
                </div>
                <Guide>{!link ? 'Porównaj, co stanie się przy jednoczesnym nadawaniu na wspólnym medium i na dwóch niezależnych kierunkach transmisji.'
                    : link === 'hub' ? 'Oba nadajniki korzystają z tego samego medium. Po kolizji losowy odstęp zmniejsza szansę ponownego jednoczesnego nadawania.'
                        : 'W pełnym dupleksie nadawanie i odbiór mogą zachodzić jednocześnie. Przeciążenie kolejki w przełączniku nadal może powodować utratę ramek.'}</Guide>
            </section>
            <Reading lesson={lesson} parts={[3]}/>
            <WrapUp lesson={lesson}/>
        </div>
    )
}
