import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { apiRequest } from '../lib/api'
import {
  Activity, ArrowDownLeft, ArrowDownRight, ArrowLeftRight, ArrowUpRight, Bell, BriefcaseBusiness,
  CalendarDays, Check, ChevronDown, CircleHelp, Command, CreditCard, Download,
  Ellipsis, Eye, EyeOff, FileText, Goal, LayoutDashboard, Lightbulb, Menu, StickyNote,
  Moon, Plus, Search, Settings2, ShieldCheck, Sun, Wallet, X, Sparkles, Home, MoreHorizontal, LogOut,
} from 'lucide-react'
import { formatCompactINR, formatINR } from '../lib/format'
import { demoAccounts, demoDashboard } from '../lib/demo-data'
import { DesignSystem } from './DesignSystem'
import { FinanceAssistant } from './FinanceAssistant'
const FinancePages = lazy(() => import('./FinancePages').then((module) => ({ default: module.FinancePages })))

type AppShellProps = { light: boolean; accessToken: string; demoMode: boolean; userDisplayName: string; userEmail: string; onSignOut: () => void; onToggleTheme: () => void }
type DashboardTransaction = { id: number; description: string; category: string; accountName: string | null; amount: number; type: 'INCOME' | 'EXPENSE' | 'TRANSFER'; transactionDate: string }
type DashboardSummary = { periodStart: string; periodEnd: string; monthlyIncome: number; monthlyExpenses: number; netCashFlow: number; savingsRatePercent: number; transactionCount: number; recentTransactions: DashboardTransaction[] }
type DashboardAccount = { id: number; type: string; openingBalance: number; archived: boolean }
type WorkspacePreferences = { displayName?: string; compactNumbers?: boolean; alerts?: boolean }

const navigation = [
  { label: 'Overview', icon: LayoutDashboard, group: 'Workspace' },
  { label: 'Transactions', icon: ArrowLeftRight, group: 'Workspace' },
  { label: 'Notes', icon: StickyNote, group: 'Workspace' },
  { label: 'Expenses', icon: ArrowUpRight, group: 'Workspace' },
  { label: 'Income', icon: ArrowDownLeft, group: 'Workspace' },
  { label: 'Budgets', icon: Wallet, group: 'Workspace' },
  { label: 'Investments', icon: Activity, group: 'Workspace' },
  { label: 'Portfolio', icon: BriefcaseBusiness, group: 'Workspace' },
  { label: 'Net Worth', icon: Eye, group: 'Workspace' },
  { label: 'Goals', icon: Goal, group: 'Workspace' },
  { label: 'Assets', icon: CreditCard, group: 'Workspace' },
  { label: 'Loans & Liabilities', icon: ArrowDownRight, group: 'Workspace' },
  { label: 'Subscriptions', icon: CalendarDays, group: 'Workspace' },
  { label: 'Taxes', icon: FileText, group: 'Workspace' },
  { label: 'Reports', icon: Download, group: 'Workspace' },
  { label: 'Analytics', icon: Activity, group: 'Workspace' },
  { label: 'Financial Documents', icon: FileText, group: 'Workspace' },
  { label: 'Insights', icon: Lightbulb, group: 'Plan' },
  { label: 'Accounts', icon: CreditCard, group: 'Manage' },
  { label: 'Categories & Tags', icon: Settings2, group: 'Manage' },
  { label: 'Settings', icon: Settings2, group: 'Manage' },
  { label: 'Design System', icon: Sparkles, group: 'Manage' },
]


const formatDate = new Intl.DateTimeFormat('en-IN', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date())

