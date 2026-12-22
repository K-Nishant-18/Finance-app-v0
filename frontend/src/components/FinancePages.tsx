import { lazy, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiRequest } from '../lib/api'
import { demoAccounts, demoCategories, demoTransactions } from '../lib/demo-data'
import { ArrowUpDown, Download, Filter, Plus, Search, X } from 'lucide-react'
import { formatINR } from '../lib/format'
const FinanceWorkspace = lazy(() => import('./FinanceWorkspaces').then(module => ({ default: module.FinanceWorkspace })))
const FinanceCatalogPage = lazy(() => import('./FinanceCatalogPage').then(module => ({ default: module.FinanceCatalogPage })))
const NotesPage = lazy(() => import('./NotesPage').then(module => ({ default: module.NotesPage })))
const FinanceActivityPage = lazy(() => import('./FinanceActivityPage').then(module => ({ default: module.FinanceActivityPage })))
const FinanceInsightsPage = lazy(() => import('./FinanceInsightsPage').then(module => ({ default: module.FinanceInsightsPage })))
const FinancialDocumentsPage = lazy(() => import('./FinancialDocumentsPage').then(module => ({ default: module.FinancialDocumentsPage })))
const TaxPlannerPage = lazy(() => import('./TaxPlannerPage').then(module => ({ default: module.TaxPlannerPage })))
const SettingsPage = lazy(() => import('./SettingsPage').then(module => ({ default: module.SettingsPage })))

type FinancePagesProps = { page: string; onToast: (message: string) => void; accessToken: string; demoMode: boolean; light: boolean; onToggleTheme: () => void }
type ApiTransaction = { id: number; description: string; category: string; accountName: string | null; amount: number; type: 'INCOME' | 'EXPENSE' | 'TRANSFER'; transactionDate: string; paymentMethod: string | null; notes: string | null; recurring: boolean; subscription: boolean; taxDeductible: boolean }
type TransactionPageResult = { content: ApiTransaction[]; totalElements: number; totalPages: number }
type CatalogAccount = { id: number; name: string; type: string; currency: string; archived: boolean }
type CatalogCategory = { id: number; name: string; type: 'INCOME' | 'EXPENSE'; archived: boolean }
type TransactionRow = { id: number; merchant: string; category: string; date: string; account: string; amount: number; type: 'Income' | 'Expense' | 'Transfer'; icon: string; tone: string; record: ApiTransaction }

function Stat({ label, value, note, index }: { label: string; value: string; note: string; index: number }) {
  return <article className={`module-stat ${index === 0 ? 'module-stat-primary' : ''}`}><span>{label}</span><strong>{value}</strong><small>{note}</small></article>
}

