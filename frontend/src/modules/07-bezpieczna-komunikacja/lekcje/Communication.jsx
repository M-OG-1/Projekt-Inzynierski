import {useState} from 'react'
import {Chapter, Panel, Select, Route, Finding, Inspect, Sequence} from '../../wspolne/teoria/Learning.jsx'
import {secureCommunicationTheory} from '../teoria.js'

function Links() {
    const [front, F] = useState(1), [back, B] = useState(0)
    return <Panel title="Gdzie kończy się ochrona transmisji?"
                  lead="Reverse proxy odbiera żądanie klienta, a następnie tworzy osobne połączenie z API.">
        <Select label="Klient → proxy" items={['HTTP', 'HTTPS']} value={front} set={F}/>
        <Select label="Proxy → API" items={['HTTP', 'HTTPS', 'mTLS']} value={back} set={B}/>
        <Route
            nodes={['Przeglądarka', front ? 'TLS' : 'Jawny HTTP', 'Reverse proxy', ['Jawny HTTP', 'TLS', 'mTLS'][back], 'API']}
            active={!front ? 1 : !back ? 3 : 2}/>
        <Finding ok={!!(front && back)}
                 title={['Żaden odcinek nie jest szyfrowany', 'Jeden chroniony odcinek', 'Oba odcinki są szyfrowane'][front + Number(!!back)]}>
            {!front ? 'Pierwszy odcinek ujawnia treść przesyłaną z przeglądarki.' : !back ? 'Na proxy szyfrowanie się kończy. Dane do API płyną jawnym kanałem.' : back === 2 ? 'API i proxy potwierdzają nawzajem swoje tożsamości certyfikatami. Proxy nadal widzi odszyfrowane dane.' : 'Każdy odcinek ma osobną sesję TLS. Proxy ma dostęp do treści żądania.'}
        </Finding>
    </Panel>
}

function Certificate() {
    const [host, H] = useState(0), [day, D] = useState(1), [chain, C] = useState(0)
    const problems = [host && 'Nazwa api.example nie występuje w rozszerzeniu SAN.', day !== 1 && (!day ? 'Okres ważności jeszcze się nie rozpoczął.' : 'Okres ważności minął.'), chain && 'Klient nie znajduje zaufanej ścieżki do wystawcy.'].filter(Boolean)
    return <Panel title="Odczytaj przykładowy certyfikat"
                  lead="Porównaj trzy warunki w uproszczonym modelu. Zmieniasz dane klienta, a sam certyfikat pozostaje taki sam.">
        <div className="learn-grid">
            <div><b>Nazwa w SAN</b>portal.example</div>
            <div><b>Okres ważności</b>01.04–30.06.2026</div>
            <div><b>Wystawca</b>Firmowy CA</div>
        </div>
        <Select label="Adres strony" items={['portal.example', 'api.example']} value={host} set={H}/>
        <Select label="Data klienta" items={['15 marca', '15 maja', '15 lipca']} value={day} set={D}/>
        <Select label="Ścieżka CA" items={['Zaufana', 'Brak zaufania']} value={chain} set={C}/>
        <Finding ok={!problems.length}
                 title={problems.length ? 'Weryfikacja przerwana' : 'Trzy warunki spełnione'}>{problems.join(' ') || 'Nazwa, data i ścieżka pasują. Pełny proces obejmuje również m.in. weryfikację podpisów i przeznaczenia klucza.'}</Finding>
    </Panel>
}

function Tunnel() {
    const [mode, M] = useState(0), [resource, R] = useState(0), [mfa, A] = useState(1)
    const tunneled = mode === 0 || resource !== 1
    const blocked = tunneled && (!mfa || resource === 2)
    return <Panel title="Którędy biegnie ruch pracownika?"
                  lead="W tym modelu VPN wymaga MFA. Przy podziale ruchu tylko sieci firmowe trafiają do tunelu. Pracownik ma prawo do kadr, bez prawa do panelu administratora.">
        <Select label="Tryb" items={['Pełny tunel', 'Split tunneling']} value={mode} set={M}/>
        <Select label="Cel" items={['System kadr', 'Publiczny serwis', 'Panel administratora']} value={resource}
                set={R}/>
        <Select label="MFA" items={['Brak potwierdzenia', 'Potwierdzono']} value={mfa} set={A}/>
        <Route
            nodes={['Laptop', tunneled ? mfa ? 'Brama VPN' : 'Brak tunelu' : 'Lokalne wyjście', blocked ? 'Brak dostępu' : ['Kadry', 'Internet', 'Panel'][resource]]}
            active={1}/>
        <Finding ok={!blocked}
                 title={blocked ? 'Dostęp zatrzymany' : tunneled ? 'Przez firmową bramę' : 'Poza VPN'}>{!tunneled ? 'Publiczny ruch omija firmowy tunel. HTTPS nadal chroni treść połączenia.' : !mfa ? 'W tym profilu bez MFA tunel nie powstaje.' : resource === 2 ? 'Tożsamość potwierdzona, ale rola nie pozwala na administrację.' : 'Tunel kończy się na bramie. Dalsza ochrona zależy od protokołu aplikacji i polityki sieci.'}</Finding>
    </Panel>
}

