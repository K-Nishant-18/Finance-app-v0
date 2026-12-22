import { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { AppShell } from './components/AppShell'
import { AuthScreen } from './components/AuthScreen'
import { endSession, getCurrentUser, restoreSession, setAccessToken, type AuthUser } from './lib/api'

export default function App() {
  const queryClient = useQueryClient()
  const [light, setLight] = useState(() => localStorage.getItem('finance-theme') === 'light')
  const [accessToken, setToken] = useState<string | null>(null)
  const [user, setUser] = useState<AuthUser | null>(null)
  const [demoMode, setDemoMode] = useState(false)
  const [checkingSession, setCheckingSession] = useState(true)

  useEffect(() => {
    document.documentElement.dataset.theme = light ? 'light' : 'dark'
    localStorage.setItem('finance-theme', light ? 'light' : 'dark')
  }, [light])

  useEffect(() => {
    let active = true
    restoreSession().then((token) => {
      if (active) { setToken(token); setUser(getCurrentUser()) }
    }).finally(() => {
      if (active) setCheckingSession(false)
    })
    return () => { active = false }
  }, [])

  if (checkingSession) return <main className="auth-loading" aria-live="polite">Loading your private workspace…</main>
  if ((!accessToken || !user) && !demoMode) return <AuthScreen onAuthenticated={(session) => { setAccessToken(session.accessToken); setToken(session.accessToken); setUser(session.user) }} onDemo={() => setDemoMode(true)} />

  return <AppShell
    light={light}
    accessToken={accessToken ?? ''}
    demoMode={demoMode}
    userDisplayName={demoMode ? 'Sample Viewer' : user?.displayName ?? ''}
    userEmail={demoMode ? 'Read-only preview' : user?.email ?? ''}
    onSignOut={async () => { if (!demoMode) await endSession(); queryClient.clear(); setDemoMode(false); setToken(null); setUser(null) }}
    onToggleTheme={() => setLight((value) => !value)}
  />
}
