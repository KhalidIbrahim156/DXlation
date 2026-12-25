import { bookId, getBook, importBook, listBooks, type Book } from './library.ts'
import { exportVocabulary, importVocabulary, wordId } from './vocabulary.ts'
import { importAnnotations, listAnnotations, highlightColors, type Annotation } from './annotations.ts'
import { importActivity, listActivity, type Activity } from './activity.ts'
import { loadSettings, parseSettings, saveSettings } from './settings.ts'
import { loadSpeechPreferences, parseSpeechPreferences, saveSpeechPreferences } from './speech-settings.ts'
import { ratings } from './spaced-repetition.ts'

type BackupBook = Omit<Book, 'pdf' | 'cover'> & { pdfBase64: string; coverBase64?: string; coverType?: string }
export type Backup = {
  format: 'dxlation-backup'; version: 1; createdAt: number; books: BackupBook[]
  vocabulary: Awaited<ReturnType<typeof exportVocabulary>>; annotations: Annotation[]; activity: Activity[]
  settings: ReturnType<typeof loadSettings>; speech: ReturnType<typeof loadSpeechPreferences>
}

async function encode(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer())
  const chunks: string[] = []
  for (let i = 0; i < bytes.length; i += 0x6000) {
    chunks.push(btoa(String.fromCharCode(...bytes.subarray(i, i + 0x6000))))
  }
  return chunks.join('')
}
export const MAX_BACKUP_BYTES = 200 * 1024 * 1024

function decode(value: string, type: string): Blob {
  let raw: string
  try { raw = atob(value) }
  catch { throw new Error('Backup contains invalid encoded file data.') }
  const bytes = Uint8Array.from(raw, char => char.charCodeAt(0))
  return new Blob([bytes], { type })
}

export async function createBackup(): Promise<Blob> {
  const books: BackupBook[] = []
  for (const summary of await listBooks()) {
    const book = await getBook(summary.id)
    if (!book) continue
    const { pdf, cover, ...rest } = book
    books.push({ ...rest, pdfBase64: await encode(pdf),
      ...(cover ? { coverBase64: await encode(cover), coverType: cover.type } : {}) })
  }
  const [vocabulary, annotations, activity] = await Promise.all([exportVocabulary(), listAnnotations(), listActivity()])
  const data: Backup = { format: 'dxlation-backup', version: 1, createdAt: Date.now(), books,
    vocabulary, annotations, activity, settings: loadSettings(), speech: loadSpeechPreferences() }
  return new Blob([JSON.stringify(data)], { type: 'application/json' })
}

const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
const string = (value: unknown): value is string => typeof value === 'string'
const number = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0
const arrayOf = (value: unknown, valid: (item: unknown) => boolean): value is unknown[] => Array.isArray(value) && value.every(valid)
const validWord = (v: unknown) => object(v) && string(v.word) && string(v.translation) && string(v.context) && string(v.book) &&
  number(v.page) && (v.style === 'msa' || v.style === 'egyptian') && v.id === wordId(v.word, v.style) && number(v.addedAt) && number(v.updatedAt)
const validState = (v: unknown) => object(v) && string(v.wordId) && ['dueAt', 'intervalDays', 'ease', 'streak', 'lapses', 'reviews', 'lastReviewedAt'].every(k => number(v[k]))
const validEvent = (v: unknown) => object(v) && string(v.wordId) && ratings.some(r => r === v.rating) && number(v.reviewedAt)
const validAnnotation = (v: unknown) => object(v) && string(v.id) && string(v.bookId) && string(v.book) && number(v.page) &&
  string(v.text) && string(v.note) && highlightColors.some(c => c === v.color) && number(v.createdAt) && number(v.updatedAt) &&
  arrayOf(v.segments, s => object(s) && number(s.sentence) && number(s.start) && number(s.end) && s.end > s.start)
const validActivity = (v: unknown) => object(v) && number(v.at) && (v.kind === 'reading' || v.kind === 'quiz') &&
  ['page', 'seconds', 'correct', 'total'].every(k => v[k] === undefined || number(v[k])) && (v.bookId === undefined || string(v.bookId))

export function parseBackup(text: string): Backup {
  let value: unknown
  try { value = JSON.parse(text) } catch { throw new Error('This file is not valid JSON.') }
  if (!object(value) || value.format !== 'dxlation-backup' || value.version !== 1 || !object(value.vocabulary) ||
    !arrayOf(value.books, b => object(b) && string(b.id) && string(b.title) && string(b.filename) &&
      string(b.pdfBase64) && arrayOf(b.pages, string) && number(b.pageCount) && b.pageCount === b.pages.length &&
      (b.kind === undefined || b.kind === 'pdf' || b.kind === 'custom') &&
      (b.categories === undefined || arrayOf(b.categories, string)) &&
      number(b.currentPage) && b.currentPage < b.pageCount && number(b.addedAt) && number(b.lastOpenedAt) &&
      (b.ocrLowConfidence === undefined || arrayOf(b.ocrLowConfidence, n => number(n) && Number.isInteger(n) && n >= 1 && n <= (b.pageCount as number))) &&
      (b.chapters === undefined || arrayOf(b.chapters, c => object(c) && string(c.title) && number(c.page) &&
        Number.isInteger(c.page) && c.page < (b.pageCount as number) && number(c.depth) && Number.isInteger(c.depth))) &&
      (b.coverBase64 === undefined || string(b.coverBase64)) && (b.coverType === undefined || string(b.coverType)) &&
      (b.coverSource === undefined || b.coverSource === 'pdf' || b.coverSource === 'custom')) ||
    !arrayOf(value.vocabulary.words, validWord) || !arrayOf(value.vocabulary.states, validState) ||
    !arrayOf(value.vocabulary.events, validEvent) || !arrayOf(value.annotations, validAnnotation) ||
    !arrayOf(value.activity, validActivity) || !object(value.settings) || !object(value.speech)) {
    throw new Error('This is not a supported DXlation backup.')
  }
  return value as Backup
}

export async function restoreBackup(data: Backup, restoreSettings: boolean) {
  // Validate every PDF identity before writing any records.
  const books: Book[] = []
  for (const item of data.books) {
    const { pdfBase64, coverBase64, coverType, ...summary } = item
    const pdf = decode(pdfBase64, 'application/pdf')
    if (item.kind === 'custom') {
      if (!/^custom:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(item.id) || pdfBase64 !== '') {
        throw new Error('A custom book has invalid file data.')
      }
    } else if (await bookId(pdf) !== item.id) throw new Error('A PDF failed its identity check.')
    const cover = coverBase64 ? decode(coverBase64, /^image\/(png|jpeg|webp|gif)$/.test(coverType ?? '') ? coverType! : 'image/webp') : undefined
    books.push({ ...summary, pdf, ...(cover ? { cover } : {}) })
  }
  for (const book of books) await importBook(book)
  await importVocabulary(data.vocabulary)
  await importAnnotations(data.annotations)
  await importActivity(data.activity)
  if (restoreSettings) {
    if (!saveSettings(parseSettings(data.settings)) || !saveSpeechPreferences(parseSpeechPreferences(data.speech))) {
      throw new Error('Data was merged, but settings could not be saved.')
    }
  }
}
