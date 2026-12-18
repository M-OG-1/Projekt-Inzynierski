import {useState} from 'react'
import {CircleCheck, CircleX, TriangleAlert} from 'lucide-react'
import {Panel, Select} from '../../wspolne/teoria/Learning.jsx'
import './AccessScope.css'

const variants = [
    {
        name: 'Trzy wyjątki',
        rule: 'Pracownicy → WWW (TCP/443) oraz DNS (UDP/53 i TCP/53)',
        title: 'Zakres odpowiada potrzebom',
        detail: 'Pracownik otworzy portal i skorzysta z DNS. Pozostałe cztery połączenia są zablokowane.',
        services: ['TCP/443', 'UDP/53', 'TCP/53']
    },
    {
        name: 'Brak DNS po TCP',
        rule: 'Pracownicy → WWW (TCP/443) oraz DNS (UDP/53)',
        title: 'Brakuje wyjątku dla TCP/53',
        detail: 'DNS działa po UDP, ale gdy klient musi ponowić zapytanie po TCP, zapora je blokuje.',
        services: ['TCP/443', 'UDP/53']
    },
    {
        name: 'Szeroki wpis',
        rule: '0.0.0.0/0 → 10.10.100.0/24 · ANY',
        title: 'Reguła jest zbyt szeroka',
        detail: 'Gość może otworzyć portal. Pracownik ma też dostęp do HTTP i SSH na serwerze WWW i do innego hosta.',
        services: ['ANY']
    }
]

const samples = [
    ['Pracownik', 'Serwer WWW', 'TCP/443', true],
    ['Pracownik', 'Serwer DNS', 'UDP/53', true],
    ['Pracownik', 'Serwer DNS', 'TCP/53', true],
    ['Gość', 'Serwer WWW', 'TCP/443', false],
    ['Pracownik', 'Serwer WWW', 'TCP/22', false],
    ['Pracownik', 'Serwer WWW', 'TCP/80', false],
    ['Pracownik', 'Inny host', 'TCP/443', false]
]
const grades = {
    ok: [CircleCheck, 'Zgodnie z planem'],
    missing: [TriangleAlert, 'Brak dostępu'],
    extra: [CircleX, 'Zbędny dostęp']
}
const headers = ['Nadawca', 'Cel', 'Usługa', 'Oczekiwano', 'Wynik', 'Ocena']

function evaluate(services) {
    return samples.map(([source, target, service, expected]) => {
        const server = service.endsWith('/53') ? 'Serwer DNS' : 'Serwer WWW'
        const allowed = services.includes('ANY') ||
            (source === 'Pracownik' && target === server && services.includes(service))
        const grade = allowed === expected ? 'ok' : allowed ? 'extra' : 'missing'
        return {source, target, service, expected, allowed, grade}
    })
}

export default function AccessScope() {
    const [index, setIndex] = useState(2)
    const variant = variants[index]
    const rows = evaluate(variant.services)
    const count = rows.filter(row => row.grade === 'ok').length
    const issue = rows.find(row => row.grade !== 'ok')
    return <Panel title="Porównanie zakresów dostępu" lead="Wybierz wariant i sprawdź, czy zapora dopuszcza tylko potrzebne połączenia.">
        <div className="access-scope">
            <div className="as-controls">
                <Select label="Wariant" items={variants.map(v => v.name)} value={index} set={setIndex}/>
                <span>Domyślnie <b>DENY</b></span>
            </div>
            <div className="as-rule"><b>ALLOW</b> <code>{variant.rule}</code></div>
            <div className="as-frame">
                <table aria-label="Porównanie połączeń">
                    <thead><tr>{headers.map(h => <th scope="col" key={h}>{h}</th>)}</tr></thead>
                    <tbody>{rows.map(({source, target, service, expected, allowed, grade}) => {
                        const [Icon, label] = grades[grade]
                        return <tr key={[source, target, service].join('-')} data-grade={grade}>
                            <td data-field="Nadawca">{source}</td>
                            <td data-field="Cel">{target}</td>
                            <td data-field="Usługa"><code>{service}</code></td>
                            <td data-field="Oczekiwano">{expected ? 'ALLOW' : 'DENY'}</td>
                            <td data-field="Wynik"><b>{allowed ? 'ALLOW' : 'DENY'}</b></td>
                            <td data-field="Ocena"><span><Icon size={17} aria-hidden="true"/>{label}</span></td>
                        </tr>
                    })}</tbody>
                </table>
            </div>
            <div className="as-summary" role="status" aria-atomic="true" data-grade={issue?.grade ?? 'ok'}>
                <div><strong>{count} z {rows.length} zgodnych</strong>
                    <div className="as-meter" aria-hidden="true">{rows.map(row =>
                        <i key={[row.source,row.target,row.service].join('-')} data-grade={row.grade}/>)}</div>
                </div>
                <div><b>{variant.title}</b>{variant.detail}</div>
            </div>
        </div>
    </Panel>
}
