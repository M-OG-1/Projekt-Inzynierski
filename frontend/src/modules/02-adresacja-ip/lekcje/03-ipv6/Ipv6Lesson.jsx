import {Introduction, Reading, Guide, WrapUp} from '../../../wspolne/teoria/LessonGuide.jsx'
import {ipTheory} from '../../teoria.js'
import {useId, useRef, useState} from 'react'
import {ArrowDown, Copy, Globe, Radio, Shield} from 'lucide-react'
import {expandIPv6, getIPv6Steps} from '../../wspolne/ipv6.js'
import './Ipv6Lesson.css'

const lesson = ipTheory['adresacja-ipv6']

const examples = [
    {label: 'Remis zer', address: '2001:0db8:0000:0000:0042:0000:0000:0001'},
    {label: 'Link-Local', address: 'fe80::'},
    {label: 'Loopback', address: '::1'},
]
const addressTypes = [
    {
        label: 'Global Unicast',
        prefix: '2000::/3',
        Icon: Globe,
        tone: 'global',
        badge: 'Globalny · Internet',
        description: 'Adres do komunikacji z pojedynczym interfejsem. Globalne adresy unicast mogą być trasowane w Internecie.'
    },
    {
        label: 'Link-Local',
        prefix: 'fe80::/10',
        Icon: Radio,
        tone: 'link',
        badge: 'Lokalny · Łącze',
        description: 'Host automatycznie tworzy adres link-local na interfejsie IPv6. Router nie przekazuje takiego ruchu poza dane łącze.'
    },
    {
        label: 'Unique Local',
        prefix: 'fc00::/7',
        Icon: Shield,
        tone: 'local',
        badge: 'Prywatny LAN',
        description: 'Adres do użytku wewnątrz organizacji. Lokalnie przydzielane adresy ULA pochodzą z fd00::/8 i nie są globalnie trasowane.'
    },
]
const steps = [
    {label: 'Pełny zapis', detail: 'Osiem grup po cztery cyfry HEX'},
    {label: 'Zera wiodące', detail: 'Pomiń zera z początku grup'},
    {label: 'Podwójny dwukropek', detail: 'Zastąp najdłuższy ciąg grup zerowych'},
]
const differences = [
    ['Długość adresu', '32 bity', '128 bitów'],
    ['Zapis', '4 oktety dziesiętne', '8 grup szesnastkowych'],
    ['Adresowanie grupowe', 'Broadcast i multicast', 'Multicast. Anycast kieruje pakiet do jednego z interfejsów o wspólnym adresie.'],
    ['Automatyczna konfiguracja', 'DHCPv4', 'SLAAC lub DHCPv6'],
    ['Bezpieczeństwo i wykrywanie', 'ARP jest podatny na podszywanie się. IPsec jest opcjonalny.', 'NDP wykrywa sąsiadów i routery. RA Guard pomaga blokować nieautoryzowane ogłoszenia routerów. IPv6 obsługuje IPsec.'],
]

