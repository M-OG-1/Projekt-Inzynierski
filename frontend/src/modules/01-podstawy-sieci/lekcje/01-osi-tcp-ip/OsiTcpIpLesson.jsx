import {Introduction, Reading, Guide, WrapUp} from '../../../wspolne/teoria/LessonGuide.jsx'
import {networkTheory} from '../../teoria.js'
import {useState} from 'react'
import {ArrowRight} from 'lucide-react'
import './OsiTcpIpLesson.css'

const groups = [
    {id: 'application', name: 'Aplikacja', examples: 'HTTP, DNS, SMTP', layerNumbers: [7, 6, 5]},
    {id: 'transport', name: 'Transport', examples: 'TCP, UDP', layerNumbers: [4]},
    {id: 'internet', name: 'Internet', examples: 'IPv4, IPv6, ICMP', layerNumbers: [3]},
    {id: 'access', name: 'Dostęp do sieci', examples: 'Ethernet, Wi-Fi', layerNumbers: [2, 1]},
]

const layers = {
    7: {
        name: 'Aplikacja', role: 'Udostępnia aplikacjom usługi sieciowe, np. pobieranie stron i rozwiązywanie nazw.',
        unit: 'Dane', example: 'HTTP, DNS, SMTP',
    },
    6: {
        name: 'Prezentacja',
        role: 'Zajmuje się sposobem reprezentowania danych, np. kodowaniem, kompresją lub szyfrowaniem.',
        unit: 'Dane',
        example: 'UTF-8 jako przykład kodowania tekstu',
    },
    5: {
        name: 'Sesja', role: 'Nawiązuje, utrzymuje i kończy sesje komunikacji.',
        unit: 'Dane', example: 'Punkty synchronizacji w trakcie wymiany danych',
    },
    4: {
        name: 'Transport',
        role: 'Przenosi dane między aplikacjami. TCP zapewnia uporządkowany, niezawodny strumień, a UDP wysyła niezależne datagramy.',
        unit: 'Segment TCP lub datagram UDP',
        unitBadge: 'Segment / datagram',
        example: 'TCP i UDP',
    },
    3: {
        name: 'Sieć', role: 'Adresuje pakiety i umożliwia ich przesyłanie między sieciami.',
        unit: 'Pakiet', example: 'IPv4, IPv6. Router przekazuje pakiet do następnego urządzenia.',
    },
    2: {
        name: 'Łącze danych', role: 'Przesyła ramki w obrębie łącza, np. w sieci lokalnej z użyciem adresów MAC.',
        unit: 'Ramka', example: 'Przełącznik (switch) przekazuje ramkę Ethernet według docelowego adresu MAC.',
    },
    1: {
        name: 'Fizyczna', role: 'Przesyła bity jako sygnały elektryczne, optyczne lub radiowe.',
        unit: 'Bity', example: 'Sygnał w kablu miedzianym, światłowodzie lub w eterze',
    },
}

const encapsulation = [
    {
        layer: 7,
        label: '7–5',
        unit: 'Dane',
        detail: 'Przeglądarka przygotowuje żądanie HTTP. W modelu TCP/IP funkcje trzech górnych warstw OSI należą do warstwy aplikacji.'
    },
    {
        layer: 4,
        label: '4',
        unit: 'Segment',
        detail: 'TCP dodaje nagłówek z portami i numerem sekwencyjnym. Fragment strumienia danych z tym nagłówkiem tworzy segment TCP.'
    },
    {
        layer: 3,
        label: '3',
        unit: 'Pakiet',
        detail: 'IP dodaje nagłówek z adresami IP nadawcy i odbiorcy. Segment TCP staje się zawartością pakietu IP.'
    },
    {
        layer: 2,
        label: '2',
        unit: 'Ramka',
        detail: 'Ethernet dodaje nagłówek z adresami MAC oraz stopkę FCS do wykrywania błędów. Adres MAC wskazuje odbiorcę na tym łączu, np. bramę.'
    },
    {
        layer: 1,
        label: '1',
        unit: 'Bity',
        detail: 'Warstwa fizyczna koduje bity jako sygnały, np. impulsy światła w światłowodzie. Nie dodaje kolejnego nagłówka IP ani TCP.'
    },
]

const lesson = networkTheory['podstawy-osi-tcp-ip']

