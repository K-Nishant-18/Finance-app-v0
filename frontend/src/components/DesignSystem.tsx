import { useState } from 'react'
import { Activity, ArrowUpRight, Check, Download, Lightbulb, Plus, ShieldCheck } from 'lucide-react'
import { formatCompactINR } from '../lib/format'

const swatches = [
  { name: 'Canvas', token: '--bg', value: '#0B0D0C' },
  { name: 'Surface', token: '--surface', value: '#121513' },
  { name: 'Raised', token: '--surface-2', value: '#181C19' },
  { name: 'Primary', token: '--orange', value: '#F59E0B' },
  { name: 'Positive', token: '--green', value: '#22C55E' },
  { name: 'Negative', token: '--red', value: '#EF4444' },
  { name: 'Information', token: '--blue', value: '#3B82F6' },
]

export function DesignSystem() {
  const [saved, setSaved] = useState(false)
  return <section className="design-system-page">
    <div className="welcome-row"><div><p className="eyebrow">FOUNDATION / UI KIT</p><h1>Design <span>system.</span></h1><p className="welcome-subtitle">Reusable foundations for a clearer money life.</p></div><button className="primary-button" onClick={() => setSaved((value) => !value)}>{saved ? <Check size={15} /> : <Plus size={15} />}{saved ? 'Saved to collection' : 'Save collection'}</button></div>
    <section className="ds-section"><div className="ds-heading"><div><p className="section-kicker">01 / COLOR</p><h2>Color tokens</h2></div><span>Theme-aware semantic palette</span></div><div className="ds-swatches">{swatches.map((color) => <article className="ds-swatch" key={color.token}><span className="ds-swatch-chip" style={{ background: `var(${color.token})` }} /><strong>{color.name}</strong><code>{color.value}</code></article>)}</div></section>
    <section className="ds-section"><div className="ds-heading"><div><p className="section-kicker">02 / TYPE</p><h2>Type scale</h2></div><span>Space Grotesk + DM Sans</span></div><div className="ds-type-samples"><div><span>DISPLAY / 32</span><strong className="ds-display">Your money, in focus.</strong></div><div><span>HEADING / 18</span><strong className="ds-heading-sample">A calmer way to plan.</strong></div><div><span>BODY / 14</span><p>Everyday money, made a little easier to understand and a lot easier to manage.</p></div><div><span>LABEL / 10</span><small className="ds-label-sample">MONTHLY SAVINGS RATE</small></div></div></section>
    <div className="ds-two-col"><section className="ds-section"><div className="ds-heading"><div><p className="section-kicker">03 / ACTIONS</p><h2>Buttons & states</h2></div></div><div className="ds-action-row"><button className="primary-button"><Plus size={15} /> New transaction</button><button className="ds-secondary-button"><Download size={15} /> Export data</button><button className="icon-button ds-demo-icon" aria-label="More actions"><ArrowUpRight size={18} /></button></div><div className="ds-chip-row"><span className="ds-chip chip-positive"><Check size={12} /> On track</span><span className="ds-chip chip-warning"><Activity size={12} /> Needs review</span><span className="ds-chip chip-neutral"><Lightbulb size={12} /> Recurring</span></div></section><section className="ds-section"><div className="ds-heading"><div><p className="section-kicker">04 / FEEDBACK</p><h2>Progress & loading</h2></div></div><div className="ds-progress-line"><div><span>Monthly budget</span><strong>64%</strong></div><span className="ds-progress-track"><i /></span></div><div className="ds-progress-line"><div><span>Savings goal</span><strong>82%</strong></div><span className="ds-progress-track progress-green"><i /></span></div><div className="ds-skeleton"><i /><span><b /><b /></span></div></section></div>
    <section className="ds-section"><div className="ds-heading"><div><p className="section-kicker">05 / COMPONENTS</p><h2>Financial summary</h2></div><span>Compact KPI card pattern</span></div><div className="ds-component-grid"><article className="ds-demo-card"><span>Monthly income</span><strong>{formatCompactINR(245000)}</strong><small className="positive">↑ 12.4% <span>vs. last month</span></small></article><article className="ds-demo-card"><span>Monthly spending</span><strong>{formatCompactINR(76840)}</strong><small className="positive">↓ 3.1% <span>vs. last month</span></small></article><article className="ds-demo-card"><span>Net worth</span><strong>{formatCompactINR(2473250)}</strong><small className="positive">↑ 8.2% <span>this quarter</span></small></article></div></section>
    <p className="ds-footnote"><ShieldCheck size={14} /> Money values use Indian number formatting and tabular numerals.</p>
  </section>
}
