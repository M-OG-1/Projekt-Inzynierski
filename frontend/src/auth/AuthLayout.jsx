import { Monitor, Router, Server, Shield } from 'lucide-react'

export default function AuthLayout({ title, children }) {
  return (
    <main className="login-page">
      <div className="login-card">
        <aside className="auth-brand" aria-label="Laboratorium sieciowe">
          <div className="auth-brand-heading">
            <Shield size={42} strokeWidth={1.6} aria-hidden="true" />
            <div>
              <p className="auth-brand-name">Laboratorium sieciowe</p>
              <p className="auth-brand-description">Platforma do nauki bezpieczeństwa sieci</p>
            </div>
          </div>
          <div className="auth-network" aria-hidden="true">
            <Router className="auth-network-router" strokeWidth={1.5} />
            <div className="auth-network-links" />
            <div className="auth-network-devices">
              <Monitor strokeWidth={1.5} />
              <Server strokeWidth={1.5} />
              <Monitor strokeWidth={1.5} />
            </div>
          </div>
        </aside>
        <section className="auth-panel" aria-labelledby="auth-title">
          <h1 id="auth-title">{title}</h1>
          {children}
        </section>
      </div>
    </main>
  )
}