export default function OsiTcpIpLesson() {
    const [activeLayer, setActiveLayer] = useState(4)
    const layer = layers[activeLayer]
    const stage = encapsulation.find(item => item.layer === (activeLayer >= 5 ? 7 : activeLayer))
    const tcpLayer = groups.find(group => group.layerNumbers.includes(activeLayer))

    return (
        <div className="osi-lesson">
            <Introduction lesson={lesson}/>
            <Reading lesson={lesson} parts={[0]}/>
            <section aria-label="Porównanie modeli OSI i TCP/IP">
                <h3>Porównanie modeli OSI i TCP/IP</h3>
                <div className="osi-models">
                    <div className="osi-model-headings">
                        <strong>Model OSI · 7 warstw</strong>
                        <strong>Model TCP/IP · 4 warstwy</strong>
                    </div>
                    {groups.map(group => (
                        <div className="osi-group" data-group={group.id} data-active={tcpLayer.id === group.id}
                             key={group.id}>
                            <div className="osi-stack">
                                {group.layerNumbers.map(number => (
                                    <button
                                        key={number}
                                        type="button"
                                        className="osi-layer"
                                        aria-label={'OSI, warstwa ' + number + ': ' + layers[number].name + ' — PDU: ' + layers[number].unit}
                                        aria-pressed={activeLayer === number}
                                        onClick={() => setActiveLayer(number)}
                                    >
                                        <span className="osi-layer-number">{number}</span>
                                        <span className="osi-layer-content">
                                            <span>{layers[number].name}</span>
                                            <span className="osi-pdu-badge" aria-hidden="true">
                                                {layers[number].unitBadge ?? layers[number].unit}
                                            </span>
                                        </span>
                                    </button>
                                ))}
                            </div>
                            <span className="osi-connector" data-grouped={group.layerNumbers.length > 1}
                                  aria-hidden="true">
                                <ArrowRight size={15}/>
                            </span>
                            <div className="osi-tcp-layer">
                                <strong>{group.name}</strong>
                                <span>{group.examples}</span>
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            <section aria-label="Szczegóły warstwy">
                <h3>Interaktywny podgląd warstw</h3>
                <div className="osi-layer-picker" role="group" aria-label="Wybierz warstwę OSI">
                    {groups.flatMap(group => group.layerNumbers).map(number => (
                        <button key={number} type="button" aria-pressed={activeLayer === number}
                                onClick={() => setActiveLayer(number)}>
                            {number}. {layers[number].name}
                        </button>
                    ))}
                </div>
                <div className="osi-details" aria-live="polite">
                    <h4>Warstwa {activeLayer} · {layer.name}</h4>
                    <dl>
                        <div>
                            <dt>Główne zadanie</dt>
                            <dd>{layer.role}</dd>
                        </div>
                        <div>
                            <dt>Jednostka danych (PDU)</dt>
                            <dd>{layer.unit}</dd>
                        </div>
                        <div>
                            <dt>Przykład</dt>
                            <dd>{layer.example}</dd>
                        </div>
                        <div>
                            <dt>Odpowiednik w TCP/IP</dt>
                            <dd>{tcpLayer.name}</dd>
                        </div>
                    </dl>
                </div>
            </section>

            <Reading lesson={lesson} parts={[1, 2]}/>
            <section aria-label="Enkapsulacja danych">
                <h3>Od żądania HTTP do sygnału</h3>

                <Reading lesson={lesson} parts={[3]}/>
                <div className="osi-path">
                    {encapsulation.map((item, index) => (
                        <button key={item.layer} type="button" aria-pressed={item === stage}
                                onClick={() => setActiveLayer(item.layer)}>
                            <small>OSI {item.label}</small>
                            <strong>{item.unit}</strong>
                            {index < encapsulation.length - 1 && <ArrowRight size={16} aria-hidden="true"/>}
                        </button>
                    ))}
                </div>
                <div className="osi-details" aria-live="polite">
                    <strong>{stage.unit}</strong> · {stage.detail}
                </div>
                <p className="osi-lesson-intro">U odbiorcy kolejność jest odwrotna. Podczas dekapsulacji kolejne warstwy
                    odczytują i usuwają własne informacje sterujące, aż dane trafią do aplikacji.</p>
                <Guide>{activeLayer >= 5 ? 'Wybierasz jedną z trzech górnych warstw OSI. W TCP/IP wszystkie trafiają do aplikacji, więc na osi enkapsulacji nadal widzisz dane.'
                    : activeLayer === 4 ? 'Segment TCP zawiera porty. Dzięki nim system odbiorcy może przekazać dane do odpowiedniego połączenia.'
                        : activeLayer === 3 ? 'Pakiet IP zawiera segment. Na podstawie docelowego IP router wybierze następny odcinek trasy.'
                            : activeLayer === 2 ? 'Jeśli serwer jest w innej sieci, ramka jest zaadresowana do bramy. Pakiet wewnątrz zachowuje adres IP serwera.'
                                : 'Na tym etapie nadajnik koduje bity jako sygnał. Sposób kodowania zależy od medium.'}</Guide>
            </section>
            <WrapUp lesson={lesson}/>
        </div>
    )
}
