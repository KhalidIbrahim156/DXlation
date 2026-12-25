import Dexie, { type Table } from 'dexie'
import type { Chapter } from './chapters'

export type BookSummary = {
  id: string
  title: string
  displayType?: string
  filename: string
  pageCount: number
  currentPage: number
  addedAt: number
  lastOpenedAt: number
  cover?: Blob
  coverSource?: 'pdf' | 'custom'
  category?: string
  categories?: string[]
  kind?: 'pdf' | 'custom'
  ocrLowConfidence?: number[]
  chapters?: Chapter[]
}
export type Book = BookSummary & { pdf: Blob; pages: string[] }
type BookContent = Pick<Book, 'id' | 'pdf' | 'pages'>

class LibraryDatabase extends Dexie {
  books!: Table<BookSummary, string>
  files!: Table<BookContent, string>
  constructor() {
    super('margin-library')
    this.version(1).stores({ books: '&id, lastOpenedAt', files: '&id' })
  }
}

let db: LibraryDatabase | undefined
function books() {
  db ??= new LibraryDatabase()
  return db.books
}

// Serialize writes so rapid page changes cannot overwrite a newer position.
let writes: Promise<unknown> = Promise.resolve()
function enqueue<T>(operation: () => Promise<T>): Promise<T> {
  const result = writes.then(operation)
  writes = result.catch(() => {})
  return result
}
async function settled() { await writes }

export async function bookId(file: Blob): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', await file.arrayBuffer())
  return Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, '0')).join('')
}

export async function saveBook(file: File, pages: string[]): Promise<Book> {
  const id = await bookId(file)
  return enqueue(async () => {
    const table = books()
    const database = db!
    return database.transaction('rw', table, database.files, async () => {
      const existing = await table.get(id)
      const now = Date.now()
      const summary: BookSummary = existing
        ? { ...existing, lastOpenedAt: now }
        : { id, title: file.name.replace(/\.pdf$/i, ''), filename: file.name, pageCount: pages.length, currentPage: 0, addedAt: now, lastOpenedAt: now }
      if (!existing) await database.files.put({ id, pdf: file, pages })
      await table.put(summary)
      const content = await database.files.get(id)
      if (!content) throw new Error('Book content is missing.')
      return { ...summary, ...content }
    })
  })
}

export async function listBooks(): Promise<BookSummary[]> {
  await settled()
  return books().orderBy('lastOpenedAt').reverse().toArray()
}

// A late PDF render must never replace a cover chosen by the reader.
export function saveCover(id: string, cover: Blob, source: 'pdf' | 'custom', replace = false): Promise<BookSummary | undefined> {
  return enqueue(async () => {
    const table = books()
    return db!.transaction('rw', table, async () => {
      const book = await table.get(id)
      if (!book) return undefined
      if (!replace && book.cover) return book
      const updated = { ...book, cover, coverSource: source }
      await table.put(updated)
      return updated
    })
  })
}

export function saveBookCategory(id: string, category: string): Promise<void> {
  return enqueue(async () => { await books().update(id, { category: category.trim().slice(0, 40) || 'Uncategorized' }) })
}

export function saveBookTitle(id: string, title: string): Promise<void> {
  const name = title.trim().slice(0, 200)
  if (!name) return Promise.reject(new Error('Enter a book title.'))
  return enqueue(async () => {
    if (!await books().update(id, { title: name })) throw new Error('Book not found.')
  })
}

export function saveBookDisplayType(id: string, value: string): Promise<void> {
  const displayType = value.trim().slice(0, 40)
  return enqueue(async () => {
    if (!await books().update(id, { displayType })) throw new Error('Book not found.')
  })
}

export function bookCategories(book: BookSummary): string[] {
  return book.categories ?? (book.category && book.category !== 'Uncategorized' ? [book.category] : [])
}

export function saveBookCategories(id: string, categories: string[]): Promise<void> {
  const clean = [...new Set(categories.map(name => name.trim().slice(0, 40)).filter(Boolean))]
  return enqueue(async () => { await books().update(id, { categories: clean, category: clean[0] ?? 'Uncategorized' }) })
}

