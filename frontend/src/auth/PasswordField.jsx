import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'

export default function PasswordField({ id, autoComplete }) {
  const [visible, setVisible] = useState(false)
  const Icon = visible ? EyeOff : Eye

  return (
    <div className="auth-field">
      <label htmlFor={id}>Hasło</label>
      <div className="auth-password">
        <input id={id} name="password" type={visible ? 'text' : 'password'}
          autoComplete={autoComplete} required />
        <button type="button" className="auth-password-toggle" aria-controls={id}
          aria-label={visible ? 'Ukryj hasło' : 'Pokaż hasło'}
          onClick={() => setVisible(value => !value)}>
          <Icon size={20} aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
