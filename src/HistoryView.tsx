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
  const [searchOpen, setSearchOpen] = useState(false)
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
  return <div className="content sanctuary-content history-content">
    <div className="history-toolbar">
      <div className="history-heading"><span className="library-heading-icon"><Icon name="history" size={22}/></span><h1>History</h1></div>
      <div className="library-tools">
        <button className="library-tool-button" onClick={() => setSearchOpen(!searchOpen)} aria-label="Search history" aria-expanded={searchOpen}><Icon name="search" size={22}/></button>
        {!!books?.length && <button className="library-tool-button" onClick={() => setConfirm(!confirm)} aria-label="Clear all history" title="Clear all history"><Icon name="trash" size={21}/></button>}
      </div>
    </div>
    {searchOpen && <label className="history-search search-field"><Icon name="search" size={18}/><input autoFocus type="search" placeholder="Search history" value={query} onChange={e => setQuery(e.target.value)}/></label>}
    {confirm && <div className="book-confirm">Clear history? Books stay in your library. <button className="translation-button danger" onClick={() => remove((books ?? []).map(book => book.id))}>Clear</button> <button className="translation-button" onClick={() => setConfirm(false)}>Cancel</button></div>}
    {error && <p className="error" role="alert">{error}</p>}
    {books === null ? <p className="empty">Loading history…</p> : !filtered.length ? <p className="empty sanctuary-empty">No matching reading history yet.</p> :
      [...groups].map(([day, items]) => <section className="history-group" key={day}><h2>{day}</h2>{items.map(book =>
        <article className="history-entry" key={book.id}><button className="history-open" disabled={busy} onClick={() => onOpen(book.id)}>
          <Thumbnail book={book}/><span><strong>{book.title}</strong><small>Page {book.currentPage + 1} · {new Date(book.lastOpenedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</small></span>
        </button><button className="history-remove" onClick={() => remove([book.id])} aria-label={'Remove ' + book.title + ' from history'} title="Remove from history"><Icon name="trash" size={19}/></button></article>)}</section>)}
  </div>
}
