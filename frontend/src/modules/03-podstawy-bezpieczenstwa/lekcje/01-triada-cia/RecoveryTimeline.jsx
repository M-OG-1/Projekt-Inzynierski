import {useState} from 'react'
import {Clock3} from 'lucide-react'

function clock(minutes) {
    return [Math.floor(minutes / 60), minutes % 60].map(n => String(n).padStart(2, '0')).join(':')
}

function WindowControl({label, goal, minutes, onChange, before}) {
    const limit = before ? 30 : 120
    const difference = minutes - limit
    const time = clock(720 + (before ? -minutes : minutes))
    const status = difference > 0 ? 'Przekroczenie o ' + difference + ' min' : difference === 0 ? 'Dokładnie na granicy celu' : 'Zapas ' + (-difference) + ' min'
    return <label className="sg-control">
        <strong>{label} · {time}</strong>
        <input type="range" min="0" max="180" step="5" aria-label={label} aria-valuetext={time}
               value={before ? 180 - minutes : minutes}
               onChange={event => onChange(before ? 180 - Number(event.target.value) : Number(event.target.value))}/>
        <span
            className="sg-labels"><span>{before ? '09:00' : '12:00'}</span><span>{before ? '12:00' : '15:00'}</span></span>
        <span>{before ? 'Dane do odtworzenia' : 'Przestój'} · {minutes} min / {goal} {limit} min</span>
        <b data-over={difference > 0}>{status}</b>
    </label>
}

export default function RecoveryTimeline() {
    const [loss, setLoss] = useState(60)
    const [delay, setDelay] = useState(70)
    return <div className="sg-recovery">
        <h3><Clock3 size={21}/>Awaria o 12.00 · dwa niezależne cele</h3>
        <p>Przesuń godzinę ostatniej dostępnej kopii i moment wznowienia pracy. Zakładamy, że odzyskujemy dane wyłącznie
            z tej kopii.</p>
        <div className="sg-windows">
            <WindowControl before label="Ostatnia kopia" goal="RPO" minutes={loss} onChange={setLoss}/>
            <WindowControl label="Powrót usługi" goal="RTO" minutes={delay} onChange={setDelay}/>
        </div>
        <p role="status">{loss > 30
            ? delay > 120 ? 'Oba cele przekroczone. Potrzebne są częstsze kopie i szybsze przywracanie usługi.' : 'Usługa wróciła na czas, ale kopia jest zbyt stara. Skrócenie samego przestoju nie odzyska brakujących wpisów.'
            : delay > 120 ? 'Kopia jest wystarczająco świeża, ale przywracanie trwa za długo. Zmierz czas kolejnych etapów odtwarzania.' : 'Oba cele spełnione. Pozostaje sprawdzić poprawność odzyskanych danych i dostęp użytkowników.'}</p>
        <button type="button" onClick={() => {
            setLoss(60);
            setDelay(70)
        }}>Przywróć ustawienia przykładu
        </button>
    </div>
}
