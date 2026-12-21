import { useState, type FormEvent } from 'react'
import { ArrowRight, LockKeyhole } from 'lucide-react'
import { authenticate, type AuthResponse } from '../lib/api'

type AuthScreenProps = { onAuthenticated: (session: AuthResponse) => void; onDemo: () => void }

export function AuthScreen({ onAuthenticated, onDemo }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const result = await authenticate(mode, mode === 'register'
        ? { email, password, displayName }
        : { email, password })
      onAuthenticated(result)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to connect to your account.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="auth-title">
        <div className="auth-brand"><span className="brand-mark" aria-hidden="true"><span /></span><span className="brand-name">finance<span>.</span></span></div>
        <p className="section-kicker">YOUR PRIVATE MONEY SPACE</p>
        <h1 id="auth-title">{mode === 'login' ? 'Welcome back.' : 'Start with a clear view.'}</h1>
        <p className="auth-description">Your financial information stays in your account and is only used to build your personal view.</p>
        <form className="auth-form" onSubmit={handleSubmit}>
          {mode === 'register' && <label>Your name<input autoComplete="name" value={displayName} onChange={(event) => setDisplayName(event.target.value)} maxLength={120} required /></label>}
          <label>Email address<input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} maxLength={254} required /></label>
          <label>Password<input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={(event) => setPassword(event.target.value)} minLength={mode === 'register' ? 12 : 1} maxLength={72} required /><small>{mode === 'register' ? 'Use at least 12 characters.' : 'Your password is never stored in the browser.'}</small></label>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button className="primary-button auth-submit" type="submit" disabled={submitting}>
            <LockKeyhole size={15} />{submitting ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}<ArrowRight size={15} />
          </button>
        </form>
        <p className="auth-switch">{mode === 'login' ? 'New to finance?' : 'Already have an account?'} <button type="button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError('') }}>{mode === 'login' ? 'Create an account' : 'Sign in'}</button></p>
        {mode === 'login' && <div className="auth-demo-entry"><span>Just looking around?</span><button className="secondary-button" type="button" onClick={onDemo}>Explore read-only demo <ArrowRight size={14} /></button><small>Uses illustrative sample data. No account or backend required.</small></div>}
        <div className="auth-security"><LockKeyhole size={14} /><span>Password hashing, short-lived access tokens, and secure refresh cookies.</span></div>
      </section>
    </main>
  )
}
