import { ArrowLeft, Shield } from 'lucide-react'
import './TopBar.css'

export default function TopBar({ backHref, showAdminLink = false }) {
    return (
        <header className="app-topbar">
            <div className="app-topbar-inner">
                <span className="app-topbar-brand">
                    <Shield size={22} aria-hidden="true" />
                    Laboratorium sieciowe
                </span>

                <nav className="app-topbar-actions" aria-label="Nawigacja główna">
                    {backHref && (
                        <a href={backHref}>
                            <ArrowLeft size={16} aria-hidden="true" />
                            Wróć do modułów
                        </a>
                    )}

                    {showAdminLink && <a href="/admin">Panel administratora</a>}

                    <form action="/api/logout" method="post">
                        <button type="submit">Wyloguj się</button>
                    </form>
                </nav>
            </div>
        </header>
    )
}