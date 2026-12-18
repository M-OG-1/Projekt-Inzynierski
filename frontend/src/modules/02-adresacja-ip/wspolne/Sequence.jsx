import {useState} from 'react'
import {Monitor, Server} from 'lucide-react'
import './Communication.css'

export default function Sequence({steps, peer, client = 'Klient · .10', network = '192.168.1.0/24'}) {
    const [index, setIndex] = useState(0)
    const step = steps[index]
    const last = index === steps.length - 1
    return <div className="protocol-simulation-body">
        <div className="pl-stage">
            <div className="protocol-endpoints">
                <div><Monitor/><strong>{client}</strong></div>
                <small>{network}</small>
                <div><Server/><strong>{peer}</strong></div>
            </div>
            <ol>
                {steps.map(({name, direction}, i) => <li key={i + name}>
                    <button type="button" data-way={direction} aria-current={index === i ? 'step' : undefined}
                            data-past={i < index} onClick={() => setIndex(i)}>
                        <span>{i + 1}. {name}</span>
                        {direction !== 'local' && <i aria-hidden="true"><b/></i>}
                        <small className="pl-sr">{{
                            send: 'Od klienta',
                            back: 'Do klienta',
                            lost: 'Utrata danych',
                            local: 'Zdarzenie lokalne'
                        }[direction]}</small>
                    </button>
                </li>)}
            </ol>
        </div>
        <div className="protocol-detail">
            <div aria-live="polite">
                <div className="pl-row"><b>Krok {index + 1} z {steps.length}</b>
                    <progress value={index + 1} max={steps.length}/>
                </div>
                <h4>{step.name}</h4>
                <code>{step.packet}</code>
                <p>{step.note}</p>
            </div>
            <div className="protocol-controls">
                <button type="button" disabled={!index} onClick={() => setIndex(index - 1)}>← Wstecz</button>
                <button type="button" className="protocol-next" onClick={() => setIndex(last ? 0 : index + 1)}>
                    {last ? 'Od początku' : 'Następny krok →'}
                </button>
            </div>
        </div>
    </div>
}

