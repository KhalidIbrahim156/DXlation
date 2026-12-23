import { useEffect, useState } from 'react'
import { listBooks, type BookSummary } from './library'
import { hideHistory, historyDay, historyVisible } from './reading-history'
import { Icon } from './icons'

function Thumbnail({ book }: { book: BookSummary }) {
  const [url, setUrl] = useState('')
  useEffect(() => {
    if (!book.cover) { setUrl(''); return }
    const objectUrl = URL.createObjectURL(book.cover); setUrl(objectUrl)
    return () => URL.revokeObjectURL(objectUrl)
  }, [book.cover])
  return <span className="history-cover">{url ? <img src={url} alt=""/> : <Icon name="book" size={27}/>}</span>
}

export function HistoryView({ onOpen, busy }: { onOpen: (id: string) => void; busy: boolean }) {
  const [books, setBooks] = useState<BookSummary[] | null>(null)
  const [query, setQuery] = useState('')
  const [confirm, setConfirm] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    listBooks().then(items => { if (active) setBooks(items.filter(book => historyVisible(book.id))) })
      .catch(() => { if (active) { setError('Could not load reading history.'); setBooks([]) } })
    return () => { active = false }
  }, [])
  function remove(ids: string[]) {
    try { hideHistory(ids); setBooks(items => items?.filter(book => !ids.includes(book.id)) ?? []); setConfirm(false); setError('') }
    catch { setError('Could not update reading history.') }
  }
  const filtered = books?.filter(book => book.title.toLowerCase().includes(query.trim().toLowerCase())) ?? []
  const groups = new Map<string, BookSummary[]>()
  filtered.forEach(book => { const day = historyDay(book.lastOpenedAt); groups.set(day, [...(groups.get(day) ?? []), book]) })
  return <div className="content sanctuary-content">
    <div className="intro sanctuary-intro"><div className="eyebrow">READING JOURNAL</div><h1>History</h1><p>Return to the books you opened recently.</p></div>
    <div className="collection-tools"><label className="search-field"><Icon name="search" size={18}/><input type="search" placeholder="Search history" value={query} onChange={e => setQuery(e.target.value)}/></label>
      {!!books?.length && <button className="translation-button" onClick={() => setConfirm(!confirm)}>Clear history</button>}</div>
    {confirm && <div className="book-confirm">Clear history? Books stay in your library. <button className="translation-button danger" onClick={() => remove((books ?? []).map(book => book.id))}>Clear</button> <button className="translation-button" onClick={() => setConfirm(false)}>Cancel</button></div>}
    {error && <p className="error" role="alert">{error}</p>}
    {books === null ? <p className="empty">Loading history…</p> : !filtered.length ? <p className="empty sanctuary-empty">No matching reading history yet.</p> :
      [...groups].map(([day, items]) => <section className="history-group" key={day}><h2>{day}</h2>{items.map(book =>
        <article className="history-entry" key={book.id}><button className="history-open" disabled={busy} onClick={() => onOpen(book.id)}>
          <Thumbnail book={book}/><span><strong>{book.title}</strong><small>Page {book.currentPage + 1} · {new Date(book.lastOpenedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</small></span>
        </button><button className="translation-button" onClick={() => remove([book.id])} aria-label={'Remove ' + book.title + ' from history'}>Remove</button></article>)}</section>)}
  </div>
}
