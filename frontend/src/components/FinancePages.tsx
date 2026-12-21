import { useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { apiRequest } from '../lib/api'
import { demoAccounts, demoCategories, demoTransactions } from '../lib/demo-data'
import { ArrowUpRight, ArrowUpDown, CalendarDays, ChevronDown, Download, Filter, Plus, Search, SlidersHorizontal, Sparkles, Upload, X } from 'lucide-react'
import { formatCompactINR, formatINR } from '../lib/format'
import { FinanceWorkspace } from './FinanceWorkspaces'
import { FinanceCatalogPage } from './FinanceCatalogPage'
import { NotesPage } from './NotesPage'
import { FinanceRecordsPage } from './FinanceRecordsPage'
import { FinanceActivityPage } from './FinanceActivityPage'
import { FinanceInsightsPage } from './FinanceInsightsPage'
import { FinancialDocumentsPage } from './FinancialDocumentsPage'
import { TaxPlannerPage } from './TaxPlannerPage'
import { SettingsPage } from './SettingsPage'

type FinancePagesProps = { page: string; onToast: (message: string) => void; accessToken: string; demoMode: boolean }
type ApiTransaction = { id: number; description: string; category: string; accountName: string | null; amount: number; type: 'INCOME' | 'EXPENSE' | 'TRANSFER'; transactionDate: string; paymentMethod: string | null; notes: string | null; recurring: boolean; subscription: boolean; taxDeductible: boolean }
type TransactionPageResult = { content: ApiTransaction[]; totalElements: number; totalPages: number }
type CatalogAccount = { id: number; name: string; type: string; currency: string; archived: boolean }
type CatalogCategory = { id: number; name: string; type: 'INCOME' | 'EXPENSE'; archived: boolean }
type TransactionRow = { id: number; merchant: string; category: string; date: string; account: string; amount: number; type: 'Income' | 'Expense' | 'Transfer'; icon: string; tone: string; record: ApiTransaction }

const cashflow = [
  { month: 'Jan', income: 210, expenses: 92 }, { month: 'Feb', income: 222, expenses: 105 }, { month: 'Mar', income: 218, expenses: 98 },
  { month: 'Apr', income: 243, expenses: 112 }, { month: 'May', income: 232, expenses: 87 }, { month: 'Jun', income: 247, expenses: 79 },
]
const categories = [
  { name: 'Housing & utilities', amount: 26400, budget: 32000, share: 29, color: 'orange' },
  { name: 'Food & dining', amount: 18420, budget: 22000, share: 20, color: 'green' },
  { name: 'Transport', amount: 9250, budget: 12000, share: 10, color: 'blue' },
  { name: 'Shopping', amount: 11480, budget: 10000, share: 12, color: 'red' },
  { name: 'Health & wellness', amount: 6800, budget: 9000, share: 8, color: 'purple' },
  { name: 'Other', amount: 14490, budget: 18000, share: 16, color: 'muted' },
]
const pieData = categories.map(({ name, amount }) => ({ name, value: amount }))
const palette = ['var(--orange)', 'var(--green)', 'var(--blue)', 'var(--red)', '#8b5cf6', 'var(--subtle)']
const moduleContent: Record<string, { eyebrow: string; title: string; description: string; stats: [string, string, string][]; rows: string[] }> = {
  Expenses: { eyebrow: 'SPENDING ANALYSIS', title: 'Where did your money go?', description: 'A closer look at your spending patterns this month.', stats: [['Total spending', '₹76,840', '↓ 3.1% vs last month'], ['Daily average', '₹2,561', 'Across 30 days'], ['Largest expense', '₹26,400', 'Housing & utilities'], ['Savings rate', '68%', '↑ 8 pts this month']], rows: ['Food & dining', 'Housing & utilities', 'Transport', 'Shopping'] },
  Income: { eyebrow: 'MONEY IN', title: 'Income', description: 'Your income sources, expected payments, and monthly trend.', stats: [['Income this month', '₹2,45,000', '↑ 12.4% vs last month'], ['Salary', '₹1,85,000', 'Received Jun 01'], ['Freelance', '₹48,000', '2 payments this month'], ['Other income', '₹12,000', 'Interest & rewards']], rows: ['Salary · Acme Studio', 'Northstar freelance', 'Savings interest', 'Cashback & rewards'] },
  Budgets: { eyebrow: 'PLAN YOUR SPENDING', title: 'Budget center', description: 'Monthly plan · June 2026 · 18 days remaining', stats: [['Total budget', '₹1,10,000', 'Across 8 categories'], ['Spent so far', '₹76,840', '69.9% of plan'], ['Still available', '₹33,160', '₹1,842 per day'], ['Projected spend', '₹1,02,450', '₹7,550 under plan']], rows: ['Housing & utilities', 'Food & dining', 'Transport', 'Shopping'] },
  Investments: { eyebrow: 'GROW YOUR WEALTH', title: 'Investment overview', description: 'Portfolio performance and allocation at a glance.', stats: [['Portfolio value', '₹18,42,350', '↑ 12.8% this year'], ['Invested', '₹16,20,000', 'Across 12 holdings'], ['Total returns', '+₹2,22,350', '13.72% absolute'], ['XIRR', '14.2%', 'Since first investment']], rows: ['Parag Parikh Flexi Cap', 'Nifty 50 Index Fund', 'HDFC Mid-Cap Opportunities', 'SBI Small Cap Fund'] },
  Portfolio: { eyebrow: 'YOUR HOLDINGS', title: 'Portfolio', description: 'Holdings, allocations, and recurring investments.', stats: [['Market value', '₹18,42,350', 'As of Jun 18'], ['Invested value', '₹16,20,000', '12 holdings'], ['Unrealized gain', '+₹2,22,350', '+13.72% overall'], ['Monthly SIPs', '₹42,000', 'Across 4 funds']], rows: ['Parag Parikh Flexi Cap', 'Nifty 50 Index Fund', 'HDFC Mid-Cap Opportunities', 'SBI Small Cap Fund'] },
  'Net Worth': { eyebrow: 'THE BIG PICTURE', title: 'Net worth', description: 'Your assets minus liabilities, tracked over time.', stats: [['Net worth', '₹42,68,500', '↑ ₹4.2L this year'], ['Total assets', '₹51,84,000', 'Across 5 asset types'], ['Liabilities', '₹9,15,500', '↓ ₹1.1L this year'], ['Health score', '78 / 100', 'Strong foundation']], rows: ['Investments', 'Cash & bank accounts', 'Property', 'Loans & liabilities'] },
  Goals: { eyebrow: 'PLAN WHAT MATTERS', title: 'Financial goals', description: 'Small, steady contributions add up to meaningful progress.', stats: [['Active goals', '4 goals', '2 on track'], ['Total target', '₹35,00,000', 'Across all goals'], ['Saved so far', '₹12,48,000', '35.7% of target'], ['Monthly contribution', '₹32,000', 'Across 4 goals']], rows: ['Emergency fund', 'Europe trip · 2027', 'Home down payment', 'New laptop'] },
  Assets: { eyebrow: 'WHAT YOU OWN', title: 'Assets', description: 'A clear inventory of the things that make up your wealth.', stats: [['Total assets', '₹51,84,000', 'Across 5 categories'], ['Financial assets', '₹28,42,350', 'Cash, funds & deposits'], ['Property', '₹22,00,000', '1 property tracked'], ['Other assets', '₹1,41,650', 'Vehicle & valuables']], rows: ['Mutual fund portfolio', 'Savings accounts', 'Fixed deposits', 'Property · Pune'] },
  'Loans & Liabilities': { eyebrow: 'WHAT YOU OWE', title: 'Loans & liabilities', description: 'Stay ahead of repayments and see your debt come down.', stats: [['Outstanding', '₹9,15,500', '↓ ₹1.1L this year'], ['Monthly EMIs', '₹28,450', 'Across 2 loans'], ['Next payment', '₹18,200', 'Due Jun 25'], ['Debt-to-asset', '17.7%', 'Healthy range']], rows: ['Home loan · HDFC', 'Education loan · SBI', 'Credit card balance', 'Upcoming EMI schedule'] },
  Subscriptions: { eyebrow: 'RECURRING PAYMENTS', title: 'Subscriptions', description: 'Know what renews and what you might not be using.', stats: [['Monthly total', '₹3,847', 'Across 8 services'], ['Yearly cost', '₹46,164', 'At current plan'], ['Renewing soon', '3 services', 'Next 7 days'], ['Review suggested', '2 services', 'No recent activity']], rows: ['YouTube Premium', 'Spotify Premium', 'iCloud+', 'Netflix Standard'] },
  Taxes: { eyebrow: 'INDIAN FINANCIAL YEAR', title: 'Tax overview', description: 'FY 2025–26 · A planning snapshot, not tax advice.', stats: [['Estimated liability', '₹1,42,600', 'New tax regime'], ['Tax paid', '₹1,20,000', 'TDS through June'], ['Potential refund', '₹0', 'Based on current inputs'], ['Next due date', 'Jul 31', 'Advance tax · Q1']], rows: ['Section 80C · ₹1,20,000 / ₹1,50,000', 'Section 80D · ₹18,000 / ₹25,000', 'Section 80TTA · ₹6,500 / ₹10,000', 'Filing checklist · 3 of 6 complete'] },
  Reports: { eyebrow: 'YOUR MONEY, MADE CLEAR', title: 'Reports', description: 'A monthly summary you can actually use.', stats: [['Income YTD', '₹14,70,000', '↑ 9.2% YoY'], ['Expenses YTD', '₹5,12,400', '↓ 2.8% YoY'], ['Saved YTD', '₹9,57,600', '65.1% savings rate'], ['Invested YTD', '₹2,52,000', 'Across 6 months']], rows: ['Monthly summary · June 2026', 'Income vs. expenses', 'Spending by category', 'Net worth trend'] },
  Analytics: { eyebrow: 'PATTERNS & TRENDS', title: 'Analytics', description: 'Explore the habits behind your financial progress.', stats: [['Avg. monthly spend', '₹78,420', 'Last 6 months'], ['Savings rate', '64.8%', '↑ 4.2 pts'], ['Top category', 'Housing', '31% of spending'], ['Income growth', '+9.2%', 'Year over year']], rows: ['Savings rate trend', 'Category comparison', 'Monthly cash flow', 'Recurring vs. flexible spend'] },
  'Financial Documents': { eyebrow: 'YOUR IMPORTANT FILES', title: 'Financial documents', description: 'Organize statements, receipts, and tax documents in one place.', stats: [['Documents', '24 files', 'Across 5 categories'], ['Storage used', '18.4 MB', 'Of 100 MB'], ['Verified', '18 files', '6 need review'], ['Last backup', 'Today', 'Sample preview']], rows: ['HDFC bank statement · May 2026', 'Form 16 · FY 2025–26', 'Health insurance receipt', 'Home loan interest certificate'] },
  Accounts: { eyebrow: 'CONNECTED ACCOUNTS', title: 'Accounts', description: 'A consolidated view of your cash and investment accounts.', stats: [['Total balance', '₹4,87,250', 'Across 4 accounts'], ['Bank accounts', '3 accounts', '₹3,42,250'], ['Credit cards', '1 card', '₹24,840 due'], ['Last updated', 'Today', 'Sample data']], rows: ['HDFC Savings · •• 4218', 'ICICI Salary · •• 9082', 'HDFC Millennia · •• 1134', 'Zerodha Demat · •• 7601'] },
  Insights: { eyebrow: 'A LITTLE MORE CLARITY', title: 'Your insights', description: 'Patterns in the sample data that may be worth a second look.', stats: [['Positive shifts', '3 insights', 'Spending trends'], ['Worth a review', '2 items', 'Small next steps'], ['Budget health', '78 / 100', 'On track overall'], ['Updated', 'Today', 'Demo insights']], rows: ['Dining spend is down 18% this month', 'Two subscriptions have not been used recently', 'Your emergency fund is 4 months from target', 'Transport spending is on track'] },
  'Categories & Tags': { eyebrow: 'MAKE IT YOURS', title: 'Categories & tags', description: 'Keep your spending organized in a way that makes sense to you.', stats: [['Categories', '18', 'Across 6 groups'], ['Custom tags', '7', 'Personal labels'], ['Merchants', '42', 'Recognized names'], ['Needs review', '3 items', 'Uncategorized']], rows: ['Food & dining', 'Housing & utilities', 'Transport', 'Health & wellness'] },
  Settings: { eyebrow: 'PREFERENCES', title: 'Settings', description: 'Your profile, display, and finance preferences.', stats: [['Profile', 'Nishant Kumar', 'Personal workspace'], ['Currency', 'INR · ₹', 'Indian Rupee'], ['Financial year', 'April–March', 'FY 2025–26'], ['Appearance', 'Dark mode', 'This device']], rows: ['Profile & preferences', 'Currency & financial year', 'Theme & accessibility', 'Data export & privacy'] },
}

function Stat({ label, value, note, index }: { label: string; value: string; note: string; index: number }) {
  const positive = note.includes('↑') || note.includes('under') || note.includes('on track')
  return <article className={`module-stat ${index === 0 ? 'module-stat-primary' : ''}`}><span>{label}</span><strong>{value}</strong><small className={positive ? 'stat-positive' : ''}>{note}</small></article>
}

function Panel({ title, kicker, children, className = '' }: { title: string; kicker?: string; children: ReactNode; className?: string }) {
  return <section className={`panel module-panel ${className}`}><div className="module-panel-heading"><div>{kicker && <p className="section-kicker">{kicker}</p>}<h2>{title}</h2></div><button className="icon-button" aria-label={`${title} options`}><SlidersHorizontal size={15} /></button></div>{children}</section>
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

function GeneralPage({ page, onToast }: { page: string; onToast: (message: string) => void }) {
  const content = moduleContent[page] ?? moduleContent.Insights
  const [period, setPeriod] = useState('6 months')
  const [tab, setTab] = useState('Overview')
  const selectedCategory = categories.filter((category) => content.rows.includes(category.name))
  return <>
    <div className="module-heading"><div><p className="eyebrow">{content.eyebrow}</p><h1>{content.title}</h1><p>{content.description}</p></div><div className="module-heading-actions"><button className="secondary-button" onClick={() => setPeriod(period === '6 months' ? 'This year' : '6 months')}><CalendarDays size={14} /> {period}<ChevronDown size={13} /></button><button className="primary-button" onClick={() => onToast(`${page}: demo action · backend connection will be added later.`)}><Plus size={15} /> {page === 'Budgets' ? 'New budget' : page === 'Goals' ? 'New goal' : 'Add new'}</button></div></div>
    <div className="module-stats">{content.stats.map(([label, value, note], index) => <Stat key={label} label={label} value={value} note={note} index={index} />)}</div>
    <div className="module-tabs" role="tablist" aria-label={`${page} sections`}>{['Overview', ...(page === 'Net Worth' ? ['Assets', 'Liabilities', 'History', 'Forecast'] : page === 'Investments' || page === 'Portfolio' ? ['Holdings', 'Allocation', 'Dividends'] : page === 'Budgets' ? ['Monthly', 'Annual', 'Planner'] : ['Trends', 'Details'])].map((item) => <button key={item} role="tab" aria-selected={tab === item} className={tab === item ? 'module-tab-active' : ''} onClick={() => setTab(item)}>{item}</button>)}</div>
    <div className="module-grid module-grid-main">
      <Panel title={page === 'Budgets' ? 'Budget vs actual' : page === 'Investments' || page === 'Portfolio' ? 'Portfolio growth' : page === 'Net Worth' ? 'Net worth over time' : page === 'Goals' ? 'Progress over time' : page === 'Income' ? 'Income over time' : 'Your monthly trend'} kicker="SIX MONTHS · INR" className="trend-panel"><div className="chart-summary"><strong>{page === 'Expenses' ? '₹76,840' : page === 'Budgets' ? '69.9%' : page === 'Net Worth' ? '₹42,68,500' : page === 'Investments' || page === 'Portfolio' ? '₹18,42,350' : '₹2,45,000'}</strong><span className="chart-summary-label">{page === 'Expenses' ? 'spent this month' : page === 'Budgets' ? 'of monthly budget' : page === 'Net Worth' ? 'current net worth' : 'current period'} <span className="chart-gain">+8.2%</span></span></div><div className="module-chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={cashflow} margin={{ top: 8, right: 5, left: -18, bottom: 0 }}><defs><linearGradient id="balanceFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--orange)" stopOpacity={0.24} /><stop offset="100%" stopColor="var(--orange)" stopOpacity={0} /></linearGradient></defs><CartesianGrid stroke="var(--line)" strokeDasharray="3 5" vertical={false} /><XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fill: 'var(--muted)', fontSize: 11 }} /><YAxis tickLine={false} axisLine={false} tick={{ fill: 'var(--muted)', fontSize: 10 }} tickFormatter={(value) => `₹${value}k`} /><Tooltip formatter={(value) => [`₹${Number(value).toFixed(0)},000`, 'Amount']} contentStyle={{ background: 'var(--surface-2)', border: '1px solid var(--line)', borderRadius: 8, color: 'var(--text)' }} /><Area type="monotone" dataKey="income" name="Income" stroke="var(--green)" strokeWidth={2} fill="none" /><Area type="monotone" dataKey="expenses" name="Spending" stroke="var(--orange)" strokeWidth={2} fill="url(#balanceFill)" /></AreaChart></ResponsiveContainer></div><div className="chart-legend module-legend"><span><i className="legend-dot legend-income" />Income</span><span><i className="legend-dot legend-expense" />{page === 'Budgets' ? 'Budget spent' : 'Expenses'}</span></div></Panel>
      <Panel title={page === 'Expenses' ? 'Spending by category' : page === 'Investments' || page === 'Portfolio' ? 'Asset allocation' : page === 'Net Worth' ? 'Assets & liabilities' : page === 'Goals' ? 'Goal progress' : 'At a glance'} kicker="SAMPLE BREAKDOWN"><div className="donut-layout"><div className="module-donut"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={pieData} dataKey="value" innerRadius="67%" outerRadius="90%" paddingAngle={3} stroke="none">{pieData.map((entry, index) => <Cell key={entry.name} fill={palette[index % palette.length]} />)}</Pie><Tooltip formatter={(value) => formatINR(Number(value))} contentStyle={{ background: 'var(--surface-2)', border: '1px solid var(--line)', borderRadius: 8, color: 'var(--text)' }} /></PieChart></ResponsiveContainer><div className="donut-total"><strong>{formatCompactINR(76840)}</strong><small>This month</small></div></div><div className="donut-legend">{categories.slice(0, 5).map((category, index) => <div key={category.name}><i style={{ background: palette[index] }} /><span>{category.name}</span><strong>{category.share}%</strong></div>)}</div></div></Panel>
    </div>
    <div className="module-grid module-grid-secondary">
      <Panel title={page === 'Budgets' ? 'Budget breakdown' : page === 'Goals' ? 'Your goals' : page === 'Taxes' ? 'Deductions & filing' : page === 'Financial Documents' ? 'Recent documents' : page === 'Subscriptions' ? 'Active subscriptions' : page === 'Loans & Liabilities' ? 'Repayment overview' : page === 'Settings' ? 'Preferences' : page === 'Accounts' ? 'Connected accounts' : page === 'Categories & Tags' ? 'Your categories' : 'Top categories'} kicker="JUNE 2026"><div className="category-list">{(selectedCategory.length ? selectedCategory : categories.slice(0, 4)).map((category) => <div className="category-row" key={category.name}><div className="category-title"><span className={`category-dot dot-${category.color}`} /><strong>{page === 'Goals' ? content.rows[categories.indexOf(category) % content.rows.length] : category.name}</strong><span>{formatINR(category.amount)}</span></div><div className="category-track"><i className={`category-fill fill-${category.color}`} style={{ width: `${Math.min(category.amount / category.budget * 100, 100)}%` }} /></div><div className="category-caption"><span>{page === 'Budgets' ? `${formatINR(category.budget - category.amount)} remaining` : `${category.share}% of spending`}</span><span>{page === 'Budgets' ? `${Math.round(category.amount / category.budget * 100)}%` : `${category.amount > category.budget ? 'Over budget' : 'Within plan'}`}</span></div></div>)}</div></Panel>
      <Panel title={page === 'Taxes' ? 'Filing checklist' : page === 'Reports' ? 'Quick reports' : page === 'Goals' ? 'Suggested next step' : page === 'Subscriptions' ? 'Renewing soon' : page === 'Financial Documents' ? 'Documents by type' : 'A useful next step'} kicker="FOR YOUR PLAN"><div className="insight-callout"><span className="sparkle-mark"><Sparkles size={16} /></span><div><strong>{page === 'Expenses' ? 'A little room to redirect' : page === 'Goals' ? 'Emergency fund is nearly halfway' : page === 'Taxes' ? 'Plan ahead for the next due date' : 'Your progress is adding up'}</strong><p>{page === 'Expenses' ? 'Dining is 18% lower than last month. Consider moving a little of that difference toward a goal.' : page === 'Goals' ? 'At your current pace, you’re building a strong safety net. A small top-up could bring it closer sooner.' : page === 'Taxes' ? 'Keep Form 16, investment proofs, and insurance receipts together for filing season.' : 'The sample data shows steady progress this month. Review your plan and adjust it to fit your priorities.'}</p></div></div><button className="text-action" onClick={() => onToast('This insight is part of the frontend demo.')}>Explore details <ArrowUpRight size={13} /></button></Panel>
    </div>
    {page !== 'Settings' && page !== 'Financial Documents' && page !== 'Taxes' && <Panel title={page === 'Investments' || page === 'Portfolio' ? 'Top holdings' : page === 'Goals' ? 'Goal tracker' : page === 'Subscriptions' ? 'Your subscriptions' : page === 'Loans & Liabilities' ? 'Payment schedule' : page === 'Reports' ? 'Recent reports' : 'Recent activity'} kicker="SAMPLE DATA"><div className="module-data-list">{content.rows.map((row, index) => <div className="module-data-row" key={row}><span className={`merchant-icon merchant-${['green', 'orange', 'blue', 'dark'][index % 4]}`}>{row.charAt(0)}</span><div><strong>{row}</strong><small>{page === 'Investments' || page === 'Portfolio' ? ['₹4,82,400 · +18.4%', '₹3,60,800 · +11.2%', '₹2,40,000 · +8.6%', '₹1,78,600 · +16.3%'][index] : ['On track · updated today', 'Monthly · reviewed May 31', 'Next update Jun 25', 'Sample data'][index]}</small></div><button className="text-action" onClick={() => onToast(`${row}: details will be available when the backend is connected.`)}>Details <ArrowUpRight size={13} /></button></div>)}</div></Panel>}
    {page === 'Financial Documents' && <Panel title="Your files" kicker="24 DOCUMENTS"><div className="upload-zone"><Upload size={19} /><strong>Drop files here or choose from your device</strong><span>PDF, JPG, PNG · up to 10 MB each</span><button className="secondary-button" onClick={() => onToast('Document uploads will be connected with the backend later.')}><Plus size={14} /> Choose files</button></div></Panel>}
    {page === 'Taxes' && <p className="tax-disclaimer">Tax figures are illustrative sample data, not financial or tax advice. Please verify with a qualified tax professional.</p>}
  </>
}

const workspacePages = new Set(['Expenses', 'Income', 'Budgets', 'Investments', 'Portfolio', 'Net Worth', 'Goals', 'Assets', 'Loans & Liabilities', 'Subscriptions', 'Taxes', 'Reports', 'Analytics', 'Financial Documents', 'Insights', 'Accounts', 'Categories & Tags', 'Settings'])

export function FinancePages({ page, onToast, accessToken, demoMode }: FinancePagesProps) {
  if (page === 'Insights') return <FinanceInsightsPage demoMode={demoMode} />
  if (page === 'Financial Documents') return <FinancialDocumentsPage demoMode={demoMode} onToast={onToast} />
  if (page === 'Taxes') return <TaxPlannerPage demoMode={demoMode} />
  if (page === 'Settings') return <SettingsPage accessToken={accessToken} demoMode={demoMode} onToast={onToast} />
  if (page === 'Notes') return <div className="module-page"><NotesPage demoMode={demoMode} /></div>
  if (page === 'Transactions') return <div className="module-page"><TransactionPage onToast={onToast} accessToken={accessToken} demoMode={demoMode} /></div>
  if (page === 'Accounts' || page === 'Categories & Tags') return <FinanceCatalogPage page={page} onToast={onToast} accessToken={accessToken} demoMode={demoMode} />
  if (['Expenses', 'Income', 'Reports', 'Analytics'].includes(page)) return <FinanceActivityPage page={page} demoMode={demoMode} />
  if (['Goals', 'Assets', 'Loans & Liabilities', 'Investments', 'Portfolio', 'Subscriptions'].includes(page)) return <FinanceWorkspace page={page} onToast={onToast} accessToken={accessToken} demoMode={demoMode} />
  if (['Taxes', 'Financial Documents', 'Insights'].includes(page)) return <FinanceRecordsPage page={page} onToast={onToast} demoMode={demoMode} />
  if (workspacePages.has(page)) return <FinanceWorkspace page={page} onToast={onToast} accessToken={accessToken} demoMode={demoMode} />
  return <div className="module-page"><GeneralPage page={page} onToast={onToast} /></div>
}
