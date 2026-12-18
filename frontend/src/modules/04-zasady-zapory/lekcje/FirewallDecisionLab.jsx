import {useState} from 'react'
import {ListChecks, ListX, SlidersHorizontal} from 'lucide-react'
import {Choices, Lesson, Decision, Verdict} from './FirewallParts.jsx'

import './PolicyComparison.css'

const roles = [
    [ListChecks, 'Domyślnie DENY', 'Dostęp do portalu wymaga jawnego zezwolenia. Nowa usługa pozostaje zablokowana do czasu dodania wyjątku.', 'Lista dozwolonych'],
    [ListX, 'Domyślnie ALLOW', 'Blokujesz wymienione połączenia. Usługa pominięta na liście pozostaje dostępna z perspektywy filtra.', 'Lista blokowanych'],
    [SlidersHorizontal, 'Minimalne uprawnienia', 'Dostęp pracownika do jednego portalu nie wymaga udostępniania wszystkich usług w całej podsieci.', 'Źródło · cel · protokół · port']
]
const traffic = [
    ['HTTPS', 'TCP/443', 'ALLOW'],
    ['SSH', 'TCP/22', 'DENY'],
    ['Poczta', 'TCP/25', null],
    ['DNS', 'UDP/53', null]
]
const probes = [
    ['Pracownik', 'Portal', 'TCP/443'],
    ['Gość', 'Portal', 'TCP/443'],
    ['Pracownik', 'Portal', 'TCP/22'],
    ['Pracownik', 'Inny serwer', 'TCP/443'],
    ['Pracownik', 'Portal', 'UDP/53']
]
const actions = ['DENY', 'ALLOW']
const variants = [
    {label: 'Wąski wyjątek', source: '10.31.10.0/24', target: '10.31.50.10/32', service: 'TCP/443',
        allows: ([who, where, what]) => who === 'Pracownik' && where === 'Portal' && what === 'TCP/443'},
    {label: 'Szeroki wyjątek', source: '0.0.0.0/0', target: '10.31.50.0/24', service: 'Cały TCP',
        allows: ([, , what]) => what.startsWith('TCP/')}
]
const counts = variants.map(v => probes.filter(v.allows).length)

export default function Policy({lesson}) {
    const [policy, setPolicy] = useState(0)
    const [scope, setScope] = useState(0)
    const fallback = actions[policy]
    const selected = variants[scope]
    const passed = probes.map(selected.allows)
    return <Lesson lesson={lesson} roles={roles}>
        <section className="fi-box">
            <h3>Kiedy decyduje polityka domyślna?</h3>
            <p>Zapora zezwala na HTTPS i blokuje SSH. Dla poczty i DNS nie ma osobnych reguł.
                Przełącz politykę i porównaj decyzje w dwóch wyróżnionych wierszach.</p>
            <Choices title="Polityka domyślna" items={actions} value={policy} onChange={setPolicy}/>
            <div className="fw-scroll">
                <table className="fw-table" aria-label="Decyzje zapory dla czterech usług">
                    <thead><tr>
                        <th scope="col">Usługa</th>
                        <th scope="col">Protokół i port</th>
                        <th scope="col">Reguła jawna</th>
                        <th scope="col">Decyzja zapory</th>
                    </tr></thead>
                    <tbody>
                        {traffic.map(([name, service, rule]) => (
                            <tr key={name} data-hit={rule === null}>
                                <th scope="row">{name}</th>
                                <td><code>{service}</code></td>
                                <td>{rule ?? 'Brak'}</td>
                                <td><Decision allow={(rule ?? fallback) === 'ALLOW'}/></td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <Verdict allow={fallback === 'ALLOW'}>
                {fallback === 'ALLOW' ? 'Zapora dopuszcza pocztę i DNS' : 'Zapora blokuje pocztę i DNS'},
                ponieważ żadna jawna reguła nie pasuje do tego ruchu. Decyzje dla HTTPS i SSH pozostają bez zmian.
            </Verdict>
        </section>
        <section className="fi-box">
            <h3>Jak daleko sięga jeden wyjątek?</h3>
            <p>Pracownicy potrzebują dostępu do portalu przez HTTPS. W tym przykładzie zapora domyślnie
                blokuje ruch i ma jeden wyjątek ALLOW. Porównaj jego dwa warianty.</p>
            <Choices title="Zakres" items={variants.map(v => v.label)} value={scope} onChange={setScope}/>
            <div className="fw-scroll">
                <table className="fw-table" aria-label="Porównanie zakresów wyjątku ALLOW">
                    <colgroup>
                        <col/>
                        {variants.map(v => <col key={v.label} style={v === selected ? {background: 'var(--tint)'} : undefined}/>)}
                    </colgroup>
                    <thead><tr><th>Parametr</th>{variants.map(v =>
                        <th key={v.label} scope="col" style={v === selected ? {color: 'var(--coral)'} : undefined}>
                            {v === selected && '✓ '}{v.label}
                        </th>)}</tr></thead>
                    <tbody>
                        {[['Źródło', 'source'], ['Cel', 'target'], ['Usługa', 'service']].map(([label, key]) =>
                            <tr key={key}><th scope="row">{label}</th>
                                {variants.map(v => <td key={v.label}><code>{v[key]}</code></td>)}
                            </tr>)}
                        <tr><th scope="row">Dopuszczone przepływy</th>
                            {variants.map((v, i) => <td key={v.label}><strong>{counts[i]} z {probes.length}</strong></td>)}
                        </tr>
                    </tbody>
                </table>
            </div>
            <div className="fi-result" role="status" data-allow={scope === 0}>
                <strong>{selected.label} · {counts[scope]} z {probes.length}</strong>
                {scope === 0 ? 'Tylko pracownik może połączyć się z portalem przez HTTPS. Pozostałe próby blokuje polityka domyślna.'
                    : 'Gość również uzyskuje dostęp do portalu. Pracownik może dodatkowo użyć SSH i połączyć się z innym serwerem przez HTTPS.'}
            </div>
        </section>
        <section className="fi-box">
            <h3>Skutki wybranego wyjątku · {selected.label.toLowerCase()}</h3>
            <p>Gość ma adres 10.31.30.25, a drugi serwer 10.31.50.20. Każdy kolejny wiersz różni się od
                pierwszego jednym parametrem. Oba warianty blokują DNS w tej próbce, ponieważ zapytanie korzysta z UDP.</p>
            {probes.map(([who, where, what], i) => <div className="fi-rule" key={who + where + what}
                                                        data-active={i > 0 && passed[i]}>
                <span>{who}</span><span>{where}</span><code>{what}</code>
                <b>{passed[i] ? i ? 'ALLOW · zbędny dostęp' : 'ALLOW · wymagany' : 'DENY'}</b>
            </div>)}
        </section>
    </Lesson>
}

