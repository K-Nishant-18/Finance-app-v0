import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CalendarDays, Pencil, Plus, Trash2, X } from 'lucide-react'
import { apiRequest } from '../lib/api'
import { formatINR } from '../lib/format'

type FinanceRecord = {
  id: number
  resource: string
  title: string
  amount: number | null
  recordDate: string | null
  details: string
}

type RecordDraft = {
  title: string
  amount: string
  recordDate: string
  details: string
}

const recordPages: Record<string, { resource: string; title: string; description: string; fields: string }> = {
  Goals: { resource: 'GOAL', title: 'Financial goals', description: 'Track your targets and contributions in your private account.', fields: 'Target, current savings, or monthly contribution' },
  Assets: { resource: 'ASSET', title: 'Assets', description: 'Keep an up-to-date inventory of the assets you own.', fields: 'Asset type, valuation notes, or institution' },
  'Loans & Liabilities': { resource: 'LIABILITY', title: 'Loans & liabilities', description: 'Track outstanding balances and repayment details.', fields: 'Lender, rate, EMI, or repayment notes' },
  Investments: { resource: 'INVESTMENT', title: 'Investments', description: 'Record holdings and review your invested amount.', fields: 'Investment type, units, or return notes' },
  Portfolio: { resource: 'INVESTMENT', title: 'Portfolio holdings', description: 'Track holding-level values in your private account.', fields: 'Investment type, units, or return notes' },
  Subscriptions: { resource: 'SUBSCRIPTION', title: 'Subscriptions', description: 'Track recurring services and their renewal amounts.', fields: 'Billing cadence, next renewal, or reminder notes' },
  Taxes: { resource: 'TAX', title: 'Tax planning records', description: 'Keep tax assumptions and filing notes together. Estimates are not tax advice.', fields: 'Financial year, regime, deduction, or filing notes' },
  'Financial Documents': { resource: 'DOCUMENT', title: 'Financial document records', description: 'Keep document metadata and filing notes associated with your account.', fields: 'Document type, file reference, or review status' },
  Insights: { resource: 'INSIGHT', title: 'Finance notes & insights', description: 'Save observations and next steps for your financial plan.', fields: 'Context or next action' },
}

const emptyDraft = (): RecordDraft => ({ title: '', amount: '', recordDate: new Date().toISOString().slice(0, 10), details: '' })

