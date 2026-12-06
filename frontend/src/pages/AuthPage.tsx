import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../auth'
import Frame, { Label } from '../components/Frame'
import Logo from '../layout/Logo'
import ThemeToggle from '../layout/ThemeToggle'

export default function AuthPage({ mode }: { mode: 'login' | 'signup' }) {
  const { user, login, register } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = params.get('next')?.startsWith('/app') ? params.get('next')! : '/app'
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const isSignup = mode === 'signup'

  if (user) return <Navigate replace to={next} />

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (isSignup && password.length < 8) {
      setError('Use at least 8 characters for your password.')
      return
    }
    setBusy(true)
    try {
      if (isSignup) await register(name, email, password)
      else await login(email, password)
      navigate(next, { replace: true })
    } catch (err) {
      setError((err as Error).message)
      setBusy(false)
    }
  }

  return (
    <div className="auth">
      <header className="auth-bar wrap">
        <Logo />
        <ThemeToggle />
      </header>
      <main className="auth-main wrap">
        <Frame className="auth-card">
          <Label>{isSignup ? 'Create account' : 'Welcome back'}</Label>
          <h1>{isSignup ? 'Start practising for free' : 'Log in to keep practising'}</h1>
          <p className="muted">{isSignup ? 'Your sessions, scores and progress are saved to your account.' : 'Pick up where you left off.'}</p>

          <form onSubmit={submit} className="auth-form" noValidate>
            {isSignup && (
              <label>
                <span>Your name</span>
                <input autoComplete="name" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} placeholder="Priya Sharma" />
              </label>
            )}
            <label>
              <span>Email</span>
              <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@college.edu" />
            </label>
            <label>
              <span>Password</span>
              <span className="pw-field">
                <input type={show ? 'text' : 'password'} autoComplete={isSignup ? 'new-password' : 'current-password'} required
                  minLength={isSignup ? 8 : 1} value={password} onChange={(e) => setPassword(e.target.value)}
                  aria-describedby={isSignup ? 'pw-hint' : undefined} />
                <button type="button" className="link-btn" onClick={() => setShow((s) => !s)} aria-pressed={show}>{show ? 'Hide' : 'Show'}</button>
              </span>
              {isSignup && <small id="pw-hint" className="muted">At least 8 characters.</small>}
            </label>
            {error && <p className="error" role="alert">{error}</p>}
            <button className="btn primary full" type="submit" disabled={busy}>
              {busy ? (isSignup ? 'Creating your account…' : 'Logging in…') : isSignup ? 'Create account' : 'Log in'}
            </button>
          </form>

          <p className="auth-switch">
            {isSignup ? 'Already have an account? ' : 'New here? '}
            <Link to={`${isSignup ? '/login' : '/signup'}${params.get('next') ? `?next=${encodeURIComponent(next)}` : ''}`}>
              {isSignup ? 'Log in' : 'Create an account'}
            </Link>
          </p>
        </Frame>
        <aside className="auth-aside" aria-hidden="true">
          <p className="hand auth-quote">“Walk in having already said it once.”</p>
          <ul>
            <li>Questions in the style of the company you're applying to</li>
            <li>Feedback marked on your own words</li>
            <li>Pace, pauses and filler words, measured on your laptop</li>
          </ul>
        </aside>
      </main>
    </div>
  )
}
