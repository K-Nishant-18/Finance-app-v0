export type DemoTransaction = {
  id: number
  description: string
  category: string
  accountName: string | null
  amount: number
  type: 'INCOME' | 'EXPENSE' | 'TRANSFER'
  transactionDate: string
  paymentMethod: string | null
  notes: string | null
  recurring: boolean
  subscription: boolean
  taxDeductible: boolean
}

export const demoDashboard = {
  periodStart: '2026-12-01',
  periodEnd: '2026-12-31',
  monthlyIncome: 245000,
  monthlyExpenses: 76840,
  netCashFlow: 168160,
  savingsRatePercent: 68.6,
  transactionCount: 12,
  recentTransactions: [
    { id: 1, description: 'Acme Studio salary', category: 'Salary', accountName: 'HDFC Savings', amount: 185000, type: 'INCOME' as const, transactionDate: '2026-12-01' },
    { id: 2, description: 'Cedar Apartments rent', category: 'Housing & utilities', accountName: 'HDFC Savings', amount: 24000, type: 'EXPENSE' as const, transactionDate: '2026-12-02' },
    { id: 3, description: 'BigBasket groceries', category: 'Food & dining', accountName: 'HDFC Millennia', amount: 2380, type: 'EXPENSE' as const, transactionDate: '2026-12-05' },
    { id: 4, description: 'Northstar freelance', category: 'Freelance', accountName: 'ICICI Salary', amount: 32000, type: 'INCOME' as const, transactionDate: '2026-12-08' },
  ],
}

export const demoAccounts = [
  { id: 1, name: 'HDFC Savings', type: 'BANK', institutionName: 'HDFC Bank', currency: 'INR', openingBalance: 218450, archived: false },
  { id: 2, name: 'ICICI Salary', type: 'BANK', institutionName: 'ICICI Bank', currency: 'INR', openingBalance: 123800, archived: false },
  { id: 3, name: 'HDFC Millennia', type: 'CREDIT_CARD', institutionName: 'HDFC Bank', currency: 'INR', openingBalance: -24840, archived: false },
  { id: 4, name: 'Zerodha Demat', type: 'DEMAT', institutionName: 'Zerodha', currency: 'INR', openingBalance: 1842350, archived: false },
]

export const demoCategories = [
  { id: 1, name: 'Housing & utilities', type: 'EXPENSE' as const, parentId: null, color: '#f59e0b', icon: 'home', archived: false },
  { id: 2, name: 'Food & dining', type: 'EXPENSE' as const, parentId: null, color: '#22c55e', icon: 'utensils', archived: false },
  { id: 3, name: 'Transport', type: 'EXPENSE' as const, parentId: null, color: '#3b82f6', icon: 'car', archived: false },
  { id: 4, name: 'Shopping', type: 'EXPENSE' as const, parentId: null, color: '#ef4444', icon: 'shopping-bag', archived: false },
  { id: 5, name: 'Salary', type: 'INCOME' as const, parentId: null, color: '#22c55e', icon: 'briefcase', archived: false },
  { id: 6, name: 'Freelance', type: 'INCOME' as const, parentId: null, color: '#3b82f6', icon: 'laptop', archived: false },
]

export const demoTransactions: DemoTransaction[] = [
  { id: 1, description: 'Acme Studio salary', category: 'Salary', accountName: 'HDFC Savings', amount: 185000, type: 'INCOME', transactionDate: '2026-12-01', paymentMethod: 'Bank transfer', notes: null, recurring: true, subscription: false, taxDeductible: false },
  { id: 2, description: 'Cedar Apartments rent', category: 'Housing & utilities', accountName: 'HDFC Savings', amount: 24000, type: 'EXPENSE', transactionDate: '2026-12-02', paymentMethod: 'Bank transfer', notes: null, recurring: true, subscription: false, taxDeductible: false },
  { id: 3, description: 'BigBasket groceries', category: 'Food & dining', accountName: 'HDFC Millennia', amount: 2380, type: 'EXPENSE', transactionDate: '2026-12-05', paymentMethod: 'Card', notes: null, recurring: false, subscription: false, taxDeductible: false },
  { id: 4, description: 'Northstar freelance', category: 'Freelance', accountName: 'ICICI Salary', amount: 32000, type: 'INCOME', transactionDate: '2026-12-08', paymentMethod: 'Bank transfer', notes: null, recurring: false, subscription: false, taxDeductible: false },
  { id: 5, description: 'Blue Tokai Coffee', category: 'Food & dining', accountName: 'HDFC Millennia', amount: 420, type: 'EXPENSE', transactionDate: '2026-12-09', paymentMethod: 'Card', notes: null, recurring: false, subscription: false, taxDeductible: false },
  { id: 6, description: 'Uber India', category: 'Transport', accountName: 'HDFC Millennia', amount: 685, type: 'EXPENSE', transactionDate: '2026-12-10', paymentMethod: 'Card', notes: null, recurring: false, subscription: false, taxDeductible: false },
  { id: 7, description: 'Monthly SIP', category: 'Investments', accountName: 'HDFC Savings', amount: 12000, type: 'TRANSFER', transactionDate: '2026-12-11', paymentMethod: 'Bank transfer', notes: null, recurring: true, subscription: false, taxDeductible: false },
  { id: 8, description: 'Savings interest', category: 'Interest & rewards', accountName: 'ICICI Salary', amount: 2400, type: 'INCOME', transactionDate: '2026-12-12', paymentMethod: 'Bank credit', notes: null, recurring: false, subscription: false, taxDeductible: false },
  { id: 9, description: 'Lumen Co. consulting', category: 'Freelance', accountName: 'ICICI Salary', amount: 25600, type: 'INCOME', transactionDate: '2026-12-14', paymentMethod: 'Bank transfer', notes: null, recurring: false, subscription: false, taxDeductible: false },
  { id: 10, description: 'Health insurance', category: 'Health & wellness', accountName: 'HDFC Savings', amount: 18000, type: 'EXPENSE', transactionDate: '2026-12-15', paymentMethod: 'Bank transfer', notes: null, recurring: false, subscription: false, taxDeductible: true },
  { id: 11, description: 'Electricity and internet', category: 'Housing & utilities', accountName: 'HDFC Savings', amount: 4200, type: 'EXPENSE', transactionDate: '2026-12-16', paymentMethod: 'UPI', notes: null, recurring: false, subscription: false, taxDeductible: false },
  { id: 12, description: 'Weekend trip', category: 'Travel', accountName: 'HDFC Millennia', amount: 27155, type: 'EXPENSE', transactionDate: '2026-12-18', paymentMethod: 'Card', notes: null, recurring: false, subscription: false, taxDeductible: false },
]
