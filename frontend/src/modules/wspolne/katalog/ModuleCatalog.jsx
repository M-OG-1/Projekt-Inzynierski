import { useEffect, useState } from 'react'
import {apiPath, requestJson} from './catalogApi.js'
import './ModuleCatalog.css'
import {FullLesson} from './FullLesson.jsx'

function SectionDetail({ section }) {

    return (
        <div className="firewall-detail">
            <h4>{section.title}</h4>
            <p className="firewall-goal">{section.learning_goal}</p>

            <h5>Materiały i lekcje</h5>
            <div className="firewall-lesson-list">
                {section.lessons.map((lesson, index) => (
                    <details key={lesson.id} className="firewall-entry">
                        <summary>
                            <span className="firewall-entry-number">{index + 1}.</span> {lesson.title}
                        </summary>
                        <div className="firewall-entry-body">
                            <p>{lesson.overview}</p>

                            {lesson.prerequisites?.length > 0 && (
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

            </div>
    )
}

export default function ModuleCatalog() {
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
    const selectedSection = curriculum.sections.find(section => section.id === selectedSectionId)
        ?? curriculum.sections[0]

    return (
        <div className="firewall-catalog">
            <div className="firewall-overview">
                <div>
                    <h3>{curriculum.title}</h3>
                    <p>Lekcje o projektowaniu i diagnozowaniu polityk filtrowania ruchu.</p>
                </div>
                <div className="firewall-stats" aria-label="Liczba elementów programu">
                    <div><strong>{curriculum.sections.length}</strong><span>sekcji</span></div>
                    <div><strong>{lessons.length}</strong><span>lekcji w programie</span></div>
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
