import {Introduction, Reading, Guide, WrapUp} from '../../../wspolne/teoria/LessonGuide.jsx'
import {ipTheory} from '../../teoria.js'
import {useState} from 'react'
import {ArrowDownWideNarrow, Binary, Calculator, Link2, Shield} from 'lucide-react'
import {addressAt, plans, poolSize} from './subnetPlan.js'
import './SubnettingLesson.css'

const lesson = ipTheory['adresacja-podsieci']

const steps = [
    {
        Icon: ArrowDownWideNarrow,
        title: 'Sortowanie',
        text: 'Zacznij od podsieci, która potrzebuje najwięcej hostów. Tutaj kolejność to 50, 25, 10 i 2.',
        badge: 'Najpierw największe sieci'
    },
    {
        Icon: Binary,
        title: 'Dobór maski',
        text: <>Znajdź najmniejsze <var>h</var>, dla którego 2<sup>h</sup> − 2 ≥ liczba potrzebnych hostów. Prefiks
            wynosi 32 − <var>h</var>.</>,
        badge: 'Minimalny rozmiar bloku'
    },
    {
        Icon: Calculator,
        title: 'Wyznaczenie skoku',
        text: 'W tej puli /24 skok to 256 minus ostatni oktet maski. Pierwszy blok ma 64 adresy, więc obejmuje .0–.63.',
        badge: 'Skoki 64, 32, 16 i 4'
    },
    {
        Icon: Link2,
        title: 'Kolejna podsieć',
        text: 'Dodaj 1 do adresu rozgłoszeniowego poprzedniej podsieci. Po bloku .0–.63 kolejna podsieć zaczyna się od .64.',
        badge: 'Rozłączne zakresy'
    },
]

const actions = [
    {id: 'binary', label: 'Pokaż zapis binarny'},
    {id: 'ping', label: 'Przykład odpowiedzi ping'},
    {id: 'table', label: 'Pokaż tabelę przydziału'},
]

function addressRange(segment) {
    return `${addressAt(segment.start)} – ${addressAt(segment.start + segment.size - 1)}`
}

function toBinary(address) {
    return address.split('.').map(part => Number(part).toString(2).padStart(8, '0')).join('.')
}

function AddressBar({label, segments, selectedId, onSelect}) {
    return (
        <div className="subnet-bar" role="group" aria-label={label}>
            {segments.map(segment => (
                <button key={segment.id} type="button" className="subnet-segment" data-segment={segment.id}
                        style={{'--segment-size': segment.size}} aria-pressed={selectedId === segment.id}
                        aria-label={`${segment.label}, ${segment.size} adresów, ${addressRange(segment)}`}
                        onClick={() => onSelect(segment.id)}>
                    {segment.size >= 32 && <span>{segment.label}</span>}
                </button>
            ))}
        </div>
    )
}

function AllocationTable({mode, allocations}) {
    return (
        <div className="subnet-table" tabIndex={0} role="region" aria-label={`Tabela przydziału ${mode}`}>
            <table>
                <caption>Przydział adresów {mode}</caption>
                <thead>
                <tr>
                    <th scope="col">Podsieć</th>
                    <th scope="col">Adres sieci</th>
                    <th scope="col">Maska</th>
                    <th scope="col">Hosty</th>
                    <th scope="col">Broadcast</th>
                </tr>
                </thead>
                <tbody>{allocations.map(segment => (
                    <tr key={segment.id}>
                        <th scope="row">{segment.label}</th>
                        <td><code>{segment.network}/{segment.prefix}</code></td>
                        <td><code>{segment.mask}</code></td>
                        <td><code>{segment.firstHost} – {segment.lastHost}</code></td>
                        <td><code>{segment.broadcast}</code></td>
                    </tr>
                ))}</tbody>
            </table>
        </div>
    )
}

