import {Introduction, Reading, Guide, WrapUp} from '../../../wspolne/teoria/LessonGuide.jsx'
import {networkTheory} from '../../teoria.js'
import {useState} from 'react'
import {ArrowRight, Monitor, RotateCcw, Send} from 'lucide-react'
import hubIcon from '../../wspolne/ikony/device-hub.svg'
import switchIcon from '../../wspolne/ikony/device-switch.svg'
import routerIcon from '../../wspolne/ikony/device-router.svg'
import './NetworkDevicesLesson.css'

const devices = {
    hub: {
        title: 'Koncentrator (Hub)', icon: hubIcon, level: 1, layer: 'Fizyczna',
        action: 'Powiela sygnał na wszystkich portach poza portem wejściowym.',
        domain: 'Wspólna domena kolizyjna',
        usage: 'Starsze sieci Ethernet',
        hint: 'Hub powiela sygnał na wszystkie pozostałe porty. Sprawdź, co zrobią komputery, które nie są celem.',
    },
    switch: {
        title: 'Przełącznik (Switch)', icon: switchIcon, level: 2, layer: 'Łącze danych',
        action: 'Kieruje ramkę według adresu MAC. Przy nieznanym MAC rozsyła ją w obrębie VLAN-u.',
        domain: 'Osobna domena kolizyjna na port',
        usage: 'Łączenie urządzeń w sieci LAN',
        hint: 'Switch przekazuje ramkę według adresu MAC. Zmień ustawienie tablicy MAC i porównaj wynik.',
    },
    router: {
        title: 'Router', icon: routerIcon, level: 3, layer: 'Sieciowa',
        action: 'Łączy podsieci i wybiera wyjście na podstawie docelowego adresu IP.',
        domain: 'Rozdziela domeny rozgłoszeniowe',
        usage: 'Ruch pomiędzy sieciami IP',
        hint: 'PC-A wysyła dane do bramy. Router wybiera wyjście do podsieci wybranego odbiorcy.',
    },
}

const sourceSubnet = '192.168.10.0/24'

const hosts = [
    {name: 'PC-B', port: 2, subnet: '192.168.20.0/24'},
    {name: 'PC-C', port: 3, subnet: '192.168.30.0/24'},
    {name: 'PC-D', port: 4, subnet: '192.168.40.0/24'},
]

function getForwarding(device, destination, knowsMac) {
    if (device === 'hub' || (device === 'switch' && !knowsMac)) return hosts
    return hosts.filter(host => host.name === destination)
}

const lesson = networkTheory['podstawy-urzadzenia']