function Panel({ title, kicker, children, className = '' }: { title: string; kicker?: string; children: ReactNode; className?: string }) {
  return <section className={`panel module-panel ${className}`}><div className="module-panel-heading"><div>{kicker && <p className="section-kicker">{kicker}</p>}<h2>{title}</h2></div></div>{children}</section>
}
function exportTransactions(rows: TransactionRow[]) {
  const escapeCell = (value: string | number) => {
    const text = String(value)
    const safeText = /^[=+@\-\t\r]/.test(text) ? `'${text}` : text
    return `"${safeText.replaceAll('"', '""')}"`
  }
  const header = ['Description', 'Category', 'Date', 'Account', 'Type', 'Amount (INR)']
  const records = rows.map((row) => [row.merchant, row.category, row.date, row.account, row.type, row.amount.toFixed(2)])
  const csv = [header, ...records].map((record) => record.map(escapeCell).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `finance-transactions-${new Date().toISOString().slice(0, 10)}.csv`
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function TransactionPage({ onToast, accessToken, demoMode }: { onToast: (message: string) => void; accessToken: string; demoMode: boolean }) {
  const queryClient = useQueryClient()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All')
  const [sortAscending, setSortAscending] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [selected, setSelected] = useState<TransactionRow | null>(null)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editingRecord, setEditingRecord] = useState<ApiTransaction | null>(null)
  const [merchant, setMerchant] = useState('')
  const [category, setCategory] = useState('')
  const [accountName, setAccountName] = useState('')
  const [amount, setAmount] = useState('')
  const [transactionDate, setTransactionDate] = useState(new Date().toISOString().slice(0, 10))
  const [type, setType] = useState<'Expense' | 'Income' | 'Transfer'>('Expense')
  const [formError, setFormError] = useState('')
  const params = new URLSearchParams({ size: '100' })
  if (filter !== 'All') params.set('type', filter.toUpperCase())
  if (query.trim()) params.set('q', query.trim())
  const transactionQuery = useQuery({
    queryKey: ['transactions', demoMode ? 'demo' : accessToken, filter, query],
    queryFn: async () => {
      const first = await apiRequest<TransactionPageResult>(`/api/v1/transactions?${params.toString()}&page=0&size=100`)
      const pages = await Promise.all(Array.from({ length: Math.max(0, first.totalPages - 1) }, (_, index) => apiRequest<TransactionPageResult>(`/api/v1/transactions?${params.toString()}&page=${index + 1}&size=100`)))
      return { ...first, content: [...first.content, ...pages.flatMap(item => item.content)] }
    },
    enabled: !demoMode,
    initialData: demoMode ? { content: demoTransactions, totalElements: demoTransactions.length, totalPages: 1 } : undefined,
  })
  const accountQuery = useQuery({
    queryKey: ['accounts', demoMode ? 'demo' : accessToken],
    queryFn: () => apiRequest<CatalogAccount[]>('/api/v1/accounts'),
    enabled: !demoMode,
    initialData: demoMode ? demoAccounts : undefined,
  })
  const categoryQuery = useQuery({
    queryKey: ['categories', demoMode ? 'demo' : accessToken],
    queryFn: () => apiRequest<CatalogCategory[]>('/api/v1/categories'),
    enabled: !demoMode,
    initialData: demoMode ? demoCategories : undefined,
  })
  const availableCategories = (categoryQuery.data ?? []).filter((item) => !item.archived && (type === 'Income' ? item.type === 'INCOME' : item.type === 'EXPENSE'))
  const availableAccounts = (accountQuery.data ?? []).filter((item) => !item.archived)
  const items: TransactionRow[] = (transactionQuery.data?.content ?? []).filter((transaction) => !demoMode || ((filter === 'All' || transaction.type === filter.toUpperCase()) && `${transaction.description} ${transaction.category}`.toLowerCase().includes(query.trim().toLowerCase()))).map((transaction) => ({
    id: transaction.id,
    merchant: transaction.description,
    category: transaction.category,
    date: new Intl.DateTimeFormat('en-IN', { month: 'short', day: '2-digit', year: 'numeric' }).format(new Date(`${transaction.transactionDate}T00:00:00`)),
    account: transaction.accountName ?? '—',
    amount: transaction.type === 'INCOME' ? transaction.amount : -transaction.amount,
    type: transaction.type[0] + transaction.type.slice(1).toLowerCase() as TransactionRow['type'],
    icon: transaction.description.charAt(0).toUpperCase(),
    tone: transaction.type === 'INCOME' ? 'green' : transaction.type === 'TRANSFER' ? 'blue' : 'orange',
    record: transaction,
  }))
  const filtered = useMemo(() => [...items].sort((a, b) => sortAscending ? a.amount - b.amount : b.amount - a.amount), [items, sortAscending])
  const saveTransaction = useMutation({
    mutationFn: (input: { id: number | null; payload: object }) => apiRequest<ApiTransaction>(
      input.id === null ? '/api/v1/transactions' : `/api/v1/transactions/${input.id}`,
      { method: input.id === null ? 'POST' : 'PUT', body: JSON.stringify(input.payload) },
    ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['transactions'] })
      setMerchant(''); setCategory(''); setAccountName(''); setAmount(''); setType('Expense'); setTransactionDate(new Date().toISOString().slice(0, 10)); setEditingId(null); setEditingRecord(null); setFormOpen(false); setFormError('')
      onToast('Transaction saved to your account.')
    },
    onError: (error) => setFormError(error instanceof Error ? error.message : 'Unable to save this transaction.'),
  })
  const deleteTransaction = useMutation({
    mutationFn: (id: number) => apiRequest<void>(`/api/v1/transactions/${id}`, { method: 'DELETE' }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['transactions'] })
      setSelected(null)
      onToast('Transaction deleted from your account.')
    },
    onError: (error) => onToast(error instanceof Error ? error.message : 'Unable to delete this transaction.'),
  })
  const incomeTotal = items.filter((item) => item.type === 'Income').reduce((sum, item) => sum + item.amount, 0)
  const expenseTotal = items.filter((item) => item.type === 'Expense').reduce((sum, item) => sum + Math.abs(item.amount), 0)
  const closeForm = () => { setFormOpen(false); setFormError(''); setEditingId(null); setEditingRecord(null) }
  const openNewForm = () => {
    if (demoMode) { onToast('Read-only demo: sample transactions cannot be changed.'); return }
    setEditingId(null); setEditingRecord(null); setMerchant(''); setCategory(''); setAccountName(''); setAmount(''); setType('Expense')
    setTransactionDate(new Date().toISOString().slice(0, 10)); setFormError(''); setFormOpen(true)
  }
  const editSelected = () => {
    if (!selected) return
    const record = selected.record
    setEditingId(record.id); setEditingRecord(record); setMerchant(record.description); setCategory(record.category); setAccountName(record.accountName ?? '')
    setAmount(String(record.amount)); setType(record.type === 'INCOME' ? 'Income' : record.type === 'TRANSFER' ? 'Transfer' : 'Expense')
    setTransactionDate(record.transactionDate); setSelected(null); setFormError(''); setFormOpen(true)
  }
  const addTransaction = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (demoMode) { onToast('Read-only demo: sample transactions cannot be changed.'); return }
    const parsedAmount = Number(amount)
    if (!merchant.trim() || !category.trim() || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setFormError('Enter a description, category, and amount greater than zero.')
      return
    }
    saveTransaction.mutate({ id: editingId, payload: {
      description: merchant.trim(), category: category.trim(), amount: Math.round(parsedAmount * 100) / 100,
      type: type.toUpperCase(), transactionDate,
      accountName: accountName || null, paymentMethod: editingRecord?.paymentMethod ?? null,
      notes: editingRecord?.notes ?? null,
      recurring: editingRecord?.recurring ?? false,
      subscription: editingRecord?.subscription ?? false,
      taxDeductible: editingRecord?.taxDeductible ?? false,
    } })
  }
  return <>
    <div className="module-heading"><div><p className="eyebrow">YOUR MONEY, IN MOTION</p><h1>Transactions</h1><p>{demoMode ? 'Browse illustrative activity. Sample records are read-only.' : 'Every in and out, stored in your private account.'}</p></div><button className="primary-button" onClick={openNewForm} disabled={demoMode} title={demoMode ? 'Sample data is read-only' : undefined}><Plus size={15} /> Add transaction</button></div>
    <div className="module-stats">{[['Loaded entries', (transactionQuery.data?.totalElements ?? 0).toLocaleString('en-IN'), demoMode ? 'Illustrative sample records' : transactionQuery.isFetching ? 'Syncing your account' : 'Saved transactions'], ['Income loaded', formatINR(incomeTotal), 'Current results'], ['Expenses loaded', formatINR(expenseTotal), 'Current results'], ['Data source', demoMode ? 'Sample data' : 'Private API', demoMode ? 'Read-only preview' : 'Account-scoped records']].map(([label, value, note], index) => <Stat key={label} label={label} value={value} note={note} index={index} />)}</div>
    <Panel title="All transactions" kicker={demoMode ? 'ILLUSTRATIVE · READ-ONLY' : 'YOUR ACCOUNT · LIVE DATA'} className="transaction-module"><div className="module-table-toolbar"><div className="filter-pills">{['All', 'Income', 'Expense', 'Transfer'].map((item) => <button key={item} className={filter === item ? 'filter-pill-active' : ''} onClick={() => setFilter(item)}>{item}</button>)}</div><label className="module-search"><Search size={15} /><input aria-label="Search transactions" placeholder="Search transactions" value={query} onChange={(event) => setQuery(event.target.value)} /><button type="button" className="filter-button" onClick={() => onToast('Use the search field to filter descriptions and categories.')} aria-label="Search help"><Filter size={15} /></button></label></div>
      {transactionQuery.isPending && <p className="transaction-state" role="status">Loading your transactions…</p>}
      {transactionQuery.isError && <div className="transaction-state transaction-state-error" role="alert"><span>{transactionQuery.error instanceof Error ? transactionQuery.error.message : 'Could not load transactions.'}</span><button className="secondary-button" onClick={() => void transactionQuery.refetch()}>Try again</button></div>}
      {!transactionQuery.isPending && !transactionQuery.isError && filtered.length === 0 && <p className="transaction-state">No transactions found. Add your first entry to start building your overview.</p>}
      <div className="table-wrap"><table className="finance-table"><thead><tr><th>Transaction</th><th>Category</th><th>Date</th><th>Account</th><th><button className="table-sort" onClick={() => setSortAscending((value) => !value)}>Amount <ArrowUpDown size={12} /></button></th><th /></tr></thead><tbody>{filtered.map((item) => <tr key={item.id}><td><div className="table-merchant"><span className={`merchant-icon merchant-${item.tone}`}>{item.icon}</span><span><strong>{item.merchant}</strong><small>{item.type}</small></span></div></td><td><span className="category-chip">{item.category}</span></td><td>{item.date}</td><td>{item.account}</td><td className={`table-amount ${item.amount > 0 ? 'amount-positive' : ''}`}>{item.amount > 0 ? '+' : '−'}{formatINR(Math.abs(item.amount))}</td><td><button aria-label={`View ${item.merchant} details`} className="icon-button" onClick={() => setSelected(item)}>···</button></td></tr>)}</tbody></table></div>
      <div className="mobile-transaction-list">{filtered.map((item) => <article className="mobile-transaction-card" key={item.id}><button className="transaction-detail-trigger" onClick={() => setSelected(item)}><span className="table-merchant"><span className={`merchant-icon merchant-${item.tone}`}>{item.icon}</span><span><strong>{item.merchant}</strong><small>{item.category} · {item.date}</small></span></span><strong className={`table-amount ${item.amount > 0 ? 'amount-positive' : ''}`}>{item.amount > 0 ? '+' : '−'}{formatINR(Math.abs(item.amount))}</strong></button></article>)}</div>
      <div className="table-summary"><span>Showing <strong>{filtered.length}</strong> of <strong>{transactionQuery.data?.totalElements ?? 0}</strong> saved transactions</span><button className="text-action" onClick={() => { exportTransactions(filtered); onToast(`Exported ${filtered.length} transaction${filtered.length === 1 ? '' : 's'} to CSV.`) }} disabled={filtered.length === 0}>Export CSV <Download size={13} /></button></div>
    </Panel>
    {formOpen && <div className="finance-dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) closeForm() }}><section className="finance-dialog" role="dialog" aria-modal="true" aria-labelledby="transaction-dialog-title"><header className="finance-dialog-header"><div><p className="section-kicker">IN YOUR ACCOUNT</p><h2 id="transaction-dialog-title">{editingId === null ? 'Add transaction' : 'Edit transaction'}</h2></div><button type="button" className="icon-button" aria-label="Close" onClick={closeForm}><X size={17} /></button></header><form className="transaction-form" onSubmit={addTransaction}><label>Type<select value={type} onChange={(event) => setType(event.target.value as typeof type)}><option>Expense</option><option>Income</option><option>Transfer</option></select></label><label>Merchant or description<input autoFocus value={merchant} onChange={(event) => setMerchant(event.target.value)} placeholder="e.g. Local market" maxLength={80} required /></label><div className="transaction-form-row"><label>Category<select value={category} onChange={(event) => setCategory(event.target.value)} required><option value="">Choose a category</option>{availableCategories.map((item) => <option key={item.id} value={item.name}>{item.name}</option>)}</select></label><label>Amount (INR)<input type="number" min="0.01" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0.00" required /></label></div><label>Account<select value={accountName} onChange={(event) => setAccountName(event.target.value)}><option value="">No account selected</option>{availableAccounts.map((item) => <option key={item.id} value={item.name}>{item.name}</option>)}</select></label><label>Date<input type="date" value={transactionDate} onChange={(event) => setTransactionDate(event.target.value)} required /></label>{availableCategories.length === 0 && <p className="transaction-preview-note">Create a category first in Categories & Tags to classify this transaction.</p>}{formError && <p className="transaction-form-error" role="alert">{formError}</p>}<p className="transaction-preview-note">This entry is saved to your account and can be edited or removed later.</p><footer><button type="button" className="secondary-button" onClick={closeForm}>Cancel</button><button type="submit" className="primary-button" disabled={saveTransaction.isPending}><Plus size={14} /> {saveTransaction.isPending ? 'Saving…' : editingId === null ? 'Add transaction' : 'Save changes'}</button></footer></form></section></div>}
    {selected && <div className="finance-dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null) }}><section className="finance-dialog transaction-detail-dialog" role="dialog" aria-modal="true" aria-labelledby="transaction-detail-title"><header className="finance-dialog-header"><div><p className="section-kicker">TRANSACTION DETAILS</p><h2 id="transaction-detail-title">{selected.merchant}</h2></div><button type="button" className="icon-button" aria-label="Close details" onClick={() => setSelected(null)}><X size={17} /></button></header><div className="transaction-detail-amount"><strong className={selected.amount > 0 ? 'amount-positive' : ''}>{selected.amount > 0 ? '+' : '−'}{formatINR(Math.abs(selected.amount))}</strong><span>{selected.type}</span></div><dl className="transaction-detail-list"><div><dt>Category</dt><dd>{selected.category}</dd></div><div><dt>Date</dt><dd>{selected.date}</dd></div><div><dt>Account</dt><dd>{selected.account}</dd></div><div><dt>Data source</dt><dd>{demoMode ? 'Illustrative demo data' : 'Your private account'}</dd></div></dl><div className="module-heading-actions transaction-detail-close"><button className="secondary-button" onClick={editSelected} disabled={demoMode} title={demoMode ? 'Sample data is read-only' : undefined}>Edit transaction</button><button className="secondary-button" disabled={demoMode || deleteTransaction.isPending} onClick={() => { if (window.confirm('Delete this transaction? This cannot be undone.')) deleteTransaction.mutate(selected.id) }}>{deleteTransaction.isPending ? 'Deleting…' : 'Delete'}</button><button className="secondary-button" onClick={() => setSelected(null)}>Done</button></div></section></div>}
  </>
}

