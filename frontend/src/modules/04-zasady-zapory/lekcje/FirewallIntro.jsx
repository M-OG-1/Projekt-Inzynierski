import {Introduction} from '../../wspolne/teoria/LessonGuide.jsx'
import {useState} from 'react'
import {
    BrickWall,
    ScanLine,
    Bell,
    Monitor,
    Shield,
    Server,
    ArrowRight,
    Ban,
    Check,
    X,
    ArrowDownUp
} from 'lucide-react'
import {Cards, Closing, Choices, TextBlock, Endpoint} from './FirewallParts.jsx'

const roles = [
    [BrickWall, 'Granica stref', 'Zapora kontroluje ruch, który przez nią przechodzi. Może oddzielać biuro od serwerów albo sieć lokalną od internetu.', 'Host lub brzeg sieci'],
    [ScanLine, 'Analiza pakietu', 'Filtr porównuje pola nagłówków z regułami. W tym modelu nie odczytuje treści przesyłanej wiadomości.', 'Adresy IP · protokół · port'],
    [Bell, 'Dziennik zdarzeń', 'Zapis decyzji pomaga ustalić, dlaczego połączenie się nie udało. Alarm może powstać dopiero po serii zdarzeń.', 'Rejestracja i alerty']
]
const services = [['HTTPS', 'TCP', 443], ['SSH', 'TCP', 22], ['DNS', 'UDP', 53]]
const hosts = [['Pracownik', '10.31.10.25'], ['Gość', '10.31.30.25']]
const target = '10.31.50.10'

const policy = [
    ['ALLOW', '10.31.10.0/24', 'TCP/443'],
    ['DENY', '10.31.0.0/16', 'Dowolny port TCP'],
    ['DENY', 'Pozostały ruch', 'Polityka domyślna']
]

function OrderExample() {
    const [reverse, setReverse] = useState(false)
    const rules = reverse ? [policy[1], policy[0], policy[2]] : policy
    return <section className="fi-box">
        <h3>Ten sam pakiet, inna kolejność</h3>
        <p>Tu zawsze testujesz HTTPS pracownika. Pakiet {hosts[0][1]} → {target} na TCP/443 pasuje do obu reguł.</p>
        <div className="fi-tools">
            <button type="button" onClick={() => setReverse(value => !value)}>
                <ArrowDownUp size={17}/>Zamień kolejność reguł
            </button>
        </div>
        {rules.map(([action, src, type], i) => <div className="fi-rule" data-active={i === 0} key={src}>
            <strong>{i === 2 ? '' : (i + 1) + '. '}{action}</strong><code>{src}</code><span>{type}</span>
            <b>{i === 0 ? 'Decyduje' : 'Pominięta'}</b>
        </div>)}
        <p role="status">{reverse ? 'DENY · Szersza blokada TCP przesłania wyjątek HTTPS.' :
            'ALLOW · Wyjątek HTTPS znajduje się przed ogólną blokadą TCP.'}</p>
    </section>
}