export function FinanceRecordsPage({ page, onToast, demoMode }: { page: string; onToast: (message: string) => void; demoMode: boolean }) {
  const config = recordPages[page] ?? recordPages.Insights
  const queryClient = useQueryClient()
  const [draft, setDraft] = useState<RecordDraft>(emptyDraft)
  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [formError, setFormError] = useState('')
  const queryKey = ['workspace-records', config.resource]
  const recordsQuery = useQuery({
    queryKey,
    queryFn: () => apiRequest<FinanceRecord[]>(`/api/v1/workspace-records?resource=${config.resource}`),
    enabled: !demoMode,
  })
  const saveRecord = useMutation({
    mutationFn: (input: { id: number | null; record: RecordDraft }) => apiRequest<FinanceRecord>(`/api/v1/workspace-records${input.id === null ? '' : `/${input.id}`}?resource=${config.resource}`, {
      method: input.id === null ? 'POST' : 'PUT',
      body: JSON.stringify({
        title: input.record.title.trim(),
        amount: input.record.amount.trim() ? Number(input.record.amount) : null,
        recordDate: input.record.recordDate || null,
        details: input.record.details.trim(),
      }),
    }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey })
      setDraft(emptyDraft())
      setFormOpen(false)
      setEditingId(null)
      setFormError('')
      onToast('Saved to your private account.')
    },
    onError: (error) => setFormError(error instanceof Error ? error.message : 'Unable to save this record.'),
  })
  const deleteRecord = useMutation({
    mutationFn: (id: number) => apiRequest<void>(`/api/v1/workspace-records/${id}?resource=${config.resource}`, { method: 'DELETE' }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey })
      onToast('Record deleted.')
    },
    onError: (error) => onToast(error instanceof Error ? error.message : 'Unable to delete this record.'),
  })
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (demoMode) return
    if (!draft.title.trim()) {
      setFormError('Add a name before saving.')
      return
    }
    if (draft.amount.trim() && (!Number.isFinite(Number(draft.amount)) || Number(draft.amount) < 0)) {
      setFormError('Enter a valid non-negative amount.')
      return
    }
    saveRecord.mutate({ id: editingId, record: draft })
  }

  const editRecord = (record: FinanceRecord) => {
    setEditingId(record.id)
    setDraft({ title: record.title, amount: record.amount == null ? '' : String(record.amount), recordDate: record.recordDate ?? '', details: record.details })
    setFormError('')
    setFormOpen(true)
  }

  return <div className="module-page">
    <div className="module-heading"><div><p className="eyebrow">PRIVATE FINANCE WORKSPACE</p><h1>{config.title}</h1><p>{config.description}</p></div><button className="primary-button" onClick={() => { if (demoMode) { onToast('Sample data is read-only.'); return } setFormOpen((open) => !open); setEditingId(null); setDraft(emptyDraft()); setFormError('') }} disabled={demoMode}><Plus size={15} /> Add record</button></div>
    <section className="panel module-panel workspace-panel">
      <div className="module-panel-heading"><div><p className="section-kicker">SAVED RECORDS</p><h2>{recordsQuery.isPending && !demoMode ? 'Loading records…' : `${(recordsQuery.data ?? []).length} records`}</h2></div></div>
      {demoMode ? <div className="workspace-plan-card"><strong>Read-only demo</strong><p>Sign in to save finance records to your private account.</p></div> : recordsQuery.isError ? <div className="workspace-plan-card"><strong>Could not load records</strong><p>{recordsQuery.error instanceof Error ? recordsQuery.error.message : 'The finance API is unavailable.'}</p><button className="secondary-button" onClick={() => void recordsQuery.refetch()}>Try again</button></div> : (recordsQuery.data?.length ?? 0) === 0 ? <div className="workspace-plan-card"><strong>No records yet</strong><p>Add your first {config.title.toLowerCase()} record. The data is scoped to your signed-in account.</p></div> : <div className="workspace-ledger">{recordsQuery.data?.map((record) => <article className="workspace-ledger-row" key={record.id}><span className="workspace-ledger-icon">{record.title.charAt(0).toUpperCase()}</span><div><strong>{record.title}</strong><small>{[record.recordDate && new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(new Date(`${record.recordDate}T00:00:00`)), record.details].filter(Boolean).join(' · ') || 'No additional details'}</small></div><b>{record.amount == null ? '—' : formatINR(record.amount)}</b><button className="icon-button" aria-label={`Edit ${record.title}`} onClick={() => editRecord(record)}><Pencil size={15} /></button><button className="icon-button" aria-label={`Delete ${record.title}`} disabled={deleteRecord.isPending} onClick={() => { if (window.confirm(`Delete “${record.title}”?`)) deleteRecord.mutate(record.id) }}><Trash2 size={15} /></button></article>)}</div>}
    </section>
    {formOpen && <div className="finance-dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setFormOpen(false) }}><section className="finance-dialog" role="dialog" aria-modal="true" aria-labelledby="record-form-title"><header className="finance-dialog-header"><div><p className="section-kicker">PRIVATE RECORD</p><h2 id="record-form-title">{editingId === null ? 'Add' : 'Edit'} {config.title.toLowerCase()}</h2></div><button type="button" className="icon-button" aria-label="Close form" onClick={() => setFormOpen(false)}><X size={16} /></button></header><form className="transaction-form" onSubmit={submit}><label>Name<input autoFocus maxLength={160} value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} placeholder={config.title} /></label><label>Amount (INR, optional)<input inputMode="decimal" type="number" min="0" step="0.01" value={draft.amount} onChange={(event) => setDraft({ ...draft, amount: event.target.value })} placeholder="0.00" /></label><label><span className="form-label-icon"><CalendarDays size={13} /> Date (optional)</span><input type="date" value={draft.recordDate} onChange={(event) => setDraft({ ...draft, recordDate: event.target.value })} /></label><label>Details<textarea maxLength={2000} rows={3} value={draft.details} onChange={(event) => setDraft({ ...draft, details: event.target.value })} placeholder={config.fields} /></label>{formError && <p className="transaction-form-error" role="alert">{formError}</p>}<div className="module-heading-actions"><button type="button" className="secondary-button" onClick={() => setFormOpen(false)}>Cancel</button><button className="primary-button" disabled={saveRecord.isPending}>{saveRecord.isPending ? 'Saving…' : editingId === null ? 'Save record' : 'Update record'}</button></div></form></section></div>}
  </div>
}