export function AppShell({ light, accessToken, demoMode, userDisplayName, userEmail, onSignOut, onToggleTheme }: AppShellProps) {
  const [active, setActive] = useState('Overview')
  const [menuOpen, setMenuOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [paletteQuery, setPaletteQuery] = useState('')
  const [showBalance, setShowBalance] = useState(true)
  const [toast, setToast] = useState('')
  const dashboardQuery = useQuery({
    queryKey: ['dashboard', 'command-center', demoMode ? 'demo' : accessToken],
    queryFn: () => apiRequest<DashboardSummary>('/api/v1/dashboard/command-center'),
    enabled: !demoMode,
    initialData: demoMode ? demoDashboard : undefined,
  })
  const accountsQuery = useQuery({
    queryKey: ['accounts', demoMode ? 'demo' : accessToken],
    queryFn: () => apiRequest<DashboardAccount[]>('/api/v1/accounts'),
    enabled: !demoMode,
    initialData: demoMode ? demoAccounts : undefined,
  })
  const currentMonth = new Date().toISOString().slice(0, 7)
  const budgetQuery = useQuery({ queryKey: ['budgets', accessToken, currentMonth], queryFn: () => apiRequest<{plannedTotal:number;actualTotal:number;remainingTotal:number;items:{categoryName:string;plannedAmount:number;actualAmount:number}[]}>(`/api/v1/budgets?month=${currentMonth}`), enabled: !demoMode })
  const goalsQuery = useQuery({ queryKey: ['planning', accessToken, 'GOAL'], queryFn: () => apiRequest<{id:number;name:string;amount:number;currentAmount:number}[]>('/api/v1/planning/GOAL'), enabled: !demoMode })
  const subscriptionsQuery = useQuery({ queryKey: ['planning', accessToken, 'SUBSCRIPTION'], queryFn: () => apiRequest<{id:number;name:string;amount:number;cadence:string;nextRenewal:string|null}[]>('/api/v1/planning/SUBSCRIPTION'), enabled: !demoMode })
  const liabilitiesQuery = useQuery({ queryKey: ['planning', accessToken, 'LIABILITY'], queryFn: () => apiRequest<{id:number;name:string;amount:number;currentAmount:number;targetDate:string|null;nextRenewal:string|null}[]>('/api/v1/planning/LIABILITY'), enabled: !demoMode })
  const preferencesQuery = useQuery({ queryKey: ['workspace-preferences', accessToken], queryFn: () => apiRequest<{details:string}[]>('/api/v1/workspace-records?resource=SETTINGS'), enabled: !demoMode })
  let workspacePreferences: WorkspacePreferences = {}
  try { workspacePreferences = JSON.parse(preferencesQuery.data?.[0]?.details ?? '{}') as WorkspacePreferences } catch { workspacePreferences = {} }
  const displayName = workspacePreferences.displayName?.trim() || userDisplayName
  const formatOverviewAmount = workspacePreferences.compactNumbers ? formatCompactINR : formatINR
  const dashboard = dashboardQuery.data
  const openingBalances = (accountsQuery.data ?? []).filter((account) => !account.archived).reduce((sum, account) => sum + Number(account.openingBalance), 0)
  const cashflowMax = Math.max(dashboard?.monthlyIncome ?? 0, dashboard?.monthlyExpenses ?? 0, 1)
  const today = new Date().toISOString().slice(0, 10)
  const upcomingCutoff = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10)
  const scheduledItems = (workspacePreferences.alerts === false ? [] : [...(subscriptionsQuery.data ?? []).filter(item => item.nextRenewal && item.nextRenewal >= today && item.nextRenewal <= upcomingCutoff).map(item => ({ name: item.name, date: item.nextRenewal!, amount: item.amount, kind: 'Renewal' })), ...(liabilitiesQuery.data ?? []).filter(item => item.nextRenewal && item.nextRenewal >= today && item.nextRenewal <= upcomingCutoff).map(item => ({ name: item.name, date: item.nextRenewal!, amount: item.amount, kind: 'Payment' }))].sort((a, b) => a.date.localeCompare(b.date)))

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPaletteOpen((value) => !value)
      }
      if (event.key === 'Escape') { setPaletteOpen(false); setMenuOpen(false) }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [])

  useEffect(() => {
    if (!toast) return
    const timeout = window.setTimeout(() => setToast(''), 2600)
    return () => window.clearTimeout(timeout)
  }, [toast])

  const visibleNav = useMemo(() => navigation, [])

  return (
    <div className="app-frame">
      {menuOpen && <button className="drawer-backdrop" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''} ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`} aria-label="Main navigation">
        <div className="brand-row">
          <div className="brand-mark" aria-hidden="true"><span /></div>
          <span className="brand-lockup"><span className="brand-name">finance<span>.</span></span><small>kumarnishant.dev</small></span>
          <button className="icon-button sidebar-collapse-toggle" aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={() => setSidebarCollapsed((value) => !value)}><Menu size={16} /></button>
          <button className="icon-button sidebar-close" aria-label="Close navigation" onClick={() => setMenuOpen(false)}><X size={18} /></button>
        </div>
        <button className="workspace-select" onClick={() => setToast('Personal workspace selected')}>
          <span className="workspace-avatar">{displayName.trim().charAt(0).toUpperCase()}</span>
          <span className="workspace-copy"><strong>{displayName}</strong><small>Personal workspace</small></span>
          <ChevronDown size={15} className="muted-icon" />
        </button>
        <nav className="nav-stack">
          <p className="nav-label">Workspace</p>
          {visibleNav.filter((item) => item.group === 'Workspace').map(({ label, icon: Icon }) => (
            <button key={label} className={`nav-item ${active === label ? 'nav-item-active' : ''}`} onClick={() => { setActive(label); setMenuOpen(false) }}>
              <Icon size={17} strokeWidth={1.8} /><span>{label}</span>
            </button>
          ))}
          <p className="nav-label nav-label-spaced">Plan & grow</p>
          {visibleNav.filter((item) => item.group === 'Plan').map(({ label, icon: Icon }) => (
            <button key={label} className={`nav-item ${active === label ? 'nav-item-active' : ''}`} onClick={() => { setActive(label); setMenuOpen(false) }}>
              <Icon size={17} strokeWidth={1.8} /><span>{label}</span>
            </button>
          ))}
          <p className="nav-label nav-label-spaced">Manage</p>
          {visibleNav.filter((item) => item.group === 'Manage').map(({ label, icon: Icon }) => (
            <button key={label} className={`nav-item ${active === label ? 'nav-item-active' : ''}`} onClick={() => { setActive(label); setMenuOpen(false) }}>
              <Icon size={17} strokeWidth={1.8} /><span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="upgrade-card">
            <div className="upgrade-top"><span className="upgrade-icon"><Activity size={15} /></span><span className="upgrade-tag">PRO</span></div>
            <strong>Make your money<br />work smarter.</strong>
            <button onClick={() => setToast('You’re on the early access list')}>Explore Pro <ArrowUpRight size={13} /></button>
          </div>
          <button className={`nav-item bottom-nav ${active === 'Settings' ? 'nav-item-active' : ''}`} onClick={() => setActive('Settings')}><Settings2 size={17} /><span>Settings</span></button>
          <button className="nav-item bottom-nav" onClick={() => setToast('Help center is coming soon')}><CircleHelp size={17} /><span>Help & support</span></button>
          <button className="nav-item bottom-nav" onClick={onSignOut}><LogOut size={17} /><span>{demoMode ? 'Exit demo' : 'Sign out'}</span></button>
          <div className="profile-row"><div className="profile-avatar">{userDisplayName.split(/\s+/).map((part) => part.charAt(0)).slice(0, 2).join('').toUpperCase()}</div><div className="profile-copy"><strong>{displayName}</strong><small>{userEmail}</small></div><button className="icon-button profile-more" aria-label="Profile options" onClick={() => setToast('Profile menu opened')}><Ellipsis size={18} /></button></div>
        </div>
      </aside>

      <main className="main-panel">
        <header className="topbar">
          <div className="mobile-brand"><button className="icon-button mobile-menu" aria-label="Open navigation" onClick={() => setMenuOpen(true)}><Menu size={20} /></button><span className="brand-mark small-mark" aria-hidden="true"><span /></span><span className="brand-name">finance<span>.</span></span></div>
          <div className="breadcrumb"><span>Workspace</span><span className="breadcrumb-divider">/</span><strong>{active}</strong></div>
          <div className="top-actions">
            <button className="search-trigger" onClick={() => setPaletteOpen(true)}><Search size={15} /><span>Search anything</span><kbd><Command size={11} /> K</kbd></button>
            <span className="top-divider" />
            <button className="icon-button theme-toggle" aria-label={light ? 'Switch to dark theme' : 'Switch to light theme'} onClick={onToggleTheme}>{light ? <Moon size={18} /> : <Sun size={18} />}</button>
            <button className="icon-button notification-button" aria-label="Notifications" onClick={() => setToast('You’re all caught up')}><Bell size={18} /><span className="notification-dot" /></button>
          </div>
        </header>
        {demoMode && <div className="demo-mode-banner" role="note"><strong>Read-only demo</strong><span>Illustrative sample data only. Nothing is saved.</span><button type="button" onClick={onSignOut}>Exit demo</button></div>}

        <div className="page-content">
          {active === 'Design System' ? <DesignSystem /> : active === 'Overview' ? <>
            <div className="welcome-row"><div><p className="eyebrow">{formatDate}</p><h1>Your money, <span>in focus.</span></h1><p className="welcome-subtitle">A clear view of what you have, what you spend, and what comes next.</p></div><button className="primary-button" onClick={() => setActive('Transactions')}>{demoMode ? <ArrowLeftRight size={16} /> : <Plus size={16} />}{demoMode ? 'Explore transactions' : 'Add transaction'}</button></div>
            <div className="account-banner"><div className="account-orb" aria-hidden="true"><Wallet size={19} /></div><div className="account-banner-copy"><span>{demoMode ? 'SAMPLE DATA · DEMO SUMMARY' : 'PRIVATE DATA · LIVE SUMMARY'}</span><strong>{dashboardQuery.isPending ? 'Loading your month' : 'Your monthly cash flow'}</strong></div><span className="banner-spacer" /><span className="connection-state"><span /> {demoMode ? 'Read-only demo' : dashboardQuery.isError ? 'API unavailable' : 'Live API'}</span><button aria-label="Account options" className="icon-button banner-more" onClick={() => setToast('Account options opened')}><Ellipsis size={19} /></button></div>

            <section className="metric-grid command-center-metrics" aria-label="Financial overview">
              {[
                { label: 'Monthly income', value: formatOverviewAmount(dashboard?.monthlyIncome ?? 0), note: demoMode ? 'Illustrative sample data' : 'Current month · saved transactions', icon: ArrowDownLeft, tone: 'income-icon' },
                { label: 'Monthly expenses', value: formatOverviewAmount(dashboard?.monthlyExpenses ?? 0), note: demoMode ? 'Illustrative sample data' : 'Current month · saved transactions', icon: ArrowUpRight, tone: 'expense-icon' },
                { label: 'Net cash flow', value: formatOverviewAmount(dashboard?.netCashFlow ?? 0), note: demoMode ? 'Illustrative sample data' : 'Income minus expenses this month', icon: Activity, tone: 'income-icon', positive: (dashboard?.netCashFlow ?? 0) >= 0 },
                { label: 'Savings rate', value: `${(dashboard?.savingsRatePercent ?? 0).toFixed(1)}%`, note: demoMode ? 'Illustrative sample calculation' : dashboard?.monthlyIncome ? 'Calculated from saved transactions' : 'Add income to calculate a rate', icon: ShieldCheck, tone: 'savings-icon', positive: (dashboard?.savingsRatePercent ?? 0) >= 0 },
                { label: 'Opening balances', value: formatOverviewAmount(openingBalances), note: demoMode ? 'Illustrative sample balances' : 'Across active accounts', icon: Wallet, tone: 'income-icon' },
                { label: 'Transactions recorded', value: (dashboard?.transactionCount ?? 0).toLocaleString('en-IN'), note: demoMode ? 'Illustrative sample records' : 'All saved records', icon: BriefcaseBusiness, tone: 'savings-icon' },
              ].map(({ label, value, note, icon: Icon, tone, positive }, index) => <article className={`metric-card ${index === 0 ? 'metric-primary' : ''}`} key={label}>
                <div className="metric-heading"><span>{label}</span>{index === 0 ? <button className="metric-action" aria-label={showBalance ? 'Hide balances' : 'Show balances'} onClick={() => setShowBalance((current) => !current)}>{showBalance ? <Eye size={15} /> : <EyeOff size={15} />}</button> : <span className={`metric-icon ${tone}`}><Icon size={15} /></span>}</div>
                <strong className="metric-value">{label === 'Savings rate' || showBalance ? value : '••••••••'}</strong>
                <div className="metric-foot"><span className={`trend-pill ${positive ? 'positive' : ''}`}>{note}</span>{index === 0 && <span className="metric-spark" aria-hidden="true"><svg viewBox="0 0 90 28" preserveAspectRatio="none"><path d="M1 23 C12 20 12 15 22 18 S35 17 43 11 S55 16 62 9 S73 11 89 2" /></svg></span>}</div>
              </article>)}
            </section>

            <section className="content-grid">
              <article className="panel spending-panel"><div className="panel-header"><div><p className="section-kicker">CASH FLOW</p><h2>Income vs. spending</h2></div><span className="period-select">This month</span></div><div className="chart-summary"><strong>{formatINR(dashboard?.netCashFlow ?? 0)}</strong><span className="chart-summary-label">net cash flow · current month</span></div><div className="chart-legend"><span><i className="legend-dot legend-income" />Income</span><span><i className="legend-dot legend-expense" />Spending</span></div><div className="dashboard-cashflow-list" role="img" aria-label="Current month income and expense totals">{[{ label: 'Income', amount: dashboard?.monthlyIncome ?? 0, tone: 'fill-green' }, { label: 'Expenses', amount: dashboard?.monthlyExpenses ?? 0, tone: 'fill-orange' }].map(({ label, amount, tone }) => <div className="dashboard-cashflow-item" key={label}><div><span>{label}</span><strong>{formatINR(amount)}</strong></div><div className="category-track"><i className={`category-fill ${tone}`} style={{ width: `${Math.round(amount / cashflowMax * 100)}%` }} /></div></div>)}</div><div className="chart-footer"><span><CalendarDays size={14} /> {demoMode ? 'Illustrative sample figures' : dashboardQuery.isPending ? 'Loading summary' : 'Summed from saved transactions'}</span><button className="text-action" onClick={() => setActive('Reports')}>View report <ArrowUpRight size={13} /></button></div></article>

              <article className="panel insight-panel"><div className="panel-header"><div><p className="section-kicker">{demoMode ? 'SAMPLE INSIGHT' : 'YOUR FINANCE ASSISTANT'}</p><h2>{demoMode ? 'Explore an example' : 'Explore a money question'}</h2></div><span className="sparkle-mark"><Lightbulb size={17} /></span></div><div className="insight-visual"><div className="insight-ring"><span>{demoMode ? 'DEMO' : 'AI'}</span><strong>{demoMode ? 'Sample' : 'Ask'}</strong></div><div className="insight-caption"><strong>{demoMode ? 'Illustrative only' : 'Grounded in saved activity'}</strong><span>{demoMode ? 'No personal data is connected' : 'Totals are computed from your records'}</span></div></div><p className="insight-copy">{demoMode ? 'This overview is built from static sample figures. Browse other sections to see how the finance workspace is organized.' : 'Ask the assistant about transaction history or spending by category. It can draft entries, but won’t save them without your confirmation.'}</p><button className="insight-link" onClick={() => demoMode ? setActive('Insights') : setToast('Open the Ask AI button to start a conversation.')}>{demoMode ? 'Browse sample insights' : 'How it works'} <ArrowUpRight size={14} /></button><div className="insight-note"><span className="insight-note-dot" /> {demoMode ? 'Sample data only' : 'No invented sample figures'}</div></article>
            </section>

            <section className="command-center-lower" aria-label="Planning and upcoming money">
              <article className="panel command-center-panel"><div className="panel-header"><div><p className="section-kicker">BUDGET PULSE</p><h2>{budgetQuery.data?.items.length ? 'Monthly plan' : 'Build your first plan'}</h2></div><button className="text-action" onClick={() => setActive('Budgets')}>Open budgets <ArrowUpRight size={13} /></button></div><div className="workspace-plan-card"><strong>{demoMode ? 'Illustrative sample data' : `${formatINR(budgetQuery.data?.remainingTotal ?? 0)} available`}</strong><p>{demoMode ? 'Sign in to see saved plans.' : `${formatINR(budgetQuery.data?.actualTotal ?? 0)} spent of ${formatINR(budgetQuery.data?.plannedTotal ?? 0)} planned this month.`}</p><button className="secondary-button" onClick={() => setActive('Budgets')}>Go to budgets</button></div></article>
              <article className="panel command-center-panel"><div className="panel-header"><div><p className="section-kicker">UPCOMING · 30 DAYS</p><h2>Upcoming money</h2></div><CalendarDays size={16} className="muted-icon" /></div><div className="workspace-plan-card"><strong>{demoMode ? 'Sample records unavailable' : `${scheduledItems.length} scheduled items`}</strong><p>{demoMode ? 'Sign in to see your scheduled payments.' : scheduledItems.map(item => item.kind + ' · ' + item.name + ': ' + item.date + ' · ' + formatINR(item.amount)).join(' · ') || 'Add renewal or payment dates to build this view.'}</p><button className="text-action" onClick={() => setActive('Subscriptions')}>Open schedules <ArrowUpRight size={13} /></button></div></article>
              <article className="panel command-center-panel"><div className="panel-header"><div><p className="section-kicker">GOALS IN MOTION</p><h2>Plan for what matters</h2></div><button className="text-action" onClick={() => setActive('Goals')}>Open goals <ArrowUpRight size={13} /></button></div><div className="workspace-plan-card"><strong>{demoMode ? 'Sample records unavailable' : `${goalsQuery.data?.length ?? 0} saved goals`}</strong><p>{demoMode ? 'Sign in to see your goals.' : (goalsQuery.data ?? []).slice(0,3).map(goal => `${goal.name}: ${Math.round(goal.currentAmount/Math.max(goal.amount,1)*100)}%`).join(' · ') || 'Add a goal with a target and saved amount to track progress.'}</p><button className="secondary-button" onClick={() => setActive('Goals')}>Explore goals</button></div></article>
            </section>

            <section className="panel transactions-panel"><div className="panel-header transaction-header"><div><p className="section-kicker">{demoMode ? 'RECENT ACTIVITY · SAMPLE' : 'RECENT ACTIVITY · LIVE'}</p><h2>Latest transactions</h2></div><button className="text-action" onClick={() => setActive('Transactions')}>See all <ArrowUpRight size={13} /></button></div><div className="transaction-list">{dashboard?.recentTransactions.map((transaction) => { const positive = transaction.type === 'INCOME'; const date = new Intl.DateTimeFormat('en-IN', { month: 'short', day: '2-digit' }).format(new Date(`${transaction.transactionDate}T00:00:00`)); return <div className="transaction-row" key={transaction.id}><div className={`merchant-icon merchant-${positive ? 'green' : transaction.type === 'TRANSFER' ? 'blue' : 'orange'}`}>{transaction.description.charAt(0).toUpperCase()}</div><div className="transaction-info"><strong>{transaction.description}</strong><span>{transaction.category} · {date}</span></div><span className={`transaction-amount ${positive ? 'amount-positive' : ''}`}>{positive ? '+' : '−'}{formatINR(transaction.amount)}</span><button className="icon-button transaction-more" aria-label={`Open ${transaction.description} in transactions`} onClick={() => setActive('Transactions')}><Ellipsis size={17} /></button></div> })}{!dashboardQuery.isPending && !dashboardQuery.isError && (dashboard?.recentTransactions.length ?? 0) === 0 && <div className="workspace-plan-card"><strong>No transactions recorded yet</strong><p>Add your first transaction to see recent activity here.</p><button className="secondary-button" onClick={() => setActive('Transactions')}>Add a transaction</button></div>}{dashboardQuery.isError && <p className="transaction-state-error" role="alert">Could not load recent transactions. Retry from the page or check the API connection.</p>}</div></section>
            <footer className="page-footer"><span><ShieldCheck size={14} /> {demoMode ? 'Illustrative sample data · no account connected' : 'Current-month summary · Private API'}</span><span>Made for a clearer money life <Sparkles className="footer-heart" size={12} /></span></footer>
          </> : active === 'Design System' ? <DesignSystem /> : <Suspense fallback={<div className="module-loading" role="status">Loading {active.toLowerCase()}…</div>}><FinancePages page={active} onToast={setToast} accessToken={accessToken} demoMode={demoMode} light={light} onToggleTheme={onToggleTheme} /></Suspense>}
        </div>
      </main>

      <nav className="mobile-tabbar" aria-label="Quick navigation">
        <button className={active === 'Overview' ? 'mobile-tab-active' : ''} onClick={() => setActive('Overview')}><Home size={18} /><span>Home</span></button>
        <button className={active === 'Transactions' ? 'mobile-tab-active' : ''} onClick={() => setActive('Transactions')}><ArrowLeftRight size={18} /><span>Activity</span></button>
        <button className="mobile-tab-add" aria-label={demoMode ? 'Browse sample transactions' : 'Add transaction'} onClick={() => setActive('Transactions')}>{demoMode ? <ArrowLeftRight size={21} /> : <Plus size={21} />}</button>
        <button className={active === 'Budgets' ? 'mobile-tab-active' : ''} onClick={() => setActive('Budgets')}><Wallet size={18} /><span>Budgets</span></button>
        <button onClick={() => setMenuOpen(true)}><MoreHorizontal size={19} /><span>More</span></button>
      </nav>
      {paletteOpen && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) { setPaletteOpen(false); setPaletteQuery('') } }}><section className="command-palette" role="dialog" aria-modal="true" aria-label="Search and quick actions"><div className="palette-search"><Search size={18} /><input autoFocus aria-label="Search pages and actions" placeholder="Search pages and actions…" value={paletteQuery} onChange={event => setPaletteQuery(event.target.value)} /><kbd>ESC</kbd></div><p className="palette-label">QUICK ACTIONS</p>{[{ label: 'Add a transaction', page: 'Transactions', icon: Plus }, { label: 'Create a budget', page: 'Budgets', icon: Wallet }, { label: 'View reports', page: 'Reports', icon: FileText }, { label: 'Manage accounts', page: 'Accounts', icon: CreditCard }].filter(item => item.label.toLowerCase().includes(paletteQuery.toLowerCase())).map(({ label, page, icon: Icon }) => <button className="palette-item" key={label} onClick={() => { setActive(page); setPaletteOpen(false); setPaletteQuery('') }}><Icon size={16} /><span>{label}</span><ArrowUpRight size={14} /></button>)}<p className="palette-label">PAGES</p>{visibleNav.filter(item => item.label.toLowerCase().includes(paletteQuery.toLowerCase())).map(({ label, icon: Icon }) => <button className="palette-item" key={label} onClick={() => { setActive(label); setPaletteOpen(false); setPaletteQuery('') }}><Icon size={16} /><span>{label}</span><ArrowUpRight size={14} /></button>)}<div className="palette-foot"><span><Command size={12} /> K to open</span><button className="text-action" onClick={() => { setPaletteOpen(false); setPaletteQuery('') }}>Close</button></div></section></div>}
      {!demoMode && <FinanceAssistant />}
      {toast && <div className="toast-message" role="status"><Check size={16} />{toast}</div>}
    </div>
  )
}
