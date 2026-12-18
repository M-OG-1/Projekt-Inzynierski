import { useState } from 'react'
import { readApiResponse } from '../apiResponse.js'
import './AdminSqlConsole.css'

const examples = {
    users: 'SELECT id, login, alias, perms FROM Users ORDER BY id;',
    progress: 'SELECT user_id, complete_modules, module_progress FROM ModuleData ORDER BY user_id;',
}

export default function AdminSqlConsole() {
    const [query, setQuery] = useState(examples.users)
    const [result, setResult] = useState(null)
    const [error, setError] = useState('')
    const [busy, setBusy] = useState(false)

    async function runQuery(event) {
        event.preventDefault()
        setBusy(true)
        setError('')
        setResult(null)
        try {
            const response = await fetch('/api/sql', {
                method: 'POST',
                body: new URLSearchParams({ query }),
            })
            const { success, data, message } = await readApiResponse(response)
            if (!response.ok || !success) {
                setError(message || 'Nie udało się wykonać zapytania.')
                return
            }
            setResult(data)
        } catch {
            setError('Nie udało się połączyć z serwerem.')
        } finally {
            setBusy(false)
        }
    }

    return (
        <div className="admin-sql">
            <p className="admin-sql-help">Tylko odczyt. Wynik zawiera maksymalnie 100 wierszy.</p>
            <details>
                <summary>Dostępne tabele i kolumny</summary>
                <ul>
                    <li><code>Users</code> · id, login, alias, perms, creation_time</li>
                    <li><code>ModuleData</code> · id, user_id, complete_modules, module_progress</li>
                </ul>
            </details>
            <form onSubmit={runQuery}>
                <label htmlFor="admin-sql-query">Zapytanie SQL</label>
                <textarea id="admin-sql-query" rows={5} value={query} maxLength={4000}
                    spellCheck={false} onChange={event => {
                        setQuery(event.target.value)
                        setResult(null)
                        setError('')
                    }} disabled={busy} />
                <div className="admin-sql-actions">
                    <button type="submit" className="admin-sql-submit" disabled={busy || !query.trim()}>
                        {busy ? 'Wykonuję…' : 'Wykonaj zapytanie'}
                    </button>
                    <button type="button" disabled={busy} onClick={() => {
                        setQuery(examples.progress)
                        setResult(null)
                        setError('')
                    }}>Przykład postępu</button>
                </div>
            </form>
            {error && <p className="admin-sql-error" role="alert">{error}</p>}
            {result && (
                <>
                    <p role="status">{result.rows.length === 0 ? 'Brak wyników.' :
                        `Wiersze: ${result.rows.length}${result.truncated ? ' (limit wyniku)' : ''}`}</p>
                    {result.rows.length > 0 && (
                        <div className="admin-sql-results" tabIndex={0} role="region" aria-label="Wynik zapytania">
                            <table>
                                <thead>
                                    <tr>{result.columns.map((column, index) => <th scope="col" key={index}>{column}</th>)}</tr>
                                </thead>
                                <tbody>
                                    {result.rows.map((row, index) => (
                                        <tr key={index}>{row.map((cell, cellIndex) => (
                                            <td key={cellIndex}>{cell === null ? <em>NULL</em> : String(cell)}</td>
                                        ))}</tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </>
            )}
        </div>
    )
}
