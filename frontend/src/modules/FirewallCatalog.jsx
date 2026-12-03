import { useEffect, useRef, useState } from 'react'
import FirewallRuleEditor from './firewall/FirewallRuleEditor.jsx'
import SubnetClassificationExercise from './s01/SubnetClassificationExercise.jsx'
import RoutingPathExercise, { getRoutingScenarios } from './s01/RoutingPathExercise.jsx'
import VlsmExercise from './s01/VlsmExercise.jsx'
import './FirewallCatalog.css'
import { serializeFirewallAnswers } from './firewall/firewallPayload.js'

const apiPath = '/api/modules/firewall'

const difficultyLabels = {
    podstawowy: 'Podstawowy',
    sredni: 'Średni',
    zaawansowany: 'Zaawansowany',
}

const exerciseKindLabels = {
    wiedza: 'Wiedza',
    konfiguracja: 'Konfiguracja',
    diagnostyka: 'Diagnostyka',
}

async function requestJson(path, options = {}) {
    const response = await fetch(path, {
        credentials: 'same-origin',
        cache: 'no-store',
        ...options,
        headers: { Accept: 'application/json', ...options.headers },
    })

    if (response.redirected) {
        throw new Error('Zaloguj się ponownie.')
    }

    const body = await response.json().catch(() => null)
    if (!response.ok || body?.api_status !== 'OK') {
        throw new Error(body?.message ?? body?.data?.message ?? `Nie udało się pobrać danych (${response.status}).`)
    }

    return body.data
}

function postJson(path, payload) {
    return requestJson(path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    })
}

export function FullLesson({ lessonId, autoLoad = false }) {
    const [content, setContent] = useState(null)
    const [error, setError] = useState('')

    const [requested, setRequested] = useState(false)
    const shouldLoad = autoLoad || requested

    useEffect(() => {
        if (!shouldLoad || content || error) return

        const controller = new AbortController()

        async function load() {
            try {
                const lesson = await requestJson(`${apiPath}/lessons/${encodeURIComponent(lessonId)}`, {
                    signal: controller.signal,
                })
                if (!controller.signal.aborted) setContent(lesson)
            } catch (reason) {
                if (!controller.signal.aborted) setError(reason.message)
            }
        }

        load()
        return () => controller.abort()
    }, [content, error, lessonId, shouldLoad])

    function requestLesson() {
        setError('')
        setRequested(true)
    }

    if (!content) {
        return (
            <div className="firewall-preview-action">
                {shouldLoad && !error ? (
                    <p role="status">Ładowanie lekcji…</p>
                ) : (
                    <button type="button" onClick={requestLesson}>
                        {error ? 'Spróbuj ponownie' : 'Czytaj pełną lekcję'}
                    </button>
                )}
                {error && <p role="alert" className="firewall-error">{error}</p>}
            </div>
        )
    }

    return (
        <article className="firewall-full-lesson">
            <p>{content.introduction}</p>

            {content.blocks.map((block, index) => (
                <section key={index}>
                    <h6>{block.heading}</h6>
                    {block.paragraphs.map((paragraph, paragraphIndex) => (
                        <p key={paragraphIndex}>{paragraph}</p>
                    ))}
                    {block.example && (
                        <div className="firewall-example">
                            <strong>{block.example.title}</strong>
                            <ol>
                                {block.example.steps.map((step, stepIndex) => <li key={stepIndex}>{step}</li>)}
                            </ol>
                        </div>
                    )}
                    {block.note && <p className="firewall-learning-note">Ważne: {block.note}</p>}
                </section>
            ))}

            <h6>Podsumowanie</h6>
            <ul>{content.summary.map((text, index) => <li key={index}>{text}</li>)}</ul>
            <h6>Materiały referencyjne</h6>
            <ul>{content.references.map((text, index) => <li key={index}>{text}</li>)}</ul>
        </article>
    )
}

