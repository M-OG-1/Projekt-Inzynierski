import {useState} from 'react'
import {ArrowRight} from 'lucide-react'
import {Introduction, Reading} from '../../../wspolne/teoria/LessonGuide.jsx'
import './RiskLesson.css'

const scenarios = [
    {
        title: 'Awaria serwera', p: 2, s: 3,
        asset: 'Firmowy serwer plików',
        weakness: 'Jedyny dysk zawiera wszystkie dokumenty. Firma nie ma osobnej kopii.',
        threat: 'Awaria dysku może zatrzymać pracę zespołu i spowodować utratę plików.',
        prevention: ['Drugi dysk w RAID 1', 'Po awarii jednego dysku drugi nadal obsługuje odczyt i zapis.'],
        mitigation: ['Sprawdzona kopia zapasowa', 'Niezależna kopia pozwala odzyskać pliki nawet po utracie całej macierzy.', 2]
    },
    {
        title: 'Przerwa w zasilaniu', p: 2, s: 3,
        asset: 'Łączność magazynu z systemem wysyłek',
        weakness: 'Skanery mają baterie, ale przełącznik i router wymagają stałego zasilania.',
        threat: 'Zanik napięcia odcina magazyn od systemu. Wydawanie paczek staje.',
        prevention: ['UPS dla przełącznika i routera', 'Podtrzymanie obu urządzeń pozwala uniknąć utraty łączności przy krótkich przerwach.'],
        mitigation: ['Obsługa wysyłek offline', 'Przy dłuższej awarii zespół nadal rejestruje paczki i synchronizuje wpisy po powrocie sieci.', 1]
    },
    {
        title: 'Atak phishingowy', p: 3, s: 3,
        asset: 'Konto pracownika w firmowym portalu',
        weakness: 'Do logowania wystarcza hasło. Konto daje dostęp do plików wielu działów.',
        threat: 'Fałszywa wiadomość prowadzi do wyłudzenia hasła. Ktoś może przejąć konto i odczytać dokumenty.',
        prevention: ['MFA z kluczem bezpieczeństwa', 'Samo wyłudzone hasło nie wystarczy do zalogowania się na konto.', 2],
        mitigation: ['Ograniczenie uprawnień', 'Po przejęciu konta dostępne będą tylko dokumenty potrzebne pracownikowi.', 1]
    }
]

const level = score => score >= 6 ? 'wysokie' : score >= 3 ? 'średnie' : 'niskie'

function Matrix({p, s, onSelect}) {
    return <section>
        <h4>1. Oceń ryzyko przed ochroną</h4>
        <div className="risk-grid" role="group" aria-label="Macierz ryzyka">
            <span>P ↓</span>{[1, 2, 3].map(col => <span key={col}>S = {col}</span>)}
            {[3, 2, 1].map(row => <div key={row}>
                <span>P = {row}</span>
                {[1, 2, 3].map(col => <button key={col} type="button"
                    data-risk={level(row * col)} aria-pressed={p === row && s === col}
                    aria-label={`Prawdopodobieństwo ${row}, skutki ${col}, ryzyko ${row * col}, ${level(row * col)}`}
                    onClick={() => onSelect({p: row, s: col})}>{row * col}</button>)}
            </div>)}
        </div>
        <small>P – prawdopodobieństwo szkody w ciągu roku. S – rozmiar skutków. Obie oceny od 1 do 3.</small>
    </section>
}

function Control({control, factor, checked, onChange}) {
    const [label, explanation, reduction = 1] = control
    return <label>
        <input type="checkbox" role="switch" aria-label={label} checked={checked}
            onChange={event => onChange(event.target.checked)}/>
        <span><strong>{label}</strong><small>{explanation} W modelu {factor} spada maksymalnie o {reduction}.</small></span>
    </label>
}

function Score({title, p, s}) {
    return <div data-risk={level(p * s)}>
        <strong>{title}</strong>
        <span><b>{p * s}/9</b> {level(p * s)}</span>
        <small>P × S = {p} × {s}</small>
    </div>
}

function Analysis({item}) {
    const [{p, s}, setRating] = useState({p: item.p, s: item.s})
    const [prevent, setPrevent] = useState(false)
    const [mitigate, setMitigate] = useState(false)
    const afterP = prevent ? Math.max(1, p - (item.prevention[2] ?? 1)) : p
    const afterS = mitigate ? Math.max(1, s - item.mitigation[2]) : s
    const notes = []
    if (prevent) notes.push(p === 1 ? 'P jest już na minimum skali.' : `Prawdopodobieństwo szkody spada z ${p} do ${afterP}.`)
    if (mitigate) notes.push(s === 1 ? 'S jest już na minimum skali.' : `Ocena skutków spada z ${s} do ${afterS}.`)
    return <>
        <div className="risk-facts">
            {[['Zasób', item.asset], ['Podatność', item.weakness], ['Zagrożenie i skutek', item.threat]].map(([name, text]) =>
                <div key={name}><strong>{name}</strong>{text}</div>)}
        </div>
        <div className="risk-tools">
            <Matrix p={p} s={s} onSelect={setRating}/>
            <section>
                <h4>2. Włącz zabezpieczenia</h4>
                <Control control={item.prevention} factor="P" checked={prevent} onChange={setPrevent}/>
                <Control control={item.mitigation} factor="S" checked={mitigate} onChange={setMitigate}/>
            </section>
        </div>
        <div role="status" aria-atomic="true">
            <div className="risk-results">
                <Score title="Przed ochroną" p={p} s={s}/>
                <ArrowRight aria-hidden="true"/>
                <Score title="Po zmianach" p={afterP} s={afterS}/>
            </div>
            <p>{notes.length ? notes.join(' ') : 'Oba zabezpieczenia są wyłączone. Włącz jedno i sprawdź, który czynnik się zmieni.'}</p>
        </div>
    </>
}

export default function RiskLesson({lesson}) {
    const [selected, setSelected] = useState(2)
    return <>
        <Introduction lesson={lesson}/>
        <Reading lesson={lesson} parts={[0, 1]} context/>
        <div className="risk32">
            <div className="risk-cases" role="group" aria-label="Scenariusz">
                {scenarios.map(({title}, i) => <button type="button" key={title} aria-pressed={selected === i}
                    onClick={() => setSelected(i)}>{title}</button>)}
            </div>
            <Analysis key={selected} item={scenarios[selected]}/>
            <small>1–2 niskie · 3–4 średnie · 6–9 wysokie. Wpływ zabezpieczeń to założenie symulacji. W praktyce wymaga sprawdzenia.</small>
        </div>
        <Reading lesson={lesson} parts={[2, 3]}/>
    </>
}