const workspacePages = new Set(['Expenses', 'Income', 'Budgets', 'Investments', 'Portfolio', 'Net Worth', 'Goals', 'Assets', 'Loans & Liabilities', 'Subscriptions', 'Taxes', 'Reports', 'Analytics', 'Financial Documents', 'Insights', 'Accounts', 'Categories & Tags', 'Settings'])

export function FinancePages({ page, onToast, accessToken, demoMode, light, onToggleTheme }: FinancePagesProps) {
  if (page === 'Insights') return <FinanceInsightsPage demoMode={demoMode} accessToken={accessToken} />
  if (page === 'Financial Documents') return <FinancialDocumentsPage demoMode={demoMode} onToast={onToast} accessToken={accessToken} />
  if (page === 'Taxes') return <TaxPlannerPage demoMode={demoMode} />
  if (page === 'Settings') return <SettingsPage accessToken={accessToken} demoMode={demoMode} onToast={onToast} light={light} onToggleTheme={onToggleTheme} />
  if (page === 'Notes') return <div className="module-page"><NotesPage demoMode={demoMode} /></div>
  if (page === 'Transactions') return <div className="module-page"><TransactionPage onToast={onToast} accessToken={accessToken} demoMode={demoMode} /></div>
  if (page === 'Accounts' || page === 'Categories & Tags') return <FinanceCatalogPage page={page} onToast={onToast} accessToken={accessToken} demoMode={demoMode} />
  if (['Expenses', 'Income', 'Reports', 'Analytics'].includes(page)) return <FinanceActivityPage page={page} demoMode={demoMode} accessToken={accessToken} />
  if (['Goals', 'Assets', 'Loans & Liabilities', 'Investments', 'Portfolio', 'Subscriptions'].includes(page)) return <FinanceWorkspace page={page} onToast={onToast} accessToken={accessToken} demoMode={demoMode} />
  if (workspacePages.has(page)) return <FinanceWorkspace page={page} onToast={onToast} accessToken={accessToken} demoMode={demoMode} />
  return <div className="module-page"><div className="module-heading"><div><p className="eyebrow">FINANCE WORKSPACE</p><h1>{page}</h1><p>This section is not available yet.</p></div></div></div>
}
