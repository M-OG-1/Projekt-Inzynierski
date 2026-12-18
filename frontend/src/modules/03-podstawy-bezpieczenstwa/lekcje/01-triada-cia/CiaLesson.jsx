import {Introduction, Reading, Guide} from '../../../wspolne/teoria/LessonGuide.jsx'
import RecoveryTimeline from './RecoveryTimeline.jsx'
import {useState} from 'react'
import {
    LockKeyhole, FileCheck2, Server, Eye, Users, Activity, Fingerprint,
    Monitor, ShieldCheck, ShieldAlert, FilePenLine, CloudOff, UserRoundX,
    Clock3, KeyRound
} from 'lucide-react'
import './CiaLesson.css'

const pillars = [
    {
        letter: 'C', label: 'Poufność', en: 'Confidentiality', icon: LockKeyhole, small: KeyRound,
        text: 'Dane mogą odczytać wyłącznie uprawnione osoby. Poufność chronimy podczas przesyłania i przechowywania informacji.',
        tags: ['Szyfrowanie', 'Kontrola dostępu', 'MFA']
    },
    {
        letter: 'I', label: 'Integralność', en: 'Integrity', icon: FileCheck2, small: ShieldCheck,
        text: 'Dane pozostają zgodne z oryginałem. Nieuprawnioną zmianę lub przypadkowe uszkodzenie można wykryć.',
        tags: ['SHA-256', 'Podpis cyfrowy', 'Historia zmian']
    },
    {
        letter: 'A', label: 'Dostępność', en: 'Availability', icon: Server, small: Clock3,
        text: 'Uprawniony użytkownik może skorzystać z danych i usług wtedy, gdy ich potrzebuje, także w razie awarii.',
        tags: ['Kopie zapasowe', 'Redundancja', 'Równoważenie obciążenia']
    }
]

const cases = [
    {
        name: 'Sniffing / podsłuch',
        icon: Eye,
        actor: 'Obserwator',
        impact: [0],
        risk: 'Odczyt treści',
        safe: 'Zaszyfrowana treść',
        effect: 'Obserwator odczytuje adres dostawy przesyłany otwartym tekstem. Dane nadal docierają do odbiorcy bez zmian.',
        control: 'HTTPS z TLS',
        result: 'Osoba obserwująca ruch widzi zaszyfrowane dane. Nadal może poznać część metadanych, np. czas i rozmiar transmisji.'
    },
    {
        name: 'Man-in-the-Middle',
        icon: Users,
        actor: 'Pośrednik',
        impact: [1, 0],
        mark: FilePenLine,
        risk: 'Koszyk · 4 → 2 szt.',
        safe: 'Zmiana wykryta',
        effect: 'Pośrednik zmienia liczbę sztuk w zamówieniu przesyłanym bez ochrony. Klient zamawia cztery sztuki, a serwer zapisuje dwie.',
        control: 'TLS i weryfikacja certyfikatu',
        result: 'Klient sprawdza tożsamość serwera. Jeśli ktoś zmieni chronioną wiadomość w drodze, odbiorca ją odrzuci.'
    },
    {
        name: 'DoS / DDoS',
        icon: Activity,
        actor: 'Nadmiar żądań',
        impact: [2],
        mark: CloudOff,
        risk: 'Przeciążenie',
        safe: 'Filtrowanie ruchu',
        effect: 'Nadmiar żądań przeciąża serwer sklepu. Klient nie może otworzyć koszyka. W DDoS ruch pochodzi z wielu źródeł.',
        control: 'Ograniczanie ruchu i filtracja u operatora',
        result: 'W tym przykładzie filtr odrzuca nadmiar żądań i serwer znów odpowiada. Przy przeciążeniu łącza sam limit na serwerze może nie wystarczyć.'
    },
    {
        name: 'Spoofing adresu IP',
        icon: Fingerprint,
        actor: 'Fałszywy nadawca',
        impact: [1],
        mark: UserRoundX,
        risk: 'Fałszywe źródło',
        safe: 'Pakiet odrzucony',
        effect: 'Pakiet podaje cudzy adres źródłowy. Jeśli system ufa wyłącznie temu polu, może błędnie przypisać zdarzenie do innego hosta. Cierpi wiarygodność zapisów.',
        control: 'Filtracja źródeł i uwierzytelnianie',
        result: 'Router odrzuca adres niezgodny z siecią wejściową. Aplikacja dodatkowo weryfikuje tożsamość użytkownika niezależnie od adresu IP.'
    }
]

