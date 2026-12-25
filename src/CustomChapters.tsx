import { useState } from 'react'
import { getBook, saveCustomChapter, type BookSummary } from './library'
import { Icon } from './icons'

export function CustomChapters({ book, onUpdate }: { book: BookSummary; onUpdate: (book: BookSummary) => void }) {
  const [editing, setEditing] = useState<number | 'new' | null>(null)
  const [title, setTitle] = useState('')
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function edit(index: number | 'new') {
    setError('')
    if (index === 'new') { setTitle(''); setText(''); setEditing('new'); return }
    setBusy(true)
    try {
      const saved = await getBook(book.id)
      if (!saved?.chapters?.[index]) throw new Error('Chapter not found.')
      setTitle(saved.chapters[index].title); setText(saved.pages[index] ?? ''); setEditing(index)
    } catch { setError('Could not load this chapter.') }
    finally { setBusy(false) }
  }
  async function save() {
    if (!title.trim() || !text.trim() || editing === null) return
    setBusy(true); setError('')
    try {
      const updated = await saveCustomChapter(book.id, editing === 'new' ? null : editing, title, text)
      onUpdate(updated); setEditing(null)
    } catch { setError('Could not save this chapter.') }
    finally { setBusy(false) }
  }
  return <section className="profile-section custom-chapters">
    <h3>Chapters</h3>
    {!!book.chapters?.length && <div className="custom-chapter-list">{book.chapters.map((chapter, index) =>
      <div key={index}><span>{index + 1}. {chapter.title}</span><button className="translation-button" disabled={busy} onClick={() => void edit(index)}>Edit</button></div>)}</div>}
    {editing !== null ? <form className="custom-chapter-form" onSubmit={event => { event.preventDefault(); void save() }}>
      <label>Chapter title<input required maxLength={200} value={title} onChange={event => setTitle(event.target.value)}/></label>
      <label>Chapter text<textarea required rows={7} value={text} onChange={event => setText(event.target.value)} placeholder="Paste or write the English chapter text"/></label>
      <div className="book-actions"><button className="browse" disabled={busy || !title.trim() || !text.trim()}>Save chapter</button>
        <button type="button" className="translation-button" onClick={() => setEditing(null)}>Cancel</button></div>
    </form> : <button className="translation-button" disabled={busy} onClick={() => void edit('new')}><Icon name="file" size={16}/> Add chapter</button>}
    {error && <p role="alert" className="error">{error}</p>}
  </section>
}
