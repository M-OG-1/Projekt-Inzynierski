import {learningPath} from '../modules/learningPath.js'
import {exercisesFor} from '../modules/wspolne/cwiczenia/learningExercises.js'
import {readApiResponse} from '../apiResponse.js'
import {useEffect, useState} from 'react'
import {Search, Layers, ArrowRight, Monitor, TrendingUp} from 'lucide-react'
import './Dashboard.css'
import TopBar from '../components/TopBar.jsx'
import ModulePage from '../modules/wspolne/widok/ModulePage.jsx'
import {networkBasicsSection, replacedSectionId} from '../modules/01-podstawy-sieci/modul.js'
import ModuleArt from './ModuleArt.jsx'
import {moduleThemes} from '../modules/moduleThemes.js'
import NetworkSimulator from '../modules/symulacja-sieci/NetworkSimulator.jsx'

const actions = {new: 'Rozpocznij', visited: 'Wróć do lekcji'}
const filters = [
    ['all', 'Wszystkie'],
    ['visited', 'Odwiedzone'],
    ['new', 'Nieotwierane'],
]

async function fetchDashboardData(path, signal) {
    const response = await fetch(path, {signal, cache: 'no-store'})

    if (
        response.status === 401 ||
        (response.redirected && new URL(response.url).pathname === '/')
    ) {
        window.location.replace('/')
        throw new Error('Sesja wygasła.')
    }

    const result = await readApiResponse(response)
    if (!response.ok || result.success === false || result.data == null) {
        throw new Error(result.message || 'Nie udało się pobrać danych.')
    }

    return result.data
}