export function ExercisePreview({ exerciseId, studentView, autoLoad = false, onResult }) {
    const [definition, setDefinition] = useState(null)
    const subnetFields = studentView && exerciseId === 's01-e01'
        ? definition?.fields?.filter(field => field.key.startsWith('classification.'))
        : null
    const showSubnetLab = subnetFields?.length > 0
    const showVlsm = studentView && exerciseId === 's01-e03'
    const routingScenarios = studentView && exerciseId === 's01-e02' && definition
        ? getRoutingScenarios(definition) : null
    const [answers, setAnswers] = useState({})
    const [result, setResult] = useState(null)
    const [scoreOutdated, setScoreOutdated] = useState(false)
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState('')
    const [requested, setRequested] = useState(false)
    const shouldLoad = autoLoad || requested
    const resultRevision = useRef(0)
    const exercisePath = `${apiPath}/exercises/${encodeURIComponent(exerciseId)}`

    function invalidateScore() {
        resultRevision.current += 1
        if (result !== null) setScoreOutdated(true)
        setResult(null)
        setError('')
    }

    function changeAnswer(key, value) {
        setAnswers(previous => ({ ...previous, [key]: value }))
        invalidateScore()
    }

    useEffect(() => {
        if (!shouldLoad || definition || error) return

        const controller = new AbortController()
        requestJson(exercisePath, { signal: controller.signal })
            .then(data => {
                if (!controller.signal.aborted) setDefinition(data)
            })
            .catch(reason => {
                if (!controller.signal.aborted) setError(reason.message)
            })

        return () => controller.abort()
    }, [definition, error, exercisePath, shouldLoad])

    function openExercise() {
        setError('')
        setRequested(true)
    }

    async function submitAnswer(payload) {
        const revision = ++resultRevision.current
        setBusy(true)
        setScoreOutdated(false)
        setError('')
        setResult(null)

        try {
            const response = await postJson(`${exercisePath}/submit`, payload)
            if (revision === resultRevision.current) {
                setResult(response)
                onResult?.(response)
            }
        } catch (reason) {
            if (revision === resultRevision.current) setError(reason.message)
        } finally {
            setBusy(false)
        }
    }

    function submitForm(event) {
        event.preventDefault()
        submitAnswer(serializeFirewallAnswers(answers))
    }

    if (!definition) {
        return (
            <div className="firewall-preview-action">
                {shouldLoad && !error ? (
                    <p role="status">{'\u0141adowanie \u0107wiczenia\u2026'}</p>
                ) : (
                    <>
                        {error && <p className="firewall-error" role="alert">{error}</p>}
                        <button type="button" onClick={openExercise}>
                            {error ? 'Spr\u00f3buj ponownie' : studentView
                                ? 'Otw\u00f3rz \u0107wiczenie'
                                : 'Wypr\u00f3buj \u0107wiczenie (podgl\u0105d administratora)'}
                        </button>
                    </>
                )}
            </div>
        )
    }

    return (
        <div className="firewall-exercise-preview">
            {!showSubnetLab && !routingScenarios && !showVlsm && <p>{definition.instruction}</p>}

            {definition.editor_type === 'firewall_rules' ? (
                <FirewallRuleEditor
                    definition={definition}
                    busy={busy}
                    onSubmit={submitAnswer}
                    onSimulate={(policy, packet) => postJson(`${exercisePath}/simulate`, { policy, packet })}
                    onAudit={policy => postJson(`${exercisePath}/audit`, policy)}
                    onPolicyChange={invalidateScore}
                />
            ) : routingScenarios ? (
                <RoutingPathExercise
                    scenarios={routingScenarios}
                    answers={answers}
                    busy={busy}
                    result={result}
                    onChange={changeAnswer}
                    onSubmit={submitForm}
                />
            ) : showSubnetLab ? (
                <SubnetClassificationExercise
                    fields={subnetFields}
                    answers={answers}
                    busy={busy}
                    onChange={changeAnswer}
                    onSubmit={values => submitAnswer(serializeFirewallAnswers(values))}
                />
            ) : showVlsm ? (
                <VlsmExercise answers={answers} busy={busy} onChange={changeAnswer} onSubmit={submitForm} />
            ) : (
                <form onSubmit={submitForm} className="firewall-exercise-form">
                    {definition.fields.map(field => (
                        <label key={field.key}>
                            <span>{field.label}</span>
                            {field.kind === 'select' ? (
                                <select
                                    value={answers[field.key] ?? ''}
                                    onChange={event => changeAnswer(field.key, event.target.value)}
                                >
                                    <option value="">Wybierz odpowiedź</option>
                                    {field.options.map(option => (
                                        <option key={option.value} value={option.value}>{option.label}</option>
                                    ))}
                                </select>
                            ) : (
                                <input
                                    value={answers[field.key] ?? ''}
                                    placeholder={field.placeholder ?? ''}
                                    onChange={event => changeAnswer(field.key, event.target.value)}
                                />
                            )}
                        </label>
                    ))}
                    <button type="submit" disabled={busy}>
                        {busy ? 'Sprawdzanie…' : 'Sprawdź rozwiązanie'}
                    </button>
                </form>
            )}

            {error && <p role="alert" className="firewall-error">{error}</p>}
            {scoreOutdated && (
                <p role="status" className="firewall-outdated-result">
                    Odpowiedź została zmieniona. Sprawdź rozwiązanie ponownie.
                </p>
            )}

            {result && (
                <div className="firewall-score" role="status">
                    <strong>
                        Wynik: {result.earned_points}/{result.max_points} pkt
                        {' · '}{result.passed ? 'zaliczone' : 'do poprawy'}
                    </strong>
                    <p>{result.feedback}</p>
                    <ul>
                        {result.checks.map(check => (
                            <li key={check.id}>
                                <strong>{check.passed ? '✓' : '✗'} {check.earned}/{check.maximum} pkt.</strong>
                                {' '}{check.message}
                            </li>
                        ))}
                    </ul>
                    <small>Wynik jest widoczny w tym widoku do czasu jego zamknięcia.</small>
                </div>
            )}
        </div>
    )
}