export default function FirewallIntro({lesson}) {
    const [guest, setGuest] = useState(0)
    const [service, setService] = useState(0)
    const [down, setDown] = useState(0)
    const [sender, ip] = hosts[guest]
    const [, protocol, port] = services[service]
    const fields = [
        ['Źródło', ip, '10.31.10.0/24', !guest],
        ['Cel', target, '10.31.50.10/32', true],
        ['Protokół', protocol, 'TCP', protocol === 'TCP'],
        ['Port docelowy', port, '443', port === 443]
    ]
    const exact = fields.every(field => field[3])
    const winner = exact ? 0 : protocol === 'TCP' ? 1 : 2
    const decision = policy[winner][0]
    const allowed = decision === 'ALLOW'
    const rule = winner === 2 ? 'Polityka domyślna' : 'Reguła ' + (winner + 1)
    const reason = allowed ? 'Wszystkie cztery pola pasują do wyjątku HTTPS.' : winner === 2 ?
        'Oba wpisy dotyczą TCP. Dla UDP obowiązuje domyślna blokada.' : guest ?
            'Adres gościa jest poza siecią pracowników. Obejmuje go szersza blokada TCP.' :
            'Port 22 nie pasuje do wyjątku HTTPS. Ruch obejmuje blokada TCP.'
    const [first, second, third, last, ...rest] = lesson.blocks
    return <article className="fi41">
        <Introduction lesson={lesson}/>
        <Cards roles={roles}/>
        <TextBlock block={first}/>
        <TextBlock block={second}/>
        <section className="fi-box">
            <h3>Droga pakietu przez zaporę</h3>
            <p>Zostaw HTTPS i zmień nadawcę na gościa. Następnie wróć do pracownika i zmień sam port, wybierając
                SSH.</p>
            <div className="fi-tools fi-packet-tools">
                <Choices title="Nadawca" items={hosts.map(h => h[0])} value={guest} onChange={setGuest}/>
                <Choices title="Usługa" items={services.map(([s, p, n]) => s + ' · ' + p + '/' + n)} value={service}
                         onChange={setService}/>
            </div>
            <div className="fi-path" key={[guest, service].join('-')} data-allow={allowed}>
                <Endpoint icon={Monitor} label={sender} detail={ip}/>
                <div className="fi-line"><span>{protocol}/{port}</span><ArrowRight/></div>
                <Endpoint icon={Shield} label="Zapora" detail={rule}/>
                <div className="fi-line fi-exit"><span>{decision}</span>{allowed ? <ArrowRight/> : <Ban/>}</div>
                <Endpoint icon={Server} label="Serwer" detail={target}/>
            </div>
            <div className="fi-result" role="status" data-allow={allowed}>
                <strong>{allowed ? 'Dopuszczono' : 'Zablokowano'} · {rule}</strong> {reason}
            </div>
            <h4>Porównanie pakietu z wyjątkiem HTTPS</h4>
            <div className="fi-fields">{fields.map(([title, value, required, ok]) => <div key={title} data-allow={ok}>
                {title}<code>{value}</code><span>Warunek · {required}</span>
                <b>{ok ? <Check size={16}/> : <X size={16}/>}{ok ? 'Pasuje' : 'Nie pasuje'}</b>
            </div>)}</div>
            <section className="fi-note"><h4>Nagłówek pakietu i wpis w dzienniku</h4>
                <code>IPv4 · {ip} → {target} · {protocol} · port docelowy {port}</code>
                <code>{decision} |
                    SRC={ip} DST={target} PROTO={protocol} DPT={port} RULE={winner === 2 ? 'DEFAULT' : winner + 1}</code>
            </section>
        </section>
        <TextBlock block={third}/>
        <OrderExample/>
        <TextBlock block={last}/>
        <section className="fi-box">
            <h3>Dlaczego portal może nie działać mimo ALLOW?</h3>
            <p>W osobnym przykładzie pracownik łączy się z portalem przez HTTPS. Zapora przepuszcza pakiet. Zobacz, co
                dzieje się po drugiej stronie.</p>
            <Choices title="Stan usługi" items={['Działa', 'Usługa zatrzymana', 'Brak trasy powrotnej']} value={down}
                     onChange={setDown}/>
            <div className="fi-result" role="status" data-allow={!down}><strong>ALLOW · </strong>{[
                'Serwer odbiera żądanie i odsyła odpowiedź. Pracownik widzi portal.',
                'Pakiet dociera do serwera, ale żadna usługa nie nasłuchuje na porcie 443. Sprawdź stan serwera WWW.',
                'Serwer przygotowuje odpowiedź, ale nie ma trasy do klienta. Sprawdź bramę i routing po stronie serwera.'
            ][down]}</div>
        </section>
        {rest.map(block => <TextBlock key={block.heading} block={block}/>)}
        <Closing lesson={lesson}/>
    </article>
}