export default function Ipv6Lesson() {
    const [input, setInput] = useState(examples[0].address)
    const [step, setStep] = useState(0)
    const [copyStatus, setCopyStatus] = useState(null)
    const resultRef = useRef(null)
    const helpId = useId()
    const groups = expandIPv6(input)
    const result = groups && getIPv6Steps(groups)
    const output = result?.values[step]
    const hasCollapsedGroups = step === 2 && result?.bestStart >= 0

    function updateInput(value) {
        setInput(value)
        setCopyStatus(null)
    }

    async function copyResult() {
        try {
            await navigator.clipboard.writeText(output)
            setCopyStatus({value: output, text: 'Skopiowano wynik.'})
        } catch {
            if (resultRef.current?.textContent !== output) return
            const selection = window.getSelection()
            const range = document.createRange()
            range.selectNodeContents(resultRef.current)
            selection?.removeAllRanges()
            selection?.addRange(range)
            setCopyStatus({value: output, text: 'Zaznaczono wynik. Naciśnij Ctrl+C.'})
        }
    }

    return (
        <div className="ipv6-lesson">
            <Introduction lesson={lesson}/>
            <section>
                <h3>Główne typy adresów IPv6</h3>
                <div className="ipv6-types">
                    {addressTypes.map(({label, prefix, Icon, tone, badge, description}) => (
                        <article key={label} className="ipv6-panel ipv6-type" data-tone={tone}>
                            <h4><Icon size={20} aria-hidden="true"/> <span>{label} <code>{prefix}</code></span></h4>
                            <p>{description}</p>
                            <span className="ipv6-badge">{badge}</span>
                        </article>
                    ))}
                </div>
                <Reading lesson={lesson} parts={[0, 3]}/>
            </section>

            <Reading lesson={lesson} context/>
            <section className="ipv6-panel ipv6-compressor">
                <div className="ipv6-compressor-heading">
                    <div><h3>Interaktywne skracanie adresu IPv6</h3><p>Wpisz adres w pełnej lub skróconej postaci i
                        przejdź przez trzy kroki.</p></div>
                    <div className="ipv6-steps" role="group" aria-label="Etapy zapisu IPv6">
                        {steps.map(({label, detail}, index) => (
                            <button key={label} type="button" aria-pressed={step === index} onClick={() => {
                                setStep(index);
                                setCopyStatus(null)
                            }}>
                                <strong>{index + 1}. {label}</strong><span>{detail}</span>
                            </button>
                        ))}
                    </div>
                </div>

                <div className="ipv6-compressor-body">
                    <div className="ipv6-input-panel">
                        <div className="ipv6-input-row">
                            <label>Adres wejściowy
                                <input type="text" value={input} onChange={event => updateInput(event.target.value)}
                                       spellCheck={false} autoComplete="off" aria-invalid={!groups}
                                       aria-describedby={helpId}/>
                            </label>
                            <div className="ipv6-examples" role="group" aria-label="Przykładowe adresy IPv6">
                                {examples.map(({label, address}) => (
                                    <button key={label} type="button" aria-label={`${label}: ${address}`}
                                            aria-pressed={input === address} title={address}
                                            onClick={() => updateInput(address)}>{label}</button>
                                ))}
                            </div>
                        </div>
                        <p id={helpId}>{groups ? 'Obsługiwany jest zapis szesnastkowy z opcjonalnym skrótem ::.' : 'Wpisz poprawny adres szesnastkowy IPv6. Skrótu :: można użyć tylko raz.'}</p>
                        {result && (
                            <ol className="ipv6-hextets" aria-label="Pełny zapis w ośmiu hekstetach">
                                {groups.map((group, index) => {
                                    const removed = step >= 1 ? group.length - result.shortened[index].length : 0
                                    const lastCollapsed = result.bestStart + result.bestLength - 1
                                    const collapsed = hasCollapsedGroups && index >= result.bestStart && index <= lastCollapsed
                                    return <li key={index} data-collapsed={collapsed}
                                               data-run-start={collapsed && index === result.bestStart}
                                               data-run-end={collapsed && index === lastCollapsed}>
                                        <code><span
                                            className="ipv6-removed">{group.slice(0, removed)}</span>{group.slice(removed)}
                                        </code>
                                        <span>Grupa {index + 1}</span>
                                    </li>
                                })}
                            </ol>
                        )}
                    </div>

                    <div className="ipv6-transform">
                        <ArrowDown size={20} aria-hidden="true"/>
                        {hasCollapsedGroups
                            ?
                            <span>Grupy {result.bestStart + 1}–{result.bestStart + result.bestLength} zastępuje <code>::</code></span>
                            : step === 2 && result ? 'Brak ciągu co najmniej dwóch grup zerowych.' : steps[step].detail}
                    </div>
                    <div className="ipv6-result">
                        <div aria-live="polite">
                            <h4>{step === 2 ? 'Wynik skompresowany' : 'Adres po tym kroku'}</h4>
                            <code ref={resultRef}>{output ?? '—'}</code>
                            {result && <p>{output.length} znaków z {result.values[0].length} w pełnym zapisie</p>}
                        </div>
                        <div className="ipv6-copy">
                            <button type="button" disabled={!output} onClick={copyResult}><Copy size={17}
                                                                                                aria-hidden="true"/> Kopiuj
                                wynik
                            </button>
                            <span role="status">{copyStatus?.value === output ? copyStatus?.text : ''}</span>
                        </div>
                    </div>

                    <Guide>{!result ? 'Sprawdź długość grup i liczbę dwukropków. Po rozwinięciu adres musi zawierać osiem hekstetów.'
                        : step === 0 ? 'Pełny zapis zawiera 32 cyfry szesnastkowe. Pierwsze cztery grupy odpowiadają prefiksowi /64.'
                            : step === 1 ? 'Usunięto ' + (result.values[0].length - output.length) + ' zer wiodących. Grupa złożona z samych zer zachowuje jedną cyfrę.'
                                : hasCollapsedGroups ? 'Skrót zajmuje miejsce ' + result.bestLength + ' grup. Widoczne cyfry i dwukropki zajmują teraz ' + output.length + ' znaków, ale adres nadal ma 128 bitów.'
                                    : 'Nie ma co najmniej dwóch kolejnych grup zerowych. W zapisie kanonicznym nie dodajemy ::.'}</Guide>
                </div>
            </section>

            <Reading lesson={lesson} parts={[1, 2]}/>
            <section>
                <h3>Jak rozpoznać poprawny zapis IPv6?</h3>
                <p className="ipv6-theory">W zapisie szesnastkowym każda jawna grupa ma od jednej do czterech cyfr
                    z zakresu 0–9 i A–F. Wielkość liter nie ma znaczenia. Po rozwinięciu adres musi mieć osiem grup.</p>
                <div className="ipv6-rules">
                    <p><strong>Poprawny zapis.</strong> W <code>2001:db8::5</code> widać trzy grupy.
                        Skrót <code>::</code> uzupełnia pięć brakujących grup zerowych.
                        Adres pętli zwrotnej <code>::1</code> oznacza siedem grup zerowych i końcową jedynkę.</p>
                    <p><strong>Typowe błędy.</strong> W <code>2001:db8::12z</code> znak z wykracza poza zakres HEX.
                        W <code>fd00::7::9</code> dwa skróty uniemożliwiają jednoznaczne odtworzenie położenia zer.</p>
                    <p><strong>Poprawność a skracanie.</strong> Zapis <code>2001:0db8::0005</code> jest poprawny,
                        choć zawiera zbędne zera. Przy ocenie poprawności nie trzeba wymagać najkrótszej postaci.</p>
                </div>
            </section>

            <section>
                <h3>IPv4 i IPv6 — porównanie</h3>
                <p className="ipv6-theory">IPv6 nie ma broadcastu. Na przykład informacje potrzebne do autokonfiguracji
                    host może otrzymać z komunikatów routera, które mogą być wysyłane do grupy multicast.</p>
                <table className="ipv6-comparison">
                    <thead>
                    <tr>
                        <th scope="col">Cecha</th>
                        <th scope="col">IPv4</th>
                        <th scope="col">IPv6</th>
                    </tr>
                    </thead>
                    <tbody>{differences.map(([feature, ipv4, ipv6]) => (
                        <tr key={feature}>
                            <th scope="row">{feature}</th>
                            <td>{ipv4}</td>
                            <td>{ipv6}</td>
                        </tr>
                    ))}</tbody>
                </table>
            </section>
            <WrapUp lesson={lesson}/>
        </div>
    )
}
