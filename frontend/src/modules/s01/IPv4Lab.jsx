import { useId, useState } from 'react'
import { ArrowRight } from 'lucide-react'

export function parseIPv4(input) {
    const text = input.trim()
    if (!/^(?:0|[1-9]\d{0,2})(?:\.(?:0|[1-9]\d{0,2})){3}$/.test(text)) return null

    const octets = text.split('.').map(Number)
    if (octets.some(octet => octet > 255)) return null
    return octets.reduce((address, octet) => address * 256 + octet, 0)
}

function formatIPv4(address) {
    return [24, 16, 8, 0].map(shift => (address >>> shift) & 255).join('.')
}

export function getSubnet(address, prefix) {
    const size = 2 ** (32 - prefix)
    const network = Math.floor(address / size) * size
    const broadcast = network + size - 1
    return { network, broadcast }
}

function IPv4Field({ label, value, onChange, invalid }) {
    const id = useId()

    return (
        <div className="addressing-field">
            <label htmlFor={id}>{label}</label>
            <input
                id={id}
                value={value}
                onChange={event => onChange(event.target.value)}
                inputMode="decimal"
                autoComplete="off"
                spellCheck={false}
                aria-invalid={invalid || undefined}
                aria-describedby={invalid ? `${id}-error` : undefined}
            />
            {invalid && <small id={`${id}-error`}>Wpisz poprawny IPv4, np. 192.168.10.25.</small>}
        </div>
    )
}

export function SubnetLab() {
    const [input, setInput] = useState('192.168.10.25')
    const [prefix, setPrefix] = useState(24)
    const address = parseIPv4(input)
    const bits = address?.toString(2).padStart(32, '0')
    const subnet = address === null ? null : getSubnet(address, prefix)

    return (
        <section className="addressing-lab">
            <h3>Podział adresu IPv4</h3>
            <div className="addressing-lab-controls">
                <IPv4Field label="Adres IPv4" value={input} onChange={setInput} invalid={address === null} />
                <fieldset className="addressing-prefix">
                    <legend>Prefiks</legend>
                    <div>
                        {[24, 26].map(value => (
                            <button key={value} type="button" aria-pressed={prefix === value} onClick={() => setPrefix(value)}>
                                /{value}
                            </button>
                        ))}
                    </div>
                </fieldset>
            </div>

            {subnet && (
                <>
                    <div className="addressing-bits" role="img" aria-label={`Zapis binarny ${bits}. Pierwsze ${prefix} bitów to sieć.`}>
                        {bits.match(/.{8}/g).map((octet, row) => (
                            <span className="addressing-octet" key={row}>
                                {[...octet].map((bit, column) => (
                                    <span key={column} className={row * 8 + column < prefix ? 'is-network' : 'is-host'}>{bit}</span>
                                ))}
                            </span>
                        ))}
                    </div>
                    <p className="addressing-bit-legend"><span>{prefix} bitów sieci</span><span>{32 - prefix} bitów hosta</span></p>
                    <dl className="addressing-subnet-results" aria-live="polite">
                        <div><dt>Adres sieci</dt><dd>{formatIPv4(subnet.network)}/{prefix}</dd></div>
                        <div><dt>Broadcast</dt><dd>{formatIPv4(subnet.broadcast)}</dd></div>
                        <div><dt>Zakres hostów</dt><dd>{formatIPv4(subnet.network + 1)} – {formatIPv4(subnet.broadcast - 1)}</dd></div>
                    </dl>
                </>
            )}
        </section>
    )
}

const sourceAddress = '192.168.10.25'
const gatewayAddress = '192.168.10.1'
const localNetwork = getSubnet(parseIPv4(sourceAddress), 24).network

export function PacketRouteLab() {
    const [input, setInput] = useState('192.168.20.14')
    const address = parseIPv4(input)
    const isLocal = address !== null && getSubnet(address, 24).network === localNetwork
    const isSource = address === parseIPv4(sourceAddress)
    const isReserved = address === localNetwork || address === localNetwork + 255 || address === 0 || address >= 224 * 2 ** 24
    const canShowRoute = address !== null && !isSource && !isReserved

    return (
        <section className="addressing-lab">
            <h3>Jaki będzie pierwszy skok?</h3>
            <p>Host ma adres <code>{sourceAddress}/24</code> i bramę domyślną <code>{gatewayAddress}</code>.</p>
            <IPv4Field label="Adres docelowy" value={input} onChange={setInput} invalid={address === null} />
            {canShowRoute && (
                <ol className="addressing-route">
                    <li><span>Host</span><code>{sourceAddress}</code></li>
                    <li><ArrowRight size={18} aria-hidden="true" /><div>
                        <span>{isLocal ? 'Cel w podsieci' : 'Brama domyślna'}</span>
                        <code>{isLocal ? formatIPv4(address) : gatewayAddress}</code>
                    </div></li>
                </ol>
            )}
            {address !== null && (
                <p className="addressing-route-result" role="status">
                    {isSource ? 'To adres własny hosta. Pakiet nie opuszcza urządzenia.'
                        : isReserved ? 'Wybierz adres docelowy zwykłego hosta.'
                        : isLocal ? 'Cel jest w tej samej podsieci. Host wysyła pakiet bezpośrednio.'
                        : 'Cel jest w innej podsieci. Host przekazuje pakiet do bramy. Dalsza droga zależy od tras routera.'}
                </p>
            )}
        </section>
    )
}
