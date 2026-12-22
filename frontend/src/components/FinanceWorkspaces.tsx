import { useState, type FormEvent, type ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { formatINR } from '../lib/format'
import { apiRequest } from '../lib/api'

type FinanceWorkspacesProps = { page: string; onToast: (message: string) => void; accessToken?: string; demoMode?: boolean }

function Panel({ title, kicker, children }: { title: string; kicker?: string; children: ReactNode }) {
  return <section className="panel module-panel workspace-panel"><div className="module-panel-heading"><div>{kicker && <p className="section-kicker">{kicker}</p>}<h2>{title}</h2></div></div>{children}</section>
}

type PlanningItem = { id:number; kind:string; name:string; amount:number; currentAmount:number; targetDate:string|null; cadence:string|null; nextRenewal:string|null; active:boolean; details:string }

function NetWorthWorkspace({ accessToken, demoMode = false }: Pick<FinanceWorkspacesProps, 'accessToken' | 'demoMode' | 'onToast'>) {
  const summary = useQuery({ queryKey: ['net-worth', accessToken], queryFn: () => apiRequest<{assets:number;liabilities:number;netWorth:number}>('/api/v1/planning/net-worth/summary'), enabled: !demoMode })
  const assets = useQuery({ queryKey: ['planning', accessToken, 'ASSET'], queryFn: () => apiRequest<PlanningItem[]>('/api/v1/planning/ASSET'), enabled: !demoMode })
  const liabilities = useQuery({ queryKey: ['planning', accessToken, 'LIABILITY'], queryFn: () => apiRequest<PlanningItem[]>('/api/v1/planning/LIABILITY'), enabled: !demoMode })
  const investments = useQuery({ queryKey: ['planning', accessToken, 'INVESTMENT'], queryFn: () => apiRequest<PlanningItem[]>('/api/v1/planning/INVESTMENT'), enabled: !demoMode })
  const assetTotal = summary.data?.assets ?? 0
  const liabilityTotal = summary.data?.liabilities ?? 0
  return <div className="module-page workspace-page"><div className="module-heading"><div><p className="eyebrow">YOUR BALANCE SHEET</p><h1>Net worth</h1><p>Saved assets and investment market values minus outstanding liability balances. Linked bank balances are not imported automatically.</p></div></div>
    {demoMode ? <section className="panel module-panel"><h2>Sign in to view your balance sheet</h2><p className="module-muted">Net worth uses private asset and outstanding liability records.</p></section> : summary.isError || assets.isError || liabilities.isError || investments.isError ? <section className="panel module-panel" role="alert"><h2>Could not load net worth</h2><p>{summary.error instanceof Error ? summary.error.message : assets.error instanceof Error ? assets.error.message : liabilities.error instanceof Error ? liabilities.error.message : investments.error instanceof Error ? investments.error.message : 'The finance API is unavailable.'}</p><button className="secondary-button" onClick={() => { void summary.refetch(); void assets.refetch(); void liabilities.refetch() }}>Try again</button></section> : <>
      <div className="module-stats"><article className="module-stat module-stat-primary"><span>Net worth</span><strong>{formatINR(summary.data?.netWorth ?? 0)}</strong><small>Assets less outstanding liabilities</small></article><article className="module-stat"><span>Assets</span><strong>{formatINR(assetTotal)}</strong><small>{(assets.data?.length ?? 0) + (investments.data?.length ?? 0)} asset and investment records</small></article><article className="module-stat"><span>Outstanding liabilities</span><strong>{formatINR(liabilityTotal)}</strong><small>{liabilities.data?.length ?? 0} saved records</small></article><article className="module-stat"><span>Debt to assets</span><strong>{assetTotal > 0 ? `${(liabilityTotal / assetTotal * 100).toFixed(1)}%` : '—'}</strong><small>Based on saved balances</small></article></div>
      {(summary.isPending || assets.isPending || liabilities.isPending || investments.isPending) ? <p className="transaction-state" role="status">Loading your balance sheet…</p> : <div className="workspace-grid workspace-grid-wide"><Panel title="Assets" kicker="CURRENT VALUES">{(assets.data ?? []).length === 0 ? <p className="module-muted">No saved assets yet. Add them from the Assets page.</p> : <div className="workspace-ledger">{assets.data?.map(item => <div className="workspace-ledger-row" key={item.id}><span className="workspace-ledger-icon">{item.name.charAt(0).toUpperCase()}</span><div><strong>{item.name}</strong><small>{item.targetDate ? `Valued ${item.targetDate}` : 'No valuation date'}{item.details ? ` · ${item.details}` : ''}</small></div><b>{formatINR(item.amount)}</b></div>)}</div>}</Panel><Panel title="Liabilities" kicker="OUTSTANDING BALANCES">{(liabilities.data ?? []).length === 0 ? <p className="module-muted">No saved liabilities yet. Add them from Loans & Liabilities.</p> : <div className="workspace-ledger">{liabilities.data?.map(item => <div className="workspace-ledger-row" key={item.id}><span className="workspace-ledger-icon">{item.name.charAt(0).toUpperCase()}</span><div><strong>{item.name}</strong><small>{formatINR(item.amount)} scheduled payment{item.nextRenewal ? ` · due ${item.nextRenewal}` : ''}</small></div><b>{formatINR(item.currentAmount)}</b></div>)}</div>}</Panel><Panel title="Investment holdings" kicker="MARKET VALUES">{(investments.data ?? []).length === 0 ? <p className="module-muted">No saved holdings yet. Add them from Investments.</p> : <div className="workspace-ledger">{investments.data?.map(item => <div className="workspace-ledger-row" key={item.id}><span className="workspace-ledger-icon">{item.name.charAt(0).toUpperCase()}</span><div><strong>{item.name}</strong><small>Cost {formatINR(item.currentAmount)}{item.targetDate ? ` · valued ${item.targetDate}` : ""}{item.details ? ` · ${item.details}` : ""}</small></div><b>{formatINR(item.amount)}</b></div>)}</div>}</Panel></div>}
    </>}
  </div>
}

const demoBudgetCategories = [
  { name: 'Housing & utilities', amount: 26400, limit: 32000 },
  { name: 'Food & dining', amount: 18420, limit: 22000 },
  { name: 'Transport', amount: 9250, limit: 12000 },
  { name: 'Shopping', amount: 11480, limit: 10000 },
  { name: 'Health & wellness', amount: 6800, limit: 9000 },
]
type BudgetLine = { id: number; categoryName: string; month: string; plannedAmount: number; actualAmount: number; remainingAmount: number }
type BudgetSummary = { month: string; plannedTotal: number; actualTotal: number; remainingTotal: number; items: BudgetLine[] }
type FinanceCategory = { id: number; name: string; type: 'INCOME' | 'EXPENSE'; archived: boolean }

function BudgetWorkspace({ onToast, accessToken, demoMode = false }: Pick<FinanceWorkspacesProps, 'onToast' | 'accessToken' | 'demoMode'>) {
  const queryClient = useQueryClient()
  const [month, setMonth] = useState(() => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  })
  const [dialogOpen, setDialogOpen] = useState(false)
  const [categoryName, setCategoryName] = useState('')
  const [plannedAmount, setPlannedAmount] = useState('')
  const [formError, setFormError] = useState('')
  const budgetQuery = useQuery({
    queryKey: ['budgets', demoMode ? 'demo' : accessToken, month],
    queryFn: () => apiRequest<BudgetSummary>(`/api/v1/budgets?month=${encodeURIComponent(month)}`),
    enabled: !demoMode,
    initialData: demoMode ? {
      month, plannedTotal: demoBudgetCategories.reduce((sum, item) => sum + item.limit, 0),
      actualTotal: demoBudgetCategories.reduce((sum, item) => sum + item.amount, 0),
      remainingTotal: demoBudgetCategories.reduce((sum, item) => sum + item.limit - item.amount, 0),
      items: demoBudgetCategories.map((item, index) => ({ id: -index - 1, categoryName: item.name, month, plannedAmount: item.limit, actualAmount: item.amount, remainingAmount: item.limit - item.amount })),
    } : undefined,
  })
  const categoryQuery = useQuery({
    queryKey: ['categories', demoMode ? 'demo' : accessToken],
    queryFn: () => apiRequest<FinanceCategory[]>('/api/v1/categories'),
    enabled: !demoMode,
  })
  const saveBudget = useMutation({
    mutationFn: () => apiRequest<BudgetLine>('/api/v1/budgets', {
      method: 'PUT',
      body: JSON.stringify({ categoryName, month, plannedAmount: Number(plannedAmount) }),
    }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['budgets'] })
      setDialogOpen(false)
      setCategoryName('')
      setPlannedAmount('')
      setFormError('')
      onToast('Monthly budget saved.')
    },
    onError: (error) => setFormError(error instanceof Error ? error.message : 'Unable to save this budget.'),
  })
  const deleteBudget = useMutation({
    mutationFn: (id: number) => apiRequest<void>(`/api/v1/budgets/${id}`, { method: 'DELETE' }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['budgets'] })
      onToast('Budget removed.')
    },
    onError: (error) => onToast(error instanceof Error ? error.message : 'Unable to remove this budget.'),
  })
  const summary = budgetQuery.data
  const items = summary?.items ?? []
  const activeCategories = (categoryQuery.data ?? []).filter((item) => item.type === 'EXPENSE' && !item.archived)
  const openBudgetForm = (item?: BudgetLine) => {
    setCategoryName(item?.categoryName ?? '')
    setPlannedAmount(item ? String(item.plannedAmount) : '')
    setFormError('')
    setDialogOpen(true)
  }
  const submitBudget = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError('')
    if (demoMode) return
    const amount = Number(plannedAmount)
    if (!categoryName || !Number.isFinite(amount) || amount <= 0) {
      setFormError('Choose a category and enter an amount greater than zero.')
      return
    }
    saveBudget.mutate()
  }

  return <div className="module-page workspace-page">
    <div className="module-heading"><div><p className="eyebrow">PLAN YOUR SPENDING</p><h1>Budget center</h1><p>Set monthly limits and compare them with your saved expense transactions.</p></div><div className="module-heading-actions"><label className="secondary-button">Month<input aria-label="Budget month" type="month" value={month} onChange={(event) => setMonth(event.target.value)} /></label><button className="primary-button" onClick={() => openBudgetForm()} disabled={demoMode}><Plus size={15} />Create a budget</button></div></div>
    <div className="module-stats">{[
      ['Monthly plan', formatINR(summary?.plannedTotal ?? 0), `${items.length} budget categories`],
      ['Spent so far', formatINR(summary?.actualTotal ?? 0), 'In budgeted expense categories'],
      ['Available', formatINR(summary?.remainingTotal ?? 0), 'Plan minus actual spending'],
      ['Data source', demoMode ? 'Sample data' : 'Private API', demoMode ? 'Read-only preview' : 'Account-scoped records'],
    ].map(([label, value, note], index) => <article className={`module-stat ${index === 0 ? 'module-stat-primary' : ''}`} key={label}><span>{label}</span><strong>{value}</strong><small>{note}</small></article>)}</div>
    {demoMode && <div className="workspace-sample-note"><span className="workspace-sample-dot" /> SAMPLE DATA · READ ONLY</div>}
    {budgetQuery.isPending && <p className="transaction-state" role="status">Loading your monthly budgets…</p>}
    {budgetQuery.isError && <div className="transaction-state transaction-state-error" role="alert"><span>{budgetQuery.error instanceof Error ? budgetQuery.error.message : 'Could not load your budgets.'}</span><button className="secondary-button" onClick={() => void budgetQuery.refetch()}>Try again</button></div>}
    {!budgetQuery.isPending && !budgetQuery.isError && <Panel title="Category limits" kicker={`${items.length} BUDGET CATEGORIES`}>
      {items.length === 0 ? <div className="transaction-state"><p>No budgets for this month yet. Add a category limit to start tracking your plan.</p><button className="secondary-button" onClick={() => openBudgetForm()} disabled={demoMode}><Plus size={14} />Add a limit</button></div> : <div className="workspace-budget-table">{items.map((item) => {
        const percent = Math.round(item.actualAmount / item.plannedAmount * 100)
        const tone = percent > 100 ? 'red' : percent >= 70 ? 'orange' : 'green'
        return <div className="workspace-budget-row" key={item.id}><span className={`category-dot dot-${tone}`} /><div><strong>{item.categoryName}</strong><div className="category-track"><i className={`category-fill fill-${tone}`} style={{ width: `${Math.min(percent, 100)}%` }} /></div></div><span>{formatINR(item.actualAmount)} <small>/ {formatINR(item.plannedAmount)}</small></span><b className={percent > 100 ? 'workspace-over' : ''}>{percent}%</b><div className="module-heading-actions"><button className="text-action" onClick={() => openBudgetForm(item)} disabled={demoMode}>Adjust</button><button className="text-action" onClick={() => { if (window.confirm(`Remove the ${item.categoryName} budget for ${month}?`)) deleteBudget.mutate(item.id) }} disabled={demoMode || deleteBudget.isPending}>Remove</button></div></div>
      })}</div>}
    </Panel>}
    {dialogOpen && <div className="finance-dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setDialogOpen(false) }}><section className="finance-dialog" role="dialog" aria-modal="true" aria-labelledby="budget-dialog-title"><header className="finance-dialog-header"><div><p className="section-kicker">MONTHLY PLAN · {month}</p><h2 id="budget-dialog-title">Set category limit</h2></div><button type="button" className="secondary-button" onClick={() => setDialogOpen(false)}>Close</button></header><form className="transaction-form" onSubmit={submitBudget}><label>Expense category<select value={categoryName} onChange={(event) => setCategoryName(event.target.value)} required><option value="">Choose a category</option>{activeCategories.map((item) => <option key={item.id} value={item.name}>{item.name}</option>)}</select></label><label>Planned amount (INR)<input type="number" min="0.01" step="0.01" value={plannedAmount} onChange={(event) => setPlannedAmount(event.target.value)} required /></label>{activeCategories.length === 0 && !demoMode && <p className="transaction-preview-note">Create an expense category before setting a budget.</p>}{formError && <p className="transaction-form-error" role="alert">{formError}</p>}<div className="transaction-form-actions"><button type="button" className="secondary-button" onClick={() => setDialogOpen(false)}>Cancel</button><button type="submit" className="primary-button" disabled={saveBudget.isPending || demoMode}>{saveBudget.isPending ? 'Saving…' : 'Save budget'}</button></div></form></section></div>}
  </div>
}