function Diagram({scenario, protectedView}) {
    const {actor, icon: Actor, mark: Risk = Eye, risk, safe} = scenario
    const Center = protectedView ? ShieldCheck : Risk
    const down = Risk === CloudOff && !protectedView
    const blocked = protectedView && (Risk === UserRoundX || Risk === FilePenLine)
    return <div className="cia-map" aria-hidden="true">
        <div className="cia-source"><Actor/>{actor}</div>
        <div className="cia-route">
            <div><Monitor/><b>Host A</b><small>Nadawca</small></div>
            <span className="cia-wire"/>
            <div className="cia-focus"><Center/><b>{protectedView ? safe : risk}</b></div>
            <span className={'cia-wire' + (down ? ' broken' : '')}/>
            <div><Server/><b>Serwer B</b><small>{down ? 'Niedostępny' : blocked ? 'Bez zmiany' : 'Sklep'}</small>
            </div>
        </div>
    </div>
}

export default function CiaLesson({lesson}) {
    const [active, setActive] = useState(0)
    const [guard, setGuard] = useState(false)
    const scenario = cases[active]
    const Status = guard ? ShieldCheck : ShieldAlert
    const questions = [
        ['Czy osoba obserwująca transmisję może odczytać treść?', 'Treść jest chroniona. Sprawdź również, kto może odczytać dokument po stronie serwera.'],
        ['Czy serwer otrzymał dokładnie tę wartość, którą wysłał użytkownik?', 'Odrzucenie zmienionej wiadomości chroni integralność. Warto ustalić, czy poprawny wpis ostatecznie trafił do systemu.'],
        ['Czy użytkownik może wykonać operację na czas, nawet gdy dane w bazie są poprawne?', 'Po odzyskaniu odpowiedzi serwera zmierz czas wykonania pełnej operacji, np. złożenia zamówienia.'],
        ['Czy na podstawie samego adresu źródłowego można wiarygodnie przypisać czynność do osoby?', 'Weryfikacja źródła pakietu i uwierzytelnienie konta dostarczają dwóch różnych informacji.']
    ]
    return <>
        <Introduction lesson={lesson}/>
        <Reading lesson={lesson} parts={[0]}/>
        <div className="cia31">
            <h3>Triada CIA <span>· Fundamenty bezpieczeństwa informacji</span></h3>
            <div className="cia-pillars">
                {pillars.map(({letter, en, icon: Icon, small: Small, text, tags}, i) =>
                    <section key={letter} data-cia={letter} className="cia-card">
                        <div className="cia-icon"><Icon/><Small/></div>
                        <strong className="cia-letter">{letter}</strong>
                        <h4>{pillars[i].label} <span>({en})</span></h4>
                        <p>{text}</p>
                        <div className="cia-tags">{tags.map(tag => <span key={tag}>{tag}</span>)}</div>
                    </section>)}
            </div>

        </div>
        <Reading lesson={lesson} parts={[1, 2, 3]}/>
        <div className="cia31">
            <div className="cia-sim" data-guard={guard}>
                <div className="cia-picker" role="group" aria-label="Wybierz zagrożenie sieciowe">
                    <small>Wybierz zagrożenie sieciowe</small>
                    {cases.map(({name, icon: Icon}, i) => <button key={name} type="button" aria-pressed={i === active}
                                                                  onClick={() => {
                                                                      setActive(i);
                                                                      setGuard(false)
                                                                  }}><Icon/>{name}</button>)}
                </div>
                <Diagram scenario={scenario} protectedView={guard}/>
                <div className="cia-effect">
                    <div aria-live="polite" aria-atomic="true">
                        <div className="cia-tags">{scenario.impact.map(i => <span key={i}
                                                                                  data-cia={pillars[i].letter}>{pillars[i].label}</span>)}</div>
                        <h4><Status/>{guard ? scenario.control : scenario.risk}</h4>
                        <p>{guard ? scenario.result : scenario.effect}</p>
                    </div>
                    <button type="button" role="switch" aria-checked={guard} onClick={() => setGuard(!guard)}>
                        <i/>Pokaż ochronę
                    </button>
                </div>
            </div>
        </div>
        <Guide>{questions[active][guard ? 1 : 0]}</Guide>
        <Reading lesson={lesson} parts={[4, 5, 6]}/>
        <Reading lesson={lesson} context/>
        <RecoveryTimeline/>
    </>
}
