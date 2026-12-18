import {useState} from 'react'
import {ArrowDownUp, ListOrdered, Package, ShieldCheck, ShieldX} from 'lucide-react'
import './RuleOrderLab.css'
import {Chapter} from '../../wspolne/teoria/Learning.jsx'

const entries = [
    ['DENY', '10.10.0.0/16', '10.20.0.0/24', 'ANY'],
    ['ALLOW', '10.10.5.0/24', '10.20.0.10/32', 'TCP/443'],
]
const samples = [
    ['Pracownik → portal', '10.10.5.12', '10.20.0.10', 'TCP/443', 'ALLOW'],
    ['Inna sieć → portal', '10.10.6.12', '10.20.0.10', 'TCP/443', 'DENY'],
    ['Pracownik → inny serwer', '10.10.5.12', '10.20.0.20', 'TCP/443', 'DENY'],
    ['Pracownik → SSH', '10.10.5.12', '10.20.0.10', 'TCP/22', 'DENY']
]
function WebOrder() {
    const [exceptionFirst, setExceptionFirst] = useState(false)
    const [animate, setAnimate] = useState(false)
    const [, source, target, service] = samples[0]
    const matching = exceptionFirst ? [1, 0] : [0, 1]
    const decision = entries[matching[0]][0]
    const allowed = decision === 'ALLOW'
    const Shield = allowed ? ShieldCheck : ShieldX
    return <section className="fi-box web-order">
        <h3>Kolejność reguł dla serwera WWW</h3>
        <p>Zapora sprawdza reguły od góry. Pierwsze dopasowanie kończy analizę.</p>
        <div className="wo-packet">
            <h4><Package aria-hidden="true"/>Testowany pakiet</h4>
            <dl>
                <div><dt>Źródło · Pracownik</dt><dd><code>{source}</code></dd></div>
                <div><dt>Cel · Serwer WWW</dt><dd><code>{target}</code></dd></div>
                <div><dt>Usługa · HTTPS</dt><dd><code>{service}</code></dd></div>
            </dl>
        </div>
        <div className="wo-heading">
            <h4><ListOrdered aria-hidden="true"/>Reguły pasujące do pakietu</h4>
            <button type="button" onClick={() => { setAnimate(true); setExceptionFirst(previous => !previous) }}><ArrowDownUp size={18} aria-hidden="true"/>Zamień kolejność</button>
        </div>
        <div className="wo-table">
            <table aria-label="Kolejność reguł dla pakietu HTTPS">
                <thead><tr>{['Akcja', 'Źródło', 'Cel', 'Usługa', 'Ocena'].map(field =>
                    <th scope="col" key={field}>{field}</th>)}</tr></thead>
                <tbody data-animate={animate} onAnimationEnd={() => setAnimate(false)}>{matching.map((id, index) => {
                    const [action, from, to, protocol] = entries[id]
                    return <tr key={id} data-allow={action === 'ALLOW'}>
                        <th scope="row"><b>{action}</b></th>
                        <td data-field="Źródło"><code>{from}</code></td>
                        <td data-field="Cel"><code>{to}</code></td>
                        <td data-field="Usługa"><code>{protocol}</code></td>
                        <td><span>{index ? '2 · Pominięta' : '1 · Decyduje'}</span></td>
                    </tr>
                })}</tbody>
            </table>
        </div>
        <div className="wo-outcome" role="status" aria-atomic="true" data-allow={allowed}>
            <Shield size={32} aria-hidden="true"/>
            <div>
                <h4>{allowed ? 'Pakiet dopuszczony' : 'Pakiet zablokowany'} <b>{decision}</b></h4>
                <p>{allowed
                    ? 'Wyjątek HTTPS jest pierwszy. Zapora przepuszcza pakiet i nie sprawdza już szerszej blokady.'
                    : 'Pakiet pasuje do obu reguł. Szersza blokada jest pierwsza, więc zapora pomija wyjątek HTTPS.'}</p>
            </div>
        </div>
    </section>
}

function ShadowExample() {
    return <section className="fi-box wo-static">
        <h3>Dlaczego wyjątek HTTPS nigdy nie zadziała?</h3>
        <p>W tej konfiguracji szeroka blokada stoi na początku listy.</p>
        <ol className="wo-shadow">
            {entries.map(([action, source, target, service], i) =>
                <li key={action}>
                    <b data-allow={i === 1}>{action}</b>
                    <code>{source} → {target}</code>
                    <code>{service}</code>
                    <strong>{i === 0 ? 'Blokada ogólna' : 'Przesłonięty wyjątek'}</strong>
                </li>)}
        </ol>
        <p>Sieć <code>10.10.5.0/24</code> mieści się w <code>10.10.0.0/16</code>, serwer
            <code> 10.20.0.10</code> należy do <code>10.20.0.0/24</code>, a ANY obejmuje też TCP/443.
            Każdy pakiet pasujący do reguły 2 zostanie więc zablokowany przez regułę 1.</p>
    </section>
}

function RegressionExample() {
    return <section className="fi-box wo-static">
        <h3>Co zmieniło przesunięcie wyjątku HTTPS?</h3>
        <p>Ta tabela pokazuje oba warianty niezależnie od ustawienia powyżej. Przed zmianą pierwsza była blokada DENY.
            Po zmianie pierwsze jest zezwolenie na HTTPS z sieci pracowników do portalu.</p>
        <table aria-label="Wyniki przed przesunięciem wyjątku i po nim">
            <thead><tr>{['Połączenie', 'Przed zmianą', 'Po zmianie', 'Ocena'].map(label =>
                <th scope="col" key={label}>{label}</th>)}</tr></thead>
            <tbody>{samples.map(([label, source, target, service, after]) => {
                const changed = after !== 'DENY'
                return <tr key={label} data-changed={changed}>
                    <th scope="row">{label}<code>{source} → {target} · {service}</code></th>
                    <td data-field="Przed zmianą"><b data-allow="false">DENY</b></td>
                    <td data-field="Po zmianie"><b data-allow={changed}>{after}</b></td>
                    <td data-field="Ocena">{changed ? 'Naprawiono' : 'Zgodnie z planem'}</td>
                </tr>
            })}</tbody>
        </table>
        <p className="wo-summary"><strong>Test regresji.</strong> Pracownik odzyskał dostęp do portalu.
            Pozostałe trzy próby nadal kończą się blokadą. W ten sposób sprawdzamy, czy poprawka
            nie otworzyła dodatkowych połączeń.</p>
    </section>
}

export default function Order({lesson}) {
    return <Chapter lesson={lesson} topics={[
        ['Pierwsze trafienie', 'Kolejność', 'Zapora kończy ocenę po pierwszym zgodnym wpisie. Bardziej precyzyjna reguła nie ma automatycznego pierwszeństwa.'],
        ['Przesłonięcie', 'Zasięg', 'Wcześniejszy wpis może objąć cały ruch późniejszej reguły lub tylko jego część.'],
        ['Regresja', 'Skutek zmiany', 'Po przesunięciu wyjątku sprawdź potrzebne połączenie oraz przypadki, które mają nadal pozostać niedostępne.']
    ]} panels={[
        <WebOrder key="web"/>,
        <ShadowExample key="shadow"/>,
        <RegressionExample key="regression"/>
    ]}/>
}
