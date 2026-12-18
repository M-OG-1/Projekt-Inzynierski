import {useRef, useState} from 'react'
import { ArrowLeft, Bot, Cat, LogOut, Moon, Radar, Rocket, Shield, Sun, Terminal, X } from 'lucide-react'
import './TopBar.css'

const avatars = [
    {id: 'robot', label: 'Robot', Icon: Bot, color: '#b7e5ff', background: '#24486a'},
    {id: 'radar', label: 'Radar', Icon: Radar, color: '#a8f3dc', background: '#165952'},
    {id: 'rakieta', label: 'Rakieta', Icon: Rocket, color: '#e5d7ff', background: '#523976'},
    {id: 'kot', label: 'Kot', Icon: Cat, color: '#ffd9a1', background: '#694820'},
    {id: 'terminal', label: 'Terminal', Icon: Terminal, color: '#c9f49b', background: '#3d552d'},
    {id: 'tarcza', label: 'Tarcza', Icon: Shield, color: '#ffc8d4', background: '#70344c'},
]

function AvatarPicker({login}) {
    const storageKey = 'netedu-avatar:' + login
    const dialogRef = useRef(null)
    const [avatar, setAvatar] = useState(() => {
        try {
            return avatars.find(item => item.id === localStorage.getItem(storageKey)) ?? avatars[0]
        } catch {
            return avatars[0]
        }
    })
    const Avatar = avatar.Icon

    function chooseAvatar(option) {
        setAvatar(option)
        try {
            localStorage.setItem(storageKey, option.id)
        } catch {
            // Keep the new avatar visible if the browser blocks storage.
        }
        dialogRef.current.close()
    }

    return (
        <>
            <button
                type="button"
                className="app-topbar-avatar"
                aria-label={'Zmień awatar. Obecny awatar: ' + avatar.label}
                aria-haspopup="dialog"
                style={{'--avatar-bg': avatar.background, '--avatar-ink': avatar.color}}
                onClick={() => dialogRef.current.showModal()}
            >
                <Avatar size={19} aria-hidden="true"/>
            </button>
            <dialog ref={dialogRef} className="app-avatar-dialog" aria-label="Wybierz awatar">
                <header className="app-avatar-dialog-header">
                    <h2>Wybierz awatar</h2>
                    <button type="button" aria-label="Zamknij wybór awatara" onClick={() => dialogRef.current.close()}>
                        <X size={18} aria-hidden="true"/>
                    </button>
                </header>
                <div className="app-avatar-options">
                    {avatars.map(option => (
                        <button
                            key={option.id}
                            type="button"
                            className="app-avatar-option"
                            aria-pressed={avatar.id === option.id}
                            style={{'--avatar-bg': option.background, '--avatar-ink': option.color}}
                            onClick={() => chooseAvatar(option)}
                        >
                            <span className="app-avatar-preview">
                                <option.Icon size={23} aria-hidden="true"/>
                            </span>
                            {option.label}
                        </button>
                    ))}
                </div>
            </dialog>
        </>
    )
}
export default function TopBar({ backHref, showAdminLink = false, user, theme, onThemeChange, sectionTitle, children }) {
    const displayName = user?.alias?.trim() || user?.login
    const isDark = theme === 'dark'

    return (
        <header className="app-topbar">
            <div className="app-topbar-inner">
                <div className="app-topbar-brand">
                    <Shield size={29} aria-hidden="true"/>
                    <div className="app-topbar-heading">
                        <span>Laboratorium sieciowe</span>
                        {sectionTitle && (
                            <span className="app-topbar-breadcrumb">
                                <a href={backHref}>Moduły</a>
                                <span aria-hidden="true">›</span>
                                <span aria-current="page">{sectionTitle}</span>
                            </span>
                        )}
                    </div>
                </div>

                {children}
                <nav className="app-topbar-actions" aria-label="Nawigacja główna">
                    {backHref && (
                        <a className="app-topbar-back" href={backHref}>
                            <ArrowLeft size={16} aria-hidden="true" />
                            Wróć do modułów
                        </a>
                    )}

                    {showAdminLink && <a href="/admin">Panel administratora</a>}

                    <div className="app-topbar-profile">
                        {displayName && (
                            <span className="app-topbar-account">
                                <AvatarPicker key={user.login} login={user.login}/>
                                <span className="app-topbar-account-text">
                                    <span className="app-topbar-account-label">Użytkownik</span>
                                    <span>{displayName}</span>
                                </span>
                            </span>
                        )}
                        <button
                            type="button"
                            className="app-topbar-theme"
                            aria-label="Ciemny motyw"
                            aria-pressed={isDark}
                            title={isDark ? 'Włącz jasny motyw' : 'Włącz ciemny motyw'}
                            onClick={() => onThemeChange(isDark ? 'light' : 'dark')}
                        >
                            <Sun size={15} data-active={!isDark} aria-hidden="true"/>
                            <Moon size={15} data-active={isDark} aria-hidden="true"/>
                        </button>
                        <form action="/api/logout" method="post">
                            <button type="submit">
                                <LogOut size={16} aria-hidden="true"/>
                                Wyloguj się
                            </button>
                        </form>
                    </div>
                </nav>
            </div>
        </header>
    )
}