import {Introduction, Reading, Guide, WrapUp} from '../../../wspolne/teoria/LessonGuide.jsx'
import {ipTheory} from '../../teoria.js'
import {useId, useState} from 'react'
import {getIPv4Subnet, parseIPv4} from '../../wspolne/ipv4.js'
import './Ipv4Lesson.css'

const lesson = ipTheory['adresacja-ipv4']

const addressClasses = [
    {
        name: 'A',
        prefix: 8,
        mask: '255.0.0.0',
        range: '1.0.0.0 – 126.255.255.255',
        privateRange: '10.0.0.0/8',
        hosts: 'Duże sieci · 16 777 214 hostów'
    },
    {
        name: 'B',
        prefix: 16,
        mask: '255.255.0.0',
        range: '128.0.0.0 – 191.255.255.255',
        privateRange: '172.16.0.0/12',
        hosts: 'Średnie sieci · 65 534 hosty'
    },
    {
        name: 'C',
        prefix: 24,
        mask: '255.255.255.0',
        range: '192.0.0.0 – 223.255.255.255',
        privateRange: '192.168.0.0/16',
        hosts: 'Małe sieci LAN · 254 hosty'
    },
]

const resultFields = [
    ['network', 'Adres sieci'],
    ['firstHost', 'Pierwszy host'],
    ['lastHost', 'Ostatni host'],
    ['broadcast', 'Broadcast'],
]

const minPrefix = 8
const maxPrefix = 30
const bitPlural = new Intl.PluralRules('pl')
const bitUnits = {one: 'bit', few: 'bity', many: 'bitów'}

function formatBits(count) {
    return `${count} ${bitUnits[bitPlural.select(count)]}`
}

function MaskExplanation({prefix, subnet}) {
    const hostBits = 32 - prefix
    const size = 2 ** hostBits
    return (
        <div className="ipv4-mask-guide">
            <h4>Maska /{prefix} w zapisie binarnym</h4>
            <p>W masce pierwsze {prefix} pozycji zajmują jedynki, a pozostałe zera. Wartości bitów w oktecie
                od lewej to 128, 64, 32, 16, 8, 4, 2 i 1. Sumujemy tylko te, przy których stoi jedynka.</p>
            <div className="ipv4-mask-octets">
                {subnet.mask.split('.').map((octet, index) => {
                    const ones = Math.max(0, Math.min(8, prefix - index * 8))
                    return (
                        <div key={index}>
                            <code><span className="ipv4-network">{'1'.repeat(ones)}</span><span
                                className="ipv4-host">{'0'.repeat(8 - ones)}</span></code>
                            <strong>{octet}</strong>
                        </div>
                    )
                })}
            </div>
            <p><strong>Rozmiar bloku</strong> · 2<sup>{hostBits}</sup> = {size.toLocaleString('pl-PL')} adresów.
                Po odjęciu adresu sieci i broadcastu dla hostów
                pozostaje <strong>{(size - 2).toLocaleString('pl-PL')}</strong>.</p>
            <p>Iloczyn logiczny AND adresu IP i maski daje adres sieci. Bity sieci pozostają bez zmian,
                a wszystkie bity hosta przyjmują wartość 0. Ustawienie ich na 1 daje broadcast.</p>
        </div>
    )
}

