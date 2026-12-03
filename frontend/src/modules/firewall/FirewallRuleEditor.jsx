import { useRef, useState } from 'react'
import './FirewallRuleEditor.css'

const MAX_RULES = 16
const blankRule = () => ({ source: '0.0.0.0/0', destination: '', protocol: 'TCP', destination_port: '', action: 'DENY' })
const normalize = (rule) => ({
  source: rule.source ?? '0.0.0.0/0', destination: rule.destination ?? '',
  protocol: rule.protocol ?? 'TCP', destination_port: rule.destination_port ?? '',
  action: rule.action ?? 'DENY',
})

export default function FirewallRuleEditor({ definition, busy, onSubmit, onSimulate, onAudit, onPolicyChange }) {
  const [rules, setRules] = useState(() => definition.initial_rules.map(normalize))
  const [probe, setProbe] = useState(() => ({ ...definition.sample_packet }))
  const [decision, setDecision] = useState(null)
  const [probeError, setProbeError] = useState('')
  const [testing, setTesting] = useState(false)
  const [audit, setAudit] = useState(null)
  const [auditError, setAuditError] = useState('')
  const [auditing, setAuditing] = useState(false)
  const [auditOutdated, setAuditOutdated] = useState(false)
  const probeRevision = useRef(0)
  const auditRevision = useRef(0)

  function invalidateProbe() {
    probeRevision.current += 1
    setDecision(null)
    setProbeError('')
    setTesting(false)
  }
  function invalidatePolicy() {
    invalidateProbe()
    auditRevision.current += 1
    if (audit !== null) setAuditOutdated(true)
    setAudit(null)
    setAuditError('')
    setAuditing(false)
    onPolicyChange?.()
  }

  function updateRule(index, field, value) {
    setRules((previous) => previous.map((rule, i) => i === index ? { ...rule, [field]: value, ...(field === 'protocol' && (value === 'ANY' || value === 'ICMP') ? { destination_port: '' } : {}) } : rule))
    invalidatePolicy()
  }
  function shift(index, offset) {
    const newIndex = index + offset
    if (newIndex < 0 || newIndex >= rules.length) return
    setRules((previous) => {
      const updated = [...previous]
      ;[updated[index], updated[newIndex]] = [updated[newIndex], updated[index]]
      return updated
    })
    invalidatePolicy()
  }
  function currentPolicy() {
    return { rules: rules.map((rule) => ({
      source: rule.source.trim(), destination: rule.destination.trim(),
      protocol: rule.protocol, action: rule.action,
      destination_port: rule.destination_port === '' ? null : Number(rule.destination_port),
    })) }
  }
  async function simulate(event) {
    event.preventDefault()
    const revision = ++probeRevision.current
    setTesting(true)
    setDecision(null)
    setProbeError('')
    try {
      const data = await onSimulate(currentPolicy(), {
        ...probe,
        destination_port: probe.protocol === 'ICMP' || probe.destination_port === ''
          ? null : Number(probe.destination_port),
      })
      if (revision === probeRevision.current) setDecision(data)
    } catch (reason) {
      if (revision === probeRevision.current) setProbeError(reason.message || 'Nie udało się wykonać symulacji.')
    } finally { if (revision === probeRevision.current) setTesting(false) }
  }

  async function auditPolicy() {
    const revision = ++auditRevision.current
    setAuditing(true)
    setAuditOutdated(false)
    setAudit(null)
    setAuditError('')
    try {
      const response = await onAudit(currentPolicy())
      if (revision === auditRevision.current) setAudit(response)
    } catch (error) {
      if (revision === auditRevision.current) setAuditError(error.message || 'Nie udało się przeprowadzić audytu.')
    } finally { if (revision === auditRevision.current) setAuditing(false) }
  }
  return (
    <div className="fw-rule-editor">
      <p className="fw-rule-note">{definition.limitations}</p>
      <div className="fw-default-policy"><strong>Polityka domyślna:</strong> <code>{definition.default_action}</code> <span>Ustalona dla tego scenariusza</span></div>
      <h6>Edytor uporządkowanych reguł</h6>
      <p className="fw-rule-help">Pierwsza pasująca reguła decyduje o wyniku. Pojedynczy host to adres <code>/32</code>; dowolny adres IPv4 to <code>0.0.0.0/0</code>. Bez portu = dowolny port.</p>
      <div className="fw-rule-stack">
        {rules.map((rule, index) => (
          <div className="fw-rule" key={index}>
            <div className="fw-rule-header"><strong>Reguła {index + 1}</strong>
              <div className="fw-rule-actions">
                <button type="button" title="Przesuń regułę w górę" disabled={busy || index === 0} onClick={() => shift(index, -1)}>↑ W górę</button>
                <button type="button" title="Przesuń regułę w dół" disabled={busy || index === rules.length - 1} onClick={() => shift(index, 1)}>↓ W dół</button>
                <button type="button" disabled={busy} onClick={() => { setRules((prev) => prev.filter((_, i) => i !== index)); invalidatePolicy() }}>Usuń</button>
              </div>
            </div>
            <div className="fw-rule-fields">
              <label>Źródło (CIDR)
                <input aria-label={`Źródło reguły ${index + 1}`} value={rule.source} placeholder="0.0.0.0/0" onChange={(e) => updateRule(index, 'source', e.target.value)}/>
              </label>
              <label>Cel (CIDR)
                <input aria-label={`Cel reguły ${index + 1}`} value={rule.destination} placeholder="192.168.10.50/32" onChange={(e) => updateRule(index, 'destination', e.target.value)}/>
              </label>
              <label>Protokół
                <select aria-label={`Protokół reguły ${index + 1}`} value={rule.protocol} onChange={(e) => updateRule(index, 'protocol', e.target.value)}>
                  {['ANY','TCP','UDP','ICMP'].map((value) => <option value={value} key={value}>{value}</option>)}
                </select>
              </label>
              <label>Port docelowy
                <input aria-label={`Port reguły ${index + 1}`} type="number" min="1" max="65535" step="1" disabled={rule.protocol === 'ANY' || rule.protocol === 'ICMP'} value={rule.protocol === 'ANY' || rule.protocol === 'ICMP' ? '' : rule.destination_port} placeholder="dowolny" onChange={(e) => updateRule(index, 'destination_port', e.target.value)}/>
              </label>
              <label>Akcja
                <select aria-label={`Akcja reguły ${index + 1}`} value={rule.action} onChange={(e) => updateRule(index, 'action', e.target.value)}>
                  <option value="ALLOW">ALLOW</option><option value="DENY">DENY</option>
                </select>
              </label>
            </div>
          </div>
        ))}
        {!rules.length && <p className="fw-rule-help">Nie ma jeszcze reguł. Zastosowana będzie polityka domyślna.</p>}
      </div>
      <button type="button" disabled={busy || rules.length >= MAX_RULES} onClick={() => { setRules((prev) => [...prev, blankRule()]); invalidatePolicy() }}>+ Dodaj regułę ({rules.length}/{MAX_RULES})</button>
      <div className="fw-probe">
        <h6>Laboratorium — symulacja pojedynczego pakietu</h6>
        <p>Sprawdź, która reguła zadecyduje o konkretnym pakiecie. Ta próba nie jest oceniana.</p>
        <form onSubmit={simulate} className="fw-probe-form">
          <label>Adres źródłowy
            <input value={probe.source} onChange={(e) => { setProbe((prev) => ({ ...prev, source: e.target.value })); invalidateProbe() }}/>
          </label>
          <label>Adres docelowy
            <input value={probe.destination} onChange={(e) => { setProbe((prev) => ({ ...prev, destination: e.target.value })); invalidateProbe() }}/>
          </label>
          <label>Protokół
            <select value={probe.protocol} onChange={(e) => { setProbe((prev) => ({ ...prev, protocol: e.target.value, destination_port: e.target.value === 'ICMP' ? '' : prev.destination_port })); invalidateProbe() }}>
              {['TCP','UDP','ICMP'].map((value) => <option value={value} key={value}>{value}</option>)}
            </select>
          </label>
          <label>Port docelowy
            <input type="number" min="1" max="65535" step="1" disabled={probe.protocol === 'ICMP'} value={probe.protocol === 'ICMP' ? '' : probe.destination_port ?? ''} onChange={(e) => { setProbe((prev) => ({ ...prev, destination_port: e.target.value })); invalidateProbe() }}/>
          </label>
          <button type="submit" disabled={testing || busy}>{testing ? 'Symulowanie…' : 'Symuluj pakiet'}</button>
        </form>
        {probeError && <p role="alert" className="firewall-error">{probeError}</p>}
        {decision && <div role="status" className={`fw-probe-result ${decision.action === 'ALLOW' ? 'fw-allowed' : 'fw-denied'}`}>
          <strong>Decyzja: {decision.action}</strong>
          <p>{decision.explanation}</p>
        </div>}
      </div>
      <div className="fw-submit-panel">
        <p>Gotowe? Sprawdź całą politykę na zestawie prób pozytywnych i negatywnych.</p>
        <button type="button" disabled={busy} onClick={() => { onSubmit(currentPolicy()) }}>{busy ? 'Sprawdzanie…' : 'Sprawdź konfigurację i oceń'}</button>
      </div>
      <section className="fw-audit-panel" aria-label="Audyt polityki">
        <h6>Audyt bezpieczeństwa reguł</h6>
        <p>Dodatkowa analiza symboliczna zakresów IPv4, protokołów i portów. Nie zmienia punktów za ćwiczenie. Nie jest testem bezpieczeństwa rzeczywistej sieci.</p>
        <button type="button" disabled={busy || auditing} onClick={auditPolicy}>{auditing ? 'Analizowanie…' : 'Przeprowadź audyt całej polityki'}</button>
        {auditError && <p role="alert" className="firewall-error">{auditError}</p>}
        {auditOutdated && <p role="status" className="firewall-outdated-result">Zmieniono reguły — poprzedni audyt jest nieaktualny. Przeprowadź audyt ponownie.</p>}
        {audit && <div role="status" className="fw-audit-result">
          <strong>{audit.status === 'ok' ? 'Zgodność w modelu ✓' : audit.status === 'issues' ? 'Wykryto problemy' : 'Analiza niepełna'}</strong>
          <p>{audit.message}</p>
          {audit.comparison && <>
            <p><strong>Różne decyzje:</strong> {audit.comparison.difference_regions} rozłącznych obszarów ruchu, w tym {audit.comparison.unexpected_allow_regions} dopuszczających i {audit.comparison.unexpected_deny_regions} blokujących niezgodnie z wymaganiami.</p>
            {audit.comparison.examples.length > 0 && <div className="fw-audit-examples">
              <strong>Przykłady niezgodnego ruchu (maks. 12)</strong>
              <ul>{audit.comparison.examples.map((item, index) => <li key={index}>
                <code>{item.packet.source} → {item.packet.destination}; {item.packet.protocol}{item.packet.destination_port == null ? '' : `/${item.packet.destination_port}`}</code>
                <div>Oczekiwano <b>{item.expected}</b>, otrzymano <b>{item.actual}</b>. {item.matched_rule ? `Reguła ${item.matched_rule}.` : 'Polityka domyślna.'}</div>
              </li>)}</ul>
            </div>}
          </>}
          {audit.rules.length > 0 && <>
            <strong>Analiza poszczególnych reguł</strong>
            <ul>{audit.rules.map((item) => <li key={item.rule}>
              <b>Reguła {item.rule}</b> — {item.message}
              {item.related_rules.length > 0 && ` Powiązane reguły: ${item.related_rules.join(', ')}.`}
            </li>)}</ul>
          </>}
          <small>{audit.scope}</small>
        </div>}
      </section>
    </div>
  )
}
