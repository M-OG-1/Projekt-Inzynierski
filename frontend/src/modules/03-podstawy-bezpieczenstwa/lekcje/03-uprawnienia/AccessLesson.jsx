import {useState} from 'react'
import {UserRound, Fingerprint, ShieldCheck, FileText, Network, Check, X, LockKeyhole, LockOpen, Lightbulb, KeyRound, ChevronRight} from 'lucide-react'
import {Introduction, Reading} from '../../../wspolne/teoria/LessonGuide.jsx'
import './AccessLesson.css'

const user = {name: 'Anna Nowak', login: 'a.nowak'}
const roles = ['Pracownik', 'Księgowa', 'Administrator']
const resources = [
    {label: 'Dokumenty ogólne', roles: roles, internal: false},
    {label: 'Dokumenty finansowe', roles: ['Księgowa'], internal: true},
    {label: 'Konfiguracja serwera', roles: ['Administrator'], internal: true}
]
const loginMethod = 'Hasło + klucz'
const networks = ['Sieć firmowa', 'Sieć zewnętrzna']
const initial = {role: 'Księgowa', resource: 1, network: 0}
const stages = ['Identyfikacja', 'Uwierzytelnianie', 'Autoryzacja', 'Rozliczalność']
const icons = [UserRound, Fingerprint, ShieldCheck, FileText]
const headings = ['Konto i przypisana rola', 'Jak system potwierdza tożsamość?', 'Dostęp do firmowego serwera plików', 'Dziennik decyzji o dostępie']

function evaluate({role, resource, network}) {
    const file = resources[resource]
    const rules = [
        [Fingerprint, 'Uwierzytelnianie', true, 'MFA'],
        [UserRound, 'Uprawnienia roli (RBAC)', file.roles.includes(role), 'Przyznane', 'Brak prawa',
            resource === 1 ? 'Dostęp do dokumentów finansowych ma tylko księgowość.' : 'Plik konfiguracji może odczytać tylko administrator.'],
        [Network, 'Sieć połączenia (ABAC)', !file.internal || network === 0, file.internal ? 'Firmowa' : 'Dowolna', 'Zewnętrzna',
            'Rola pozwala na odczyt, ale ten zasób można otworzyć wyłącznie z sieci firmowej.']
    ]
    const fail = rules.findIndex(rule => !rule[2])
    return {rules, fail, allowed: fail === -1,
        reason: fail === -1 ? 'Możesz odczytać wybrany zasób. Zgoda nie obejmuje edycji.' : rules[fail][5]}
}

function Choices({title, options, value, onChoose}) {
    return <div role="group" aria-label={title}>
        <strong>{title}</strong>
        <div className="ac-choices">{options.map((option, i) =>
            <button type="button" key={option} aria-pressed={i === value}
                    onClick={() => onChoose(i)}>{option}</button>)}</div>
    </div>
}

function Decision({result}) {
    const {rules, allowed, fail, reason} = result
    const Lock = allowed ? LockOpen : LockKeyhole
    return <section>
        <h4>Jak system podejmuje decyzję?</h4>
        {rules.map(([Icon, label, ok, yes, no], i) => {
            const skipped = fail >= 0 && i > fail
            const Mark = ok ? Check : X
            return <div className="ac-rule" key={label}>
                <Icon size={19}/><span>{label}</span>
                <b data-tone={skipped ? 'muted' : ok ? 'yes' : 'no'}>{!skipped &&
                    <Mark size={16}/>}{skipped ? 'Pominięto' : ok ? yes : no}</b>
            </div>
        })}
        <div className="ac-result" aria-live="polite" data-tone={allowed ? 'yes' : 'no'}>
            <Lock size={21}/><strong>{allowed ? 'Dostęp przyznany' : 'Odmowa dostępu'}</strong><span>{reason}</span>
        </div>
    </section>
}
function Journal({events}) {
    return <section className="ac-log">
        <h4>Ostatnie próby odczytu</h4>
        <p>Każda zmiana roli, zasobu lub sieci tworzy wpis. W symulacji widać do 10 ostatnich decyzji.</p>
        <ol>{events.map(({id, time, request}) => {
            const {allowed, reason} = evaluate(request)
            const {role} = request
            return <li key={id}>
                <div><small>#{id} · {time}</small><strong>{user.login} · {role}</strong>
                    <b data-tone={allowed ? 'yes' : 'no'}>{allowed ? 'Zezwolono' : 'Odmowa'}</b></div>
                <p>{resources[request.resource].label} · {networks[request.network]} · {loginMethod}</p>
                <small>{reason}</small>
            </li>
        })}</ol>
    </section>
}

