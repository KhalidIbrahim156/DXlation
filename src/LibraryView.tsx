import { useCallback, useEffect, useState } from 'react'
import { listBooks, removeBook, type BookSummary } from './library'
import { Icon } from './icons'
import { BookCover } from './BookCover'

type Props = {
  onOpen: (id: string) => void
  onAdd: () => void
  onRemoved: (id: string) => void
  busy: boolean
}

export function LibraryView({ onOpen, onAdd, onRemoved, busy }: Props) {
  const [books, setBooks] = useState<BookSummary[] | null>(null)
  const [error, setError] = useState('')
  const [confirm, setConfirm] = useState<string | null>(null)
  const [removing, setRemoving] = useState(false)
  const updateCover = useCallback((updated: BookSummary) => {
    setBooks(previous => previous?.map(book => book.id === updated.id
      ? { ...book, cover: updated.cover, coverSource: updated.coverSource } : book) ?? [])
  }, [])
  useEffect(() => {
    let active = true
    listBooks().then(items => { if (active) setBooks(items) })
      .catch(() => { if (active) { setError('Could not open the local library. Check browser storage permissions.'); setBooks([]) } })
    return () => { active = false }
  }, [])

  async function remove(id: string) {
    setRemoving(true); setError('')
    try {
      await removeBook(id)
      setBooks(previous => previous?.filter(book => book.id !== id) ?? [])
      setConfirm(null)
      onRemoved(id)
    } catch { setError('Could not remove this book. Please try again.') }
    finally { setRemoving(false) }
  }

  return <div className="content library-content">
    <div className="library-intro">
      <div className="intro"><div className="eyebrow"><span/> READING WORKSPACE</div><h1>Book library</h1><p>Your saved books and reading progress on this device.</p></div>
      <button className="browse" onClick={onAdd} disabled={busy}><Icon name="upload" size={17}/> Add PDF</button>
    </div>
    {error && <div className="error" role="alert">{error}</div>}
    {books === null ? <p className="empty">Loading library…</p> : books.length === 0
      ? <section className="library-empty"><span className="library-empty-icon"><Icon name="library" size={28}/></span>
          <h2>No books yet</h2><p>Add a PDF to save it here and resume reading later.</p>
          <button className="browse" onClick={onAdd} disabled={busy}><Icon name="upload" size={17}/> Add PDF</button>
        </section>
      : <div className="book-grid">{books.map(book => {
          const page = Math.min(Math.max(book.currentPage, 0), Math.max(0, book.pageCount - 1))
          const percent = book.pageCount > 1 ? Math.round(page / (book.pageCount - 1) * 100) : 100
          return <article className="book-card" key={book.id}>
            <BookCover book={book} onUpdate={updateCover}/>
            <div className="book-card-heading"><span className="type-badge">PDF</span></div>
            <h2 title={book.title}>{book.title}</h2>
            <p className="book-meta">Page {page + 1} of {book.pageCount}</p>
            <div className="book-progress" role="progressbar" aria-label="Reading position" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}><span style={{ width: percent + '%' }}/></div>
            {confirm === book.id
              ? <div className="book-confirm"><span>Remove the saved PDF and progress? Cached translations will remain.</span><div><button className="translation-button danger" disabled={removing} onClick={() => void remove(book.id)}>Remove</button><button className="translation-button" onClick={() => setConfirm(null)}>Cancel</button></div></div>
              : <div className="book-actions"><button className="browse" onClick={() => onOpen(book.id)} disabled={busy}>Resume <Icon name="right" size={16}/></button>
                  <button className="translation-button" onClick={() => setConfirm(book.id)}>Remove</button></div>}
          </article>
        })}</div>}
  </div>
}