export default function Dashboard() {
    const [data, setData] = useState(null)
    const [error, setError] = useState('')
    const [activeFilter, setActiveFilter] = useState('all')
    const [query, setQuery] = useState('')
    const [themePreference, setThemePreference] = useState(() => {
        try {
            return window.localStorage.getItem('netedu-theme')
        } catch {
            return null
        }
    })

    function changeTheme(theme) {
        setThemePreference(theme)
        try {
            window.localStorage.setItem('netedu-theme', theme)
        } catch {
            // The theme still works for the current page when storage is disabled.
        }
    }

    useEffect(() => {
        const controller = new AbortController()

        async function loadDashboard() {
            try {
                const user = await fetchDashboardData(
                    '/api/own_data',
                    controller.signal,
                )
                const sections = await fetchDashboardData(
                    '/api/modules/firewall/sections',
                    controller.signal,
                )
                if (
                    !Array.isArray(sections) || sections.some(section =>
                        typeof section?.id !== 'string' || typeof section.title !== 'string' ||
                        !Array.isArray(section.lessons)
                    )
                ) {
                    throw new Error('Nie udało się odczytać listy modułów.')
                }

                if (!controller.signal.aborted) setData({user, sections})
            } catch (err) {
                if (err.name !== 'AbortError') {
                    setError(err.message || 'Nie udało się wczytać dashboardu.')
                }
            }
        }

        loadDashboard()
        return () => controller.abort()
    }, [])

    const theme = themePreference === 'light' ? 'light' : 'dark'
    if (error) {
        return (
            <main className="dashboard">
                <p role="alert">{error}</p>
                <button type="button" onClick={() => window.location.reload()}>
                    Spróbuj ponownie
                </button>
            </main>
        )
    }

    if (!data) {
        return (
            <main className="dashboard" role="status">
                Wczytywanie dashboardu…
            </main>
        )
    }

    const {user, sections: fetchedSections} = data
    const sections = learningPath(fetchedSections).filter(entry => entry.section)
    const isAdmin = user.perms > 1
    const accountProps = {user, theme, onThemeChange: changeTheme}
    const storageKey = 'netedu:catalog:' + encodeURIComponent(user.login ?? user.id)
    let history = {}
    try {
        history = JSON.parse(localStorage.getItem(storageKey)) || {}
    } catch { /* Nawigacja działa także bez pamięci lokalnej. */
    }

    function remember(sectionId, itemId, passedId) {
        try {
            const current = JSON.parse(localStorage.getItem(storageKey)) || {}
            const entry = current[sectionId] ?? {}
            const seen = new Set(entry.seen)
            seen.add(itemId)
            const passed = new Set(entry.passed ?? [])
            if (passedId) passed.add(passedId)
            current[sectionId] = {...entry, last: itemId, seen: [...seen], passed: [...passed]}
            current.lastSection = sectionId
            localStorage.setItem(storageKey, JSON.stringify(current))
        } catch { /* Brak dostępu do pamięci przeglądarki. */
        }
    }

    const modules = sections.map(({section, number}) => {
        const {id, title, lessons} = section
        const local = history[id] ?? {}
        const exercises = exercisesFor(section)
        const passedCount = exercises.filter(task => local.passed?.includes(task.id)).length
        const totalExercises = exercises.length
        const total = lessons.length
        const visited = lessons.filter(lesson => local.seen?.includes(lesson.id))
        const count = visited.length
        const status = count ? 'visited' : 'new'
        const visual = moduleThemes[id] ?? {color: '#4acbfa', ink: '#006682', tags: []}
        const resume = [...lessons, ...exercises].find(item => item.id === local.last)?.id ?? visited.at(-1)?.id
        const url = '/home?module=' + encodeURIComponent(id)
        return {
            id,
            title,
            section,
            number: Number(number),
            passedCount,
            totalExercises,
            total,
            count,
            status,
            visual,
            description: visual.description ?? section.learning_goal,
            percent: total ? Math.round(count * 100 / total) : 0,
            href: resume ? url + '&item=' + encodeURIComponent(resume) : url
        }
    })
    const params = new URLSearchParams(window.location.search)
    const selected = params.get('module')
    if (params.get('view') === 'simulation') {
        return (
            <div className="dashboard-page" data-theme={theme}>
                <TopBar backHref="/home" sectionTitle="Symulator sieci" showAdminLink={isAdmin} {...accountProps}/>
                <main className="dashboard"><NetworkSimulator/></main>
            </div>
        )
    }
    if (selected !== null) {
        const current = modules.find(mod => mod.id === (selected === replacedSectionId ? networkBasicsSection.id : selected))
        if (current) {
            return <ModulePage key={current.id} section={current.section} isAdmin={isAdmin}
                               initialItem={params.get('item')} onVisit={remember}
                               {...accountProps}/>
        }
        return <div className="dashboard-page" data-theme={theme}>
            <TopBar backHref="/home" showAdminLink={isAdmin} {...accountProps}/>
            <main className="dashboard"><h1>Moduł niedostępny</h1></main>
        </div>
    }

    const progressView = params.get('view') === 'progress'
    const matching = modules.filter(mod => [mod.title, mod.id, ...mod.visual.tags]
        .some(value => value.toLowerCase().includes(query.trim().toLowerCase())))
    const visible = matching.filter(mod => activeFilter === 'all' || mod.status === activeFilter)
    const opened = modules.filter(mod => mod.count > 0).length
    const percent = modules.length ? Math.round(opened * 100 / modules.length) : 0
    const total = modules.reduce((sum, mod) => sum + mod.total, 0)
    const seen = modules.reduce((sum, mod) => sum + mod.count, 0)
    const recent = modules.find(mod => mod.id === history.lastSection && mod.count)
    const next = recent ?? modules[0]
    return (
        <div className="dashboard-page" data-theme={theme}>
            <TopBar showAdminLink={isAdmin} {...accountProps}>
                <nav aria-label="Panel nauki" className="dash-nav">
                    <a href="/home" aria-current={!progressView ? 'page' : undefined}><Layers/>Moduły</a>
                    <a href="/home?view=simulation"><Monitor aria-hidden="true"/>Symulator sieci</a>
                    <a href="/home?view=progress" aria-current={progressView ? 'page' : undefined}><TrendingUp/>Postępy</a>
                </nav>
            </TopBar>
            <main className="dashboard">
                <header className="dash-overview">
                    <div className="dash-title">
                        <h1>{progressView ? 'Postępy w nauce' : 'Moduły edukacyjne'}</h1>
                        <p>{progressView ? 'Historia otwartych lekcji w poszczególnych modułach.' : 'Ścieżka nauki i symulacji bezpieczeństwa sieci komputerowych'}</p>
                    </div>
                    <div className="dash-stats">
                        <div className="dash-box">
                            <span>Odwiedzone moduły</span>
                            <strong>{opened} / {modules.length}</strong>
                            <b style={{'--fill': percent + '%'}}>{percent}%</b>
                        </div>
                        <div className="dash-box">
                            <span>Otwarte lekcje</span>
                            <div className="dash-row">
                                <strong>{seen} / {total}</strong><span>{total ? Math.round(seen * 100 / total) : 0}%</span>
                            </div>
                            <progress value={seen} max={total || 1} aria-label="Otwarte lekcje"/>
                        </div>
                        <div className="dash-box dash-last">
                            <span>{recent ? 'Ostatnia aktywność' : 'Kolejny moduł'}</span>
                            <strong title={next.title}>{next.title}</strong>
                            <a href={next.href}>{actions[next.status]}
                                <ArrowRight/></a>
                        </div>
                    </div>
                </header>
                <div className="dash-row dash-toolbar">
                    <div className="dash-filters" role="group" aria-label="Filtruj moduły">
                        {filters.map(([id, label]) => <button key={id} type="button"
                                                                     aria-pressed={activeFilter === id}
                                                                     onClick={() => setActiveFilter(id)}>
                            {label} ({matching.filter(mod => id === 'all' || mod.status === id).length})
                        </button>)}
                    </div>
                    <label className="dash-search"><Search/><input type="search" aria-label="Szukaj modułu"
                                                                   placeholder="Szukaj modułu…" value={query}
                                                                   onChange={event => setQuery(event.target.value)}/></label>
                </div>
                {!visible.length && <p role="status">Brak pasujących modułów. Zmień filtr lub wyszukiwane hasło.</p>}
                <section className={progressView ? 'dash-list' : 'dash-grid'} aria-label="Lista modułów">
                    {visible.map(mod => <article key={mod.id} className="dash-card"
                                                 style={{'--accent': theme === 'dark' ? mod.visual.color : mod.visual.ink}}>
                        <ModuleArt id={mod.id}/>
                        <div className="dash-info">
                            <div className="dash-row">
                                <span>Moduł {mod.number}</span>
                                <span>{mod.count ? 'Odwiedzony' : 'Nowy'}</span>
                            </div>
                            <h2>{mod.title}</h2>
                            {!progressView && <>
                                <p>{mod.description}</p>
                                <div className="dash-tags">{mod.visual.tags.map(tag => <span
                                    key={tag}>{tag}</span>)}</div>
                            </>}
                        </div>
                        <footer>
                                <div>
                                    <div className="dash-row">
                                        <span>Otwarte lekcje · {mod.count} z {mod.total}</span>
                                            <span>{mod.percent}%</span>
                                        </div>
                                        <progress value={mod.count} max={mod.total || 1}
                                                  aria-label={'Postęp • ' + mod.title}/>
                                        <span className="dash-exercise-count">Zaliczone ćwiczenia: {mod.passedCount} z {mod.totalExercises}</span>
                                    </div>
                                <a href={mod.href}
                                   aria-label={actions[mod.status] + ' • ' + mod.title}>{actions[mod.status]}
                                    <ArrowRight/></a>
                            </footer>
                    </article>)}
                </section>
                {progressView && <p className="dash-note">Historia jest zapisywana w tej przeglądarce. Otwarcie lekcji nie oznacza zaliczenia modułu.</p>}
            </main>
        </div>
    )
}