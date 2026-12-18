import SecurityTheory from '../teoria/Theory.jsx'
import {moduleThemes} from '../../moduleThemes.js'
import ServicesLesson from '../../02-adresacja-ip/lekcje/05-uslugi/ServicesLesson.jsx'
import {useEffect, useState, useRef} from 'react'
import {flushSync} from 'react-dom'
import {ArrowRight} from 'lucide-react'
import ExercisePanel from '../cwiczenia/ExercisePanel.jsx'
import {exercisesFor} from '../cwiczenia/learningExercises.js'
import TopBar from '../../../components/TopBar.jsx'
import {FullLesson} from '../katalog/FullLesson.jsx'
import '../zapora/Firewall.css'
import OsiTcpIpLesson from '../../01-podstawy-sieci/lekcje/01-osi-tcp-ip/OsiTcpIpLesson.jsx'
import TopologyLesson from '../../01-podstawy-sieci/lekcje/02-topologie/TopologyLesson.jsx'
import NetworkDevicesLesson from '../../01-podstawy-sieci/lekcje/03-urzadzenia/NetworkDevicesLesson.jsx'
import EthernetLesson from '../../01-podstawy-sieci/lekcje/04-ethernet/EthernetLesson.jsx'
import Ipv4Lesson from '../../02-adresacja-ip/lekcje/01-ipv4/Ipv4Lesson.jsx'
import SubnettingLesson from '../../02-adresacja-ip/lekcje/02-podsieci/SubnettingLesson.jsx'
import Ipv6Lesson from '../../02-adresacja-ip/lekcje/03-ipv6/Ipv6Lesson.jsx'
import ProtocolLesson from '../../02-adresacja-ip/lekcje/04-protokoly/ProtocolLesson.jsx'
import Policy from '../../04-zasady-zapory/lekcje/FirewallDecisionLab.jsx'
import Tracking from '../../04-zasady-zapory/lekcje/FirewallLessons.jsx'
import FirewallIntro from '../../04-zasady-zapory/lekcje/FirewallIntro.jsx'
import RuleLessons from '../../05-konfiguracja-regul/lekcje/RuleLessons.jsx'
import ZoneAccessLab from '../../06-segmentacja/lekcje/ZoneAccessLab.jsx'
import Communication from '../../07-bezpieczna-komunikacja/lekcje/Communication.jsx'
import LogInspectorLab from '../../08-diagnostyka/lekcje/LogInspectorLab.jsx'
import Incidents from '../../09-reagowanie-na-incydenty/lekcje/Incidents.jsx'
import './ModulePage.css'
import './LessonTypography.css'

const lessonsWithDiagrams = new Map([
    ['podstawy-osi-tcp-ip', OsiTcpIpLesson],
    ['podstawy-topologie', TopologyLesson],
    ['podstawy-urzadzenia', NetworkDevicesLesson],
    ['podstawy-ethernet', EthernetLesson],
    ['adresacja-ipv4', Ipv4Lesson],
    ['adresacja-podsieci', SubnettingLesson],
    ['adresacja-ipv6', Ipv6Lesson],
    ['adresacja-protokoly', ProtocolLesson],
    ['adresacja-lab', ServicesLesson],
])

const moduleViews = {
    s04: RuleLessons,
    s05: ZoneAccessLab,
    'secure-communication': Communication,
    s06: LogInspectorLab,
    'incident-response': Incidents,
}
const firewallViews = {'s03-l01': FirewallIntro, 's03-l02': Policy, 's03-l03': Tracking}

