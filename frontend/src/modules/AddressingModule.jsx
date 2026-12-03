import {useState} from 'react'
import {ArrowRight, Check} from 'lucide-react'
import TopBar from '../components/TopBar.jsx'
import {ExercisePreview, FullLesson} from './FirewallCatalog.jsx'
import {PacketRouteLab, SubnetLab} from './s01/IPv4Lab.jsx'
import LessonLab from './laboratoria/LessonLab.jsx'
import './AddressingModule.css'

const difficultyLabels = {
    podstawowy: 'Podstawowy',
    sredni: 'Średni',
    zaawansowany: 'Zaawansowany',
}

const fullWidthExerciseIds = new Set(['s01-e01', 's01-e02', 's01-e03'])

export default function AddressingModule({section, isAdmin, savedProgress}) {
    const [activeIndex, setActiveIndex] = useState(0)
    const [passedExercises, setPassedExercises] = useState({})
    const {lessons, exercises} = section
    const items = [...lessons, ...exercises]
    const lessonCount = lessons.length
    const exerciseCount = exercises.length
    const isSubnetLabActive = fullWidthExerciseIds.has(items[activeIndex]?.id)

    function recordResult(exerciseId, result) {
        if (result.passed === true) {
            setPassedExercises(previous => ({...previous, [exerciseId]: true}))
        }
    }

    function planItems(entries, startIndex) {
        return entries.map((entry, offset) => {
            const index = startIndex + offset
            const isPassed = index >= lessonCount &&
                (savedProgress?.[entry.id] === true || passedExercises[entry.id] === true)

            return (
                <li key={entry.id}>
                    <button
                        type="button"
                        aria-current={index === activeIndex ? 'step' : undefined}
                        onClick={() => setActiveIndex(index)}
                    >
                        <span className="addressing-plan-number" aria-hidden="true">
                            {offset + 1}.
                        </span>
                        <span>{entry.title}</span>
                        {isPassed && (
                            <span className="addressing-passed" role="img" aria-label="Zaliczone">
                                <Check size={16} aria-hidden="true"/>
                            </span>
                        )}
                    </button>
                </li>
            )
        })
    }

    return (
        <div className="addressing-view">
            <TopBar backHref="/home" showAdminLink={isAdmin}/>

            <main className={isSubnetLabActive
                ? 'addressing-shell addressing-shell--subnet-lab'
                : 'addressing-shell'}>
                {!isSubnetLabActive && (
                    <header className="addressing-heading">
                        <h1>{section.title}</h1>
                    </header>
                )}

                <div className="addressing-layout">
                    <nav className="addressing-plan" aria-label="Plan modułu">
                        {lessonCount > 0 && (
                            <section>
                                <h2>Lekcje</h2>
                                <ol>{planItems(lessons, 0)}</ol>
                            </section>
                        )}

                        {exerciseCount > 0 && (
                            <section>
                                <h2>Ćwiczenia</h2>
                                <ol>{planItems(exercises, lessonCount)}</ol>
                            </section>
                        )}
                    </nav>

                    <div className="addressing-workspace">
                        {items.map((item, index) => {
                            const isLesson = index < lessonCount
                            const hasNext = index + 1 < items.length
                            const nextLabel = index + 1 < lessonCount
                                ? 'Następna lekcja'
                                : isLesson ? 'Przejdź do ćwiczeń' : 'Następne ćwiczenie'

                            return (
                                <article
                                    key={item.id}
                                    className="addressing-content"
                                    hidden={index !== activeIndex}
                                >
                                    {fullWidthExerciseIds.has(item.id) ? (
                                        <h1 className="subnet-lab-title">{item.title}</h1>
                                    ) : (
                                        <>
                                            <p className="addressing-meta">
                                                {isLesson
                                                    ? `Lekcja ${index + 1} z ${lessonCount}`
                                                    : `Ćwiczenie ${index - lessonCount + 1} z ${exerciseCount}`}
                                            </p>

                                            <h2>{item.title}</h2>

                                            <p className="addressing-intro">
                                                {isLesson ? item.overview : item.scenario}
                                            </p>

                                            {!isLesson && (
                                                <p className="addressing-meta addressing-exercise-meta">
                                                    {difficultyLabels[item.difficulty] ?? item.difficulty}
                                                    {' · '}{item.estimated_minutes} min
                                                </p>
                                            )}
                                        </>
                                    )}

                                    {item.id === 's01-l01' && <SubnetLab/>}
                                    {item.id === 's01-l03' && <PacketRouteLab/>}
                                    <LessonLab lessonId={item.id} items={items} onSelect={setActiveIndex}/>

                                    <div className="addressing-material">
                                        {isLesson ? (
                                            <FullLesson lessonId={item.id} autoLoad={index === activeIndex}/>
                                        ) : item.implementation_status === 'ready' ? (
                                            <ExercisePreview
                                                exerciseId={item.id}
                                                studentView
                                                autoLoad={index === activeIndex}
                                                onResult={result => recordResult(item.id, result)}
                                            />
                                        ) : (
                                            <p>Ćwiczenie czeka na udostępnienie.</p>
                                        )}
                                    </div>

                                    {hasNext && (
                                        <div className={isLesson ? "addressing-actions" : "addressing-actions addressing-actions--exercise"}>
                                            <button
                                                type="button"
                                                onClick={() => setActiveIndex(index + 1)}
                                            >
                                                {nextLabel}
                                                <ArrowRight size={17} aria-hidden="true"/>
                                            </button>
                                        </div>
                                    )}
                                </article>
                            )
                        })}

                        {items.length === 0 && <p>Brak lekcji i ćwiczeń do wyświetlenia.</p>}
                    </div>
                </div>
            </main>
        </div>
    )
}