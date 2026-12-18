import { useState } from 'react'
import { readApiResponse } from '../apiResponse.js'
import AuthSwitch from './AuthSwitch.jsx'
import AuthLayout from './AuthLayout.jsx'
import PasswordField from './PasswordField.jsx'
import RegisterForm from './RegisterForm.jsx'
import './Auth.css'

export default function AuthPage() {
  const [showRegister, setShowRegister] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleLogin(event) {
    event.preventDefault()

    const formData = new FormData(event.currentTarget)
    const login = formData.get('login').trim()

    setError('')
    setNotice('')

    if (!login) {
      setError('Podaj login.')
      return
    }

    formData.set('login', login)
    setIsSubmitting(true)

    try {
      const response = await fetch('/api/login', {
        method: 'POST',
        body: formData,
      })

      const loginResult = await readApiResponse(response)
      const legacySuccess = response.redirected && ['/home', '/dashboard'].includes(new URL(response.url).pathname)

      if (response.ok && (loginResult.success ?? legacySuccess)) {
        const accountResponse = await fetch('/api/own_data', {
          cache: 'no-store',
        })

        if (!accountResponse.ok || accountResponse.redirected) {
          setError('Zalogowano, ale nie udało się odczytać danych konta.')
          return
        }

        const accountResult = await readApiResponse(accountResponse)
        const account = accountResult.data
        if (accountResult.success === false || account?.perms == null) {
          setError(accountResult.message || 'Nie udało się odczytać danych konta.')
          return
        }
        window.location.assign(account.perms >= 2 ? '/admin' : '/home')
        return
      }

      setError(loginResult.message || (response.status === 401
        ? 'Niepoprawny login lub hasło.'
        : 'Nie udało się zalogować. Spróbuj ponownie.'))
    } catch {
      setError('Nie udało się dokończyć logowania. Spróbuj ponownie.')
    } finally {
      setIsSubmitting(false)
    }
  }

  function openRegister() {
    setError('')
    setNotice('')
    setShowRegister(true)
  }

  function handleRegisterSuccess() {
    setShowRegister(false)
    setNotice('Konto utworzone. Możesz się zalogować.')
  }

  if (showRegister) {
    return (
      <AuthLayout title="Załóż konto">
        <RegisterForm
          onBack={() => setShowRegister(false)}
          onSuccess={handleRegisterSuccess}
        />
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title="Zaloguj się">
        <AuthSwitch
          isRegister={false}
          disabled={isSubmitting}
          onRegister={openRegister}
        />

        {notice && <p className="login-notice" role="status">{notice}</p>}

        <form className="login-form" onSubmit={handleLogin}>
          <div className="auth-field">
            <label htmlFor="login">Login</label>
            <input id="login" name="login" autoComplete="username" required />
          </div>
          <PasswordField id="password" autoComplete="current-password" />

          {error && <p className="login-error" role="alert">{error}</p>}

          <button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Logowanie…' : 'Zaloguj się'}
          </button>
        </form>
    </AuthLayout>
  )
}
