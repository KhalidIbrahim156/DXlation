import { useMemo, useState } from 'react'
import { detectChapters, type Chapter } from './chapters'
import { getBook, saveChapters } from './library'
import { Icon } from './icons'

export function ChapterNavigation({ bookId, pages, page, onPage, open, onToggle }: {
  bookId?: string; pages: string[]; page: number; onPage: (page: number) => void; open: boolean; onToggle: () => void
}) {
  const [outline, setOutline] = useState<Chapter[] | null>(null)
  const [loading, setLoading] = useState(false)
  const [warning, setWarning] = useState('')
  const [jump, setJump] = useState('')
  const detected = useMemo(() => detectChapters(pages), [pages])
  async function load() {
    if (outline !== null || loading) return
    if (!bookId) { setOutline([]); return }
    setLoading(true)
    try {
      const book = await getBook(bookId)
      if (!book) { setOutline([]); return }
      if (book.chapters) { setOutline(book.chapters); return }
      const { extractOutline } = await import('./pdf')
      const chapters = await extractOutline(book.pdf)
      setOutline(chapters)
      await saveChapters(bookId, chapters)
    } catch { setWarning('Could not read the PDF outline. Showing detected headings when available.'); setOutline([]) }
    finally { setLoading(false) }
  }
  const chapters = outline?.length ? outline : detected
  return <div className="reader-search chapter-navigation" data-reader-menu>
    <button className="reader-menu-trigger" type="button" aria-label="Chapter navigation" aria-expanded={open}
      onClick={() => { if (!open) void load(); onToggle() }}><Icon name="book" size={18}/></button>
    {open && <div className="reader-popover">
      <p className="word-meta">{loading ? 'Loading PDF outline…' : outline?.length ? 'PDF table of contents' :
        detected.length ? 'Headings detected in the text' : 'No chapter headings found. Jump to a page below.'}</p>
      {warning && <p className="word-meta" role="status">{warning}</p>}
      {!!chapters.length && <nav className="chapter-list" aria-label="Chapters">{chapters.map((chapter, i) =>
        <button key={i} style={{ paddingLeft: 10 + Math.min(chapter.depth, 6) * 14 }}
          aria-current={chapter.page === page ? 'location' : undefined} onClick={() => onPage(chapter.page)}>
          <span>{chapter.title}</span><small>Page {chapter.page + 1}</small></button>)}</nav>}
      <form onSubmit={e => {
        e.preventDefault()
        const next = Number(jump)
        if (Number.isInteger(next) && next >= 1 && next <= pages.length) onPage(next - 1)
      }}>
        <label>Go to page <input type="number" min={1} max={pages.length} required value={jump} onChange={e => setJump(e.target.value)}/></label>
        <button className="translation-button" type="submit">Go</button>
      </form>
    </div>}
  </div>
}
