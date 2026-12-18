import {Introduction, Reading, Guide, WrapUp} from '../../../wspolne/teoria/LessonGuide.jsx'
import {networkTheory} from '../../teoria.js'
import {useState} from 'react'
import {ArrowLeft, ArrowLeftRight, ArrowRight, Cable, TriangleAlert} from 'lucide-react'
import TopologyDiagram from '../../wspolne/topologie/TopologyDiagram.jsx'
import {topologies} from '../../wspolne/topologie/topologyModels.js'

function findRoute(topology, brokenLink) {
    const queue = [['A']]
    const visited = new Set(['A'])
    for (const route of queue) {
        const node = route.at(-1)
        if (node === 'B') return route

        topology.links.forEach(([from, to], index) => {
            if (index === brokenLink) return
            const next = from === node ? to : !topology.directed && to === node ? from : null
            if (next && !visited.has(next)) {
                visited.add(next)
                queue.push([...route, next])
            }
        })
    }
    return []
}

function joins([from, to], start, end) {
    return (from === start && to === end) || (from === end && to === start)
}

const lesson = networkTheory['podstawy-topologie']

export default function TopologyLesson() {
    const [selected, setSelected] = useState('star')
    const [broken, setBroken] = useState(false)
    const [step, setStep] = useState(0)
    const topology = topologies.find(item => item.id === selected)
    const originalRoute = findRoute(topology, -1)
    const brokenLink = broken ? topology.links.findIndex(link => joins(link, originalRoute[0], originalRoute[1])) : -1
    const route = broken ? findRoute(topology, brokenLink) : originalRoute
    const lastStep = Math.max(0, route.length - 1)
    const activeLink = step > 0 ? topology.links.findIndex(link => joins(link, route[step - 1], route[step])) : -1

    function selectTopology(id) {
        setSelected(id)
        setBroken(false)
        setStep(0)
    }

    return (
        <div className="topology-lesson">
            <Introduction lesson={lesson}/>
            <section aria-label="Topologie fizyczne">
                <h3>Przegląd topologii fizycznych</h3>
                <div className="topology-grid">
                    {topologies.map(item => (
                        <article className="topology-card" key={item.id}>
                            <TopologyDiagram topology={item}/>
                            <div className="topology-card-copy">
                                <h4>{item.title}</h4>
                                <p>{item.description}</p>
                                <span className="topology-tag" data-tone={item.tone}>{item.tag}</span>
                            </div>
                        </article>
                    ))}
                </div>
            </section>

            <Reading lesson={lesson} parts={[1, 2]}/>
            <Reading lesson={lesson} parts={[3]}/>
            <section aria-label="Topologia fizyczna i logiczna">
                <h3>Topologia fizyczna a logiczna</h3>
                <div className="topology-comparison">
                    <div className="topology-physical">
                        <Cable size={21} aria-hidden="true"/>
                        <div>
                            <h4>Fizyczna</h4>
                            <p>Pokazuje, jak ułożono kable. Kable zbiegające się do huba tworzą fizyczną gwiazdę.</p>
                        </div>
                    </div>
                    <div className="topology-logical">
                        <ArrowLeftRight size={21} aria-hidden="true"/>
                        <div>
                            <h4>Logiczna</h4>
                            <p>Pokazuje, jak płyną dane. Hub powiela sygnał na pozostałe porty, więc hosty współdzielą
                                medium jak w magistrali.</p>
                        </div>
                    </div>
                </div>
            </section>

            <Reading lesson={lesson} parts={[0]} context/>
            <section className="topology-panel" aria-label="Symulacja przepływu ramki">
                <div className="topology-simulator-header">
                    <h3>Przepływ ramki od A do B</h3>
                    <div className="topology-buttons" role="group" aria-label="Topologia w symulacji">
                        {topologies.map(item => (
                            <button key={item.id} type="button" aria-pressed={selected === item.id}
                                    onClick={() => selectTopology(item.id)}>{item.title}</button>
                        ))}
                    </div>
                </div>
                <div className="topology-simulation">
                    <TopologyDiagram topology={topology} activeLink={activeLink}
                                     brokenLink={brokenLink} currentNode={route[step]} frameFrom={route[step - 1]}
                                     showLabels/>
                    <div className="topology-simulation-controls">
                        <p role="status">
                            {route.length === 0 ? 'Brak drogi z A do B po przerwaniu łącza.'
                                : step === lastStep ? 'Ramka dotarła do B.'
                                    : 'Krok ' + step + ' z ' + lastStep + ' · ' + (step === 0 ? 'Ramka gotowa w A.' : 'Ramka jest w ' + route[step] + '.')}
                        </p>
                        <div className="topology-buttons">
                            <button className="topology-next" type="button" disabled={step >= lastStep}
                                    onClick={() => setStep(step + 1)}>
                                Następny krok <ArrowRight size={15} aria-hidden="true"/>
                            </button>
                            <button type="button" disabled={step === 0} onClick={() => setStep(step - 1)}>
                                <ArrowLeft size={15} aria-hidden="true"/> Wstecz
                            </button>
                            <button className="topology-fault" type="button" onClick={() => {
                                setBroken(!broken)
                                setStep(0)
                            }}>
                                <TriangleAlert size={15} aria-hidden="true"/>
                                {broken ? 'Przywróć łącze' : 'Przerwij pierwsze łącze'}
                            </button>
                        </div>
                    </div>
                </div>
                <p>
                    {selected === 'bus' ? 'Punkty M oznaczają miejsca na wspólnym przewodzie. Animacja śledzi sygnał w stronę B.'
                        : selected === 'ring' ? 'W tym modelu ramka porusza się w kierunku A → C → B → D → A.'
                            : selected === 'mesh' ? 'Model zakłada, że węzły pośrednie przekazują ramki. Po awarii może pojawić się droga zastępcza.'
                                : 'Niebieski odcinek wskazuje aktualny krok ramki. Czerwone przerywane łącze oznacza przerwę.'}
                </p>
                <Guide>{!route.length ? 'Po przerwaniu łącza w tym modelu nie ma drogi od A do B. Inne pary urządzeń mogą nadal mieć łączność.'
                    : broken ? 'Zapasowa droga to ' + route.join(' → ') + '. Model zakłada, że węzły potrafią przekazać ruch nową trasą.'
                        : 'Trasa w modelu to ' + route.join(' → ') + '. Pokonane odcinki: ' + step + ' z ' + lastStep + '. Liczba odcinków nie określa sama w sobie czasu transmisji.'}</Guide>
            </section>
            <WrapUp lesson={lesson}/>
        </div>
    )
}
