import {useEffect, useMemo, useRef, useState} from 'react'
import {
    Activity, AlertCircle, ArrowDown, ArrowDownUp, ArrowRight, ArrowUp,
    CheckCircle2, CircleHelp, Database, Download, FileText, Globe2,
    Laptop, Play, Plus, RotateCcw, Save, Server, Shield, ShieldAlert,
    ShieldCheck, SkipBack, SkipForward, Trash2, Upload, Wifi, XCircle,
} from 'lucide-react'
import {readApiResponse} from '../../apiResponse.js'
import PacketFlowOverlay from './PacketFlowOverlay.jsx'
import './NetworkSimulator.css'

const zoneIcons = {
    internet: Globe2, staff: Laptop, guests: Wifi,
    dmz: Server, internal: Database, admin: ShieldCheck,
}
const blankRule = {
    source: '10.10.10.0/24', destination: '10.10.40.10/32',
    protocol: 'TCP', destination_port: 443, action: 'ALLOW',
}
const stateLabels = {
    blocked: 'Zablokowano próbę', exposure: 'Niedozwolony dostęp',
    available: 'Usługa dostępna', outage: 'Usługa niedostępna',
}

async function getApi(url, options = {}) {
    const response = await fetch(url, {cache: 'no-store', ...options})
    if (response.status === 401) {
        window.location.replace('/')
        throw new Error('Sesja wygasła. Zaloguj się ponownie.')
    }
    const body = await readApiResponse(response)
    if (!response.ok || body.success !== true) {
        throw new Error(body.message || 'Nie udało się połączyć z symulatorem.')
    }
    return body.data
}

function copyPolicy(raw) {
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.rules)
        || !['ALLOW', 'DENY'].includes(raw.default_action)) {
        throw new Error('Niepoprawny format polityki: wymagane rules oraz default_action.')
    }
    return {default_action: raw.default_action, rules: raw.rules.map(rule => ({...rule}))}
}

