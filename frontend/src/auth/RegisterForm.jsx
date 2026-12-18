import { useState } from 'react'
import { readApiResponse } from '../apiResponse.js'
import AuthSwitch from './AuthSwitch.jsx'
import PasswordField from './PasswordField.jsx'

export default function RegisterForm({ onSuccess, onBack }) {
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleRegister(event) {
    event.preventDefault()
    setError('')

    const formData = new FormData(event.currentTarget)
    const login = formData.get('login').trim()

    if (!login) {
      setError('Podaj login.')
      return
    }

    formData.set('login', login)
    setIsSubmitting(true)

    try {
      const response = await fetch('/api/register', {
        method: 'POST',
        body: formData,
      })

      const result = await readApiResponse(response)
      if (response.ok && (result.success ?? response.status === 201)) {
        onSuccess()
        return
      }

      if (result.message) {
        setError(result.message)
      } else if (response.status === 200) {
        setError('Nie udało się założyć konta. Login może być już zajęty.')
      } else {
        setError('Wystąpił błąd serwera. Spróbuj ponownie.')
      }
    } catch {
      setError('Nie udało się połączyć z serwerem.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <>
        <AuthSwitch
          isRegister
          disabled={isSubmitting}
          onLogin={onBack}
        />

        <form className="login-form" onSubmit={handleRegister}>
          <div className="auth-field">
            <label htmlFor="register-login">Login</label>
            <input id="register-login" name="login" autoComplete="username" required />
          </div>
          <PasswordField id="register-password" autoComplete="new-password" />

          {error && <p className="login-error" role="alert">{error}</p>}

          <button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Tworzenie konta…' : 'Utwórz konto'}
          </button>
        </form>
    </>
  )
}