export default function SubnettingLesson() {
    const [mode, setMode] = useState('VLSM')
    const [selectedId, setSelectedId] = useState('it')
    const [action, setAction] = useState(null)
    const comparing = mode === 'FLSM'
    const {allocations, segments} = plans[mode]
    const selected = segments.find(segment => segment.id === selectedId)
    const isFree = selected.id === 'free'

    function selectSegment(id) {
        setSelectedId(id)
        if (id === 'free' && action === 'ping') setAction(null)
    }

    function changeMode(nextMode) {
        setMode(nextMode)
        if (nextMode === 'FLSM' && isFree) setSelectedId('it')
    }

    const pingResult = !isFree && [
        `Ping z ${selected.firstHost} do ${selected.lastHost}`,
        `Odpowiedź od ${selected.lastHost} · ICMP Echo Reply 1`,
        `Odpowiedź od ${selected.lastHost} · ICMP Echo Reply 2`,
        '2 wysłane · 2 odebrane · 0% strat',
    ].join('\n')

    return (
        <div className="subnet-lesson">
            <Introduction lesson={lesson}/>
            <Reading lesson={lesson} parts={[0, 1]}/>
            <section>
                <h3>Projektowanie VLSM krok po kroku</h3>
                <p>W FLSM każda podsieć ma tę samą maskę. Cztery bloki <code>/26</code> zajęłyby całą
                    pulę <code>/24</code>. W VLSM dobieramy maskę osobno dla każdego działu i
                    zostaje <strong>{plans.VLSM.free} wolnych adresów</strong>.</p>
                <ol className="subnet-steps">
                    {steps.map(({Icon, title, text, badge}, index) => (
                        <li key={title} className="subnet-panel subnet-step">
                            <h4><Icon size={18} aria-hidden="true"/> {index + 1}. {title}</h4>
                            <p>{text}</p>
                            <span>{badge}</span>
                        </li>
                    ))}
                </ol>
                <aside className="subnet-panel subnet-note">
                    <strong>Przykład · dwa działy w puli 10.0.4.0/24</strong>
                    <p>Dla 18 hostów blok 16 adresów jest za mały. Następna potęga dwójki to 32, czyli 5 bitów hosta.
                        Prefiks wynosi 32 − 5 = <code>/27</code>, maska <code>255.255.255.224</code>.
                        Blok obejmuje <code>10.0.4.0 – 10.0.4.31</code>, a hosty zajmują zakres od .1 do .30.</p>
                    <p>Dla 6 hostów potrzeba 8 adresów, czyli <code>/29</code> z maską <code>255.255.255.248</code>.
                        Pierwszy wolny adres .32 leży na granicy bloku, bo 32 dzieli się przez 8.
                        Sieć to <code>10.0.4.32</code>, hosty od .33 do .38, a broadcast to <code>10.0.4.39</code>.</p>
                </aside>
            </section>

            <Reading lesson={lesson} parts={[2, 3]}/>
            <section>
                <div className="subnet-visualizer-heading">
                    <h3>Wizualizator podziału puli <code>192.168.1.0/24</code></h3>
                    <div className="subnet-mode" role="group" aria-label="Tryb wizualizatora">
                        <button type="button" aria-pressed={!comparing} onClick={() => changeMode('VLSM')}>VLSM</button>
                        <button type="button" aria-pressed={comparing} onClick={() => changeMode('FLSM')}>Porównaj z
                            FLSM
                        </button>
                    </div>
                </div>
                <p>Blok CIDR zaczyna się na granicy wyznaczonej przez jego rozmiar. Blok <code>/26</code> zajmuje 64
                    adresy, więc w tej puli może zaczynać się
                    od <code>.0</code>, <code>.64</code>, <code>.128</code> lub <code>.192</code>.</p>
                <p>Pasek obejmuje {poolSize} adresów. Kliknij segment lub jego kartę, aby sprawdzić szczegóły.</p>
                {comparing && (
                    <div className="subnet-comparison">
                        <h4>VLSM · przydzielono {poolSize - plans.VLSM.free} z {poolSize} adresów</h4>
                        <AddressBar label="Pasek porównawczy VLSM" segments={plans.VLSM.segments}
                                    selectedId={selectedId}
                                    onSelect={id => {
                                        setMode('VLSM');
                                        selectSegment(id)
                                    }}/>
                        <h4>FLSM · przydzielono {poolSize - plans.FLSM.free} z {poolSize} adresów</h4>
                    </div>
                )}
                <AddressBar label={`Proporcjonalny pasek ${mode}`} segments={segments} selectedId={selectedId}
                            onSelect={selectSegment}/>
                {comparing && (
                    <p className="subnet-mode-result" role="status">
                        FLSM zajmuje o <strong>{plans.VLSM.free - plans.FLSM.free} adresów więcej</strong>.
                        Zapas adresów dla hostów wewnątrz przydzielonych podsieci wynosi {plans.FLSM.spareHosts} w FLSM
                        i {plans.VLSM.spareHosts} w VLSM.
                    </p>
                )}
                <div className="subnet-labels" role="group" aria-label={`Segmenty ${mode}`}>
                    {segments.map(segment => (
                        <button key={segment.id} type="button" className="subnet-choice" data-segment={segment.id}
                                aria-pressed={selectedId === segment.id} onClick={() => selectSegment(segment.id)}>
                            <strong><i aria-hidden="true"/>{segment.label}</strong>
                            <code>.{segment.start}–.{segment.start + segment.size - 1}</code>
                            <span>{segment.hosts ? `/${segment.prefix} · ${segment.hosts} wymaganych / ${segment.capacity} dostępnych` : `${segment.size} adresów`}</span>
                        </button>
                    ))}
                </div>

                <div className="subnet-panel subnet-inspector">
                    <div>
                        <h4>Wybrany segment · {selected.label}</h4>
                        {isFree ? (
                            <p><code>{addressRange(selected)}</code><br/>{selected.size} adresów do dalszego podziału na
                                podsieci.</p>
                        ) : (
                            <dl className="subnet-details">
                                <div>
                                    <dt>Adres sieci</dt>
                                    <dd><code>{selected.network}/{selected.prefix}</code></dd>
                                </div>
                                <div>
                                    <dt>Maska dziesiętna</dt>
                                    <dd><code>{selected.mask}</code></dd>
                                </div>
                                <div>
                                    <dt>Zakres hostów</dt>
                                    <dd><code>{selected.firstHost} – {selected.lastHost}</code></dd>
                                </div>
                                <div>
                                    <dt>Broadcast</dt>
                                    <dd><code>{selected.broadcast}</code></dd>
                                </div>
                                <div>
                                    <dt>Maks. liczba hostów</dt>
                                    <dd>{selected.capacity}</dd>
                                </div>
                                <div>
                                    <dt>Rozmiar bloku (skok)</dt>
                                    <dd>{selected.size}</dd>
                                </div>
                            </dl>
                        )}
                        {selected.id === 'wan' && (
                            <aside className="subnet-isolation">
                                <strong><Shield size={16} aria-hidden="true"/> Izolacja i ACL</strong>
                                <p>W planie VLSM maska <code>/30</code> daje po jednym użytecznym adresie dla R1 i R2.
                                    Dostęp kontrolują ACL lub zapora. Sama maska wyznacza zakres adresów.</p>
                            </aside>
                        )}
                    </div>
                    <div className="subnet-tools">
                        <h4>Szczegóły podziału</h4>
                        <div className="subnet-actions" role="group" aria-label="Narzędzia podglądu">
                            {actions.filter(({id}) => !isFree || id !== 'ping').map(({id, label}) => (
                                <button key={id} type="button"
                                        aria-pressed={action === id}
                                        onClick={() => setAction(id)}>
                                    {label}
                                </button>
                            ))}
                        </div>
                        <div className="subnet-console" aria-live="polite">
                            {!action &&
                                <p>{isFree ? 'Zobacz zapis binarny granic wolnej puli lub tabelę przydziału. Przykład ping jest dostępny po wybraniu przydzielonej podsieci.' : 'Wybierz narzędzie, aby zobaczyć wynik.'}</p>}
                            {action === 'binary' && <dl className="subnet-binary">
                                <div>
                                    <dt>{isFree ? 'Pierwszy adres puli' : 'Sieć'}</dt>
                                    <dd><code>{toBinary(isFree ? addressAt(selected.start) : selected.network)}</code></dd>
                                </div>
                                <div>
                                    <dt>{isFree ? 'Ostatni adres puli' : 'Maska'}</dt>
                                    <dd><code>{toBinary(isFree ? addressAt(selected.start + selected.size - 1) : selected.mask)}</code></dd>
                                </div>
                            </dl>}
                            {action === 'ping' && <>
                                <p>Symulacja ICMP przy działającym łączu i dozwolonych odpowiedziach Echo</p>
                                <pre>{pingResult}</pre>
                            </>}
                            {action === 'table' && <AllocationTable mode={mode} allocations={allocations}/>}
                        </div>
                    </div>
                </div>
            </section>

            <Guide>{isFree ? 'Pula ma ' + selected.size + ' adresów. Nie jest jednym blokiem CIDR. Najbliższa granica bloku /27 wypada na .128.'
                : selected.label + ' · ' + mode + ' · /' + selected.prefix + '. Po przydzieleniu adresów zostaje ' + (selected.capacity - selected.hosts) + ' wolnych miejsc w tej podsieci. Poza przydzielonymi blokami pozostaje ' + plans[mode].free + ' adresów.'}</Guide>
            <Reading lesson={lesson} context/>
            <aside className="subnet-panel subnet-note">
                <strong>Dlaczego dla 14 hostów wystarczy /28?</strong>
                <p>Prefiks /28 zostawia 4 bity na część hosta. Z 16 adresów dwa są zarezerwowane
                    na adres sieci i broadcast, więc dla urządzeń pozostaje 14. Przy /27 byłoby ich 30.</p>
            </aside>
            <WrapUp lesson={lesson}/>
        </div>
    )
}
