import {useEffect, useState} from 'react'
import {ArrowDown, ArrowUp, Plus, Trash2} from 'lucide-react'
import {exerciseEndpoint} from './learningExercises.js'
import {nestedPayload} from './exerciseUtils.js'
import './ExercisePanel.css'

function nextOrder(length) { return Array.from({length}, (_, index) => index) }


async function apiRequest(url, method = 'GET', body = null, signal) {
    const response = await fetch(url, {
        method, signal, cache: 'no-store', credentials: 'same-origin',
        headers: {Accept: 'application/json', ...(body && {'Content-Type': 'application/json'})},
        ...(body && {body: JSON.stringify(body)}),
    })
    const data = await response.json().catch(() => null)
    if (!response.ok || data?.api_status !== 'OK') {
        throw new Error(data?.data?.message || data?.message || `Nie udało się wykonać operacji (${response.status}).`)
    }
    return data.data
}

function Questions({questions, answers, setAnswers}) {
    function update(key, value) { setAnswers(previous => ({...previous, [key]: value})) }
    function move(q, currentPosition, direction) {
        const before = answers[q.id] ?? nextOrder(q.options.length)
        const nextPosition = currentPosition + direction
        if (nextPosition < 0 || nextPosition >= before.length) return
        const after = [...before]
        ;[after[currentPosition], after[nextPosition]] = [after[nextPosition], after[currentPosition]]
        update(q.id, after)
    }
    return <div className="learn-ex-questions">{questions.map((q, index) => {
        const answer = answers[q.id]
        const currentOrder = q.type === 'order' ? answer ?? nextOrder(q.options.length) : []
        return <fieldset key={q.id} className="learn-ex-question">
            <legend><span>{index + 1}.</span> {q.prompt} <small>{q.weight} pkt</small></legend>
            {q.type === 'single' && q.options.map((option, i) => <label key={i} className="learn-ex-choice">
                <input type="radio" name={q.id} checked={answer === i} onChange={() => update(q.id, i)}/>
                <span>{option}</span>
            </label>)}
            {q.type === 'multiple' && <><p className="learn-ex-hint">Możesz zaznaczyć więcej niż jedną odpowiedź.</p>
                {q.options.map((option, i) => <label key={i} className="learn-ex-choice">
                    <input type="checkbox" checked={Array.isArray(answer) && answer.includes(i)}
                           onChange={event => update(q.id, event.target.checked
                               ? [...(answer ?? []), i] : (answer ?? []).filter(value => value !== i))}/>
                    <span>{option}</span>
                </label>)}</>}
            {q.type === 'order' && <><p className="learn-ex-hint">Ustaw kroki od pierwszego do ostatniego.</p>
                <ol className="learn-ex-order">{currentOrder.map((optionId, position) => <li key={optionId}>
                    <span>{q.options[optionId]}</span>
                    <div className="learn-ex-order-buttons">
                        <button type="button" title="Przesuń wyżej" aria-label={`Przesuń krok ${position + 1} wyżej`}
                                disabled={position === 0} onClick={() => move(q, position, -1)}><ArrowUp size={16}/></button>
                        <button type="button" title="Przesuń niżej" aria-label={`Przesuń krok ${position + 1} niżej`}
                                disabled={position === currentOrder.length - 1} onClick={() => move(q, position, 1)}><ArrowDown size={16}/></button>
                    </div>
                </li>)}</ol>
            </>}
        </fieldset>
    })}</div>
}