export function createCustomBook(title: string): Promise<Book> {
  const name = title.trim().slice(0, 200)
  if (!name) return Promise.reject(new Error('Enter a book title.'))
  return enqueue(async () => {
    const table = books(), database = db!
    const now = Date.now(), id = `custom:${crypto.randomUUID()}`
    const summary: BookSummary = { id, kind: 'custom', title: name, filename: name, pageCount: 1,
      currentPage: 0, addedAt: now, lastOpenedAt: now, chapters: [], categories: [] }
    const content = { id, pdf: new Blob(), pages: [''] }
    await database.transaction('rw', table, database.files, async () => {
      await table.add(summary); await database.files.add(content)
    })
    return { ...summary, ...content }
  })
}

// Each custom chapter occupies one reader page.
export function saveCustomChapter(id: string, index: number | null, title: string, text: string): Promise<BookSummary> {
  const name = title.trim().slice(0, 200)
  if (!name) return Promise.reject(new Error('Enter a chapter title.'))
  if (!text.trim()) return Promise.reject(new Error('Enter chapter text.'))
  return enqueue(async () => {
    const table = books(), database = db!
    return database.transaction('rw', table, database.files, async () => {
      const summary = await table.get(id), content = await database.files.get(id)
      if (!summary || !content || summary.kind !== 'custom') throw new Error('Custom book not found.')
      const chapters = [...(summary.chapters ?? [])], pages = [...content.pages]
      if (index !== null && (!Number.isInteger(index) || index < 0 || index >= chapters.length)) throw new Error('Chapter not found.')
      const page = index ?? chapters.length
      chapters[page] = { title: name, page, depth: 0 }
      pages[page] = text.trim()
      const updated = { ...summary, chapters, pageCount: pages.length }
      await database.files.put({ ...content, pages }); await table.put(updated)
      return updated
    })
  })
}

export async function getBook(id: string): Promise<Book | undefined> {
  await settled()
  const table = books()
  const database = db!
  return database.transaction('r', table, database.files, async () => {
    const [summary, content] = await Promise.all([table.get(id), database.files.get(id)])
    return summary && content ? { ...summary, ...content } : undefined
  })
}

export async function lastBook(): Promise<Book | undefined> {
  await settled()
  const summary = await books().orderBy('lastOpenedAt').reverse().first()
  return summary ? getBook(summary.id) : undefined
}

export function savePosition(id: string, page: number): Promise<number> {
  return enqueue(async () => {
    const table = books()
    const book = await table.get(id)
    if (!book) return 0
    const currentPage = Math.max(0, Math.min(book.pageCount - 1, Math.floor(page)))
    return table.update(id, { currentPage, lastOpenedAt: Date.now() })
  })
}

export function updateBookPages(id: string, pages: string[], lowConfidence: number[] = []): Promise<void> {
  return enqueue(async () => {
    const table = books()
    const database = db!
    await database.transaction('rw', table, database.files, async () => {
      const summary = await table.get(id)
      const content = await database.files.get(id)
      if (!summary || !content || pages.length !== summary.pageCount) throw new Error('Book pages do not match.')
      await database.files.put({ ...content, pages })
      await table.put({ ...summary, ocrLowConfidence: lowConfidence })
    })
  })
}

export function saveChapters(id: string, chapters: Chapter[]): Promise<void> {
  return enqueue(async () => { await books().update(id, { chapters }) })
}

export function importBook(book: Book): Promise<void> {
  return enqueue(async () => {
    const table = books()
    const database = db!
    await database.transaction('rw', table, database.files, async () => {
      if (await table.get(book.id)) return
      const { pdf, pages, ...summary } = book
      await database.files.add({ id: book.id, pdf, pages })
      await table.add(summary)
    })
  })
}

export function removeBook(id: string): Promise<void> {
  return enqueue(async () => {
    const table = books()
    const database = db!
    await database.transaction('rw', table, database.files, async () => {
      await table.delete(id)
      await database.files.delete(id)
    })
  })
}
