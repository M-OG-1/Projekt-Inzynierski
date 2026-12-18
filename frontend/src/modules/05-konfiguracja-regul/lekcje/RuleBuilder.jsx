import {useId, useState} from 'react'
import {CircleCheck, CircleX, CodeXml, Package, ShieldCheck, ShieldX, SlidersHorizontal} from 'lucide-react'
import {examples, initialRule, inspectRule} from './ruleModel.js'
import './RuleBuilder.css'

const fields = [
    ['source', 'Źródło'], ['target', 'Cel'], ['protocol', 'Protokół', ['TCP', 'UDP', 'ICMP', 'ANY']],
    ['port', 'Port docelowy'], ['action', 'Akcja', ['ALLOW', 'DENY']]
]

export default function RuleBuilder() {
    const id = useId()
    const [rule, setRule] = useState(initialRule)
    const [packet, setPacket] = useState(examples[1])
    const {errors, hints, hasPort, summary, rows, matched, allow, reason} = inspectRule(rule, packet)
    const Shield = allow ? ShieldCheck : ShieldX
    return <div className="rb5">
        <section className="fi-box">
            <h3><SlidersHorizontal aria-hidden="true"/>Zbuduj regułę</h3>
            <p>W tym przykładzie domyślnie blokujemy ruch (DENY). Tylko pakiet pasujący do reguły ALLOW może przejść.</p>
            <div className="rb5-fields">
                {fields.map(([name, label, options]) => {
                    const disabled = name === 'port' && !hasPort
                    const hint = errors[name] || hints[name]
                    const props = {
                        id: id + name,
                        value: disabled ? '' : rule[name],
                        onChange: e => setRule({...rule, [name]: e.target.value}),
                        'aria-invalid': Boolean(errors[name]),
                        'aria-describedby': hint ? id + name + '-hint' : undefined
                    }
                    return <div key={name}>
                        <label htmlFor={props.id}>{label}</label>
                        {options ? <select {...props} data-action={name === 'action' ? rule.action : undefined}>
                            {options.map(option => <option key={option}>{option}</option>)}
                        </select> : <input {...props} disabled={disabled} spellCheck={false} autoComplete="off"
                            inputMode={name === 'port' ? 'numeric' : 'text'}
                            placeholder={disabled ? '—' : name === 'port' ? 'Dowolny' : 'IPv4 lub CIDR'}/>}
                        {hint && <small id={id + name + '-hint'}>{hint}</small>}
                    </div>
                })}
            </div>
            <div className="rb5-summary">
                <CodeXml aria-hidden="true"/>{summary || 'Popraw zaznaczone pola, aby zobaczyć opis reguły.'}
            </div>
        </section>
        <section className="fi-box">
            <div className="rb5-header">
                <h3><Package aria-hidden="true"/>Sprawdź pakiet</h3>
                <div className="rb5-switch" role="group" aria-label="Przykładowy pakiet">
                    {examples.map(item => <button key={item.name} type="button" aria-pressed={packet === item}
                        onClick={() => setPacket(item)}>{item.name}</button>)}
                </div>
            </div>
            {rows && <table aria-label="Porównanie pól reguły i pakietu">
                <thead><tr>{['Pole','Reguła','Pakiet','Dopasowanie'].map(title =>
                    <th key={title} scope="col">{title}</th>)}</tr></thead>
                <tbody>{rows.map(([field, expected, actual, ok]) => {
                    const Icon = ok ? CircleCheck : CircleX
                    return <tr key={field} data-ok={ok}>
                        <th scope="row">{field}</th>
                        <td data-label="Reguła"><code>{expected}</code></td>
                        <td data-label="Pakiet"><code>{actual}</code></td>
                        <td><span><Icon size={19} aria-hidden="true"/>{ok ? 'Pasuje' : 'Nie pasuje'}</span></td>
                    </tr>
                })}</tbody>
            </table>}
            <div role="status" aria-atomic="true">
                {rows ? <div className="rb5-result" data-ok={allow}>
                    <Shield size={32} aria-hidden="true"/>
                    <div><h4>{allow ? 'Pakiet dopuszczony' : 'Pakiet zablokowany'}<b>{allow ? 'ALLOW' : 'DENY'}</b></h4>
                        <p><strong>{matched ? 'Decyzja reguły' : 'Decyzja domyślna'}</strong> · {reason}</p></div>
                </div> : 'Ocena pakietu jest wstrzymana do czasu poprawienia reguły.'}
            </div>
        </section>
    </div>
}
