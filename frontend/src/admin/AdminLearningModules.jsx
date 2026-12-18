import {useEffect, useMemo, useState} from 'react'
import {learningPath} from '../modules/learningPath.js'
import {exercisesFor} from '../modules/wspolne/cwiczenia/learningExercises.js'
import './AdminLearningModules.css'

function lessonLink(moduleId, itemId) {
    return `/home?module=${encodeURIComponent(moduleId)}&item=${encodeURIComponent(itemId)}`
}

function isPlanned(item) {
    return (item.implementation_status != null && item.implementation_status !== 'ready')
}

function ItemList({items, moduleId, emptyText, kind = 'lekcję'}) {
    if (!items.length) return <p className="admin-learning-empty">{emptyText}</p>

    return (
        <ol className="admin-learning-items">
            {items.map((item, index) => {
                const planned = isPlanned(item)
                return <li key={item.id}>
                    <span className="admin-learning-item-number">{String(index + 1).padStart(2, '0')}</span>
                    <span className="admin-learning-item-content">
                        <strong>{item.title}</strong>
                    </span>
                    {planned ? (
                        <span className="admin-learning-planned">W przygotowaniu</span>
                    ) : (
                        <a href={lessonLink(moduleId, item.id)} className="admin-learning-item-link">
                            Otwórz {kind}
                        </a>
                    )}
                </li>
            })}
        </ol>
    )
}

export default function AdminLearningModules() {
    const [firewallSections, setFirewallSections] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [activeId, setActiveId] = useState(() => learningPath([])[0].id)

    useEffect(() => {
        const controller = new AbortController()
        async function load() {
            try {
                const response = await fetch('/api/modules/firewall/sections', {
                    signal: controller.signal,
                    credentials: 'same-origin',
                    cache: 'no-store',
                })
                const body = await response.json().catch(() => null)
                if (!response.ok || body?.api_status !== 'OK' || !Array.isArray(body?.data)) {
                    throw new Error(body?.data?.message || 'Nie udało się pobrać sekcji Firewall z API.')
                }
                if (!controller.signal.aborted) setFirewallSections(body.data)
            } catch (reason) {
                if (!controller.signal.aborted) setError(reason.message || 'Nie udało się pobrać modułów.')
            } finally {
                if (!controller.signal.aborted) setLoading(false)
            }
        }
        load()
        return () => controller.abort()
    }, [])

    const modules = useMemo(() => learningPath(firewallSections), [firewallSections])

    const active = modules.find(module => module.id === activeId)
    const section = active?.section
    const exercises = section ? exercisesFor(section) : []

    return (
        <div className="admin-learning">
            <p className="admin-learning-intro">
                Katalog edukacyjny zgodny z panelem ucznia. Wybierz moduł, aby zobaczyć jego
                lekcje i ćwiczenia oceniane. Materiały otwierają się w istniejącym widoku nauki.
            </p>
            {loading && <p role="status" className="admin-learning-notice">Wczytywanie sekcji Firewall…</p>}
            {error && <p role="alert" className="admin-learning-notice admin-learning-error">{error}</p>}

            <div className="admin-learning-grid" aria-label="Lista modułów edukacyjnych">
                {modules.map(module => {
                    const ready = Boolean(module.section)
                    return (
                        <button
                            type="button"
                            className="admin-learning-card"
                            key={module.id}
                            disabled={!ready}
                            aria-pressed={activeId === module.id}
                            onClick={() => setActiveId(module.id)}
                        >
                            <span className="admin-learning-number">{module.number}</span>
                            <strong>{module.section?.title ?? 'Moduł Firewall — wczytywanie'}</strong>
                            <span className="admin-learning-counter">
                                {ready ? `${module.section.lessons.length} lekcji · ${exercisesFor(module.section).length} ćwiczeń` : 'Brak danych z API'}
                            </span>
                        </button>
                    )
                })}
            </div>

            {section && (
                <section className="admin-learning-detail" aria-label={`Zawartość modułu ${active.number}`}>
                    <div className="admin-learning-detail-header">
                        <div>
                            <span className="admin-learning-eyebrow">MODUŁ {active.number}</span>
                            <h3>{section.title}</h3>
                            {section.learning_goal && <p>{section.learning_goal}</p>}
                        </div>
                        <a className="admin-learning-primary" href={`/home?module=${encodeURIComponent(active.id)}`}>
                            Podgląd modułu
                        </a>
                    </div>

                    <h4>Lekcje ({section.lessons.length})</h4>
                    <ItemList items={section.lessons} moduleId={active.id} emptyText="Brak lekcji."/>
                    <h4>Ćwiczenia oceniane ({exercises.length})</h4>
                    <ItemList items={exercises} moduleId={active.id} emptyText="Brak ćwiczeń." kind="ćwiczenie"/>
                </section>
            )}

            <div className="admin-learning-footer">
                <div>
                    <strong>Symulator bezpieczeństwa sieci</strong>
                    <p>Wizualizacja topologii, misje, reguły Firewall i audyt bezpieczeństwa.</p>
                </div>
                <a className="admin-learning-primary" href="/home?view=simulation">Otwórz symulator</a>
            </div>
        </div>
    )
}