export default function Ipv4Lesson() {
    const [input, setInput] = useState('192.168.10.45')
    const [prefix, setPrefix] = useState(24)
    const inputHelpId = useId()
    const octets = parseIPv4(input)
    const subnet = getIPv4Subnet(octets, prefix)
    const fill = (prefix - minPrefix) / (maxPrefix - minPrefix) * 100

    return (
        <div className="ipv4-lesson">
            <Introduction lesson={lesson}/>
            <section>
                <h2>Klasy adresów IPv4 i zakresy prywatne (RFC 1918)</h2>
                <p>Klasy A, B i C opisują historyczny podział IPv4. W CIDR długość prefiksu podajemy po ukośniku. Pula
                    prywatna może obejmować wiele sieci dawnej klasy, jak <code>172.16.0.0/12</code> w klasie B.</p>
                <div className="ipv4-classes">
                    {addressClasses.map(item => (
                        <article key={item.name} className="ipv4-panel ipv4-class" data-address-class={item.name}>
                            <h3>Klasa {item.name} <span>/{item.prefix}</span></h3>
                            <dl>
                                <div>
                                    <dt>Maska domyślna</dt>
                                    <dd><code>{item.mask}</code></dd>
                                </div>
                                <div>
                                    <dt>Zakres</dt>
                                    <dd><code>{item.range}</code></dd>
                                </div>
                                <div>
                                    <dt>Pula prywatna</dt>
                                    <dd><code>{item.privateRange}</code></dd>
                                </div>
                            </dl>
                            <span className="ipv4-badge">{item.hosts}</span>
                        </article>
                    ))}
                </div>
            </section>

            <Reading lesson={lesson} parts={[0, 1]}/>
            <section>
                <h2>Interaktywny eksplorator bitów IPv4 i maski CIDR</h2>
                <div className="ipv4-panel">
                    <h3 className="ipv4-explorer-title">Eksplorator adresu {octets &&
                        <code>{octets.join('.')}/{prefix}</code>}</h3>
                    <div className="ipv4-explorer">
                        <div className="ipv4-controls">
                            <label>Adres IPv4
                                <input type="text" value={input} onChange={event => setInput(event.target.value)}
                                       spellCheck={false} autoComplete="off"
                                       aria-invalid={!octets} aria-describedby={inputHelpId}/>
                            </label>
                            <p id={inputHelpId} className={octets ? '' : 'ipv4-invalid'}>
                                {octets ? 'Cztery oktety po 8 bitów.' : 'Wpisz cztery liczby od 0 do 255 rozdzielone kropkami, bez zer wiodących.'}
                            </p>
                            <label>Prefiks CIDR <code>/{prefix}</code>
                                <input type="range" min={minPrefix} max={maxPrefix} step="1" value={prefix}
                                       style={{'--ipv4-range-fill': `${fill}%`}}
                                       onChange={event => setPrefix(Number(event.target.value))}
                                       aria-valuetext={`/${prefix}, maska ${subnet.mask}`}/>
                            </label>
                            <div className="ipv4-range-labels"><span>/{minPrefix}</span><span>/{maxPrefix}</span></div>
                            <p>Maska dziesiętna: <code>{subnet.mask}</code></p>
                        </div>

                        <div>
                            <h4>Adres IPv4 w zapisie binarnym</h4>
                            <div className="ipv4-legend">
                                <span className="ipv4-network">Sieć: {formatBits(prefix)}</span>
                                <span className="ipv4-host">Host: {formatBits(32 - prefix)}</span>
                            </div>
                            <ol className="ipv4-octets">
                                {Array.from({length: 4}, (_, index) => {
                                    const octet = octets?.[index]
                                    const bits = octet === undefined ? '········' : octet.toString(2).padStart(8, '0')
                                    const networkCount = Math.max(0, Math.min(8, prefix - index * 8))
                                    return (
                                        <li key={index}>
                                            <span>Oktet {index + 1}{octet !== undefined && ` (${octet})`}</span>
                                            <span className="ipv4-bits" role="img"
                                                  aria-label={`${octet === undefined ? 'Brak wartości' : bits}. Bity sieci: ${networkCount}. Bity hosta: ${8 - networkCount}.`}>
                                                {Array.from(bits, (bit, position) => (
                                                    <span key={position} aria-hidden="true"
                                                          className={position < networkCount ? 'ipv4-network' : 'ipv4-host'}>{bit}</span>
                                                ))}
                                            </span>
                                        </li>
                                    )
                                })}
                            </ol>
                        </div>

                        <div>
                            <h4>Parametry podsieci</h4>
                            <dl className="ipv4-results" aria-live="polite">
                                {resultFields.map(([key, label]) => (
                                    <div key={key}>
                                        <dt>{label}</dt>
                                        <dd><code>{subnet[key] ?? '—'}</code></dd>
                                    </div>
                                ))}
                            </dl>
                        </div>
                    </div>
                    <MaskExplanation prefix={prefix} subnet={subnet}/>
                </div>
            </section>

            <Guide>{!octets ? 'Wpisz cztery oktety od 0 do 255. Dopiero poprawny adres można porównać z granicami podsieci.'
                : octets.join('.') === subnet.network ? 'Wszystkie bity hosta są zerami. To adres sieci, więc nie przypisuj go stanowisku.'
                    : octets.join('.') === subnet.broadcast ? 'Wszystkie bity hosta mają wartość 1. To adres rozgłoszeniowy tej podsieci.'
                        : 'Adres mieści się między ' + subnet.firstHost + ' a ' + subnet.lastHost + '. Przy /' + prefix + ' pozostaje ' + (32 - prefix) + ' bitów hosta. Zwykła podsieć tej wielkości ma ' + (2 ** (32 - prefix) - 2).toLocaleString('pl-PL') + ' miejsc dla hostów.'}</Guide>
            <Reading lesson={lesson} parts={[2]}/>
            <Reading lesson={lesson} context/>
            <section>
                <h2>Obliczenia krok po kroku · <code>192.168.20.150/26</code></h2>
                <ol className="ipv4-panel ipv4-calculation">
                    <li><strong>Maska.</strong> Po trzech pełnych oktetach zostają dwie jedynki.
                        Ostatni oktet <code>11000000</code> to 128 + 64 = 192. Maska wynosi <code>255.255.255.192</code>.
                    </li>
                    <li><strong>Sieć.</strong> Skok w ostatnim oktecie to 256 − 192 = 64. Bloki zaczynają się od 0, 64,
                        128 i 192.
                        Liczba 150 należy do bloku rozpoczynającego się od <code>192.168.20.128</code>.
                    </li>
                    <li><strong>Broadcast.</strong> Ostatni adres jest o jeden mniejszy od początku kolejnego bloku.
                        128 + 64 − 1 = 191, więc broadcast to <code>192.168.20.191</code>.
                    </li>
                    <li><strong>Hosty.</strong> Pierwszy adres to adres sieci + 1, ostatni to broadcast − 1.
                        Zakres <code>192.168.20.129 – 192.168.20.190</code> obejmuje 62 hosty.
                    </li>
                </ol>
            </section>

            <Reading lesson={lesson} parts={[3]}/>
            <WrapUp lesson={lesson}/>
        </div>
    )
}