const views = {
    'secure-tls': () => [
        <Inspect key="a" title="Co widzi pośrednik na trasie?" label="Transmisja" options={[
            ['HTTP', 'Treść żądania widoczna', 'Na niechronionym odcinku można odczytać ścieżkę i dane formularza.', ['Klient', 'GET /faktury/42', 'Serwer']],
            ['HTTPS', 'Treść żądania zaszyfrowana', 'Obserwator nadal może widzieć adresy IP, rozmiar i czas transmisji.', ['Klient', 'Rekord TLS', 'Serwer']]
        ]}/>,
        <Inspect key="b" title="Tożsamość i uprawnienia" label="Odpowiedź" options={[
            ['HTTP 403', 'TLS działa, aplikacja odmawia dostępu', 'Serwer odebrał żądanie. O przyczynie odmowy mogą powiedzieć dzienniki aplikacji.'],
            ['Błąd certyfikatu', 'Nie potwierdzono tożsamości', 'Przerwij połączenie i zgłoś błąd. W tym scenariuszu żądanie HTTP nie zostało wysłane.']
        ]}/>,
        <Sequence key="c" title="Pełne uzgadnianie TLS 1.3 z certyfikatem serwera" steps={[
            ['ClientHello', 'Klient → serwer', 'Klient proponuje parametry i przesyła udział w uzgodnieniu klucza.'],
            ['ServerHello', 'Serwer → klient', 'Strony wyprowadzają klucze chroniące dalszą część uzgadniania.'],
            ['Certyfikat', 'Weryfikacja serwera', 'Podpis CertificateVerify wiąże klucz prywatny z bieżącym uzgadnianiem. Klient sprawdza certyfikat i nazwę.'],
            ['Finished', 'Potwierdzenie przebiegu', 'Strony weryfikują zapis uzgadniania. W tym przykładzie klient wysyła żądanie HTTP po zakończeniu tego etapu.']
        ]}/>, <Links key="d"/>
    ],
    'secure-pki': () => [
        <Certificate key="a"/>,
        <Sequence key="b" title="Od serwera do kotwicy zaufania" steps={[
            ['Serwer', 'portal.example', 'Certyfikat końcowy zawiera klucz publiczny i nazwę serwera.'],
            ['Pośredni CA', 'Podpis wystawcy', 'Serwer zwykle przesyła certyfikaty pośrednie. Brakujący element może uniemożliwić budowę ścieżki.'],
            ['Zaufany CA', 'Magazyn klienta', 'Zaufanie wynika z lokalnej konfiguracji klienta. Samo przesłanie certyfikatu głównego przez serwer go nie ustanawia.']
        ]}/>,
        <Inspect key="c" title="Ten sam adres, różne ostrzeżenia" label="Objaw" options={[
            ['Jeden komputer', 'Porównaj zegar i magazyn zaufania', 'Sprawdź, czy data i firmowy urząd certyfikacji są zgodne z konfiguracją urządzeń zarządzanych.'],
            ['Tylko część wejść', 'Porównaj węzły usługi', 'Po odnowieniu jeden z serwerów może nadal przedstawiać poprzedni certyfikat.'],
            ['Nowy alias', 'Porównaj nazwę z SAN', 'Poprawna odpowiedź DNS nie oznacza, że nową nazwę ujęto w certyfikacie.']
        ]}/>,
        <Inspect key="d" title="Cykl życia certyfikatu" label="Zdarzenie" options={[
            ['Zbliża się termin', 'Odnowienie', 'Zaplanuj wymianę i potwierdź wersję na wszystkich punktach zakończenia TLS.'],
            ['Ujawniony klucz', 'Wymiana klucza i unieważnienie', 'Uruchom procedurę incydentu, wymień parę kluczy i certyfikat oraz unieważnij poprzedni dokument.']
        ]}/>
    ],
    'secure-vpn': () => [
        <Inspect key="a" title="Kto kończy tunel?" label="Połączenie" options={[
            ['Pracownik', 'Zdalny dostęp', 'Urządzenie pracownika zestawia tunel do bramy. Uprawnienia zależą od roli.', ['Laptop', 'VPN', 'Brama', 'Aplikacja']],
            ['Oddziały', 'Połączenie dwóch bram', 'Bramy chronią ruch między lokalizacjami. Wewnętrzne odcinki wymagają własnej polityki.', ['Biuro A', 'Brama A', 'Tunel', 'Brama B', 'Biuro B']]
        ]}/>,
        <Sequence key="b" title="Role mechanizmów IPsec" steps={[
            ['IKE', 'Uzgodnienie parametrów', 'Partnerzy uzgadniają sposób ochrony i uwierzytelniają się.'],
            ['SA', 'Kontekst ochrony', 'Dla chronionych kierunków powstają oddzielne skojarzenia bezpieczeństwa.'],
            ['ESP', 'Dane użytkownika', 'W tym profilu ESP szyfruje i chroni integralność pakietów przesyłanych między bramami.']
        ]}/>, <Tunnel key="c"/>, null,
        <Sequence key="d" title="Przegląd dostępu kontraktora" steps={[
            ['Przed', 'Zgoda właściciela', 'Zapisz zasób, czas trwania umowy i wymaganą rolę.'],
            ['W trakcie', 'Weryfikacja zakresu', 'Potwierdź dostęp do aplikacji i brak dostępu do strefy zarządzania.'],
            ['Po umowie', 'Zakończenie dostępu', 'Wycofaj uprawnienia, zakończ sesje i zachowaj potwierdzenie w rejestrze.']
        ]}/>
    ],
    'secure-design': () => [
        <Inspect key="a" title="Kto odpowiada za dany odcinek?" label="Granica" options={[
            ['Internet', 'Zespół brzegowy', 'Monitoruje certyfikat publiczny i ciągłość obsługi wejść do portalu.', ['Klient', 'HTTPS', 'Proxy']],
            ['Zaplecze', 'Zespół aplikacji', 'Potwierdza tożsamość usługi i ogranicza dostęp do API do wskazanych pośredników.', ['Proxy', 'mTLS', 'API']],
            ['Serwis', 'Administratorzy', 'Rejestrują dostęp przez bramę i okresowo przeglądają nadane role.', ['Administrator', 'VPN i MFA', 'Panel']]
        ]}/>,
        <Inspect key="b" title="Zasięg strefy publicznej" label="Odbiorca" options={[
            ['Portal', 'Internet → proxy · HTTPS', 'Jawny punkt wejścia kieruje zatwierdzony ruch do właściwej usługi.'],
            ['API', 'Proxy → API · TLS', 'Backend przyjmuje wymagany ruch z wyznaczonego pośrednika.'],
            ['Panel', 'Administrator → VPN → zarządzanie', 'Dostęp serwisowy ma osobną ścieżkę, wymaga tożsamości i właściwej roli.']
        ]}/>,
        <Inspect key="c" title="Sygnały po wdrożeniu" label="Obserwacja" options={[
            ['Wzrost błędów TLS', 'Porównaj punkty zakończenia', 'Zestaw błędy z czasem wymiany certyfikatu i konfiguracją każdego węzła.'],
            ['HTTP 502', 'Oddziel proxy od zaplecza', 'Klient dotarł do pośrednika. Sprawdź jego logi, dostępność API i walidację połączenia do API.']
        ]}/>, null,
        <Sequence key="d" title="Dowody z audytu tunelu" steps={[
            ['Zakres', 'Dwa oddziały, jeden system', 'Zapisz dozwolone podsieci i właściciela systemu.'],
            ['Weryfikacja', 'Dwa wyniki zamiast jednego', 'Udokumentuj działanie aplikacji oraz brak dostępu do nieobjętego umową panelu.'],
            ['Przegląd', 'Decyzja i termin', 'Powiąż wynik z wersją konfiguracji i wyznacz datę następnego przeglądu.']
        ]}/>
    ]
}
export default function Communication({item}) {
    return <Chapter item={item} lesson={secureCommunicationTheory[item.id]} panels={views[item.id]()}/>
}