export function SectionDetail({ section, studentView = false }) {
    const lessonHeading = studentView ? 'h2' : 'h5'
    const Heading = lessonHeading

    return (
        <div className="firewall-detail">
            {!studentView && <h4>{section.title}</h4>}
            <p className="firewall-goal">{section.learning_goal}</p>

            <Heading>Materiały i lekcje</Heading>
            <div className="firewall-lesson-list">
                {section.lessons.map((lesson, index) => (
                    <details key={lesson.id} className="firewall-entry">
                        <summary>
                            <span className="firewall-entry-number">{index + 1}.</span> {lesson.title}
                        </summary>
                        <div className="firewall-entry-body">
                            <p>{lesson.overview}</p>

                            {lesson.prerequisites.length > 0 && (
                                <small>Wcześniejsze lekcje: {lesson.prerequisites.join(', ')}</small>
                            )}
                            {['s01', 's02', 's03', 's04', 's05', 's06'].includes(section.id) ? (
                                <FullLesson lessonId={lesson.id} />
                            ) : (
                                <p className="firewall-hint">Pełna treść lekcji powstanie w kolejnych etapach.</p>
                            )}
                        </div>
                    </details>
                ))}
            </div>

            <Heading>Ćwiczenia</Heading>
            {Object.entries(difficultyLabels).map(([difficulty, label]) => {
                const exercises = section.exercises.filter(exercise => exercise.difficulty === difficulty)
                if (exercises.length === 0) return null

                return (
                    <div className="firewall-difficulty" key={difficulty}>
                        <h6>{label}</h6>
                        {exercises.map(exercise => {
                            const isReady = exercise.implementation_status === 'ready'

                            return (
                                <details key={exercise.id} className="firewall-entry firewall-exercise">
                                    <summary>
                                        <span>{exercise.title}</span>
                                        <span className="firewall-chip">
                                            {exerciseKindLabels[exercise.kind] ?? exercise.kind}
                                        </span>
                                        {!studentView && (
                                            <span className={`firewall-chip ${isReady ? 'firewall-chip-ready' : 'firewall-chip-muted'}`}>
                                                {isReady ? 'Działa' : 'Planowane'}
                                            </span>
                                        )}
                                    </summary>

                                    <div className="firewall-entry-body">
                                        <p>{exercise.scenario}</p>
                                        {!studentView && exercise.success_criteria?.length > 0 && (
                                            <>
                                                <strong>Kryteria poprawnego rozwiązania</strong>
                                                <ul>
                                                    {exercise.success_criteria.map(criterion => (
                                                        <li key={criterion}>{criterion}</li>
                                                    ))}
                                                </ul>
                                            </>
                                        )}
                                        <small>Szacowany czas: {exercise.estimated_minutes} min</small>
                                        {isReady && (
                                            <ExercisePreview exerciseId={exercise.id} studentView={studentView} />
                                        )}
                                    </div>
                                </details>
                            )
                        })}
                    </div>
                )
            })}
        </div>
    )
}

