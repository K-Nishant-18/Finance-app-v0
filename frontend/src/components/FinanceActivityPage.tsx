import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Download } from 'lucide-react'
import { apiRequest } from '../lib/api'
import { formatINR } from '../lib/format'

type FinanceSummary = {
  periodStart: string
  periodEnd: string
  totalIncome: number
  totalExpenses: number
  netCashFlow: number
  transactionCount: number
  monthly: { month: string; income: number; expenses: number; netCashFlow: number }[]
  expensesByCategory: { category: string; amount: number }[]
}

const copy: Record<string, { title: string; description: string }> = {
  Expenses: { title: 'Spending overview', description: 'Your recent expense totals, grouped directly from saved transactions.' },
  Income: { title: 'Income overview', description: 'Income recorded in your account over the selected reporting period.' },
  Reports: { title: 'Reports', description: 'A transaction-backed summary with CSV export for your own records.' },
  Analytics: { title: 'Cash flow analytics', description: 'Compare income, expenses, and net cash flow using saved transaction data.' },
}

function downloadCsv(data: FinanceSummary) {
  const csvCell = (value: string | number) => {
    const text = String(value)
    return `"${(/^[=+@\-\t\r]/.test(text) ? `'${text}` : text).replaceAll('"', '""')}"`
  }
  const rows = [
    ['Report summary', 'Value'],
    ['Period start', data.periodStart],
    ['Period end', data.periodEnd],
    ['Total income (INR)', data.totalIncome.toFixed(2)],
    ['Total expenses (INR)', data.totalExpenses.toFixed(2)],
    ['Net cash flow (INR)', data.netCashFlow.toFixed(2)],
    ['Transaction count', data.transactionCount],
    [],
    ['Monthly totals'],
    ['Month', 'Income (INR)', 'Expenses (INR)', 'Net cash flow (INR)'],
    ...data.monthly.map((month) => [month.month, month.income.toFixed(2), month.expenses.toFixed(2), month.netCashFlow.toFixed(2)]),
    [],
    ['Expenses by category'],
    ['Category', 'Expenses (INR)'],
    ...data.expensesByCategory.map((category) => [category.category, category.amount.toFixed(2)]),
  ]
  const blob = new Blob([`\uFEFF${rows.map((row) => row.map(csvCell).join(',')).join('\r\n')}`], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `finance-summary-${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  URL.revokeObjectURL(url)
}

export function FinanceActivityPage({ page, demoMode, accessToken }: { page: string; demoMode: boolean; accessToken: string }) {
  const pageCopy = copy[page] ?? copy.Reports
  const [months, setMonths] = useState(6)
  const summaryQuery = useQuery({
    queryKey: ['report-summary', accessToken, months],
    queryFn: () => apiRequest<FinanceSummary>(`/api/v1/reports/summary?months=${months}`),
    enabled: !demoMode,
  })
  const summary = summaryQuery.data
  const isExpense = page === 'Expenses'
  const isIncome = page === 'Income'
  const total = isExpense ? summary?.totalExpenses : isIncome ? summary?.totalIncome : summary?.netCashFlow

  return <div className="module-page">
    <div className="module-heading"><div><p className="eyebrow">PRIVATE DATA · LAST {months} MONTHS</p><h1>{pageCopy.title}</h1><p>{pageCopy.description}</p></div><div className="module-heading-actions"><label className="secondary-button">Period<select value={months} onChange={event=>setMonths(Number(event.target.value))}><option value={3}>3 months</option><option value={6}>6 months</option><option value={12}>12 months</option><option value={24}>24 months</option></select></label>{!demoMode && summary && <button className="secondary-button" onClick={() => downloadCsv(summary)}><Download size={14} /> Export CSV</button>}</div></div>
    {demoMode ? <section className="panel module-panel workspace-panel"><div className="workspace-plan-card"><strong>Read-only demo</strong><p>Sign in to see reports computed from your saved transactions.</p></div></section> : summaryQuery.isPending ? <section className="panel module-panel workspace-panel"><p className="module-muted">Loading your transaction summary…</p></section> : summaryQuery.isError ? <section className="panel module-panel workspace-panel"><strong>Could not load your report</strong><p className="module-muted">{summaryQuery.error instanceof Error ? summaryQuery.error.message : 'The finance API is unavailable.'}</p><button className="secondary-button" onClick={() => void summaryQuery.refetch()}>Try again</button></section> : <>
      <div className="module-stats">
        <article className="module-stat module-stat-primary"><span>{isExpense ? 'Expenses in period' : isIncome ? 'Income in period' : 'Net cash flow'}</span><strong>{formatINR(total ?? 0)}</strong><small>{summary?.periodStart} to {summary?.periodEnd}</small></article>
        <article className="module-stat"><span>Total income</span><strong>{formatINR(summary?.totalIncome ?? 0)}</strong><small>Saved income transactions</small></article>
        <article className="module-stat"><span>Total expenses</span><strong>{formatINR(summary?.totalExpenses ?? 0)}</strong><small>Saved expense transactions</small></article>
        <article className="module-stat"><span>Transactions</span><strong>{(summary?.transactionCount ?? 0).toLocaleString('en-IN')}</strong><small>In selected period</small></article>
      </div>
      {page === 'Reports' ? <>
        <section className="panel module-panel workspace-panel"><div className="module-panel-heading"><div><p className="section-kicker">PERIOD BREAKDOWN</p><h2>Monthly report</h2></div></div><div className="workspace-ledger">{summary?.monthly.map((month) => <div className="workspace-ledger-row" key={month.month}><span className="workspace-ledger-icon">{month.month.slice(5)}</span><div><strong>{month.month}</strong><small>Income {formatINR(month.income)} · Expenses {formatINR(month.expenses)}</small></div><b>{formatINR(month.netCashFlow)}</b></div>)}</div></section>
        <section className="panel module-panel workspace-panel"><div className="module-panel-heading"><div><p className="section-kicker">SPENDING DETAIL</p><h2>Expenses by category</h2></div></div><div className="workspace-ledger">{summary?.expensesByCategory.map((item) => <div className="workspace-ledger-row" key={item.category}><span className="workspace-ledger-icon">{item.category.slice(0,1)}</span><div><strong>{item.category}</strong><small>Share of period spending</small></div><b>{formatINR(item.amount)}</b></div>)}{summary?.expensesByCategory.length === 0 && <p className="module-muted">No expenses recorded in this period.</p>}</div></section>
      </> : <div className="module-grid module-grid-main">
        <section className="panel module-panel workspace-panel trend-panel"><div className="module-panel-heading"><div><p className="section-kicker">LAST {months} MONTHS · INR</p><h2>Cash flow trend</h2></div></div><div className="module-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={summary?.monthly ?? []} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}><CartesianGrid stroke="var(--line)" strokeDasharray="3 5" vertical={false} /><XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fill: 'var(--muted)', fontSize: 11 }} /><YAxis tickLine={false} axisLine={false} tick={{ fill: 'var(--muted)', fontSize: 10 }} tickFormatter={(value) => `₹${Math.round(Number(value) / 1000)}k`} /><Tooltip formatter={(value) => formatINR(Number(value))} contentStyle={{ background: 'var(--surface-2)', border: '1px solid var(--line)', borderRadius: 8, color: 'var(--text)' }} /><Bar dataKey="income" name="Income" fill="var(--green)" radius={[4, 4, 0, 0]} /><Bar dataKey="expenses" name="Expenses" fill="var(--orange)" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div></section>
        <section className="panel module-panel workspace-panel"><div className="module-panel-heading"><div><p className="section-kicker">CATEGORY ANALYSIS</p><h2>Expense concentration</h2></div></div><div className="workspace-ledger">{summary?.expensesByCategory.map((item) => <div className="workspace-ledger-row" key={item.category}><span className="workspace-ledger-icon">{item.category.slice(0,1)}</span><div><strong>{item.category}</strong><small>{summary.totalExpenses ? `${Math.round(item.amount / summary.totalExpenses * 100)}% of period expenses` : 'No expense share'}</small></div><b>{formatINR(item.amount)}</b></div>)}{summary?.expensesByCategory.length === 0 && <p className="module-muted">No expenses recorded in this period.</p>}</div></section>
      </div>}      <section className="panel module-panel workspace-panel"><div className="module-panel-heading"><div><p className="section-kicker">MONTHLY TOTALS</p><h2>{page === 'Reports' ? 'Report totals by month' : 'Cash flow by month'}</h2></div></div><div className="workspace-ledger">{summary?.monthly.map((month) => <div className="workspace-ledger-row" key={`summary-${month.month}`}><span className="workspace-ledger-icon">{month.month.slice(5)}</span><div><strong>{month.month}</strong><small>Income {formatINR(month.income)} · Expenses {formatINR(month.expenses)}</small></div><b>{formatINR(month.netCashFlow)}</b></div>)}</div></section>
    </>}
  </div>
}
