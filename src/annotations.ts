import Dexie, { type Table } from 'dexie'

export const highlightColors = ['yellow', 'pink', 'blue', 'green'] as const
export type HighlightColor = typeof highlightColors[number]
export type TextSegment = { sentence: number; start: number; end: number }
export type Annotation = {
  id: string
  bookId: string
  book: string
  page: number
  text: string
  segments: TextSegment[]
  color: HighlightColor
  note: string
  createdAt: number
  updatedAt: number
}
export type AnnotationInput = Omit<Annotation, 'id' | 'createdAt' | 'updatedAt'>

class AnnotationDatabase extends Dexie {
  entries!: Table<Annotation, string>
  constructor() {
    super('margin-annotations')
    this.version(1).stores({ entries: '&id, bookId, [bookId+page], updatedAt' })
  }
}
let database: AnnotationDatabase | undefined
function entries() {
  database ??= new AnnotationDatabase()
  return database.entries
}

export async function addAnnotation(input: AnnotationInput): Promise<Annotation> {
  if (!input.bookId || !input.text.trim() || !input.segments.length || !highlightColors.includes(input.color)) {
    throw new Error('A book, selected text and highlight color are required.')
  }
  const now = Date.now()
  const entry = { ...input, id: crypto.randomUUID(), note: input.note.trim(), createdAt: now, updatedAt: now }
  await entries().add(entry)
  return entry
}
export function pageAnnotations(bookId: string, page: number) {
  return entries().where('[bookId+page]').equals([bookId, page]).toArray()
}
export function listAnnotations() { return entries().orderBy('updatedAt').reverse().toArray() }
export function updateAnnotation(id: string, color: HighlightColor, note: string) {
  if (!highlightColors.includes(color)) throw new Error('Invalid highlight color.')
  return entries().update(id, { color, note: note.trim(), updatedAt: Date.now() })
}
export function deleteAnnotation(id: string) { return entries().delete(id) }
export async function importAnnotations(items: Annotation[]) {
  const table = entries()
  await database!.transaction('rw', table, async () => {
    for (const item of items) if (!await table.get(item.id)) await table.add(item)
  })
}

export type MarkRange = { start: number; end: number; color: HighlightColor }
export function marksForSentence(annotations: Annotation[], sentence: number): MarkRange[] {
  return annotations.flatMap(entry => entry.segments.filter(segment => segment.sentence === sentence)
    .map(segment => ({ start: segment.start, end: segment.end, color: entry.color })))
}