function Fields({fields, values, setValues}) {
    function update(key, value) { setValues(previous => ({...previous, [key]: value})) }
    return <div className="learn-ex-fields">{fields.map(field => <label key={field.key} className="learn-ex-field">
        <span>{field.label}</span>
        {field.kind === 'select' ? <select value={values[field.key] ?? ''}
            onChange={event => update(field.key, event.target.value)}>
            <option value="">— Wybierz —</option>
            {field.options?.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select> : <input type="text" placeholder={field.placeholder ?? ''}
            value={values[field.key] ?? ''} onChange={event => update(field.key, event.target.value)}/>}
    </label>)}</div>
}

const newRule = () => ({source: '0.0.0.0/0', destination: '0.0.0.0/0', protocol: 'TCP', destination_port: null, action: 'DENY'})

function RuleEditor({definition, rules, setRules}) {
    function update(index, key, value) {
        setRules(previous => previous.map((rule, i) => i === index ? {
            ...rule, [key]: value,
            ...(key === 'protocol' && ['ANY','ICMP'].includes(value) && {destination_port: null}),
        } : rule))
    }
    function move(index, offset) {
        const next = index + offset
        if (next < 0 || next >= rules.length) return
        setRules(previous => {
            const copy = [...previous]
            ;[copy[index], copy[next]] = [copy[next], copy[index]]
            return copy
        })
    }
    return <div className="learn-ex-rules">
        <p>Polityka domyślna w tym zadaniu: <strong>{definition.default_action}</strong>. Maksymalnie 16 reguł.</p>
        {rules.map((rule, index) => <fieldset key={index} className="learn-ex-rule">
            <legend>Reguła {index + 1}</legend>
            {['source', 'destination'].map(key => <label className="learn-ex-field" key={key}>
                <span>{key === 'source' ? 'Źródło IPv4/CIDR' : 'Cel IPv4/CIDR'}</span>
                <input value={rule[key] ?? ''} onChange={event => update(index, key, event.target.value)}/>
            </label>)}
            <label className="learn-ex-field"><span>Protokół</span><select value={rule.protocol} onChange={event => update(index, 'protocol', event.target.value)}>
                {['TCP','UDP','ICMP','ANY'].map(x => <option key={x}>{x}</option>)}</select></label>
            <label className="learn-ex-field"><span>Port docelowy (pusty = dowolny)</span>
                <input value={rule.destination_port ?? ''} disabled={['ANY','ICMP'].includes(rule.protocol)} inputMode="numeric"
                       onChange={event => update(index, 'destination_port', event.target.value)}/></label>
            <label className="learn-ex-field"><span>Akcja</span><select value={rule.action} onChange={event => update(index, 'action', event.target.value)}>
                <option>ALLOW</option><option>DENY</option></select></label>
            <div className="learn-ex-rule-tools">
                <button type="button" onClick={() => move(index, -1)} disabled={index === 0} aria-label={`Reguła ${index + 1} wyżej`}><ArrowUp size={16}/> Wyżej</button>
                <button type="button" onClick={() => move(index, 1)} disabled={index === rules.length - 1} aria-label={`Reguła ${index + 1} niżej`}><ArrowDown size={16}/> Niżej</button>
                <button type="button" onClick={() => setRules(previous => previous.filter((_, i) => i !== index))}><Trash2 size={16}/> Usuń</button>
            </div>
        </fieldset>)}
        <button type="button" disabled={rules.length >= 16} onClick={() => setRules(previous => [...previous, newRule()])}><Plus size={16}/> Dodaj regułę</button>
    </div>
}

function Score({result}) {
    const earned = result.earned_points ?? result.score ?? 0
    const maximum = result.max_points ?? result.max_score ?? 0
    const criteria = result.checks ?? result.criteria ?? []
    return <section className="learn-ex-score" role="status" aria-live="polite">
        <h3>Wynik: {earned} / {maximum} pkt</h3>
        <p className={result.passed ? 'learn-ex-pass' : 'learn-ex-fail'}>{result.passed ? 'Ćwiczenie zaliczone' : 'Ćwiczenie wymaga poprawy'}</p>
        <p>{result.feedback}</p>
        <h4>Informacja zwrotna do kryteriów</h4>
        <ul>{criteria.map((criterion, index) => <li key={criterion.id ?? index}>
            <strong>{criterion.points ?? criterion.earned ?? 0} / {criterion.max_points ?? criterion.maximum ?? 0} pkt</strong>
            <span>{criterion.feedback ?? criterion.message}</span>
        </li>)}</ul>
        <p className="learn-ex-hint">Możesz zmienić odpowiedzi i ocenić je ponownie. Wynik zaliczenia jest oznaczany lokalnie w tej przeglądarce; nie jest jeszcze zapisywany w SQLite.</p>
    </section>
}

export default function ExercisePanel({exercise, onResult, onOpenLesson}) {
    const [definition, setDefinition] = useState(null)
    const [answers, setAnswers] = useState({})
    const [fields, setFields] = useState({})
    const [rules, setRules] = useState([])
    const [result, setResult] = useState(null)
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState('')
    const endpoint = exerciseEndpoint(exercise)

    useEffect(() => {
        const controller = new AbortController()
        apiRequest(endpoint, 'GET', null, controller.signal).then(data => {
            if (controller.signal.aborted) return
            setDefinition(data)
            setRules(data.initial_rules ?? [])
            setFields({})
            setAnswers({})
            setResult(null)
            setError('')
        }).catch(reason => {
            if (!controller.signal.aborted) setError(reason.message)
        })
        return () => controller.abort()
    }, [endpoint])

    async function submit(event) {
        event.preventDefault()
        setBusy(true)
        setError('')
        setResult(null)
        try {
            const body = exercise.source === 'training' ? {answers: Object.fromEntries(
                (definition.questions ?? []).map(q => [q.id, q.type === 'order' ?
                    (answers[q.id] ?? nextOrder(q.options.length)) : answers[q.id]]).filter(([, value]) => value !== undefined)
            )} : definition.editor_type === 'firewall_rules' ? {
                rules: rules.map(rule => ({...rule,
                    destination_port: rule.destination_port === '' ? null : rule.destination_port})),
            } : nestedPayload(fields)
            const assessed = await apiRequest(endpoint + '/submit', 'POST', body)
            setResult(assessed)
            onResult?.(assessed)
        } catch (reason) {
            setError(reason.message)
        } finally {
            setBusy(false)
        }
    }

    return <div className="learn-ex-panel">
        <header className="learn-ex-header"><span>Ćwiczenie oceniane · {exercise.difficulty ?? definition?.difficulty ?? 'praktyczne'}</span>
            <h3>{definition?.title ?? exercise.title}</h3></header>
        <section className="learn-ex-prereq" aria-label="Teoria potrzebna do ćwiczenia">
            <strong>Najpierw przeczytaj wskazane lekcje</strong>
            <p>Teoria zawiera reguły i przykłady potrzebne do wykonania zadania.</p>
            <div>{(exercise.prerequisites ?? []).map(id => <button key={id} type="button" onClick={() => onOpenLesson?.(id)}>
                Przejdź do lekcji: {exercise.lessonTitles?.[id] ?? id}
            </button>)}</div>
        </section>
        {error && <p role="alert" className="learn-ex-error">{error}</p>}
        {!definition ? (!error && <p role="status">Wczytywanie ćwiczenia…</p>) :
            <form onSubmit={submit}>
                {definition.scenario && <p className="learn-ex-scenario"><strong>Sytuacja:</strong> {definition.scenario}</p>}
                {definition.instruction && <p className="learn-ex-scenario">{definition.instruction}</p>}
                {definition.goal && <p><strong>Cel:</strong> {definition.goal}</p>}
                {definition.limitations && <p className="learn-ex-hint">{definition.limitations}</p>}
                {definition.questions && <Questions questions={definition.questions} answers={answers} setAnswers={setAnswers}/>}
                {definition.fields && <Fields fields={definition.fields} values={fields} setValues={setFields}/>}
                {definition.editor_type === 'firewall_rules' && <RuleEditor definition={definition} rules={rules} setRules={setRules}/>}
                <div className="learn-ex-submit"><button type="submit" disabled={busy}>{busy ? 'Sprawdzanie…' : 'Sprawdź rozwiązanie'}</button>
                    <span>Weryfikacja i punktacja odbywają się na serwerze.</span></div>
            </form>}
        {result && <Score result={result}/>}
    </div>
}
