import Dexie, { type Table } from 'dexie'
import type { Chapter } from './chapters'

export type BookSummary = {
  id: string
  title: string
  filename: string
  pageCount: number
  currentPage: number
  addedAt: number
  lastOpenedAt: number
  cover?: Blob
  coverSource?: 'pdf' | 'custom'
  category?: string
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
