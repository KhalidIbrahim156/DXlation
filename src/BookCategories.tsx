import { useState } from 'react'
import { bookCategories, type BookSummary } from './library'

export function BookCategories({ book, options, onChange, onCreate }: {
  book: BookSummary; options: string[]; onChange: (names: string[]) => Promise<void>; onCreate: (name: string) => boolean
}) {
  const [name, setName] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const selected = bookCategories(book)
  async function change(names: string[]) {
    setSaving(true); setError('')
    try { await onChange(names) }
    catch { setError('Could not save categories.') }
    finally { setSaving(false) }
  }
  return <section className="profile-section book-categories-editor">
    <h3>Categories</h3><p>Select one or more categories for this book.</p>
    <div className="book-category-chips">{options.filter(option => option !== 'Uncategorized').map(option =>
      <button key={option} type="button" aria-pressed={selected.includes(option)} disabled={saving}
        onClick={() => void change(selected.includes(option) ? selected.filter(item => item !== option) : [...selected, option])}>{option}</button>)}
    </div>
    <form className="category-form" onSubmit={event => {
      event.preventDefault()
      const next = name.trim().slice(0, 40)
      if (next && onCreate(next)) { setName(''); void change([...new Set([...selected, next])]) }
      else if (next) setError('Choose a different category name.')
    }}><input aria-label="New category name" placeholder="New category" maxLength={40} value={name} onChange={event => setName(event.target.value)}/>
      <button className="browse" disabled={saving || !name.trim()}>Add category</button></form>
    {error && <p role="alert" className="error">{error}</p>}
  </section>
}
