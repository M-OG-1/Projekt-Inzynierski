import { getSubnet, parseIPv4 } from './IPv4Lab.jsx'
import './VlsmExercise.css'

const poolStart = parseIPv4('10.42.0.0')
const poolSize = 256
const zones = [
    { key: 'zones.pracownicy', label: 'Pracownicy', required: 50, color: 'staff' },
    { key: 'zones.serwery', label: 'Serwery', required: 25, color: 'servers' },
    { key: 'zones.administracja', label: 'Administracja', required: 10, color: 'admin' },
]

function readSubnet(value) {
    const match = /^([\d.]+)\/(\d{1,2})$/.exec(value.trim())
    if (!match) return null
    const address = parseIPv4(match[1])
    const prefix = Number(match[2])
    if (address === null || prefix > 32) return null

    const { network, broadcast } = getSubnet(address, prefix)
    if (address !== network) return null
    return {
        start: network - poolStart,
        end: broadcast - poolStart + 1,
        capacity: prefix <= 30 ? broadcast - network - 1 : 0,
    }
}

function PoolMap({ allocations }) {
    const boundaries = [...new Set([0, poolSize, ...allocations.flatMap(row => [row.subnet.start, row.subnet.end])])]
        .sort((a, b) => a - b)

    return (
        <section>
            <h2>Mapa puli adresów</h2>
            <div className="vlsm-map">
                {boundaries.slice(0, -1).map((start, index) => {
                    const end = boundaries[index + 1]
                    const owners = allocations.filter(row => row.subnet.start <= start && row.subnet.end >= end)
                    const label = owners.length > 1 ? 'Konflikt' : owners[0]?.label ?? 'Wolne adresy'
                    const range = `10.42.0.${start} – 10.42.0.${end - 1}`
                    return (
                        <div key={start} className={owners.length > 1 ? 'conflict' : owners[0]?.color}
                            style={{ flexBasis: `${100 * (end - start) / poolSize}%` }}
                            title={`${label} · ${range}`}>
                            {end - start >= 32 && <span aria-hidden="true">{label}</span>}
                            <span className="vlsm-sr-only">{label}, {range}</span>
                        </div>
                    )
                })}
            </div>
            <div className="vlsm-bounds"><code>10.42.0.0</code><code>10.42.0.255</code></div>
        </section>
    )
}

export default function VlsmExercise({ answers, busy, onChange, onSubmit }) {
    const rows = zones.map(zone => {
        const value = answers[zone.key] ?? ''
        const subnet = readSubnet(value)
        const inPool = subnet && subnet.start >= 0 && subnet.end <= poolSize
        return { ...zone, value, subnet, inPool }
    })
    const allocations = rows.filter(row => row.inPool)
    const answered = rows.filter(row => row.value.trim()).length

    return (
        <form className="vlsm-exercise" onSubmit={onSubmit}>
            <p>Podziel pulę <code>10.42.0.0/24</code> na trzy rozłączne podsieci.</p>
            <PoolMap allocations={allocations} />
            <div className="vlsm-table">
                <table aria-label="Przydział adresów dla trzech stref">
                    <thead><tr><th>Strefa</th><th>Wymagane hosty</th><th>Podsieć (CIDR)</th><th>Dostępne hosty</th></tr></thead>
                    <tbody>
                        {rows.map(row => {
                            const conflicts = row.inPool ? allocations.filter(other => other.key !== row.key &&
                                row.subnet.start < other.subnet.end && other.subnet.start < row.subnet.end) : []
                            const notice = !row.value.trim() ? '' : !row.subnet ? 'Podaj adres sieci w notacji CIDR.'
                                : !row.inPool ? 'Podsieć wykracza poza pulę.'
                                    : conflicts.length ? `Nakłada się na: ${conflicts.map(other => other.label).join(', ')}.` : ''
                            const feedbackId = `${row.key}-feedback`
                            return (
                                <tr key={row.key}>
                                    <th scope="row">{row.label}</th>
                                    <td>{row.required}</td>
                                    <td>
                                        <input aria-label={`Podsieć: ${row.label}`} value={row.value}
                                            autoComplete="off" spellCheck={false} disabled={busy}
                                            aria-describedby={notice ? feedbackId : undefined}
                                            onChange={event => onChange(row.key, event.target.value)} />
                                        {notice && <small id={feedbackId}>{notice}</small>}
                                    </td>
                                    <td>
                                        {row.subnet?.capacity ?? '—'}
                                        {row.subnet && row.subnet.capacity < row.required && <small>Za mało hostów</small>}
                                    </td>
                                </tr>
                            )
                        })}
                    </tbody>
                </table>
            </div>
            <div className="vlsm-actions">
                <span>Uzupełniono {answered} z {zones.length} stref</span>
                <button type="submit" disabled={busy || answered === 0}>
                    {busy ? 'Sprawdzanie…' : 'Sprawdź rozwiązanie'}
                </button>
            </div>
        </form>
    )
}
