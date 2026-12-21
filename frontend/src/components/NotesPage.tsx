import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { FileText, Plus, Search, Trash2 } from 'lucide-react'
import { deleteNote, listNotes, saveNote, type FinanceNote } from '../lib/api'

function formatNoteDate(value: string) { return new Intl.DateTimeFormat('en-IN', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(value)) }

export function NotesPage({ demoMode }: { demoMode: boolean }) {
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [query, setQuery] = useState('')
  const client = useQueryClient()
  const noteQuery = useQuery({ queryKey: ['notes'], queryFn: listNotes, enabled: !demoMode })
  const notes: FinanceNote[] = noteQuery.data ?? []
  const saveMutation = useMutation({ mutationFn: ({ id, title, content }: { id: number | null; title: string; content: string }) => saveNote(id, { title, content }), onSuccess: async (note, input) => { await client.invalidateQueries({ queryKey: ['notes'] }); if (input.id === null) setSelectedId(note.id) } })
  const removeMutation = useMutation({ mutationFn: deleteNote, onSuccess: async () => { await client.invalidateQueries({ queryKey: ['notes'] }); setSelectedId(null) } })
  const selected = notes.find((note) => note.id === selectedId) ?? null
  const filtered = useMemo(() => notes.filter((note) => `${note.title} ${note.content}`.toLowerCase().includes(query.trim().toLowerCase())), [notes, query])
  const update = (field: 'title' | 'content', value: string) => { if (!selected) return; saveMutation.mutate({ id: selected.id, title: field === 'title' ? value : selected.title, content: field === 'content' ? value : selected.content }) }
  return <section className="notes-page" aria-label="Personal notes">
    <header className="notes-heading"><div><p className="eyebrow">A QUIET PLACE TO THINK</p><h1>Notes</h1><p>Keep the small details that help you stay on top of your money.</p></div><button className="primary-button" disabled={demoMode || saveMutation.isPending} onClick={() => saveMutation.mutate({ id: null, title: '', content: '' })}><Plus size={15} /> New note</button></header>
    {demoMode && <p className="notes-session-note">Notes are unavailable in the read-only demo.</p>}
    {noteQuery.isError && <p role="alert" className="transaction-state-error">Could not load your notes. <button className="secondary-button" onClick={() => void noteQuery.refetch()}>Try again</button></p>}
    <div className="notes-workspace"><aside className="notes-list-panel" aria-label="Notes list"><div className="notes-list-header"><span>{notes.length} {notes.length === 1 ? 'note' : 'notes'}</span><label className="notes-search"><Search size={14} /><input aria-label="Search notes" placeholder="Search notes" value={query} onChange={(event) => setQuery(event.target.value)} /></label></div><div className="notes-list">{filtered.map((note) => <button key={note.id} className={`notes-list-item ${note.id === selectedId ? 'notes-list-item-active' : ''}`} onClick={() => setSelectedId(note.id)}><span className="notes-list-item-title">{note.title.trim() || 'Untitled note'}</span><span className="notes-list-item-preview">{note.content.trim() || 'No additional text'}</span><span className="notes-list-item-date">Edited {formatNoteDate(note.updatedAt)}</span></button>)}{filtered.length === 0 && <div className="notes-empty-list"><FileText size={19} /><strong>{query ? 'No matching notes' : 'Nothing written yet'}</strong><span>{query ? 'Try another search.' : 'Create a note to get started.'}</span></div>}</div></aside>
    <main className="notes-editor-panel">{selected ? <><div className="notes-editor-toolbar"><span>Created {formatNoteDate(selected.createdAt)} · Edited {formatNoteDate(selected.updatedAt)}</span><button className="notes-delete-button" onClick={() => removeMutation.mutate(selected.id)} disabled={removeMutation.isPending}><Trash2 size={15} /><span>Delete</span></button></div><label className="sr-only" htmlFor="note-title">Note title</label><input id="note-title" className="notes-title-input" value={selected.title} onChange={(event) => update('title', event.target.value)} placeholder="Untitled note" maxLength={120} /><label className="sr-only" htmlFor="note-content">Note content</label><textarea id="note-content" className="notes-content-input" value={selected.content} onChange={(event) => update('content', event.target.value)} placeholder="Start writing…" maxLength={12000} /><div className="notes-editor-footer"><span>{saveMutation.isPending ? 'Saving…' : saveMutation.isError ? 'Save failed' : 'Saved to your account'}</span><span>{selected.content.length.toLocaleString('en-IN')} / 12,000</span></div></> : <div className="notes-editor-empty"><span><FileText size={19} /></span><strong>Select a note to continue</strong><p>Or create a new note to capture a thought.</p><button className="secondary-button" onClick={() => saveMutation.mutate({ id: null, title: '', content: '' })}><Plus size={14} /> Create a note</button></div>}</main></div>
  </section>
}
