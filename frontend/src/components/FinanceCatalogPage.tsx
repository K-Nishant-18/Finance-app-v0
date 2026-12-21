import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Archive, Landmark, Plus, Tags, X } from 'lucide-react'
import { apiRequest } from '../lib/api'
import { demoAccounts, demoCategories } from '../lib/demo-data'
import { formatINR } from '../lib/format'

type CatalogPageProps = { page: 'Accounts' | 'Categories & Tags'; accessToken: string; onToast: (message: string) => void; demoMode: boolean }
type Account = { id: number; name: string; type: string; institutionName: string | null; currency: string; openingBalance: number; archived: boolean }
type Category = { id: number; name: string; type: 'INCOME' | 'EXPENSE'; parentId: number | null; color: string | null; icon: string | null; archived: boolean }

const accountTypes = ['BANK', 'CREDIT_CARD', 'CASH', 'DEMAT', 'WALLET', 'OTHER']

export function FinanceCatalogPage({ page, accessToken, onToast, demoMode }: CatalogPageProps) {
  const queryClient = useQueryClient()
  const isAccounts = page === 'Accounts'
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [name, setName] = useState('')
  const [accountType, setAccountType] = useState('BANK')
  const [institution, setInstitution] = useState('')
  const [currency, setCurrency] = useState('INR')
  const [balance, setBalance] = useState('')
  const [categoryType, setCategoryType] = useState<'INCOME' | 'EXPENSE'>('EXPENSE')
  const [color, setColor] = useState('#f59e0b')
  const [icon, setIcon] = useState('')
  const [parentId, setParentId] = useState('')
  const [formError, setFormError] = useState('')
  const endpoint = isAccounts ? '/api/v1/accounts' : '/api/v1/categories'
  const query = useQuery({
    queryKey: [isAccounts ? 'accounts' : 'categories', demoMode ? 'demo' : accessToken],
    queryFn: () => apiRequest<(Account | Category)[]>(endpoint),
    enabled: !demoMode,
    initialData: demoMode ? isAccounts ? demoAccounts : demoCategories : undefined,
  })
  const entries = query.data ?? []
  const accounts = isAccounts ? (entries as Account[]) : []
  const categories = !isAccounts ? (entries as Category[]) : []

  const save = useMutation({
    mutationFn: (input: { path: string; method: 'POST' | 'PUT'; payload: object }) => apiRequest(input.path, {
      method: input.method,
      body: JSON.stringify(input.payload),
    }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: [isAccounts ? 'accounts' : 'categories'] })
      setDialogOpen(false)
      onToast(`${isAccounts ? 'Account' : 'Category'} saved.`)
    },
    onError: (error) => setFormError(error instanceof Error ? error.message : 'Unable to save this item.'),
  })
  const archive = useMutation({
    mutationFn: (id: number) => apiRequest(`${endpoint}/${id}`, { method: 'DELETE' }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: [isAccounts ? 'accounts' : 'categories'] })
      onToast(`${isAccounts ? 'Account' : 'Category'} archived.`)
    },
    onError: (error) => onToast(error instanceof Error ? error.message : 'Unable to archive this item.'),
  })

  const reset = () => {
    setEditingId(null); setName(''); setAccountType('BANK'); setInstitution(''); setCurrency('INR');
    setBalance(''); setCategoryType('EXPENSE'); setColor('#f59e0b'); setIcon(''); setParentId(''); setFormError('')
  }
  const openNew = () => { if (demoMode) return; reset(); setDialogOpen(true) }
  const openEdit = (entry: Account | Category) => {
    if (demoMode) return
    setEditingId(entry.id); setName(entry.name); setFormError('')
    if ('openingBalance' in entry) {
      setAccountType(entry.type); setInstitution(entry.institutionName ?? ''); setCurrency(entry.currency); setBalance(String(entry.openingBalance))
    } else {
      setCategoryType(entry.type); setColor(entry.color ?? '#f59e0b'); setIcon(entry.icon ?? ''); setParentId(entry.parentId?.toString() ?? '')
    }
    setDialogOpen(true)
  }
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setFormError('')
    if (demoMode) return
    if (!name.trim()) { setFormError('Enter a name.'); return }
    const payload = isAccounts
      ? { name: name.trim(), type: accountType, institutionName: institution.trim() || null, currency: currency.trim().toUpperCase(), openingBalance: Number(balance || 0), archived: false }
      : { name: name.trim(), type: categoryType, parentId: parentId ? Number(parentId) : null, color, icon: icon.trim() || null, archived: false }
    const path = editingId === null ? endpoint : `${endpoint}/${editingId}`
    save.mutate({ path, method: editingId === null ? 'POST' : 'PUT', payload })
  }

  return <div className="module-page">
    <div className="module-heading"><div><p className="eyebrow">{isAccounts ? 'YOUR FINANCIAL ACCOUNTS' : 'PERSONALIZE YOUR CATEGORIES'}</p><h1>{isAccounts ? 'Accounts' : 'Categories'}</h1><p>{demoMode ? 'Browse illustrative sample records. They cannot be changed.' : isAccounts ? 'Manage the accounts used to organize your financial activity.' : 'Create and organize income and expense categories for your transactions.'}</p></div><button className="primary-button" onClick={openNew} disabled={demoMode} title={demoMode ? 'Sample data is read-only' : undefined}><Plus size={15} />{isAccounts ? 'Add account' : 'Add category'}</button></div>
    <div className="module-stats">
      <article className="module-stat module-stat-primary"><span>{isAccounts ? 'Accounts' : 'Categories'}</span><strong>{entries.length}</strong><small>{demoMode ? 'Illustrative sample data' : 'Saved to your private account'}</small></article>
      {isAccounts ? <><article className="module-stat"><span>Opening balances</span><strong>{formatINR(accounts.reduce((sum, item) => sum + Number(item.openingBalance), 0))}</strong><small>Across listed accounts</small></article><article className="module-stat"><span>Bank & cash</span><strong>{accounts.filter((item) => ['BANK', 'CASH', 'WALLET'].includes(item.type)).length}</strong><small>{demoMode ? 'Illustrative records' : 'Liquid account records'}</small></article><article className="module-stat"><span>Archived</span><strong>{accounts.filter((item) => item.archived).length}</strong><small>Excluded from active lists</small></article></> : <><article className="module-stat"><span>Expense categories</span><strong>{categories.filter((item) => item.type === 'EXPENSE').length}</strong><small>{demoMode ? 'Illustrative records' : 'Available for spending'}</small></article><article className="module-stat"><span>Income categories</span><strong>{categories.filter((item) => item.type === 'INCOME').length}</strong><small>{demoMode ? 'Illustrative records' : 'Available for income'}</small></article><article className="module-stat"><span>Archived</span><strong>{categories.filter((item) => item.archived).length}</strong><small>Preserved for history</small></article></>}
    </div>
    <section className="panel module-panel"><div className="module-panel-heading"><div><p className="section-kicker">{demoMode ? 'ILLUSTRATIVE · READ-ONLY' : 'PRIVATE · LIVE DATA'}</p><h2>{isAccounts ? 'Your accounts' : 'Your categories'}</h2></div>{isAccounts ? <Landmark size={18} /> : <Tags size={18} />}</div>
      {query.isPending && <p className="transaction-state" role="status">Loading your {isAccounts ? 'accounts' : 'categories'}…</p>}
      {query.isError && <div className="transaction-state transaction-state-error" role="alert"><span>{query.error instanceof Error ? query.error.message : 'Could not load your data.'}</span><button className="secondary-button" onClick={() => void query.refetch()}>Try again</button></div>}
      {!query.isPending && !query.isError && entries.length === 0 && <div className="transaction-state"><p>No {isAccounts ? 'accounts' : 'categories'} yet. Add your first one to start organizing your finance data.</p><button className="secondary-button" onClick={openNew}><Plus size={14} /> Add {isAccounts ? 'account' : 'category'}</button></div>}
      {isAccounts && accounts.length > 0 && <div className="table-wrap"><table className="finance-table"><thead><tr><th>Account</th><th>Type</th><th>Institution</th><th>Currency</th><th>Opening balance</th><th>Status</th><th /></tr></thead><tbody>{accounts.map((item) => <tr key={item.id}><td><strong>{item.name}</strong></td><td>{item.type.replaceAll('_', ' ').toLowerCase()}</td><td>{item.institutionName ?? '—'}</td><td>{item.currency}</td><td>{formatINR(item.openingBalance)}</td><td><span className="category-chip">{item.archived ? 'Archived' : 'Active'}</span></td><td><button className="text-action" onClick={() => openEdit(item)} disabled={demoMode}>Edit</button>{!item.archived && <button className="icon-button" aria-label={`Archive ${item.name}`} onClick={() => archive.mutate(item.id)} disabled={demoMode}><Archive size={14} /></button>}</td></tr>)}</tbody></table></div>}
      {!isAccounts && categories.length > 0 && <div className="table-wrap"><table className="finance-table"><thead><tr><th>Category</th><th>Type</th><th>Parent</th><th>Status</th><th /></tr></thead><tbody>{categories.map((item) => <tr key={item.id}><td><span className="category-chip">{item.name}</span></td><td>{item.type.toLowerCase()}</td><td>{categories.find((parent) => parent.id === item.parentId)?.name ?? '—'}</td><td><span className="category-chip">{item.archived ? 'Archived' : 'Active'}</span></td><td><button className="text-action" onClick={() => openEdit(item)} disabled={demoMode}>Edit</button>{!item.archived && <button className="icon-button" aria-label={`Archive ${item.name}`} onClick={() => archive.mutate(item.id)} disabled={demoMode}><Archive size={14} /></button>}</td></tr>)}</tbody></table></div>}
    </section>
    {dialogOpen && <div className="finance-dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setDialogOpen(false) }}><section className="finance-dialog" role="dialog" aria-modal="true" aria-labelledby="catalog-dialog-title"><header className="finance-dialog-header"><div><p className="section-kicker">PRIVATE FINANCE DATA</p><h2 id="catalog-dialog-title">{editingId === null ? 'Add' : 'Edit'} {isAccounts ? 'account' : 'category'}</h2></div><button className="icon-button" aria-label="Close" onClick={() => setDialogOpen(false)}><X size={17} /></button></header><form className="transaction-form" onSubmit={submit}><label>Name<input autoFocus value={name} onChange={(event) => setName(event.target.value)} maxLength={isAccounts ? 120 : 80} required /></label>{isAccounts ? <><label>Account type<select value={accountType} onChange={(event) => setAccountType(event.target.value)}>{accountTypes.map((type) => <option value={type} key={type}>{type.replaceAll('_', ' ').toLowerCase()}</option>)}</select></label><label>Institution<input value={institution} onChange={(event) => setInstitution(event.target.value)} maxLength={120} /></label><div className="transaction-form-row"><label>Currency<input value={currency} onChange={(event) => setCurrency(event.target.value)} pattern="[A-Za-z]{3}" maxLength={3} required /></label><label>Opening balance<input type="number" step="0.01" value={balance} onChange={(event) => setBalance(event.target.value)} /></label></div></> : <><label>Category type<select value={categoryType} onChange={(event) => setCategoryType(event.target.value as typeof categoryType)}><option value="EXPENSE">Expense</option><option value="INCOME">Income</option></select></label><label>Parent category<select value={parentId} onChange={(event) => setParentId(event.target.value)}><option value="">No parent</option>{categories.filter((item) => item.id !== editingId && item.type === categoryType).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><div className="transaction-form-row"><label>Color<input type="color" value={color} onChange={(event) => setColor(event.target.value)} /></label><label>Icon label<input value={icon} onChange={(event) => setIcon(event.target.value)} maxLength={40} /></label></div></>}{formError && <p className="transaction-form-error" role="alert">{formError}</p>}<footer><button type="button" className="secondary-button" onClick={() => setDialogOpen(false)}>Cancel</button><button type="submit" className="primary-button" disabled={save.isPending}><Plus size={14} />{save.isPending ? 'Saving…' : 'Save'}</button></footer></form></section></div>}
  </div>
}
