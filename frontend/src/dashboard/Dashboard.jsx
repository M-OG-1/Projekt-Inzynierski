import {readApiResponse} from '../apiResponse.js'
import {useEffect, useState} from 'react'
import {Search, Shield, CirclePlay} from 'lucide-react'
import './Dashboard.css'
import TopBar from '../components/TopBar.jsx'
import AddressingModule from '../modules/AddressingModule.jsx'
import networkCover from '../assets/s01.jpg'
import servicesCover from '../assets/s02.jpg'
import firewallCover from '../assets/s03.jpg'
import protocolsCover from '../assets/s04.jpg'
import segmentationCover from '../assets/s05.jpg'
import logsCover from '../assets/s06.jpg'

const moduleImages = new Map([
    ['example_module_1', segmentationCover],
    ['example_module_1337', firewallCover],
    ['example_module_DEADBEEF', logsCover],
    ['example_module_2', networkCover],
    ['s01', networkCover],
    ['s02', servicesCover],
    ['s03', firewallCover],
    ['s04', protocolsCover],
    ['s05', segmentationCover],
    ['s06', logsCover],
    ['123', protocolsCover],
])

const moduleDescriptions = {
    example_module_1: 'Sprawdź, który port TCP trzeba dopuścić w zaporze, aby działał HTTPS.',
    example_module_1337: 'Ustaw reguły zapory i sprawdź, które połączenia mogą dotrzeć do serwera.',
    example_module_DEADBEEF: 'Przejrzyj logi sieciowe i znajdź połączenia zablokowane przez zaporę.',
    example_module_2: 'Dobierz adresy IP dla urządzeń w małej sieci firmowej.',
    '123': 'Dopasuj protokoły sieciowe do usług, takich jak poczta, DNS i strony WWW.',
}

