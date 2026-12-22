import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiRequest } from '../lib/api'

type Preferences = { displayName: string; currency: string; financialYear: string; alerts: boolean; weeklySummary: boolean; compactNumbers: boolean }
type StoredPreference = { id: number; title: string; details: string }
const defaults: Preferences = { displayName: '', currency: 'INR', financialYear: 'APRIL_MARCH', alerts: true, weeklySummary: false, compactNumbers: false }

export function SettingsPage({ accessToken, demoMode, onToast, light, onToggleTheme }: { accessToken: string; demoMode: boolean; onToast: (message: string) => void; light: boolean; onToggleTheme: () => void }) {
  const client = useQueryClient()
  const key = ['workspace-records', accessToken, 'SETTINGS']
  const query = useQuery({ queryKey: key, queryFn: () => apiRequest<StoredPreference[]>('/api/v1/workspace-records?resource=SETTINGS'), enabled: !demoMode })
  const [preferences, setPreferences] = useState(defaults)
  const record = query.data?.[0]
  useEffect(() => {
    if (!record) return
    try { setPreferences({ ...defaults, ...JSON.parse(record.details) as Partial<Preferences> }) } catch { setPreferences(defaults) }
  }, [record?.id, record?.details])
  const save = useMutation({
    mutationFn: () => apiRequest('/api/v1/workspace-records' + (record ? `/${record.id}` : '') + '?resource=SETTINGS', { method: record ? 'PUT' : 'POST', body: JSON.stringify({ title: 'preferences', amount: null, recordDate: null, details: JSON.stringify(preferences) }) }),
    onSuccess: async () => { await client.invalidateQueries({ queryKey: key }); onToast('Preferences saved to your account.') },
    onError: error => onToast(error instanceof Error ? error.message : 'Could not save preferences.'),
  })
  const update = <K extends keyof Preferences>(name: K, value: Preferences[K]) => setPreferences(current => ({ ...current, [name]: value }))
  if (demoMode) return <div className="module-page"><h1>Settings</h1><p>Sign in to save private preferences.</p></div>
  if (query.isPending) return <div className="module-page"><p role="status">Loading your preferences…</p></div>
  if (query.isError) return <div className="module-page"><p role="alert">Could not load preferences.</p><button className="secondary-button" onClick={() => void query.refetch()}>Try again</button></div>
  return <div className="module-page"><div className="module-heading"><div><p className="eyebrow">YOUR ACCOUNT</p><h1>Settings</h1><p>Personalize how your finance workspace looks and behaves.</p></div></div><div className="workspace-settings-layout"><div className="workspace-settings-main"><section className="panel module-panel"><div className="module-panel-heading"><div><p className="section-kicker">PERSONAL WORKSPACE</p><h2>Workspace preferences</h2></div></div><div className="workspace-settings-form"><label><span><strong>Display name</strong><small>Shown in your workspace sidebar and profile menu.</small></span><input aria-label="Display name" value={preferences.displayName} maxLength={120} placeholder="Your name" onChange={event => update('displayName', event.target.value)} /></label><label><span><strong>Currency</strong><small>Finance records currently use INR. Currency conversion is not enabled.</small></span><select value="INR" disabled aria-label="Base currency"><option value="INR">INR · ₹</option></select></label><label><span><strong>Financial year</strong><small>Your preferred reporting year.</small></span><select value={preferences.financialYear} onChange={event => update('financialYear', event.target.value)}><option value="APRIL_MARCH">April – March</option><option value="JANUARY_DECEMBER">January – December</option></select></label></div></section><section className="panel module-panel"><div className="module-panel-heading"><div><p className="section-kicker">YOUR EXPERIENCE</p><h2>Appearance and reminders</h2></div></div><div className="workspace-settings-toggles"><label className="workspace-setting-row"><span><strong>Light theme</strong><small>Switch between light and dark workspace appearance.</small></span><input type="checkbox" checked={light} onChange={onToggleTheme} /></label>{([['alerts', 'Payment reminders', 'Show upcoming scheduled payments on Overview.'], ['weeklySummary', 'Weekly money summary', 'Save your preference for a future summary feature.'], ['compactNumbers', 'Compact overview numbers', 'Show shorter values such as ₹1.2L on Overview.']] as const).map(([field, title, description]) => <label className="workspace-setting-row" key={field}><span><strong>{title}</strong><small>{description}</small></span><input type="checkbox" checked={preferences[field]} onChange={event => update(field, event.target.checked)} /></label>)}</div></section><div className="workspace-settings-footer"><span>{save.isSuccess ? 'Preferences saved.' : 'Changes are saved to your private account.'}</span><button className="primary-button" disabled={save.isPending} onClick={() => save.mutate()}>{save.isPending ? 'Saving…' : 'Save preferences'}</button></div></div></div></div>
}