export function FinanceWorkspace({ page, onToast, accessToken, demoMode }: FinanceWorkspacesProps) {
  if (page === 'Budgets') return <BudgetWorkspace onToast={onToast} accessToken={accessToken} demoMode={demoMode} />
  if (['Goals', 'Assets', 'Loans & Liabilities', 'Subscriptions'].includes(page)) return <PlanningWorkspace key={page} page={page} accessToken={accessToken} demoMode={demoMode} onToast={onToast} />
  return <NetWorthWorkspace accessToken={accessToken} demoMode={demoMode} onToast={onToast} />
}

function PlanningWorkspace({ page, accessToken, demoMode, onToast }: FinanceWorkspacesProps) {
  const kind = page === 'Goals' ? 'GOAL' : page === 'Assets' ? 'ASSET' : page === 'Loans & Liabilities' ? 'LIABILITY' : page === 'Investments' || page === 'Portfolio' ? 'INVESTMENT' : 'SUBSCRIPTION'
  const key = ['planning', accessToken, kind]
  const client = useQueryClient()
  const query = useQuery({ queryKey: key, queryFn: () => apiRequest<PlanningItem[]>(`/api/v1/planning/${kind}`), enabled: !demoMode })
  const [open, setOpen] = useState(false), [editId, setEditId] = useState<number|null>(null), [name, setName] = useState(''), [amount, setAmount] = useState(''), [current, setCurrent] = useState(''), [date, setDate] = useState(''), [cadence, setCadence] = useState('MONTHLY'), [details, setDetails] = useState('')
  const [matchesFor,setMatchesFor]=useState<number|null>(null)
  const [historyFor,setHistoryFor]=useState<number|null>(null)
  const [contributionGoalId,setContributionGoalId]=useState<number|null>(null)
  const [contributionAmount,setContributionAmount]=useState('')
  const [contributionDate,setContributionDate]=useState(new Date().toISOString().slice(0,10))
  const [contributionDetails,setContributionDetails]=useState('')
  const [paymentLiabilityId,setPaymentLiabilityId]=useState<number|null>(null)
  const [paidAmount,setPaidAmount]=useState('')
  const [principalAmount,setPrincipalAmount]=useState('')
  const [paymentDate,setPaymentDate]=useState(new Date().toISOString().slice(0,10))
  const [paymentDetails,setPaymentDetails]=useState('')
  const [renewalSubscriptionId,setRenewalSubscriptionId]=useState<number|null>(null)
  const [renewalAmount,setRenewalAmount]=useState('')
  const [renewalDate,setRenewalDate]=useState(new Date().toISOString().slice(0,10))
  const [renewalDetails,setRenewalDetails]=useState('')
  const matchesQuery=useQuery({queryKey:['subscription-matches',accessToken,matchesFor],queryFn:()=>apiRequest<{id:number;description:string;amount:number;transactionDate:string}[]>(`/api/v1/planning/SUBSCRIPTION/${matchesFor}/matches`),enabled:kind==='SUBSCRIPTION'&&matchesFor!==null})
  const historyQuery=useQuery({queryKey:['planning-history',accessToken,kind,historyFor],queryFn:()=>apiRequest<{id:number;amount:number;date:string;details?:string}[]>(kind==='GOAL'?`/api/v1/planning/GOAL/${historyFor}/contributions`:`/api/v1/planning/${kind}/${historyFor}/history`),enabled:!demoMode&&historyFor!==null})
  const save = useMutation({ mutationFn: () => apiRequest(`/api/v1/planning/${kind}${editId === null ? '' : `/${editId}`}`, { method: editId === null ? 'POST' : 'PUT', body: JSON.stringify({ name, amount: Number(amount), currentAmount: Number(current || 0), targetDate: date || null, cadence: kind === 'SUBSCRIPTION' || kind === 'LIABILITY' ? cadence : null, nextRenewal: kind === 'SUBSCRIPTION' || kind === 'LIABILITY' ? date || null : null, active: true, details }) }), onSuccess: async () => { await client.invalidateQueries({ queryKey: key }); await client.invalidateQueries({ queryKey: ['net-worth'] }); await client.invalidateQueries({ queryKey: ['planning-history', accessToken, kind] }); setOpen(false); setEditId(null); setName(''); setAmount(''); setCurrent(''); setDate(''); setDetails(''); onToast('Saved to your account.') }, onError: e => onToast(e instanceof Error ? e.message : 'Could not save record.') })
  const remove = useMutation({ mutationFn: (id: number) => apiRequest<void>(`/api/v1/planning/${kind}/${id}`, { method: 'DELETE' }), onSuccess: async () => { await client.invalidateQueries({ queryKey: key }); await client.invalidateQueries({ queryKey: ['net-worth'] }) } })
  const contribute = useMutation({ mutationFn: ({id,amount,date,details}:{id:number;amount:number;date:string;details:string})=>apiRequest(`/api/v1/planning/GOAL/${id}/contributions`,{method:'POST',body:JSON.stringify({amount,date,details})}),onSuccess:async()=>{await client.invalidateQueries({queryKey:key});await client.invalidateQueries({queryKey:['planning',accessToken,'GOAL']});await client.invalidateQueries({queryKey:['planning-history',accessToken,'GOAL']});setContributionGoalId(null);setContributionAmount('');setContributionDetails('');onToast('Contribution saved.')},onError:e=>onToast(e instanceof Error?e.message:'Unable to save contribution.')})
  const recordPayment=useMutation({mutationFn:({id,paid,principal,date,details}:{id:number;paid:number;principal:number;date:string;details:string})=>apiRequest(`/api/v1/planning/LIABILITY/${id}/payments`,{method:'POST',body:JSON.stringify({paidAmount:paid,principalAmount:principal,paymentDate:date,details})}),onSuccess:async()=>{await client.invalidateQueries({queryKey:key});await client.invalidateQueries({queryKey:['planning',accessToken,'LIABILITY']});await client.invalidateQueries({queryKey:['planning-history',accessToken,'LIABILITY']});await client.invalidateQueries({queryKey:['net-worth']});await client.invalidateQueries({queryKey:['transactions']});await client.invalidateQueries({queryKey:['dashboard']});setPaymentLiabilityId(null);setPaidAmount('');setPrincipalAmount('');setPaymentDetails('');onToast('Payment saved and outstanding balance updated.')},onError:e=>onToast(e instanceof Error?e.message:'Could not record payment.')})
  const recordRenewal=useMutation({mutationFn:({id,amount,date,details}:{id:number;amount:number;date:string;details:string})=>apiRequest(`/api/v1/planning/SUBSCRIPTION/${id}/renewals`,{method:'POST',body:JSON.stringify({paidAmount:amount,paymentDate:date,details})}),onSuccess:async()=>{await client.invalidateQueries({queryKey:key});await client.invalidateQueries({queryKey:['planning',accessToken,'SUBSCRIPTION']});await client.invalidateQueries({queryKey:['subscription-matches',accessToken]});await client.invalidateQueries({queryKey:['transactions']});await client.invalidateQueries({queryKey:['dashboard']});setRenewalSubscriptionId(null);setRenewalAmount('');setRenewalDetails('');onToast('Renewal saved as a subscription expense.')},onError:e=>onToast(e instanceof Error?e.message:'Could not record renewal.')})
  const confirmMatch=useMutation({mutationFn:({subscriptionId,transactionId}:{subscriptionId:number;transactionId:number})=>apiRequest(`/api/v1/planning/SUBSCRIPTION/${subscriptionId}/matches/${transactionId}/confirm`,{method:'POST'}),onSuccess:async()=>{await client.invalidateQueries({queryKey:['planning',accessToken,'SUBSCRIPTION']});await client.invalidateQueries({queryKey:['subscription-matches',accessToken]});await client.invalidateQueries({queryKey:['dashboard']});onToast('Existing transaction matched to the renewal.')},onError:e=>onToast(e instanceof Error?e.message:'Could not confirm this match.')})
  return <div className="module-page"><div className="module-heading"><div><p className="eyebrow">PRIVATE FINANCE PLAN</p><h1>{page}</h1><p>{page === 'Goals' ? 'Track target amounts and saved progress.' : page === 'Subscriptions' ? 'Track recurring services and renewal dates.' : 'Track balances used in your net worth.'}</p></div><button className="primary-button" disabled={demoMode} onClick={() => setOpen(true)}><Plus size={15}/>Add {page === 'Loans & Liabilities' ? 'liability' : page.slice(0,-1).toLowerCase()}</button></div>
    {!demoMode && ['GOAL','ASSET','LIABILITY','INVESTMENT'].includes(kind) && (query.data?.length ?? 0) > 0 && <section className="panel module-panel"><div className="module-panel-heading"><div><p className="section-kicker">SAVED RECORDS</p><h2>{kind==='GOAL'?'Contribution history':'Balance history'}</h2></div><label className="secondary-button">{kind==='GOAL'?'Goal':'Record'}<select value={historyFor ?? ''} onChange={event=>setHistoryFor(event.target.value?Number(event.target.value):null)}><option value="">Choose a record</option>{query.data?.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label></div>{historyFor===null?<p className="module-muted">Choose a record to view its history.</p>:historyQuery.isPending?<p role="status" className="module-muted">Loading history…</p>:historyQuery.isError?<div role="alert" className="transaction-state-error">Could not load history.<button className="secondary-button" onClick={()=>void historyQuery.refetch()}>Try again</button></div>:(historyQuery.data??[]).length===0?<p className="module-muted">No history recorded yet. New contributions or balance edits will appear here.</p>:<div className="workspace-ledger">{historyQuery.data?.map(entry=><div className="workspace-ledger-row" key={entry.id}><span className="workspace-ledger-icon">{kind==='GOAL'?'+':'↻'}</span><div><strong>{kind==='GOAL'?'Contribution':'Balance snapshot'}</strong><small>{entry.date}{entry.details?` · ${entry.details}`:''}</small></div><b>{formatINR(entry.amount)}</b></div>)}</div>}</section>}
    {kind === 'GOAL' && !demoMode && (query.data?.length ?? 0) > 0 && <section className="panel module-panel"><h2>Add a contribution</h2><div className="module-heading-actions">{query.data?.map(goal=><button className="secondary-button" key={goal.id} onClick={()=>{setContributionGoalId(goal.id);setContributionAmount('');setContributionDate(new Date().toISOString().slice(0,10));setContributionDetails('')}}>{goal.name}</button>)}</div></section>}
    {kind === 'LIABILITY' && !demoMode && (query.data?.length ?? 0) > 0 && <section className="panel module-panel">
      <h2>Payment schedule</h2>
      <div className="workspace-ledger">{query.data?.map(item => <div className="workspace-ledger-row" key={item.id}>
        <div><strong>{item.name}</strong><small>Outstanding {formatINR(item.currentAmount)} · payment {formatINR(item.amount)} · next due {item.nextRenewal ?? 'not set'}</small></div>
        <button className="secondary-button" disabled={recordPayment.isPending} onClick={() => { setPaymentLiabilityId(item.id); setPaidAmount(String(item.amount)); setPrincipalAmount(String(Math.min(item.amount, item.currentAmount))); setPaymentDate(new Date().toISOString().slice(0, 10)); setPaymentDetails('') }}>Record payment</button>
      </div>)}</div>
    </section>}
    {kind === 'SUBSCRIPTION' && !demoMode && (query.data?.length ?? 0) > 0 && <section className="panel module-panel">
      <h2>Renewal tracking & matched activity</h2>
      <div className="workspace-ledger">{query.data?.map(item => <div className="workspace-ledger-row" key={item.id}>
        <div><strong>{item.name}</strong><small>Next renewal: {item.nextRenewal ?? 'not set'} · {item.cadence}</small>{matchesFor === item.id && (matchesQuery.isPending ? <small>Finding matching transactions…</small> : matchesQuery.isError ? <small>Could not match transactions.</small> : matchesQuery.data?.length ? <div className="workspace-ledger">{matchesQuery.data.map(t => <div className="workspace-ledger-row" key={t.id}><div><strong>{t.description}</strong><small>{t.transactionDate} · {formatINR(t.amount)}</small></div><button className="secondary-button" disabled={confirmMatch.isPending} onClick={() => confirmMatch.mutate({subscriptionId:item.id,transactionId:t.id})}>Use as renewal</button></div>)}</div> : <small>No matching subscription transactions flagged yet.</small>)}</div>
        <button className="secondary-button" onClick={() => setMatchesFor(matchesFor === item.id ? null : item.id)}>Matches</button>
        <button className="secondary-button" disabled={!item.nextRenewal || recordRenewal.isPending} onClick={() => { setRenewalSubscriptionId(item.id); setRenewalAmount(String(item.amount)); setRenewalDate(item.nextRenewal ?? new Date().toISOString().slice(0, 10)); setRenewalDetails('') }}>Record renewal</button>
      </div>)}</div>
    </section>}
    {query.isPending && !demoMode && <p className="transaction-state">Loading saved records…</p>}{query.isError && <p role="alert" className="transaction-state-error">{query.error instanceof Error ? query.error.message : 'Could not load records.'}<button className="secondary-button" onClick={()=>void query.refetch()}>Retry</button></p>}
    {!demoMode && kind === 'INVESTMENT' && (query.data?.length ?? 0) > 0 && <div className="module-stats"><article className="module-stat module-stat-primary"><span>Market value</span><strong>{formatINR(query.data!.reduce((sum,item)=>sum+item.amount,0))}</strong><small>Saved holding values</small></article><article className="module-stat"><span>Invested cost</span><strong>{formatINR(query.data!.reduce((sum,item)=>sum+item.currentAmount,0))}</strong><small>Entered per holding</small></article><article className="module-stat"><span>Unrealized change</span><strong>{formatINR(query.data!.reduce((sum,item)=>sum+item.amount-item.currentAmount,0))}</strong><small>Market value less invested cost</small></article></div>}
    {demoMode ? <p className="module-muted">Sign in to view private records.</p> : (query.data ?? []).length === 0 ? <p className="module-muted">No records yet. Add the first one to get started.</p> : <section className="panel module-panel"><div className="workspace-ledger">{query.data?.map(item => {const progress=item.amount?Math.min(100,Math.round(item.currentAmount/item.amount*100)):0;return <article className="workspace-ledger-row" key={item.id}><span className="workspace-ledger-icon">{item.name[0]?.toUpperCase()}</span><div><strong>{item.name}</strong><small>{kind==='GOAL'?`${formatINR(item.currentAmount)} saved of ${formatINR(item.amount)} · ${progress}%${item.targetDate?` · due ${item.targetDate}`:''}`:kind==='SUBSCRIPTION'?`${item.cadence} · renewal ${item.nextRenewal??'not set'} · ${item.details}`:kind==='INVESTMENT'?`Invested ${formatINR(item.currentAmount)} · Value ${formatINR(item.amount)} · ${item.details}`:`${item.targetDate??'No valuation date'} · ${item.details}`}</small>{kind==='GOAL'&&<div className="category-track"><i className="category-fill fill-green" style={{width:`${progress}%`}}/></div>}</div><b>{formatINR(item.amount)}</b><button className="icon-button" aria-label={`Edit ${item.name}`} onClick={()=>{setEditId(item.id);setName(item.name);setAmount(String(item.amount));setCurrent(String(item.currentAmount));setDate(item.targetDate??item.nextRenewal??'');setCadence(item.cadence??'MONTHLY');setDetails(item.details);setOpen(true)}}>✎</button><button className="icon-button" aria-label={`Delete ${item.name}`} onClick={()=>remove.mutate(item.id)} disabled={remove.isPending}>×</button></article>})}</div></section>}
    {renewalSubscriptionId!==null && <div className="finance-dialog-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget)setRenewalSubscriptionId(null)}}><section className="finance-dialog" role="dialog" aria-modal="true" aria-labelledby="renewal-title"><header className="finance-dialog-header"><div><p className="section-kicker">SUBSCRIPTION</p><h2 id="renewal-title">Record renewal</h2></div><button type="button" className="secondary-button" onClick={()=>setRenewalSubscriptionId(null)}>Close</button></header><form className="transaction-form" onSubmit={event=>{event.preventDefault();const value=Number(renewalAmount);if(Number.isFinite(value)&&value>0)recordRenewal.mutate({id:renewalSubscriptionId,amount:value,date:renewalDate,details:renewalDetails})}}><label>Amount paid (INR)<input autoFocus required type="number" min="0.01" step="0.01" value={renewalAmount} onChange={event=>setRenewalAmount(event.target.value)}/></label><label>Payment date<input required type="date" value={renewalDate} onChange={event=>setRenewalDate(event.target.value)}/></label><label>Note<textarea maxLength={500} value={renewalDetails} onChange={event=>setRenewalDetails(event.target.value)} placeholder="Optional details"/></label><p className="transaction-preview-note">Saving records an expense marked as a subscription and moves the next renewal by its billing cadence.</p><footer><button type="button" className="secondary-button" onClick={()=>setRenewalSubscriptionId(null)}>Cancel</button><button className="primary-button" disabled={recordRenewal.isPending}>{recordRenewal.isPending?'Saving…':'Save renewal'}</button></footer></form></section></div>}    {paymentLiabilityId!==null && <div className="finance-dialog-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget)setPaymentLiabilityId(null)}}><section className="finance-dialog" role="dialog" aria-modal="true" aria-labelledby="payment-title"><header className="finance-dialog-header"><div><p className="section-kicker">LIABILITY PAYMENT</p><h2 id="payment-title">Record payment</h2></div><button type="button" className="secondary-button" onClick={()=>setPaymentLiabilityId(null)}>Close</button></header><form className="transaction-form" onSubmit={event=>{event.preventDefault();const paid=Number(paidAmount),principal=Number(principalAmount);if(Number.isFinite(paid)&&Number.isFinite(principal)&&paid>0&&principal>=0)recordPayment.mutate({id:paymentLiabilityId,paid,principal,date:paymentDate,details:paymentDetails})}}><label>Total payment (INR)<input autoFocus required type="number" min="0.01" step="0.01" value={paidAmount} onChange={event=>setPaidAmount(event.target.value)}/></label><label>Principal paid (INR)<input required type="number" min="0" step="0.01" value={principalAmount} onChange={event=>setPrincipalAmount(event.target.value)}/><small>Only the principal amount reduces the saved outstanding balance.</small></label><label>Payment date<input required type="date" value={paymentDate} onChange={event=>setPaymentDate(event.target.value)}/></label><label>Note<textarea maxLength={500} value={paymentDetails} onChange={event=>setPaymentDetails(event.target.value)} placeholder="Optional details"/></label><footer><button type="button" className="secondary-button" onClick={()=>setPaymentLiabilityId(null)}>Cancel</button><button className="primary-button" disabled={recordPayment.isPending}>{recordPayment.isPending?'Saving…':'Save payment'}</button></footer></form></section></div>}    {contributionGoalId!==null && <div className="finance-dialog-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget)setContributionGoalId(null)}}><section className="finance-dialog" role="dialog" aria-modal="true" aria-labelledby="contribution-title"><header className="finance-dialog-header"><div><p className="section-kicker">GOAL PROGRESS</p><h2 id="contribution-title">Record contribution</h2></div><button type="button" className="secondary-button" onClick={()=>setContributionGoalId(null)}>Close</button></header><form className="transaction-form" onSubmit={event=>{event.preventDefault();const value=Number(contributionAmount);if(Number.isFinite(value)&&value>0)contribute.mutate({id:contributionGoalId,amount:value,date:contributionDate,details:contributionDetails})}}><label>Amount (INR)<input autoFocus required type="number" min="0.01" step="0.01" value={contributionAmount} onChange={event=>setContributionAmount(event.target.value)}/></label><label>Contribution date<input required type="date" value={contributionDate} onChange={event=>setContributionDate(event.target.value)}/></label><label>Note<textarea maxLength={500} value={contributionDetails} onChange={event=>setContributionDetails(event.target.value)} placeholder="Optional details"/></label><footer><button type="button" className="secondary-button" onClick={()=>setContributionGoalId(null)}>Cancel</button><button className="primary-button" disabled={contribute.isPending}>{contribute.isPending?'Saving…':'Save contribution'}</button></footer></form></section></div>}    {open && <div className="finance-dialog-backdrop"><section className="finance-dialog" role="dialog" aria-modal="true"><header className="finance-dialog-header"><h2>{editId === null ? 'Add' : 'Edit'} {kind.toLowerCase()}</h2><button className="icon-button" onClick={()=>setOpen(false)}>×</button></header><form className="transaction-form" onSubmit={event=>{event.preventDefault();save.mutate()}}><label>Name<input required maxLength={160} value={name} onChange={event=>setName(event.target.value)}/></label><label>{kind==='GOAL'?'Target amount (INR)':kind==='INVESTMENT'?'Current market value (INR)':'Amount / balance (INR)'}<input required type="number" min="0.01" step="0.01" value={amount} onChange={event=>setAmount(event.target.value)}/></label>{(kind==='GOAL'||kind==='INVESTMENT')&&<label>{kind==='GOAL'?'Saved so far (INR)':'Invested cost (INR)'}<input type="number" min="0" step="0.01" value={current} onChange={event=>setCurrent(event.target.value)}/></label>}{(kind==='SUBSCRIPTION'||kind==='LIABILITY')&&<label>{kind==='SUBSCRIPTION'?'Billing cadence':'Repayment cadence'}<select value={cadence} onChange={event=>setCadence(event.target.value)}><option value="WEEKLY">Weekly</option><option value="MONTHLY">Monthly</option><option value="QUARTERLY">Quarterly</option><option value="YEARLY">Yearly</option></select></label>}<label>{kind==='SUBSCRIPTION'?'Next renewal':kind==='LIABILITY'?'Next payment due':kind==='GOAL'?'Target date':kind==='INVESTMENT'?'Value date':'Balance date'}<input type="date" value={date} onChange={event=>setDate(event.target.value)}/></label><label>Details<textarea maxLength={2000} value={details} onChange={event=>setDetails(event.target.value)}/></label><footer><button type="button" className="secondary-button" onClick={()=>setOpen(false)}>Cancel</button><button className="primary-button" disabled={save.isPending}>{save.isPending?'Saving…':'Save'}</button></footer></form></section></div>}</div>
}