const filters = [
    ['all', 'Wszystkie'],
    ['in-progress', 'W trakcie'],
    ['not-started', 'Do rozpoczęcia'],
    ['completed', 'Ukończone'],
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

    useEffect(() => {
        const controller = new AbortController()

        async function loadDashboard() {
            try {
                const user = await fetchDashboardData(
                    '/api/own_data',
                    controller.signal,
                )
                const progress = await fetchDashboardData(
                    '/api/own_module_progress',
                    controller.signal,
                )

                const sections = await fetchDashboardData(
                    '/api/modules/firewall/sections',
                    controller.signal,
                )
                if (
                    !Array.isArray(sections) || sections.some(section =>
                        typeof section?.id !== 'string' || typeof section.title !== 'string' ||
                        !Array.isArray(section.lessons) || !Array.isArray(section.exercises)
                    )
                ) {
                    throw new Error('Nie udało się odczytać listy modułów.')
                }

                if (!controller.signal.aborted) setData({user, progress, sections})
            } catch (err) {
                if (err.name !== 'AbortError') {
                    setError(err.message || 'Nie udało się wczytać dashboardu.')
                }
            }
        }

        loadDashboard()
        return () => controller.abort()
    }, [])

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

    const {user, progress, sections} = data
    const sectionsById = new Map(sections.map(section => [section.id, section]))
    const readyTasksById = new Map(sections.map(section => [
        section.id,
        section.exercises.filter(task => task.implementation_status === 'ready'),
    ]))
    const getModuleTitle = moduleId => sectionsById.get(moduleId)?.title ?? moduleId
    const isAdmin = user.perms > 1
    const completedModules = new Set(user.completed_modules ?? [])
    const progressByModule = progress ?? {}
    const moduleIds = [
        ...new Set([
            ...sectionsById.keys(),
            ...Object.keys(progressByModule),
            ...completedModules,
        ]),
    ]

    function getModuleStatus(moduleId) {
        if (completedModules.has(moduleId)) return 'completed'
        if (Object.hasOwn(progressByModule, moduleId)) return 'in-progress'
        return 'not-started'
    }

    const searchQuery = query.trim().toLowerCase()
    const visibleModuleIds = moduleIds.filter(moduleId => {
        const matchesStatus = activeFilter === 'all' || getModuleStatus(moduleId) === activeFilter
        const matchesSearch = getModuleTitle(moduleId).toLowerCase().includes(searchQuery)
            || moduleId.toLowerCase().includes(searchQuery)

        return matchesStatus && matchesSearch
    })
    const resumableModules = Object.entries(progressByModule)
        .filter(([moduleId]) => sectionsById.has(moduleId) && !completedModules.has(moduleId))
        .map(([moduleId, progress]) => {
            const tasks = readyTasksById.get(moduleId).map(task => [task.id, progress?.[task.id]])
            const completedTasks = tasks.filter(([, done]) => done === true).length
            const nextTaskId = tasks.find(([, done]) => done !== true)?.[0]

            return {moduleId, nextTaskId, completedTasks, totalTasks: tasks.length}
        })
        .filter(module => module.nextTaskId !== undefined)
        .sort((a, b) => b.completedTasks / b.totalTasks - a.completedTasks / a.totalTasks)

    const closestModule = resumableModules[0]
    const selectedModuleId = new URLSearchParams(window.location.search).get('module')

    const selectedSection = sectionsById.get(selectedModuleId)

    if (selectedSection) {
        return (
            <AddressingModule
                key={selectedSection.id}
                section={selectedSection}
                isAdmin={isAdmin}
                savedProgress={progressByModule[selectedSection.id]}
            />
        )
    }

    if (selectedModuleId !== null) {
        return (
            <div className="dashboard-page">
                <TopBar backHref="/home" showAdminLink={isAdmin}/>
                <main className="dashboard">
                    <h1>Moduł niedostępny</h1>
                </main>
            </div>
        )
    }

    return (
        <div className="dashboard-page">
            <header className="dashboard-topbar">
                <div className="dashboard-topbar-inner">
                    <span className="dashboard-brand">Laboratorium sieciowe</span>

                    <div className="dashboard-actions">
                        {isAdmin && <a href="/admin">Panel administratora</a>}

                        <form action="/api/logout" method="post">
                            <button type="submit">Wyloguj się</button>
                        </form>
                    </div>
                </div>
            </header>

            <main className="dashboard">
                <header className="dashboard-overview">
                    <h1>Moduły edukacyjne</h1>
                    <p className="dashboard-subtitle">
                        Ukończone moduły: {completedModules.size}
                    </p>
                </header>
                {closestModule && (
                    <section className="dashboard-resume" aria-label="Wróć do nauki">
                        <div className="dashboard-resume-content">
                            <span className="dashboard-card-icon" aria-hidden="true">
                                <CirclePlay size={24}/>
                            </span>

                            <div>
                                <strong>Wróć do nauki</strong>
                                <p>
                                    {getModuleTitle(closestModule.moduleId)} · {closestModule.completedTasks} z {closestModule.totalTasks} zadań
                                </p>
                            </div>
                        </div>

                        <a href={`/home?module=${encodeURIComponent(closestModule.moduleId)}`}>
                            Kontynuuj →
                        </a>
                    </section>
                )}

                <div className="dashboard-toolbar">
                    <div className="dashboard-filters" role="group" aria-label="Filtruj moduły">
                        {filters.map(([id, label]) => (
                            <button
                                key={id}
                                type="button"
                                aria-pressed={activeFilter === id}
                                onClick={() => setActiveFilter(id)}
                            >
                                {label}
                            </button>
                        ))}
                    </div>

                    <div className="dashboard-search-field">
                        <Search className="dashboard-search-icon" aria-hidden="true"/>
                        <input
                            className="dashboard-search"
                            type="search"
                            placeholder="Szukaj modułu"
                            aria-label="Szukaj modułu"
                            value={query}
                            onChange={event => setQuery(event.target.value)}
                        />
                    </div>
                </div>

                <section aria-label="Lista modułów">
                    {visibleModuleIds.length === 0 && (
                        <p className="dashboard-empty">Brak pasujących modułów.</p>
                    )}

                    <div className="dashboard-catalog">
                        {visibleModuleIds.map(moduleId => {
                            const savedResults = progressByModule[moduleId] ?? {}
                            const readyTasks = readyTasksById.get(moduleId)
                            const results = readyTasks
                                ? readyTasks.map(task => savedResults[task.id])
                                : Object.values(savedResults)
                            const completedTasks = results.filter(result => result === true).length
                            const moduleImage = moduleImages.get(moduleId)
                            const status = getModuleStatus(moduleId)
                            const isCompleted = status === 'completed'
                            const totalTasks = results.length
                            const description = sectionsById.get(moduleId)?.learning_goal
                                ?? moduleDescriptions[moduleId]
                            const isNotStarted = status === 'not-started'
                            const statusClass = isCompleted
                                ? 'dashboard-status is-complete'
                                : 'dashboard-status'

                            return (
                                <article className="dashboard-card" key={moduleId}>
                                    {moduleImage && (
                                        <img
                                            className="dashboard-card-cover"
                                            src={moduleImage}
                                            alt=""
                                            loading="lazy"
                                            decoding="async"
                                        />
                                    )}

                                    <div className="dashboard-card-heading">
                                        {!moduleImage && (
                                            <span className="dashboard-card-icon" aria-hidden="true">
                                    <Shield size={22}/>
                                </span>
                                        )}

                                        <span className={statusClass}>
                                {isCompleted ? 'Ukończony' : isNotStarted ? 'Do rozpoczęcia' : 'W trakcie'}
                            </span>
                                    </div>

                                    <h3>{getModuleTitle(moduleId)}</h3>

                                    {description && (
                                        <p className="dashboard-card-description">
                                            {description}
                                        </p>
                                    )}

                                    {(isCompleted || totalTasks > 0) && (
                                        <>
                                            <p className="dashboard-progress-label">
                                                {totalTasks === 0
                                                    ? 'Wszystkie zadania ukończone'
                                                    : `${isCompleted ? totalTasks : completedTasks} z ${totalTasks} ${totalTasks === 1 ? 'zadania' : 'zadań'}`}
                                            </p>

                                            <progress
                                                className={isCompleted ? 'is-complete' : undefined}
                                                aria-label={`Postęp modułu ${moduleId}`}
                                                value={isCompleted ? totalTasks || 1 : completedTasks}
                                                max={totalTasks || 1}
                                            />
                                        </>
                                    )}

                                    <button
                                        type="button"
                                        className={`module-continue${isCompleted ? ' module-continue--view' : ''}`}
                                        onClick={() => window.location.assign(`/home?module=${encodeURIComponent(moduleId)}`)}
                                    >
                                        {isCompleted ? 'Zobacz' : isNotStarted ? 'Rozpocznij' : 'Kontynuuj'} <span aria-hidden="true">→</span>
                                    </button>
                                </article>
                            )
                        })}
                    </div>
                </section>
            </main>
        </div>
    )
}
