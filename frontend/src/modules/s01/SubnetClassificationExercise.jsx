import { useState } from 'react'
import { Monitor, Router } from 'lucide-react'
import './SubnetClassificationExercise.css'

const roles = [
    { key: 'network', label: 'Adres sieci' },
    { key: 'host', label: 'Host' },
    { key: 'broadcast', label: 'Broadcast' },
    { key: 'outside', label: 'Poza podsiecią' },
]

const prefix = 24
const classificationPrefix = 'classification.'
const addressDragType = 'application/x-subnet-address'

export default function SubnetClassificationExercise({ fields, answers, busy, onChange, onSubmit }) {
    const [selected, setSelected] = useState(null)
    const [dragged, setDragged] = useState(null)
    const [dropTarget, setDropTarget] = useState(null)
    const [showConfig, setShowConfig] = useState(true)
    const network = fields.filter(field => answers[field.key] === 'network')
    const broadcast = fields.filter(field => answers[field.key] === 'broadcast')
    const assigned = fields.filter(field => answers[field.key]).length

    function assign(key, role) {
        onChange(key, role)
        setSelected(null)
    }

    function finishDrag() {
        setDragged(null)
        setDropTarget(null)
    }

    function dropHandlers(role) {
        return {
            onDragOver(event) {
                if (busy || !dragged || !event.dataTransfer.types.includes(addressDragType)) return
                event.preventDefault()
                event.dataTransfer.dropEffect = 'move'
                setDropTarget(role)
            },
            onDragLeave(event) {
                if (!event.currentTarget.contains(event.relatedTarget)) {
                    setDropTarget(current => current === role ? null : current)
                }
            },
            onDrop(event) {
                if (busy || !dragged || event.dataTransfer.getData(addressDragType) !== dragged) return
                event.preventDefault()
                if ((answers[dragged] ?? '') !== role) assign(dragged, role)
                finishDrag()
            },
        }
    }

    function submit(event) {
        event.preventDefault()
        if (busy) return

        const networkAddress = network.length === 1 ? network[0].key.slice(classificationPrefix.length) : ''
        const broadcastAddress = broadcast.length === 1 ? broadcast[0].key.slice(classificationPrefix.length) : ''

        onSubmit({
            ...answers,
            network: networkAddress ? `${networkAddress}/${prefix}` : '',
            broadcast: broadcastAddress,
        })
    }

    function addressButton(field) {
        const address = field.key.slice(classificationPrefix.length)
        return (
            <button type="button" className="subnet-tile" key={field.key} disabled={busy}
                aria-pressed={selected === field.key}
                draggable={!busy}
                onDragStart={event => {
                    event.dataTransfer.setData(addressDragType, field.key)
                    event.dataTransfer.effectAllowed = 'move'
                    setDragged(field.key)
                }}
                onDragEnd={finishDrag}
                onClick={() => setSelected(selected === field.key ? null : field.key)}>
                {address}
            </button>
        )
    }

    return (
        <form className="subnet-exercise" onSubmit={submit}>
            <p>Ustaw maskę PC-01 i przypisz adresom role.</p>
            <div className="subnet-workbench">
                <div className="subnet-topology" role="group" aria-label="Topologia sieci">
                    <button className="subnet-device" type="button" aria-expanded={showConfig}
                        onClick={() => setShowConfig(!showConfig)}>
                        <Monitor size={40} aria-hidden="true" />
                        <strong>PC-01</strong>
                        <code>192.168.10.25/{prefix}</code>
                    </button>
                    <span className="subnet-cable" aria-hidden="true" />
                    <div className="subnet-device">
                        <Router size={40} aria-hidden="true" />
                        <strong>SW-01</strong>
                    </div>
                </div>
                <div className="subnet-config" hidden={!showConfig}>
                    <h3>Konfiguracja IP</h3>
                    <dl><dt>Adres IPv4</dt><dd><code>192.168.10.25</code></dd></dl>
                    <label>
                        Maska dziesiętna
                        <input value={answers.mask ?? ''} disabled={busy} placeholder="Wpisz maskę"
                            autoComplete="off" spellCheck={false} onChange={event => onChange('mask', event.target.value)} />
                    </label>
                </div>
            </div>

            <section>
                <h3>Przypisz adresy</h3>
                <p>Przeciągnij adres do strefy albo kliknij adres, a potem jego rolę.</p>
                <div className="subnet-tiles subnet-pool" data-drop-active={dropTarget === ''} {...dropHandlers('')}>
                    {dragged && assigned === fields.length && <span>Upuść tutaj, aby cofnąć przypisanie</span>}
                    {fields.filter(field => !answers[field.key]).map(addressButton)}
                </div>
                <div className="subnet-roles">
                    {roles.map(role => (
                        <div className="subnet-role" key={role.key} data-drop-active={dropTarget === role.key}
                            {...dropHandlers(role.key)}>
                            <button type="button" className="subnet-role-action" aria-disabled={!selected || busy}
                                onClick={() => { if (selected && !busy) assign(selected, role.key) }}>
                                {role.label}
                            </button>
                            <div className="subnet-tiles">
                                {fields.filter(field => answers[field.key] === role.key).map(addressButton)}
                            </div>
                        </div>
                    ))}
                </div>
                {selected && answers[selected] && (
                    <button className="subnet-reset" type="button" disabled={busy} onClick={() => assign(selected, '')}>
                        Cofnij przypisanie
                    </button>
                )}
            </section>
            <div className="subnet-footer">
                <span role="status">Przypisano {assigned} z {fields.length}. Wybierz po jednym adresie sieci i broadcast.</span>
                <button type="submit" disabled={busy}>
                    {busy ? 'Sprawdzanie…' : 'Sprawdź rozwiązanie'}
                </button>
            </div>
        </form>
    )
}