function saveJson(filename, data) {
    const blob = new Blob([JSON.stringify(data, null, 2)], {type: 'application/json;charset=utf-8'})
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = filename
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function ZoneCard({zone, devices, selectedId, activePair, onSelect}) {
    const Icon = zoneIcons[zone.id] ?? Server
    const highlighted = devices.some(device => activePair.includes(device.id))
    return (
        <section className={'nsl-zone' + (highlighted ? ' nsl-zone--active' : '')}>
            <div className="nsl-zone-heading"><Icon size={17} aria-hidden="true"/>
                <div><h4>{zone.name}</h4><small>{zone.id === 'internet' ? 'Przykłady zewnętrzne · 0/0 = wszystkie IPv4' : zone.cidr}</small></div>
            </div>
            {devices.map(device => (
                <button key={device.id} type="button" data-nsl-device={device.id}
                    className={'nsl-device' + (selectedId === device.id ? ' nsl-device--selected' : '') + (activePair.includes(device.id) ? ' nsl-device--active' : '')}
                    onClick={() => onSelect(device.id)} aria-pressed={selectedId === device.id}>
                    <span>{device.name}</span><code>{device.ip}</code>
                </button>
            ))}
        </section>
    )
}

function RuleRow({rule, index, length, onUpdate, onMove, onRemove, used}) {
    const text = (field, label, list) => (
        <label className="nsl-rule-field">
            <span>{label}</span>
            <input aria-label={label + ' reguły ' + (index + 1)} type="text" list={list}
                value={rule[field] ?? ''}
                onChange={event => onUpdate(index, field, event.target.value)}/>
        </label>
    )
    return (
        <div className="nsl-rule-row">
            <div className="nsl-rule-index">{index + 1}{used !== null && <small title="Liczba dopasowań w przygotowanych próbach">{used}×</small>}</div>
            {text('source', 'Źródło (CIDR)', 'nsl-cidr-list')}
            {text('destination', 'Cel (CIDR)', 'nsl-cidr-list')}
            <label className="nsl-rule-field nsl-rule-field--short"><span>Protokół</span>
                <select aria-label={'Protokół reguły ' + (index + 1)} value={rule.protocol}
                    onChange={event => onUpdate(index, 'protocol', event.target.value)}>
                    {['TCP', 'UDP', 'ICMP', 'ANY'].map(value => <option key={value}>{value}</option>)}
                </select>
            </label>
            <label className="nsl-rule-field nsl-rule-field--port"><span>Port</span>
                <input aria-label={'Port reguły ' + (index + 1)} type="text" inputMode="numeric"
                    disabled={['ANY', 'ICMP'].includes(rule.protocol)} value={rule.destination_port ?? ''}
                    onChange={event => onUpdate(index, 'destination_port', event.target.value)}/>
            </label>
            <label className="nsl-rule-field nsl-rule-field--action"><span>Akcja</span>
                <select aria-label={'Akcja reguły ' + (index + 1)} value={rule.action}
                    onChange={event => onUpdate(index, 'action', event.target.value)}>
                    <option value="ALLOW">ALLOW</option><option value="DENY">DENY</option>
                </select>
            </label>
            <div className="nsl-rule-tools">
                <button title="Przesuń regułę wyżej" aria-label={'Przenieś regułę ' + (index + 1) + ' wyżej'} type="button"
                    disabled={index === 0} onClick={() => onMove(index, -1)}><ArrowUp size={16}/></button>
                <button title="Przesuń regułę niżej" aria-label={'Przenieś regułę ' + (index + 1) + ' niżej'} type="button"
                    disabled={index === length - 1} onClick={() => onMove(index, 1)}><ArrowDown size={16}/></button>
                <button title="Usuń regułę" aria-label={'Usuń regułę ' + (index + 1)} type="button"
                    onClick={() => onRemove(index)}><Trash2 size={16}/></button>
            </div>
        </div>
    )
}

export default function NetworkSimulator() {
    const [missionId, setMissionId] = useState('firma-v1')
    const [network, setNetwork] = useState(null)
    const [policy, setPolicy] = useState(null)
    const [result, setResult] = useState(null)
    const [selectedDevice, setSelectedDevice] = useState('web')
    const [selectedScenario, setSelectedScenario] = useState(null)
    const [busy, setBusy] = useState(false)
    const [probeBusy, setProbeBusy] = useState(false)
    const [error, setError] = useState('')
    const [isDirty, setIsDirty] = useState(false)
    const [replay, setReplay] = useState(0)
    const [trafficFilter, setTrafficFilter] = useState('all')
    const [probe, setProbe] = useState({source: '10.10.20.20', destination: '10.10.40.20', protocol: 'TCP', destination_port: '5432'})
    const [probeResult, setProbeResult] = useState(null)
    const sceneRef = useRef(null)
    const importRef = useRef(null)
    const probePanelRef = useRef(null)
    const runVersion = useRef(0)
    const probeVersion = useRef(0)

    useEffect(() => {
        ++runVersion.current
        ++probeVersion.current
        const controller = new AbortController()
        getApi('/api/modules/firewall/network-lab?mission=' + encodeURIComponent(missionId), {signal: controller.signal})
            .then(data => {
                if (!controller.signal.aborted) {
                    setNetwork(data)
                    setPolicy(copyPolicy(data.starter_policy))
                    setResult(null)
                    setSelectedScenario(null)
                    setError('')
                    setIsDirty(false)
                    setProbeResult(null)
                    setTrafficFilter('all')
                }
            })
            .catch(err => {if (err.name !== 'AbortError' && !controller.signal.aborted) setError(err.message)})
        return () => controller.abort()
    }, [missionId])

    const devices = useMemo(() => new Map((network?.devices ?? []).map(device => [device.id, device])), [network])
    const scenarios = useMemo(() => new Map((network?.scenarios ?? []).map(scenario => [scenario.id, scenario])), [network])
    const selected = devices.get(selectedDevice)
    const selectedLog = result?.logs.find(row => row.id === selectedScenario)
    const activeFlow = result ? scenarios.get(selectedScenario) : null
    const activePair = activeFlow ? [activeFlow.source, activeFlow.destination] : []
    const filteredLogs = useMemo(() => (result?.logs ?? []).filter(log => {
        if (trafficFilter === 'errors') return !log.passed
        if (trafficFilter === 'allowed') return log.action === 'ALLOW'
        if (trafficFilter === 'denied') return log.action === 'DENY'
        return true
    }), [result, trafficFilter])

    function changeMission(id) {
        if (id === missionId || busy || probeBusy) return
        ++runVersion.current
        ++probeVersion.current
        setNetwork(null)
        setPolicy(null)
        setResult(null)
        setError('')
        setMissionId(id)
    }
    function chooseScenario(id) {
        if (!result?.logs.some(log => log.id === id)) return
        setSelectedScenario(id)
        setReplay(previous => previous + 1)
    }
    function stepScenario(direction) {
        if (!result?.logs.length) return
        const position = result.logs.findIndex(log => log.id === selectedScenario)
        const next = (position + direction + result.logs.length) % result.logs.length
        chooseScenario(result.logs[next].id)
    }
    function update(mutator) {
        if (busy || probeBusy) return
        ++runVersion.current
        ++probeVersion.current
        setPolicy(previous => mutator(previous))
        setResult(null)
        setProbeResult(null)
        setError('')
        setIsDirty(true)
    }
    function updateField(index, key, value) {
        update(previous => ({...previous, rules: previous.rules.map((rule, i) => {
            if (i !== index) return rule
            if (key === 'protocol' && (value === 'ANY' || value === 'ICMP')) {
                return {...rule, protocol: value, destination_port: null}
            }
            return {...rule, [key]: value}
        })}))
    }
    function move(index, delta) {
        update(previous => {
            const rules = [...previous.rules]
            const next = index + delta
            if (next >= 0 && next < rules.length) [rules[index], rules[next]] = [rules[next], rules[index]]
            return {...previous, rules}
        })
    }
    function reset() {
        if (busy || probeBusy) return
        ++runVersion.current
        ++probeVersion.current
        setPolicy(copyPolicy(network.starter_policy))
        setResult(null)
        setProbeResult(null)
        setError('')
        setIsDirty(false)
        setSelectedScenario(null)
        setReplay(previous => previous + 1)
    }
    function blank() {
        update(() => ({default_action: 'DENY', rules: []}))
    }
    async function runSimulation() {
        if (busy || probeBusy) return
        const version = ++runVersion.current
        setBusy(true)
        setError('')
        setResult(null)
        try {
            const data = await getApi('/api/modules/firewall/network-lab/run', {
                method: 'POST', headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({mission_id: missionId, policy}),
            })
            if (version !== runVersion.current) return
            setResult(data)
            setIsDirty(false)
            setSelectedScenario(data.logs.find(log => !log.passed)?.id ?? data.logs[0]?.id ?? null)
            setReplay(previous => previous + 1)
        } catch (err) {
            if (version === runVersion.current) setError(err.message)
        } finally {
            setBusy(false)
        }
    }
    function updateProbe(field, value) {
        ++probeVersion.current
        setProbe(previous => ({...previous, [field]: value}))
        setProbeResult(null)
    }
    function chooseAuditPacket(packet) {
        ++probeVersion.current
        setProbe({source: packet.source, destination: packet.destination, protocol: packet.protocol,
            destination_port: packet.destination_port == null ? '' : String(packet.destination_port)})
        setProbeResult(null)
        probePanelRef.current?.scrollIntoView({behavior: 'smooth', block: 'center'})
    }
    async function runProbe() {
        if (busy || probeBusy) return
        const version = ++probeVersion.current
        setProbeBusy(true)
        setProbeResult(null)
        setError('')
        try {
            const data = await getApi('/api/modules/firewall/network-lab/probe', {
                method: 'POST', headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({policy, packet: {...probe,
                    destination_port: probe.protocol === 'ICMP' ? null : probe.destination_port}}),
            })
            if (version === probeVersion.current) setProbeResult(data)
        } catch (err) {
            if (version === probeVersion.current) setError(err.message)
        } finally {
            setProbeBusy(false)
        }
    }
    async function importPolicy(event) {
        if (busy || probeBusy) return
        const version = runVersion.current
        const file = event.target.files?.[0]
        if (!file) return
        try {
            if (file.size > 20000) throw new Error('Plik jest za duży (maks. 20 KB).')
            const raw = JSON.parse(await file.text())
            if (version !== runVersion.current) return
            const candidate = copyPolicy(raw.policy ?? raw)
            if (candidate.rules.length > network.max_rules) throw new Error('Zbyt wiele reguł w pliku.')
            update(() => candidate)
        } catch (err) {
            setError('Nie można wczytać polityki: ' + err.message)
        } finally {
            event.target.value = ''
        }
    }
    function exportPolicy() {
        saveJson('polityka-' + missionId + '.json', policy)
    }
    function exportReport() {
        if (!result) return
        saveJson('raport-symulacji-' + missionId + '.json', {
            mission: {id: missionId, title: network.title},
            generated_at: new Date().toISOString(), policy, result,
            note: 'Raport z syntetycznych pakietów IPv4, nie audyt rzeczywistej sieci.',
        })
    }

    if (!network || !policy || network.id !== missionId) {
        return <div className="nsl-loading" role="status">{error || 'Ładowanie laboratorium bezpieczeństwa sieci…'}</div>
    }

    const cidrs = [...new Set(['0.0.0.0/0', ...network.zones.filter(zone => zone.id !== 'internet').map(zone => zone.cidr), ...network.devices.map(device => device.ip + '/32')])]
    const failures = result?.logs.filter(log => !log.passed).length ?? 0
    const auditExamples = result?.audit?.comparison?.examples ?? []

    return (
        <div className="nsl" aria-busy={busy}>
            <div className="nsl-hero">
                <div>
                    <span className="nsl-eyebrow"><Shield size={15}/> LABORATORIUM · ZARZĄDZANIE BEZPIECZEŃSTWEM</span>
                    <h1>Symulator bezpieczeństwa sieci</h1>
                    <p>Analizuj ruch, diagnozuj incydenty, zmieniaj reguły i obserwuj skutki decyzji administratora.</p>
                </div>
                <div className="nsl-hero-badge"><ShieldAlert size={25}/><span>Środowisko edukacyjne<br/><strong>Bez rzeczywistego ruchu</strong></span></div>
            </div>

            <section className="nsl-panel nsl-missions" aria-label="Wybór misji">
                <header className="nsl-panel-header"><div><h2>Scenariusze szkoleniowe</h2><p>Wybierz misję. Każda ma własne usterki polityki i oddzielne zdarzenia.</p></div>
                    <span className="nsl-tag">{network.missions.length} MISJE</span>
                </header>
                <div className="nsl-mission-grid">
                    {network.missions.map(entry => <button key={entry.id} type="button" aria-pressed={missionId === entry.id}
                        className={'nsl-mission-card' + (missionId === entry.id ? ' nsl-mission-card--selected' : '')}
                        onClick={() => changeMission(entry.id)} disabled={busy || probeBusy}>
                        <span className="nsl-mission-card-level">{entry.level} · {entry.count} prób</span>
                        <strong>{entry.name}</strong><small>{entry.subtitle}</small>
                    </button>)}
                </div>
            </section>

            <div className="nsl-overview">
                <div className="nsl-kpi"><span>Strefy</span><strong>{network.zones.length}</strong><small>Strefy logiczne i Internet</small></div>
                <div className="nsl-kpi"><span>Urządzenia</span><strong>{network.devices.length}</strong><small>Wirtualne adresy IPv4</small></div>
                <div className="nsl-kpi"><span>Reguły</span><strong>{policy.rules.length}<small>/{network.max_rules}</small></strong><small>First match</small></div>
                <div className="nsl-kpi"><span>Próby ruchu</span><strong>{network.scenarios.length}</strong><small>{result ? result.passed + ' zaliczonych' : 'Czekają na symulację'}</small></div>
            </div>

            <div className="nsl-top-layout">
                <section className="nsl-panel nsl-topology">
                    <header className="nsl-panel-header"><div><h2>Logiczna topologia sieci</h2><p>Kliknij urządzenie, by zobaczyć jego adres i strefę. Model filtruje wszystkie pokazane przepływy, również te między hostami w jednej podsieci — traktuj to jako wirtualne egzekwowanie polityki, nie trasę przez fizyczny firewall.</p></div><span className="nsl-tag">FIRMA-V1</span></header>
                    {result && activeFlow && selectedLog && <div className="nsl-trace-toolbar">
                        <label className="nsl-trace-picker">Odtwarzany pakiet
                            <select aria-label="Wybierz połączenie do wizualizacji" value={selectedScenario ?? ''}
                                onChange={event => chooseScenario(event.target.value)}>
                                {result.logs.map(log => {
                                    const flow = scenarios.get(log.id)
                                    return <option key={log.id} value={log.id}>{devices.get(flow.source)?.name} → {devices.get(flow.destination)?.name} · {flow.protocol}/{flow.port ?? '—'}</option>
                                })}
                            </select>
                        </label>
                        <div className="nsl-trace-buttons">
                            <button type="button" title="Poprzedni pakiet" aria-label="Poprzedni pakiet" onClick={() => stepScenario(-1)}><SkipBack size={17}/></button>
                            <button type="button" className="nsl-trace-replay" onClick={() => setReplay(previous => previous + 1)}><Play size={15}/> Odtwórz</button>
                            <button type="button" title="Następny pakiet" aria-label="Następny pakiet" onClick={() => stepScenario(1)}><SkipForward size={17}/></button>
                        </div>
                        <span className={'nsl-trace-verdict ' + (selectedLog.action === 'ALLOW' ? 'nsl-trace-verdict--allow' : 'nsl-trace-verdict--deny')}>
                            {selectedLog.action === 'ALLOW' ? 'ALLOW' : 'DENY'} · {selectedLog.passed ? 'zgodnie z wymaganiami' : 'błędna decyzja'}
                        </span>
                    </div>}
                    <div className="nsl-topology-scene" ref={sceneRef}>
                        <div className="nsl-hub" data-nsl-firewall="true"><div className="nsl-hub-icon"><Shield size={24}/></div><div><strong>Filtr polityki (model)</strong><small>{policy.default_action === 'DENY' ? 'Domyślnie blokuje ruch' : 'Domyślnie dopuszcza ruch'}</small></div><span className="nsl-hub-online">Symulowany</span></div>
                        <div className="nsl-zone-grid">
                            {network.zones.map(zone => <ZoneCard key={zone.id} zone={zone}
                                devices={network.devices.filter(device => device.zone === zone.id)}
                                selectedId={selectedDevice} activePair={activePair} onSelect={setSelectedDevice}/>)}
                        </div>
                        {result && activeFlow && selectedLog && <PacketFlowOverlay sceneRef={sceneRef}
                            scenario={activeFlow} decision={selectedLog.action} replay={replay}/>}
                    </div>
                    {result && activeFlow && selectedLog && <p className="nsl-trace-caption">
                        <strong>{selectedLog.action === 'ALLOW' ? 'Zielony przebieg' : 'Czerwone zatrzymanie'}:</strong> {activeFlow.purpose}
                        {' '}Reguła: {selectedLog.matched_rule ? '#' + selectedLog.matched_rule : 'domyślna'}.
                        {' '}Linia przedstawia logiczne sprawdzenie decyzji, także dla hostów jednej podsieci; nie jest to trasa pakietu ani dowód przejścia przez fizyczną zaporę.
                    </p>}
                    <div className="nsl-selected"><CircleHelp size={18}/><span><strong>{selected?.name}</strong> · {selected?.ip} · {network.zones.find(zone => zone.id === selected?.zone)?.name}</span></div>
                </section>
                <section className="nsl-panel nsl-brief">
                    <header className="nsl-panel-header"><div><h2>Misja administratora</h2><p>{network.level} · {network.focus}</p></div></header>
                    <div className="nsl-mission"><span className="nsl-mission-number">{network.subtitle}</span><h3>{network.title}</h3><p>{network.description}</p></div>
                    <ul className="nsl-goals">{network.goals.map(goal => <li key={goal}><CircleHelp size={16}/>{goal}</li>)}</ul>
                    <p className="nsl-goals-note">Zaliczenie wymaga poprawnych prób, zgodności decyzji w analizowanym modelu oraz spełnienia warunków obowiązkowych misji.</p>
                    <div className="nsl-notice"><AlertCircle size={18}/><span><strong>Ograniczenia:</strong> decyzja ALLOW nie gwarantuje prawdziwego połączenia TCP. Nie modelujemy routingu, NAT ani sesji.</span></div>
                </section>
            </div>

            <section className="nsl-panel nsl-events">
                <header className="nsl-panel-header"><div><h2><Activity size={19}/> Syntetyczne zdarzenia scenariusza</h2>
                    <p>Fikcyjne próby ruchu dla tej misji. Po uruchomieniu zobaczysz, które były zablokowane.</p></div>
                    <span className="nsl-tag">{network.events.length} ZDARZENIA</span>
                </header>
                <div className="nsl-event-grid">
                    {(result?.events ?? network.events).map(item => <button type="button" key={item.id}
                        className={'nsl-event nsl-event--' + (item.state ?? 'unknown')}
                        onClick={() => {if (result) chooseScenario(item.scenario_id)}}
                        disabled={!result} title={result ? 'Pokaż wybrany pakiet na topologii' : 'Najpierw uruchom symulację'}>
                        <span className="nsl-event-meta"><code>{item.at}</code> <strong>{item.severity.toUpperCase()}</strong></span>
                        <span className="nsl-event-title">{item.title}</span>
                        <span className="nsl-event-detail">{item.detail}</span>
                        <span className={'nsl-event-status' + (item.passed === false ? ' nsl-event-status--bad' : '')}>
                            {item.state ? stateLabels[item.state] : 'Status po symulacji'}
                        </span>
                    </button>)}
                </div>
            </section>

            <section className="nsl-panel nsl-policy">
                <header className="nsl-panel-header"><div><h2>Polityka bezpieczeństwa</h2><p>Reguły są sprawdzane od góry. Pierwsza pasująca decyduje o wyniku.</p></div>
                    <div className="nsl-header-actions">
                        <button type="button" className="nsl-button nsl-button--ghost" disabled={busy || probeBusy} onClick={reset}><RotateCcw size={16}/> Startowa</button>
                        <button type="button" className="nsl-button nsl-button--ghost" disabled={busy || probeBusy} onClick={blank}>Pusta</button>
                        <button type="button" className="nsl-button nsl-button--primary" disabled={busy || probeBusy} onClick={runSimulation}><Play size={16}/>{busy ? 'Uruchamianie…' : 'Uruchom symulację'}</button>
                    </div>
                </header>
                <fieldset className="nsl-rules-fieldset" disabled={busy || probeBusy}>
                <datalist id="nsl-cidr-list">{cidrs.map(cidr => <option value={cidr} key={cidr}/>)}</datalist>
                <div className="nsl-rules">
                    {policy.rules.map((rule, index) => <RuleRow key={index} rule={rule} index={index} length={policy.rules.length}
                        used={result ? result.rule_usage[String(index + 1)] : null}
                        onUpdate={updateField} onMove={move}
                        onRemove={indexToRemove => update(previous => ({...previous, rules: previous.rules.filter((_, i) => i !== indexToRemove)}))}/>)}
                    {!policy.rules.length && <div className="nsl-rules-empty">Brak reguł. Ruch rozstrzyga polityka domyślna.</div>}
                </div>
                <div className="nsl-policy-footer">
                    <button className="nsl-button nsl-button--ghost" type="button" disabled={policy.rules.length >= network.max_rules}
                        onClick={() => update(previous => ({...previous, rules: [...previous.rules, {...blankRule}]}))}><Plus size={16}/> Dodaj regułę</button>
                    <label className="nsl-default">Domyślna decyzja<select value={policy.default_action}
                        onChange={event => update(previous => ({...previous, default_action: event.target.value}))}><option value="DENY">DENY</option><option value="ALLOW">ALLOW</option></select></label>
                </div>
                </fieldset>
                <div className="nsl-file-actions">
                    <button type="button" className="nsl-button nsl-button--ghost" disabled={busy || probeBusy} onClick={exportPolicy}><Save size={16}/> Zapisz politykę JSON</button>
                    <button type="button" className="nsl-button nsl-button--ghost" disabled={busy || probeBusy} onClick={() => importRef.current?.click()}><Upload size={16}/> Wczytaj politykę JSON</button>
                    <input type="file" accept=".json,application/json" className="nsl-hidden-input" ref={importRef}
                        aria-label="Plik polityki JSON" onChange={importPolicy}/>
                    <span>Konfiguracja przechowywana w widoku — pobierz plik przed zamknięciem.</span>
                </div>
                {isDirty && <p className="nsl-dirty" role="status">Zmieniono konfigurację — ponownie uruchom symulację.</p>}
                {error && <p className="nsl-error" role="alert"><AlertCircle size={16}/>{error}</p>}
            </section>

            <section className="nsl-panel nsl-probe" ref={probePanelRef}>
                <header className="nsl-panel-header"><div><h2>Test własnego pakietu</h2><p>Wybierz dowolne adresy IPv4, protokół i port. To osobny test, poza punktacją misji.</p></div></header>
                <div className="nsl-probe-grid">
                    <label>Źródło IPv4<input type="text" list="nsl-ip-list" value={probe.source}
                        onChange={event => updateProbe('source', event.target.value)}/></label>
                    <label>Cel IPv4<input type="text" list="nsl-ip-list" value={probe.destination}
                        onChange={event => updateProbe('destination', event.target.value)}/></label>
                    <label>Protokół<select value={probe.protocol} onChange={event => updateProbe('protocol', event.target.value)}>
                        <option>TCP</option><option>UDP</option><option>ICMP</option></select></label>
                    <label>Port docelowy<input type="text" inputMode="numeric" disabled={probe.protocol === 'ICMP'}
                        value={probe.protocol === 'ICMP' ? '' : probe.destination_port}
                        onChange={event => updateProbe('destination_port', event.target.value)}/></label>
                    <button type="button" className="nsl-button nsl-button--primary" onClick={runProbe} disabled={busy || probeBusy}>
                        <Play size={15}/>{probeBusy ? 'Obliczanie…' : 'Sprawdź pakiet'}</button>
                </div>
                <datalist id="nsl-ip-list">{network.devices.map(device => <option key={device.id} value={device.ip}>{device.name}</option>)}</datalist>
                {probeResult && <div className="nsl-probe-result" role="status">
                    <strong className={probeResult.action === 'ALLOW' ? 'nsl-probe-allow' : 'nsl-probe-deny'}>
                        {probeResult.action} · {probeResult.matched_rule ? 'reguła #' + probeResult.matched_rule : 'polityka domyślna'}</strong>
                    <span>{probeResult.explanation}</span>
                    <small>{probeResult.notice}</small>
                </div>}
            </section>

            <section className="nsl-panel nsl-results">
                <header className="nsl-panel-header"><div><h2>Testy ruchu i raport bezpieczeństwa</h2><p>Każdy wiersz to pojedynczy wirtualny pakiet przetworzony przez silnik Python.</p></div>
                    <div className="nsl-header-actions">{result && <><div className={'nsl-score' + (result.mission_passed ? ' nsl-score--good' : '')}>
                        <strong>{result.passed}/{result.total}</strong><span>prób ruchu · {failures} błędnych</span></div>
                        <button type="button" className="nsl-button nsl-button--ghost" onClick={exportReport}><Download size={16}/> Eksport raportu</button></>}</div>
                </header>
                {!result ? <div className="nsl-empty"><ArrowDownUp size={28}/><strong>Wyniki jeszcze niedostępne</strong>
                    <span>Skonfiguruj reguły i wybierz „Uruchom symulację”.</span></div> : <>
                    <div className="nsl-result-metrics">
                        <div><strong>{result.metrics.permitted}</strong><span>ALLOW</span></div>
                        <div><strong>{result.metrics.blocked}</strong><span>DENY</span></div>
                        <div className="nsl-result-metric--bad"><strong>{result.metrics.unwanted_allowed}</strong><span>Niedozwolone ALLOW</span></div>
                        <div className="nsl-result-metric--bad"><strong>{result.metrics.required_blocked}</strong><span>Błędne DENY (zablokowane usługi)</span></div>
                    </div>
                    <section className={'nsl-audit nsl-audit--' + result.evaluation_status} aria-label="Ocena zaliczenia misji">
                        <div className="nsl-audit-heading">
                            {result.mission_passed ? <CheckCircle2 size={24}/> : <ShieldAlert size={24}/>}
                            <div><h3>{result.mission_passed ? 'Misja zaliczona' : result.evaluation_status === 'inconclusive' ? 'Nie udało się potwierdzić zaliczenia' : 'Misja niezaliczona'}</h3>
                                <p>{result.passed}/{result.total} poprawnych prób · audyt polityki: {result.audit.status === 'passed' ? 'zgodny' : result.audit.status === 'issues' ? 'wykryto różnice' : 'niepełny'}</p></div>
                        </div>
                        <p>{result.audit.message}</p>
                        <p className="nsl-audit-scope">{result.audit.scope}</p>
                        {result.mission_checks.length > 0 && <div className="nsl-audit-conditions">
                            <h4>Warunki obowiązkowe</h4>
                            {result.mission_checks.map(check => <p key={check.id} className={check.passed ? 'nsl-audit-check-ok' : 'nsl-audit-check-fail'}>
                                {check.passed ? <CheckCircle2 size={16}/> : <XCircle size={16}/>} <strong>{check.label}:</strong> {check.message}
                            </p>)}
                        </div>}
                        {auditExamples.length > 0 && <div className="nsl-audit-examples">
                            <h4>Wykryte kontrprzykłady (do {auditExamples.length})</h4>
                            <p>To rzeczywiste w modelu przypadki, w których decyzja jest inna niż wymagana — również poza listą 15–24 prób.</p>
                            <div className="nsl-audit-counts">Niedozwolone ALLOW: {result.audit.comparison.unexpected_allow_regions} obszarów · wymagany ruch zablokowany: {result.audit.comparison.unexpected_deny_regions} obszarów</div>
                            <div className="nsl-audit-example-list">{auditExamples.slice(0, 8).map((example, i) => <article key={i} className="nsl-audit-example">
                                <div><strong>{example.kind === 'unexpected_allow' ? 'Niedozwolony ALLOW' : 'Niepotrzebny DENY'}</strong>
                                    <code>{example.packet.source} → {example.packet.destination} · {example.packet.protocol}/{example.packet.destination_port ?? '—'}</code>
                                    <small>Jest: {example.actual} · powinno być: {example.expected} · {example.matched_rule ? 'reguła #' + example.matched_rule : 'polityka domyślna'}</small></div>
                                <button type="button" className="nsl-button nsl-button--ghost" onClick={() => chooseAuditPacket(example.packet)}>
                                    Sprawdź pakiet <ArrowRight size={15}/></button>
                            </article>)}</div>
                        </div>}
                        {result.audit.rules.length > 0 && <div className="nsl-audit-conditions">
                            <h4>Uwagi do reguł</h4>
                            {result.audit.rules.map((rule, index) => <p key={index}>
                                <strong>#{rule.rule} · {rule.kind === 'shadowed' ? 'przesłonięta' : 'nadmiarowa'}:</strong> {rule.message}
                            </p>)}
                        </div>}
                        {result.audit.rules_status === 'inconclusive' && <p className="nsl-audit-scope">Pomocnicza analiza przesłonięć przekroczyła limit złożoności.</p>}
                    </section>
                    <div className="nsl-filter-row"><span>Filtr:</span>
                        {[['all', 'Wszystkie'], ['errors', 'Błędne'], ['allowed', 'ALLOW'], ['denied', 'DENY']].map(([value, name]) =>
                            <button type="button" key={value} aria-pressed={trafficFilter === value}
                                className={'nsl-filter-chip' + (trafficFilter === value ? ' nsl-filter-chip--selected' : '')}
                                onClick={() => setTrafficFilter(value)}>{name}</button>)}
                        <span className="nsl-filter-count">{filteredLogs.length} z {result.logs.length} prób</span>
                    </div>
                    <div className="nsl-table-scroll"><table className="nsl-table"><thead><tr><th>Źródło → cel</th><th>Usługa</th><th>Wymagane</th><th>Wynik</th><th>Ocena</th><th>Reguła</th></tr></thead><tbody>
                        {filteredLogs.map(log => {
                            const scenario = scenarios.get(log.id)
                            return <tr key={log.id} className={selectedScenario === log.id ? 'nsl-row-active' : ''}>
                                <td><button className="nsl-flow-choice" type="button" onClick={() => chooseScenario(log.id)}>
                                    {devices.get(scenario.source)?.name} <ArrowRight size={13}/> {devices.get(scenario.destination)?.name}</button></td>
                                <td><code>{scenario.protocol}/{scenario.port ?? '—'}</code></td>
                                <td><span className={'nsl-decision ' + (scenario.expected_action === 'ALLOW' ? 'nsl-decision--allow' : 'nsl-decision--deny')}>{scenario.expected_action}</span></td>
                                <td><span className={'nsl-decision ' + (log.action === 'ALLOW' ? 'nsl-decision--allow' : 'nsl-decision--deny')}>{log.action}</span></td>
                                <td>{log.passed ? <span className="nsl-status nsl-status--pass"><CheckCircle2 size={15}/> OK</span> : <span className="nsl-status nsl-status--fail"><XCircle size={15}/> Błąd</span>}</td>
                                <td>{log.matched_rule ? '#' + log.matched_rule : 'Domyślna'}</td>
                            </tr>
                        })}
                    </tbody></table></div>
                    {!filteredLogs.length && <p className="nsl-no-results">Brak prób zgodnych z wybranym filtrem.</p>}
                    {activeFlow && selectedLog && <div className="nsl-flow-detail"><strong>{activeFlow.purpose}</strong><p>{selectedLog.explanation}</p>
                        <small>Pakiet: {devices.get(activeFlow.source)?.ip} → {devices.get(activeFlow.destination)?.ip} · {activeFlow.protocol}/{activeFlow.port ?? '—'}</small></div>}
                    <div className="nsl-findings"><h3><FileText size={17}/> Wnioski z kontroli</h3>
                        <div className="nsl-finding-list">{result.findings.map((item, index) => <p key={index} className={'nsl-finding nsl-finding--' + item.severity}><AlertCircle size={17}/>{item.message}</p>)}</div></div>
                    <p className="nsl-limitations">{result.limitations} Wyniki nie są zapisywane w bazie użytkowników.</p>
                </>}
            </section>
        </div>
    )
}