export default function FirewallCatalog() {
    const [curriculum, setCurriculum] = useState(null)
    const [selectedSectionId, setSelectedSectionId] = useState(null)
    const [error, setError] = useState('')
    const [attempt, setAttempt] = useState(0)

    useEffect(() => {
        const controller = new AbortController()

        async function load() {
            try {
                const data = await requestJson(`${apiPath}/curriculum`, { signal: controller.signal })
                if (!Array.isArray(data.sections)) {
                    throw new Error('Nieprawidłowy program nauczania.')
                }

                if (!controller.signal.aborted) setCurriculum(data)
            } catch (reason) {
                if (!controller.signal.aborted) setError(reason.message)
            }
        }

        load()
        return () => controller.abort()
    }, [attempt])

    function retry() {
        setError('')
        setCurriculum(null)
        setAttempt(previous => previous + 1)
    }

    if (error) {
        return (
            <div className="firewall-message" role="alert">
                <p>{error}</p>
                <button type="button" onClick={retry}>Spróbuj ponownie</button>
            </div>
        )
    }

    if (!curriculum) {
        return <p className="firewall-message" role="status">Ładowanie programu nauczania…</p>
    }

    if (curriculum.sections.length === 0) {
        return <p className="firewall-message">Brak sekcji programu nauczania.</p>
    }

    const lessons = curriculum.sections.flatMap(section => section.lessons)
    const exercises = curriculum.sections.flatMap(section => section.exercises)
    const ready = exercises.filter(exercise => exercise.implementation_status === 'ready').length
    const selectedSection = curriculum.sections.find(section => section.id === selectedSectionId)
        ?? curriculum.sections[0]

    return (
        <div className="firewall-catalog">
            <div className="firewall-overview">
                <div>
                    <h3>{curriculum.title}</h3>
                    <p>{curriculum.description}</p>
                </div>
                <div className="firewall-stats" aria-label="Liczba elementów programu">
                    <div><strong>{curriculum.sections.length}</strong><span>sekcji</span></div>
                    <div><strong>{lessons.length}</strong><span>lekcji w programie</span></div>
                    <div><strong>{ready}/{exercises.length}</strong><span>działających ćwiczeń</span></div>
                </div>
            </div>

            <div className="firewall-browser">
                <nav className="firewall-sections" aria-label="Sekcje modułu Firewall">
                    {curriculum.sections.map((section, index) => (
                        <button
                            key={section.id}
                            type="button"
                            aria-pressed={section.id === selectedSection.id}
                            onClick={() => setSelectedSectionId(section.id)}
                        >
                            <span className="firewall-section-index">{String(index + 1).padStart(2, '0')}</span>
                            <span>{section.title}</span>
                        </button>
                    ))}
                </nav>
                <SectionDetail key={selectedSection.id} section={selectedSection} />
            </div>
        </div>
    )
}
