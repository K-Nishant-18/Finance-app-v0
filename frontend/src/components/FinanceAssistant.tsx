import { useRef, useState, type FormEvent } from 'react'
import { Bot, LoaderCircle, MessageCircle, Send, Sparkles, Trash2, X } from 'lucide-react'
import { apiTextStream } from '../lib/api'

type Message = { role: 'user' | 'assistant'; content: string }

export function FinanceAssistant() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const endRef = useRef<HTMLDivElement>(null)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const content = input.trim()
    if (!content || pending) return

    const nextMessages = [...messages.slice(-14), { role: 'user' as const, content }]
    setMessages([...nextMessages, { role: 'assistant', content: '' }])
    setInput('')
    setError('')
    setPending(true)

    try {
      const response = await apiTextStream('/api/v1/finance-ai/chat', { messages: nextMessages })
      if (!response.body) throw new Error('The assistant returned an empty response.')
      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      while (true) {
        const { value, done } = await reader.read()
        if (done) break
        const chunk = decoder.decode(value, { stream: true })
        setMessages((current) => current.map((message, index) => index === current.length - 1
          ? { ...message, content: message.content + chunk }
          : message))
      }
      const remainder = decoder.decode()
      if (remainder) setMessages((current) => current.map((message, index) => index === current.length - 1
        ? { ...message, content: message.content + remainder }
        : message))
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'The assistant is unavailable right now.'
      setError(message)
      setMessages((current) => current.at(-1)?.content ? current : current.slice(0, -1))
    } finally {
      setPending(false)
      requestAnimationFrame(() => endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }))
    }
  }

  return <div className="assistant-dock">
    {open && <section className="assistant-panel" role="dialog" aria-modal="false" aria-labelledby="assistant-title">
      <header className="assistant-header"><span className="assistant-mark"><Sparkles size={16} /></span><div><strong id="assistant-title">Finance assistant</strong><small>Claude · grounded in your transactions</small></div><button type="button" className="assistant-icon-button" aria-label="Start a new conversation" onClick={() => { setMessages([]); setError('') }}><Trash2 size={15} /></button><button type="button" className="assistant-icon-button" aria-label="Close assistant" onClick={() => setOpen(false)}><X size={17} /></button></header>
      <div className="assistant-messages" aria-live="polite" aria-relevant="additions text">
        {messages.length === 0 && <div className="assistant-welcome"><Bot size={22} /><strong>Ask about your money</strong><p>Try “How much did I spend by category this month?” or ask for a transaction draft.</p></div>}
        {messages.map((message, index) => <article className={`assistant-message assistant-message-${message.role}`} key={`${index}-${message.role}`}><span>{message.role === 'user' ? 'You' : 'Assistant'}</span><p>{message.content || (pending && index === messages.length - 1 ? 'Thinking…' : '')}</p></article>)}
        {pending && <span className="assistant-streaming"><LoaderCircle size={13} /> Working with your private transaction data</span>}
        {error && <p className="assistant-error" role="alert">{error}</p>}
        <div ref={endRef} />
      </div>
      <form className="assistant-form" onSubmit={submit}><label className="sr-only" htmlFor="assistant-message">Ask the finance assistant</label><textarea id="assistant-message" value={input} onChange={(event) => setInput(event.target.value)} placeholder="Ask a question about your finances…" maxLength={1200} rows={2} disabled={pending} /><button type="submit" aria-label="Send message" disabled={pending || !input.trim()}>{pending ? <LoaderCircle size={16} className="assistant-spinner" /> : <Send size={16} />}</button></form>
      <p className="assistant-disclaimer">AI can make mistakes. Verify figures in your records; this is not tax or investment advice.</p>
    </section>}
    <button type="button" className="assistant-launcher" aria-expanded={open} aria-label={open ? 'Close finance assistant' : 'Open finance assistant'} onClick={() => setOpen((value) => !value)}>{open ? <X size={20} /> : <MessageCircle size={20} />}<span>{open ? 'Close' : 'Ask AI'}</span></button>
  </div>
}
