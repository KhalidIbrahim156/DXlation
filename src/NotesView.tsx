import { useEffect, useState } from 'react'
import { deleteAnnotation, listAnnotations, type Annotation } from './annotations'
import { AnnotationEditor } from './AnnotationEditor'

export function NotesView({ onOpen, onChanged }: { onOpen: (entry: Annotation) => void; onChanged: () => void }) {
  const [entries, setEntries] = useState<Annotation[] | null>(null)
  const [editing, setEditing] = useState<Annotation | null>(null)
  const [confirm, setConfirm] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    let active = true
    listAnnotations().then(items => { if (active) setEntries(items) })
      .catch(() => { if (active) { setError('Could not load highlights.'); setEntries([]) } })
    return () => { active = false }
  }, [revision])
  function changed() { setRevision(n => n + 1); onChanged() }
  async function remove(id: string) {
    try { await deleteAnnotation(id); setConfirm(null); setError(''); changed() }
    catch { setError('Could not remove this highlight.') }
  }
  return <div className="content">
    <div className="intro"><div className="eyebrow"><span/> READING WORKSPACE</div><h1>Highlights and notes</h1>
      <p>Review passages you marked in your books and return to their pages.</p></div>
    {error && <div className="error" role="alert">{error}</div>}
    {entries === null ? <p className="empty">Loading highlights…</p> : entries.length === 0
      ? <section className="library-empty"><h2>No highlights yet</h2><p>Select a passage in the reader and choose Highlight / note.</p></section>
      : <div className="vocab-list">{entries.map(entry => <article className="vocab-card" key={entry.id}>
          <p className="word-meta">{entry.book} · Page {entry.page + 1}</p>
          <p className={'annotation-quote mark-' + entry.color} lang="en" dir="ltr">{entry.text}</p>
          {entry.note && <p className="word-context">{entry.note}</p>}
          <div className="book-actions">
            <button className="translation-button" onClick={() => onOpen(entry)}>Open page</button>
            <button className="translation-button" onClick={() => setEditing(entry)}>Edit</button>
            <button className="translation-button" onClick={() => setConfirm(entry.id)}>Remove</button>
          </div>
          {confirm === entry.id && <div className="book-confirm"><span>Remove this highlight and note?</span><div>
            <button className="translation-button danger" onClick={() => void remove(entry.id)}>Remove</button>
            <button className="translation-button" onClick={() => setConfirm(null)}>Cancel</button></div></div>}
        </article>)}</div>}
    {editing && <AnnotationEditor entry={editing} onClose={() => setEditing(null)} onChanged={changed}/>}
  </div>
}