export default function NetworkDevicesLesson() {
    const [device, setDevice] = useState('hub')
    const [destination, setDestination] = useState(hosts[0].name)
    const [knowsMac, setKnowsMac] = useState(true)
    const [step, setStep] = useState(0)
    const {icon, title, hint} = devices[device]
    const outputs = getForwarding(device, destination, knowsMac)
    const target = hosts.find(host => host.name === destination)
    const isRouter = device === 'router'
    const decision = {
        hub: 'Hub powiela sygnał na trzy pozostałe porty. Adres odbiorcy nie wpływa na jego decyzję.',
        switch: knowsMac
            ? 'Adres MAC odbiorcy jest w tablicy. Switch wysyła ramkę tylko na port ' + target.port + '.'
            : 'Adres MAC odbiorcy jest nieznany. Switch rozsyła ramkę na pozostałe porty tej samej sieci VLAN.',
        router: 'Router wybiera trasę do ' + target.subnet + ' i przekazuje pakiet w nowej ramce na łączu wyjściowym.',
    }[device]
    const portStatuses = {
        target: step === 3 ? 'Odebrano' : 'Do odbiorcy',
        copy: step === 3 ? 'Ramka odrzucona' : device === 'hub' ? 'Kopia sygnału' : 'Kopia ramki',
        idle: 'Brak transmisji',
    }
    const status = [
        'PC-A jest gotowy do wysłania danych do ' + destination + '.',
        isRouter ? 'PC-A wysyła ramkę do swojej bramy domyślnej.' : 'Sygnał dociera z PC-A do urządzenia przez port 1.',
        decision,
        outputs.length > 1
            ? destination + ' przyjmuje ramkę. Pozostałe hosty widzą transmisję, ale odrzucają ramkę skierowaną do innego adresu MAC.'
            : destination + (isRouter ? ' odbiera pakiet ze swojej sieci.' : ' odbiera ramkę. Pozostałe porty jej nie otrzymują.'),
    ][step]

    return (
        <div className="network-devices-lesson">
            <Introduction lesson={lesson}/>
            <section aria-label="Porównanie urządzeń aktywnych">
                <h3>Porównanie urządzeń aktywnych</h3>
                <div className="devices-cards">
                    {Object.values(devices).map(device => (
                        <article key={device.title} className="device-card">
                            <h4><img src={device.icon} width={48} height={36} alt=""/>{device.title}</h4>
                            <span className="device-layer"
                                  aria-label={'Warstwa OSI ' + device.level + ' · ' + device.layer}>
                                <strong>L{device.level}</strong> {device.layer}
                            </span>
                            <p>{device.action}</p>
                            <footer>
                                <span className="device-domain">{device.domain}</span>
                                <span>{device.usage}</span>
                            </footer>
                        </article>
                    ))}
                </div>
            </section>

            <Reading lesson={lesson} parts={[0, 1]}/>
            <Reading lesson={lesson} parts={[2, 3]}/>
            <Reading lesson={lesson} context/>

            <section aria-label="Symulator przepływu danych">
                <h3>Symulator przepływu danych</h3>
                <div className="devices-panel">
                    <div className="devices-controls">
                        <label>Urządzenie
                            <select value={device} aria-describedby="devices-hint" onChange={event => {
                                setDevice(event.target.value)
                                setStep(0)
                            }}>
                                {Object.entries(devices).map(([id, option]) => <option key={id}
                                                                                       value={id}>{option.title}</option>)}
                            </select>
                        </label>
                        <label>Odbiorca
                            <select value={destination} onChange={event => {
                                setDestination(event.target.value)
                                setStep(0)
                            }}>
                                {hosts.map(host => <option key={host.name}>{host.name}</option>)}
                            </select>
                        </label>
                        {device === 'switch' && (
                            <label className="devices-checkbox">
                                <input type="checkbox" checked={knowsMac} onChange={event => {
                                    setKnowsMac(event.target.checked)
                                    setStep(0)
                                }}/>
                                Adres odbiorcy jest w tablicy MAC
                            </label>
                        )}
                    </div>

                    <p id="devices-hint" className="devices-hint">{hint}</p>
                    <div className="devices-flow">
                        <div className="devices-endpoint">
                            <Monitor size={25} aria-hidden="true"/><strong>PC-A</strong>
                            {isRouter && <small className="devices-subnet">{sourceSubnet}</small>}
                        </div>
                        <span className="devices-arrow" data-active={step > 0} aria-hidden="true"><ArrowRight
                            size={22}/></span>
                        <div className="devices-endpoint">
                            <img src={icon} width={56} height={42} alt=""/><strong>{title}</strong>
                            {isRouter && <small>Brama między podsieciami</small>}
                        </div>
                        <ul className="devices-outputs" aria-label="Porty wyjściowe">
                            {hosts.map(host => {
                                const isTarget = host === target
                                const forwarded = step >= 2 && outputs.includes(host)
                                const path = forwarded ? (isTarget ? 'target' : 'copy') : 'idle'
                                const portStatus = step < 2 ? (isTarget ? 'Wybrany cel' : null) : portStatuses[path]
                                return (
                                    <li key={host.name} data-path={path}>
                                        <ArrowRight size={18} aria-hidden="true"/>
                                        <span className="devices-port-name">
                                            <strong>{host.name}</strong>
                                            <span className={isRouter ? 'devices-subnet' : ''}>
                                                {isRouter ? host.subnet : 'Port ' + host.port}
                                            </span>
                                        </span>
                                        {portStatus && <small>{portStatus}</small>}
                                    </li>
                                )
                            })}
                        </ul>
                    </div>
                    <p className="devices-status" role="status">{status}</p>
                    <div className="devices-actions">
                        <button className="devices-primary" type="button" disabled={step === 3}
                                onClick={() => setStep(step + 1)}>
                            {step === 0 ? <Send size={16} aria-hidden="true"/> :
                                <ArrowRight size={16} aria-hidden="true"/>}
                            {step === 0 ? 'Wyślij dane' : 'Następny krok'}
                        </button>
                        <button type="button" disabled={step === 0} onClick={() => setStep(0)}>
                            <RotateCcw size={16} aria-hidden="true"/> Od początku
                        </button>
                    </div>
                </div>
                <Guide>{isRouter ? 'Dla ' + destination + ' router wybiera sieć ' + target.subnet + '. Ramka wychodząca ma nowy nagłówek warstwy łącza.'
                    : device === 'hub' ? 'Sygnał dociera także do pozostałych stacji. Adresatem ramki nadal jest tylko ' + destination + '.'
                        : knowsMac ? 'Wpis w tablicy wskazuje port ' + target.port + '. Przełącznik może skierować ruch do ' + destination + ' bez wysyłania kopii na inne porty.'
                            : 'Przełącznik nie zna jeszcze portu dla ' + destination + '. W tym modelu kopie trafią na wszystkie trzy pozostałe porty. Odpowiedź odbiorcy pozwoli poznać jego położenie.'}</Guide>
            </section>
            <WrapUp lesson={lesson}/>
        </div>
    )
}
