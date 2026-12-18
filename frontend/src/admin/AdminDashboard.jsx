import { useState } from 'react'
import ModuleCatalog from '../modules/wspolne/katalog/ModuleCatalog.jsx'
import AdminLearningModules from './AdminLearningModules.jsx'
import AdminSqlConsole from './AdminSqlConsole.jsx'
import './AdminDashboard.css'

const sections = [
    {
        id: 'status',
        label: 'Status',
        description: 'Podgląd stanu serwisu jest w przygotowaniu.',
    },
    {
        id: 'modules',
        label: 'Moduły',
        description: 'Przegląd wszystkich modułów i lekcji platformy.',
    },
    {
        id: 'firewall-catalog',
        label: 'Katalog Firewall (API)',
        description: 'Techniczny podgląd oryginalnego katalogu lekcji Firewall.',
    },
    {
        id: 'users',
        label: 'Użytkownicy',
        description: 'Lista kont i ról jest w przygotowaniu.',
    },
    {
        id: 'database',
        label: 'Baza Danych',
        description: 'Podgląd kont i postępu za pomocą zapytań SQL.',
    },
]

export default function AdminDashboard() {
  const [activeSection, setActiveSection] = useState(sections[0])

  return (
    <div className="admin-page">
      <header className="admin-topbar">
        <div className="admin-topbar-inner">
          <strong>Laboratorium sieciowe</strong>

          <div className="admin-actions">
            <form action="/api/logout" method="post">
              <button type="submit">Wyloguj się</button>
            </form>
          </div>
        </div>
      </header>

      <main className="admin-content">
        <h1>Panel administratora</h1>

        <div className="admin-layout">
          <nav className="admin-nav" aria-label="Sekcje panelu administratora">
            {sections.map(section => (
              <button
                key={section.id}
                type="button"
                aria-pressed={activeSection.id === section.id}
                onClick={() => setActiveSection(section)}
              >
                {section.label}
              </button>
            ))}
          </nav>

          <section className="admin-section" aria-labelledby="admin-section-title">
            <h2 id="admin-section-title">{activeSection.label}</h2>
            <p>{activeSection.description}</p>
            {activeSection.id === 'modules' && <AdminLearningModules />}
            {activeSection.id === 'firewall-catalog' && <ModuleCatalog />}
            {activeSection.id === 'database' && <AdminSqlConsole />}

          </section>
        </div>
      </main>
    </div>
  )
}
