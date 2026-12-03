import { useState } from 'react'
import { ArrowDown, ArrowRight, Check, Monitor, Router } from 'lucide-react'
import { getSubnet, parseIPv4 } from './IPv4Lab.jsx'
import './RoutingPathExercise.css'

const routes = [
    { value: 'local', label: 'Bezpośrednio' },
    { value: 'gateway', label: 'Przez bramę' },
]

export function getRoutingScenarios(definition) {
    if (!Array.isArray(definition.fields) || definition.fields.length === 0) return null

    const scenarios = definition.fields.map(field => {
        const key = /^paths\.([A-Z])$/.exec(field.key)
        const addresses = /([\d.]+)\/(\d{1,2})\s*[^\d]+\s*([\d.]+)\s*$/.exec(field.label)
        if (!key || !addresses || field.kind !== 'select' ||
            !routes.every(route => field.options?.some(option => option.value === route.value))) return null

        const [, source, prefixText, destination] = addresses
        const prefix = Number(prefixText)
        const sourceIp = parseIPv4(source)
        if (prefix > 32 || sourceIp === null || parseIPv4(destination) === null) return null

        const { network } = getSubnet(sourceIp, prefix)
        const networkAddress = [24, 16, 8, 0].map(shift => (network >>> shift) & 255).join('.')
        return { key: field.key, id: key[1], source: `${source}/${prefix}`, destination, subnet: `${networkAddress}/${prefix}` }
    })

    return scenarios.every(Boolean) ? scenarios : null
}

function Device({ icon: Icon, label, address, emphasized }) {
    return (
        <div className={`routing-device${emphasized ? ' routing-device-active' : ''}`}>
            <Icon size={28} aria-hidden="true" />
            <strong>{label}</strong>
            {address && <code>{address}</code>}
        </div>
    )
}

function LinkArrow({ active }) {
    return (
        <span className={`routing-link${active ? ' routing-link-active' : ''}`} aria-hidden="true">
            <ArrowRight className="routing-horizontal" />
            <ArrowDown className="routing-vertical" />
        </span>
    )
}

export default function RoutingPathExercise({ scenarios, answers, busy, onChange, onSubmit, result }) {
    const [activeIndex, setActiveIndex] = useState(0)
    const scenario = scenarios[activeIndex]
    const selected = answers[scenario.key]
    const answered = scenarios.filter(item => answers[item.key]).length
    const check = result?.checks?.find(item => item.id === `path_${scenario.id}`)

    return (
        <form className="routing-exercise" onSubmit={onSubmit}>
            <div className="routing-heading">
                <h3>Wybierz drogę pakietu</h3>
                <span>Udzielone odpowiedzi {answered}/{scenarios.length}</span>
            </div>
            <nav className="routing-scenarios" aria-label="Scenariusze routingu">
                {scenarios.map((item, index) => (
                    <button key={item.key} type="button" aria-current={index === activeIndex ? 'step' : undefined}
                        onClick={() => setActiveIndex(index)}
                        aria-label={`Scenariusz ${item.id}${answers[item.key] ? ', odpowiedź wybrana' : ''}`}>
                        {item.id}
                        {answers[item.key] && <Check size={14} aria-hidden="true" />}
                    </button>
                ))}
            </nav>

            <div className="routing-diagram" aria-label="Schemat drogi pakietu">
                <Device icon={Monitor} label="Nadawca" address={scenario.source} emphasized={selected} />
                {selected === 'local' ? <LinkArrow active /> : (
                    <>
                        <LinkArrow active={selected === 'gateway'} />
                        <Device icon={Router} label="Brama domyślna" emphasized={selected === 'gateway'} />
                        <LinkArrow active={false} />
                    </>
                )}
                <Device icon={Monitor} label="Odbiorca" address={scenario.destination} emphasized={selected === 'local'} />
            </div>

            <fieldset className="routing-options" disabled={busy}>
                <legend>Jak nadawca powinien wysłać pakiet?</legend>
                <div>
                    {routes.map(route => (
                        <label key={route.value}>
                            <input type="radio" name={scenario.key} value={route.value} checked={selected === route.value}
                                onChange={() => onChange(scenario.key, route.value)} />
                            {route.label}
                        </label>
                    ))}
                </div>
            </fieldset>

            <p className="routing-note" role="status">
                {check ? <>{check.message} Sieć nadawcy <code>{scenario.subnet}</code>.</>
                    : selected === 'gateway' ? 'Wybrano bramę. Ciąg dalszy drogi zależy od tras routera.'
                        : selected === 'local' ? 'Wybrano dostarczenie bezpośrednio do odbiorcy.'
                            : 'Porównaj adres odbiorcy z zakresem podsieci nadawcy.'}
            </p>
            <div className="routing-actions">
                {activeIndex + 1 < scenarios.length && (
                    <button type="button" onClick={() => setActiveIndex(activeIndex + 1)}>
                        Następny przypadek <ArrowRight size={16} aria-hidden="true" />
                    </button>
                )}
                <button className="routing-submit" type="submit" disabled={answered === 0 || busy}>
                    {busy ? 'Sprawdzanie…' : 'Sprawdź rozwiązanie'}
                </button>
            </div>
        </form>
    )
}
