import { useCallback, useEffect, useRef, useState } from 'react'
import { bookCategories, createCustomBook, listBooks, removeBook, saveBookCategories, saveBookDisplayType, saveBookTitle, type BookSummary } from './library'
import { Icon } from './icons'
import { BookCover, type BookCoverActions } from './BookCover'
import { BookCategories } from './BookCategories'
import { CustomChapters } from './CustomChapters'

type Props = {
  onOpen: (id: string) => void
  onOpenChapters: (id: string) => void
  onOpenSearch: (id: string) => void
  onAdd: () => void
  onRemoved: (id: string) => void
  onTranslateAll: (id: string) => void
  profileId: string | null
  onProfileChange: (id: string | null) => void
  busy: boolean
}

export function LibraryView({ onOpen, onOpenChapters, onOpenSearch, onAdd, onRemoved, onTranslateAll, profileId, onProfileChange, busy }: Props) {
  const [books, setBooks] = useState<BookSummary[] | null>(null)
  const [error, setError] = useState('')
  const [confirm, setConfirm] = useState<string | null>(null)
  const [removing, setRemoving] = useState(false)
  const [query, setQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [sortOpen, setSortOpen] = useState(false)
  const [sort, setSort] = useState('recent')
  const [category, setCategory] = useState('All')
  const [customCategories, setCustomCategories] = useState<string[]>(() => {
    try { const value: unknown = JSON.parse(localStorage.getItem('dxlation-categories') ?? '[]'); return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [] }
    catch { return [] }
  })
  const [addingCategory, setAddingCategory] = useState(false)
  const [categoryName, setCategoryName] = useState('')
  const [creatingBook, setCreatingBook] = useState(false)
  const [bookTitle, setBookTitle] = useState('')
  const [creating, setCreating] = useState(false)
  const [editingTitle, setEditingTitle] = useState(false)
  const [editingCategories, setEditingCategories] = useState(false)
  const [editingType, setEditingType] = useState(false)
  const [typeDraft, setTypeDraft] = useState('')
  const [titleDraft, setTitleDraft] = useState('')
  const [savingTitle, setSavingTitle] = useState(false)
  const [titleError, setTitleError] = useState('')
  const [editMenuOpen, setEditMenuOpen] = useState(false)
  const editMenu = useRef<HTMLDivElement>(null)
  const coverActions = useRef<BookCoverActions>(null)
  useEffect(() => {
    if (!editMenuOpen) return
    const outside = (event: PointerEvent) => { if (!editMenu.current?.contains(event.target as Node)) setEditMenuOpen(false) }
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') setEditMenuOpen(false) }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape) }
  }, [editMenuOpen])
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
      onProfileChange(null)
      onRemoved(id)
    } catch { setError('Could not remove this book. Please try again.') }
    finally { setRemoving(false) }
  }

  const categories = [...new Set(['Uncategorized', ...customCategories, ...(books ?? []).flatMap(bookCategories)])]
  function registerCategory(name: string): boolean {
    if (!name || name.toLowerCase() === 'all' || name.toLowerCase() === 'uncategorized') return false
    const next = [...new Set([...customCategories, name])]
    try { localStorage.setItem('dxlation-categories', JSON.stringify(next)); setCustomCategories(next); return true }
    catch { setError('Could not save the category.'); return false }
  }
  function addCategory() {
    const name = categoryName.trim().slice(0, 40)
    if (!name || name.toLowerCase() === 'all') return
    if (registerCategory(name)) { setCategory(name); setAddingCategory(false); setCategoryName('') }
  }
  function updateBook(updated: BookSummary) {
    setBooks(items => items?.map(book => book.id === updated.id ? { ...book, ...updated } : book) ?? [])
  }
  async function categorize(book: BookSummary, names: string[]) {
    await saveBookCategories(book.id, names)
    updateBook({ ...book, categories: names, category: names[0] ?? 'Uncategorized' })
  }
  async function createBook() {
    if (!bookTitle.trim() || creating) return
    setCreating(true); setError('')
    try {
      const book = await createCustomBook(bookTitle)
      setBooks(items => [book, ...(items ?? [])]); setCreatingBook(false); setBookTitle(''); onProfileChange(book.id)
    } catch { setError('Could not create the custom book.') }
    finally { setCreating(false) }
  }
  async function renameBook(book: BookSummary) {
    const title = titleDraft.trim()
    if (!title || savingTitle) return
    setSavingTitle(true); setTitleError('')
    try {
      await saveBookTitle(book.id, title)
      setBooks(items => items?.map(item => item.id === book.id ? { ...item, title } : item) ?? [])
      setEditingTitle(false)
    } catch { setTitleError('Could not save the book title. Please try again.') }
    finally { setSavingTitle(false) }
  }
  async function changeType(book: BookSummary) {
    const displayType = typeDraft.trim()
    setSavingTitle(true); setTitleError('')
    try {
      await saveBookDisplayType(book.id, displayType)
      setBooks(items => items?.map(item => item.id === book.id ? { ...item, displayType } : item) ?? [])
      setEditingType(false)
    } catch { setTitleError('Could not save the book type. Please try again.') }
    finally { setSavingTitle(false) }
  }
  const visible = (books ?? []).filter(book => book.title.toLowerCase().includes(query.trim().toLowerCase()) &&
    (category === 'All' || (category === 'Uncategorized' ? !bookCategories(book).length : bookCategories(book).includes(category)))).sort((a, b) =>
      sort === 'title' ? a.title.localeCompare(b.title) : sort === 'added' ? b.addedAt - a.addedAt : b.lastOpenedAt - a.lastOpenedAt)

  const profile = books?.find(book => book.id === profileId)
  if (profile) {
    const currentPage = Math.min(Math.max(profile.currentPage, 0), Math.max(0, profile.pageCount - 1))
    const percent = profile.kind === 'custom' && !profile.chapters?.length ? 0 : profile.pageCount > 1 ? Math.round(currentPage / (profile.pageCount - 1) * 100) : 100
    return <div className="content library-content sanctuary-content profile-page">
      <section className="book-profile" aria-label={`${profile.title} book profile`}>
        <div className="profile-header">
          <button className="profile-back" onClick={() => { setEditingTitle(false); setEditingCategories(false); setEditingType(false); setConfirm(null); setEditMenuOpen(false); setTitleError(''); onProfileChange(null) }}><Icon name="left" size={18}/> Back to library</button>
          <div className="profile-edit-menu" ref={editMenu}>
            <button className="profile-edit-title translation-button" aria-expanded={editMenuOpen} onClick={() => setEditMenuOpen(!editMenuOpen)}><Icon name="edit" size={18}/> Edit</button>
            {editMenuOpen && <div className="profile-edit-options">
              <button onClick={() => { setTitleDraft(profile.title); setTitleError(''); setEditingTitle(true); setEditingCategories(false); setEditingType(false); setEditMenuOpen(false) }}><Icon name="edit" size={17}/> Edit title</button>
              <button onClick={() => { setEditMenuOpen(false); coverActions.current?.choose() }}><Icon name="upload" size={17}/> Change cover</button>
              <button onClick={() => { setEditingCategories(true); setEditingTitle(false); setEditingType(false); setEditMenuOpen(false) }}><Icon name="layers" size={17}/> Edit categories</button>
              <button onClick={() => { setTypeDraft(profile.displayType ?? ''); setTitleError(''); setEditingType(true); setEditingTitle(false); setEditingCategories(false); setEditMenuOpen(false) }}><Icon name="file" size={17}/> Edit type label</button>
              <button className="danger" onClick={() => { setConfirm(profile.id); setEditMenuOpen(false); setEditingTitle(false); setEditingType(false); setEditingCategories(false) }}><Icon name="trash" size={17}/> Remove book</button>
              {profile.kind !== 'custom' && profile.coverSource !== 'pdf' && <button onClick={() => { setEditMenuOpen(false); coverActions.current?.restorePdf() }}><Icon name="file" size={17}/> Use PDF cover</button>}
            </div>}
          </div>
        </div>
        {editingTitle && <form className="profile-title-form" onSubmit={event => { event.preventDefault(); void renameBook(profile) }}>
          <label>Book title<textarea autoFocus required rows={3} maxLength={200} value={titleDraft} onChange={event => setTitleDraft(event.target.value)}/></label>
          <div><button className="browse" disabled={savingTitle || !titleDraft.trim()}>{savingTitle ? 'Saving…' : 'Save'}</button>
            <button type="button" className="translation-button" disabled={savingTitle} onClick={() => setEditingTitle(false)}>Cancel</button></div>
          {titleError && <p className="error" role="alert">{titleError}</p>}
        </form>}
        {editingType && <form className="profile-title-form" onSubmit={event => { event.preventDefault(); void changeType(profile) }}>
          <label>Type label<input autoFocus maxLength={40} placeholder="e.g. Book" value={typeDraft} onChange={event => setTypeDraft(event.target.value)}/></label>
          <div><button className="browse" disabled={savingTitle}>Save</button><button type="button" className="translation-button" onClick={() => setEditingType(false)}>Cancel</button></div>
          {titleError && <p className="error" role="alert">{titleError}</p>}
        </form>}
        {confirm === profile.id && <div className="profile-category-panel book-confirm"><span>Remove this book and its progress? Cached translations will remain.</span>
          <div><button className="translation-button danger" disabled={removing} onClick={() => void remove(profile.id)}>Remove</button><button className="translation-button" onClick={() => setConfirm(null)}>Cancel</button></div>
          {error && <p className="error" role="alert">{error}</p>}
        </div>}
        {editingCategories && <div className="profile-category-panel">
          <BookCategories key={profile.id} book={profile} options={categories} onChange={names => categorize(profile, names)} onCreate={registerCategory}/>
          <button className="translation-button" onClick={() => setEditingCategories(false)}>Done</button>
        </div>}
        <div className="profile-cover profile-cover-open"><BookCover ref={coverActions} book={profile} onUpdate={updateCover} hideOptions/>
          <button className="cover-open-overlay" aria-label={profile.kind === 'custom' && !profile.chapters?.length ? 'Add a chapter to read' : 'Read book'} title="Read book" disabled={busy || (profile.kind === 'custom' && !profile.chapters?.length)} onClick={() => onOpen(profile.id)}><span>{profile.kind === 'custom' && !profile.chapters?.length ? 'Add chapter' : 'Read'}</span></button>
        </div>
        <div className="profile-details">{profile.displayType && <span className="type-badge">{profile.displayType}</span>}<h2>{profile.title}</h2>
          <div className="profile-progress"><p>{profile.kind === 'custom' && !profile.chapters?.length ? 'Add a chapter to start reading' : `Reading progress · page ${currentPage + 1} of ${profile.pageCount}`}</p>
            <div className="book-progress" role="progressbar" aria-label="Reading position" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}><span style={{ width: percent + '%' }}/></div></div>
          <div className="profile-actions"><button className="translation-button" onClick={() => onTranslateAll(profile.id)} disabled={busy || (profile.kind === 'custom' && !profile.chapters?.length)}><Icon name="vocabulary" size={18}/> Translate all pages</button></div>
          <div className="profile-shortcuts"><button className="translation-button" onClick={() => onOpenSearch(profile.id)} disabled={busy || (profile.kind === 'custom' && !profile.chapters?.length)}><Icon name="search" size={18}/> Search by word</button>
            <button className="translation-button" onClick={() => onOpenChapters(profile.id)} disabled={profile.kind === 'custom' && !profile.chapters?.length}><Icon name="layers" size={18}/> Chapter navigation</button></div>
          {profile.kind === 'custom' && <CustomChapters key={profile.id} book={profile} onUpdate={updateBook}/>}
        </div>
      </section>
    </div>
  }

  return <div className="content library-content sanctuary-content">
    <div className="library-toolbar">
      <div className="library-heading"><span className="library-heading-icon"><Icon name="library" size={22}/></span><h1>Library</h1>
        <span className="library-count" aria-label={`${books?.length ?? 0} books`}>{books?.length ?? '…'}</span></div>
      <div className="library-tools">
        <button className="library-tool-button add-tool" onClick={() => setCreatingBook(value => !value)}
          aria-label="Create custom book" title="Create custom book" aria-expanded={creatingBook}>+</button>
        <button className="library-tool-button add-tool" onClick={onAdd} disabled={busy} aria-label="Add a file" title="Add a file"><Icon name="upload" size={23}/></button>
        <button className="library-tool-button" onClick={() => setSearchOpen(!searchOpen)} aria-label="Search books" aria-expanded={searchOpen}><Icon name="search" size={22}/></button>
        <button className="library-tool-button" onClick={() => setSortOpen(!sortOpen)} aria-label="Sort books" aria-expanded={sortOpen}><Icon name="sort" size={23}/></button>
      </div>
    </div>
    {(searchOpen || sortOpen) && <div className="library-tools-panel">
      {searchOpen && <label className="search-field"><Icon name="search" size={18}/><input autoFocus type="search" placeholder="Search books" value={query} onChange={e => setQuery(e.target.value)}/></label>}
      {sortOpen && <label className="sort-field">Sort by <select value={sort} onChange={e => setSort(e.target.value)}><option value="recent">Recently opened</option><option value="title">Title</option><option value="added">Date added</option></select></label>}
    </div>}
    {creatingBook ? <form className="category-form custom-book-form" onSubmit={event => { event.preventDefault(); void createBook() }}>
      <input aria-label="Custom book title" placeholder="Book title" required maxLength={200} value={bookTitle} onChange={event => setBookTitle(event.target.value)}/>
      <button className="browse" disabled={creating || !bookTitle.trim()}>Create book</button><button type="button" className="translation-button" onClick={() => setCreatingBook(false)}>Cancel</button>
    </form> : null}
    <div className="category-strip" aria-label="Book categories">
      {['All', ...categories].map(name => <button key={name} aria-pressed={category === name} onClick={() => setCategory(name)}>{name}</button>)}
      <button className="add-category-chip" onClick={() => setAddingCategory(!addingCategory)} aria-label="Add category">+</button>
    </div>
    {addingCategory && <form className="category-form" onSubmit={e => { e.preventDefault(); addCategory() }}>
      <input aria-label="Category name" placeholder="Category name" maxLength={40} value={categoryName} onChange={e => setCategoryName(e.target.value)}/>
      <button className="browse" disabled={!categoryName.trim()}>Save</button><button type="button" className="translation-button" onClick={() => setAddingCategory(false)}>Cancel</button>
    </form>}
    {error && <div className="error" role="alert">{error}</div>}
    {books === null ? <p className="empty">Loading library…</p> : books.length === 0
      ? <section className="library-empty"><span className="library-empty-icon"><Icon name="library" size={28}/></span>
          <h2>No books yet</h2><p>Add a PDF to save it here and resume reading later.</p>
          <button className="browse" onClick={onAdd} disabled={busy}><Icon name="upload" size={17}/> Add PDF</button>
        </section>
      : !visible.length ? <p className="empty sanctuary-empty">No books match this search or category.</p>
      : <div className="book-grid">{visible.map(book => {
          return <article className="book-card" key={book.id}>
            <div className="book-cover-actions">
              <button className="book-profile-open" onClick={() => onProfileChange(book.id)} aria-label={`Open ${book.title} profile`}><BookCover book={book} onUpdate={updateCover} hideOptions/></button>
              <button className="book-card-read" disabled={busy} onClick={() => onOpen(book.id)}>Read</button>
            </div>
            <button className="book-title-open" onClick={() => onProfileChange(book.id)}><h2 title={book.title}>{book.title}</h2></button>
          </article>
        })}</div>}
  </div>
}
