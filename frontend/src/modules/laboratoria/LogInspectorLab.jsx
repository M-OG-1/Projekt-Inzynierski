import { useState } from 'react'
import { Choices } from './LabControls.jsx'

const records = {
    '10:14:03 · ALLOW': {
        source: '192.0.2.15', destination: '198.51.100.10', service: 'HTTPS · 443/TCP',
        reason: 'Pasuje reguła „HTTPS do serwera WWW”.',
    },
    '10:14:08 · DENY': {
        source: '192.0.2.15', destination: '198.51.100.10', service: 'SSH · 22/TCP',
        reason: 'Brak pasującego zezwolenia. Zadziałała polityka domyślna.',
    },
}

export default function LogInspector() {
    const [entry, setEntry] = useState(Object.keys(records)[0])
    const record = records[entry]

    return (
        <section className="addressing-lab lesson-lab">
            <h3>Odczytaj wpis z dziennika zapory</h3>
            <Choices label="Przykładowe wpisy" options={Object.keys(records)} value={entry} onChange={setEntry} />
            <div aria-live="polite">
                <dl className="addressing-subnet-results">
                    <div><dt>Źródło</dt><dd>{record.source}</dd></div>
                    <div><dt>Cel</dt><dd>{record.destination}</dd></div>
                    <div><dt>Usługa</dt><dd>{record.service}</dd></div>
                </dl>
                <p>{record.reason}</p>
            </div>
        </section>
    )
}