export default function AccessLesson({lesson}) {
    const [stage, setStage] = useState(0)
    const [events, setEvents] = useState([{id: 1, time: 'Start', request: initial}])
    const request = events[0].request
    const {role, resource, network} = request
    const result = evaluate(request)
    const subtitles = [role, loginMethod, resources[resource].label, 'Historia decyzji']

    function change(field, value) {
        const time = new Date().toLocaleTimeString('pl-PL')
        setEvents(history => {
            const current = history[0]
            if (current.request[field] === value) return history
            const next = {...current.request, [field]: value}
            return [{id: current.id + 1, time, request: next}, ...history.slice(0, 9)]
        })
    }

    const explanation = [
        'Login identyfikuje konto Anny. W symulacji porównujesz różne role przypisane do tego samego konta. W firmie Anna nie nadaje sobie uprawnień samodzielnie.',
        'Anna potwierdziła logowanie hasłem i kluczem bezpieczeństwa. System nadal sprawdza, czy jej rola i sieć pozwalają na odczyt wybranego pliku.',
        'Dokumenty ogólne są dostępne dla wszystkich trzech ról z obu sieci. Finanse są zastrzeżone dla księgowości, a konfiguracja dla administratora. Oba te zasoby wymagają sieci firmowej.',
        'Dziennik łączy próbę odczytu z kontem, czasem i wynikiem. Jeśli logowanie się nie powiodło, sam wpisany login nie dowodzi, kto wykonał próbę.'
    ]
    return <>
        <Introduction lesson={lesson}/>
        <Reading lesson={lesson} parts={[0, 1]}/>
        <div className="ac33">
            <section className="ac-models">
                <h3>Modele kontroli dostępu</h3>
                <div>
                    {lesson.models.map(({name, fullName, description, example}) =>
                        <article key={name}>
                            <h4>{name}</h4>
                            <small lang="en">{fullName}</small>
                            <p>{description}</p>
                            <p><strong>Przykład.</strong> {example}</p>
                        </article>)}
                </div>
                <p>{lesson.combination}</p>
            </section>
            <div className="ac-stages" role="group" aria-label="Etapy kontroli dostępu">
                {stages.map((label, i) => {
                    const Icon = icons[i]
                    return <button type="button" key={label} aria-pressed={stage === i} onClick={() => setStage(i)}>
                        <Icon/><span><strong>{label}</strong><small>{subtitles[i]}</small></span><ChevronRight size={16}/>
                    </button>
                })}
            </div>
            <div className="ac-heading"><h3>{headings[stage]}</h3></div>
            {stage === 3 ? <Journal events={events}/> : <div className="ac-layout">
                <section className="ac-controls">
                    <h4><UserRound/>{user.name} · {role}</h4>
                    {stage === 0 && <>
                        <p>Login <code>{user.login}</code></p>
                        <Choices title="Rola w symulacji" options={roles} value={roles.indexOf(role)}
                            onChoose={i => change('role', roles[i])}/>
                    </>}
                    {stage === 1 && <>
                        <div>
                            <small>Metoda logowania</small>
                            <p><KeyRound size={16}/> <strong>{loginMethod}</strong></p>
                            <p>Dwa czynniki · wiedza i posiadanie</p>
                        </div>
                    </>}
                    {stage === 2 ? <>
                        <Choices title="Zasób do odczytu" options={resources.map(r => r.label)} value={resource}
                            onChoose={i => change('resource', i)}/>
                        <Choices title="Miejsce połączenia" options={networks} value={network} onChoose={i => change('network', i)}/>
                    </> : <small>Próba odczytu · {resources[resource].label} · {networks[network]}</small>}
                </section>
                <Decision result={result}/>
            </div>}
            <aside><Lightbulb/><div><strong>{['Tożsamość użytkownika', 'Czynniki MFA', 'Zasady dostępu w tej firmie', 'Rozliczalność'][stage]}</strong>
                <p>{explanation[stage]}</p></div></aside>
        </div>
        <Reading lesson={lesson} parts={[2]}/>
        <Reading lesson={lesson} context/>
    </>
}