export default function ModulePage({section, isAdmin, user, theme = 'dark', onThemeChange, initialItem, onVisit}) {
    const lessons = section.lessons
    const exercises = exercisesFor(section)
    const items = [...lessons, ...exercises]
    const [activeIndex, setActiveIndex] = useState(() => Math.max(0,
        items.findIndex(item => item.id === initialItem)
    ))
    const activeExercise = items[activeIndex]?.type === 'exercise'
    const currentItem = items[activeIndex]?.id
    const lastVisit = useRef(null)
    const markReady = id => {
        if (id !== currentItem || lastVisit.current === id) return
        lastVisit.current = id
        onVisit?.(section.id, id)
    }
    const lessonCount = lessons.length
    const ModuleView = moduleViews[section.id]
    const localContent = section.id === 'secure-communication' || section.id === 'incident-response'
    const firewall = section.id === 's03' || Boolean(ModuleView)
    const reading = !firewall && section.localTheory === true
    useEffect(() => {
        if (!activeExercise && currentItem && (localContent || reading || lessonsWithDiagrams.has(currentItem))
            && lastVisit.current !== currentItem) {
            lastVisit.current = currentItem
            onVisit?.(section.id, currentItem)
        }
    }, [currentItem, activeExercise, localContent, reading, section.id, onVisit])
    const palette = moduleThemes[section.id]
    const accent = (theme === 'dark' ? palette?.color : palette?.ink) ?? 'var(--addressing-text)'
    const lessonStyle = {
        '--nt-color': accent,
        ...(reading && {'--nt-action': accent}),
        ...(firewall && {'--coral': accent}),
    }

    function goToItem(index) {
        if (index !== activeIndex) lastVisit.current = null
        const url = new URL(window.location.href)
        url.searchParams.set('item', items[index].id)
        window.history.replaceState(window.history.state, '', url)
        flushSync(() => setActiveIndex(index))
        window.scrollTo({top: 0, behavior: 'instant'})
    }

    function planItems(entries, offset = 0) {
        return entries.map((entry, index) => {
            return (
                <li key={entry.id}>
                    <button
                        type="button"
                        aria-current={index + offset === activeIndex ? 'step' : undefined}
                        onClick={() => goToItem(index + offset)}
                    >
                        <span className="addressing-plan-marker" aria-hidden="true"/>
                        <span>{entry.title}</span>
                    </button>
                </li>
            )
        })
    }

    return (
        <div className={theme === 'dark' ? 'addressing-view addressing-dark' : 'addressing-view'} data-theme={theme}>
            <TopBar backHref="/home" sectionTitle={section.title} showAdminLink={isAdmin} user={user} theme={theme} onThemeChange={onThemeChange}/>

            <main className="addressing-shell">
                <div className="addressing-layout">
                    <nav className="addressing-plan" aria-label="Plan modułu">
                        <div className="addressing-plan-sticky">
                            <div className="addressing-plan-header">
                                <p>{section.title}</p>
                            </div>
                            {lessonCount > 0 && (
                                <section>
                                    <h2>Lekcje</h2>
                                    <ol>{planItems(lessons)}</ol>
                                </section>
                            )}
                            {exercises.length > 0 && (
                                <section>
                                    <h2>Ćwiczenia oceniane ({exercises.length})</h2>
                                    <ol>{planItems(exercises, lessonCount)}</ol>
                                </section>
                            )}
                        </div>
                    </nav>

                    <div className="addressing-workspace">
                        {items.map((item, index) => {
                            const isExercise = item.type === 'exercise'
                            const FirewallView = firewallViews[item.id]
                            const LessonDiagram = lessonsWithDiagrams.get(item.id)
                            const hasNext = index + 1 < items.length
                            const isIpv4Lesson = LessonDiagram === Ipv4Lesson
                            return (
                                <article
                                    key={item.id}
                                    style={lessonStyle}
                                    className={isExercise ? 'addressing-content addressing-content--wide learn-ex-article' : reading ? 'addressing-content addressing-content--wide nt-page' : firewall ? 'addressing-content addressing-content--wide f4-page' : isIpv4Lesson
                                        ? 'addressing-content addressing-content--wide addressing-content--ipv4'
                                        : LessonDiagram ? 'addressing-content addressing-content--wide' : 'addressing-content'}
                                    hidden={index !== activeIndex}
                                >
                                    {!isExercise && <h1>{item.title}</h1>}
                                    <div className="addressing-material">
                                        {isExercise ? (index === activeIndex ? (
                                            <ExercisePanel exercise={{...item, lessonTitles: Object.fromEntries(lessons.map(lesson => [lesson.id, lesson.title]))}}
                                                onOpenLesson={lessonId => {
                                                    const lessonIndex = lessons.findIndex(lesson => lesson.id === lessonId)
                                                    if (lessonIndex >= 0) goToItem(lessonIndex)
                                                }}
                                                onResult={result => onVisit?.(section.id, item.id, result.passed ? item.id : undefined)}/>
                                        ) : null) : ModuleView ? (
                                            localContent ? <ModuleView item={item}/> :
                                                <FullLesson lessonId={item.id} autoLoad={index === activeIndex} onReady={markReady} view={ModuleView}/>
                                        ) : LessonDiagram ? <LessonDiagram/> : reading ? (
                                            <SecurityTheory id={item.id}/>
                                        ) : (
                                            <FullLesson lessonId={item.id} autoLoad={index === activeIndex} onReady={markReady} view={FirewallView}/>
                                        )}
                                    </div>
                                    <div className={'addressing-actions addressing-lesson-actions' + (isIpv4Lesson && !isExercise ? ' ipv4-lesson-actions' : '')}>
                                        {!isExercise && <label className="addressing-lesson-progress">
                                            <span>Lekcja {index + 1} z {lessonCount}</span>
                                            <progress value={index + 1} max={lessonCount}/>
                                        </label>}
                                        {hasNext ? <button type="button" onClick={() => goToItem(index + 1)}>
                                            {items[index + 1].type === 'exercise' ? 'Następne: ćwiczenie' : 'Następna lekcja'} <ArrowRight size={17} aria-hidden="true"/>
                                        </button> : <a className="lesson-return" href="/home">Wróć do modułów <ArrowRight size={17}/></a>}
                                    </div>
                                </article>
                            )
                        })}

                        {items.length === 0 && <p>Brak materiałów do wyświetlenia.</p>}
                    </div>
                </div>
            </main>
        </div>
    )
}