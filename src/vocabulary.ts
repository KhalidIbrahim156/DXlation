import Dexie, { type Table } from 'dexie'
import type { ArabicStyle } from './settings'
import { ratings, scheduleReview, type Rating, type ReviewEvent, type ReviewState } from './spaced-repetition.ts'

export type VocabularyWord = {
  id: string
  word: string
  translation: string
  context: string
  book: string
  page: number
  style: ArabicStyle
  addedAt: number
  updatedAt: number
}
export type WordSelection = Pick<VocabularyWord, 'word' | 'context' | 'book' | 'page' | 'style'>

export function wordId(word: string, style: ArabicStyle): string {
  return style + ':' + word.trim().toLowerCase().replace(/’/g, "'")
}

class VocabularyDatabase extends Dexie {
  words!: Table<VocabularyWord, string>
  reviews!: Table<ReviewState, string>
  reviewEvents!: Table<ReviewEvent, number>
  constructor() {
    super('margin-vocabulary')
    this.version(1).stores({ words: '&id, updatedAt' })
    this.version(2).stores({ words: '&id, updatedAt', reviews: '&wordId, dueAt', reviewEvents: '++id, wordId, reviewedAt' })
  }
}
let database: VocabularyDatabase | undefined
function words() {
  database ??= new VocabularyDatabase()
  return database.words
}
export function getWord(word: string, style: ArabicStyle) {
  return words().get(wordId(word, style))
}
export async function saveWord(selection: WordSelection, translation: string): Promise<VocabularyWord> {
  if (!selection.word.trim() || !translation.trim()) throw new Error('A word and translation are required.')
  const table = words()
  const id = wordId(selection.word, selection.style)
  return database!.transaction('rw', table, async () => {
    const existing = await table.get(id)
    const now = Date.now()
    const entry: VocabularyWord = {
      ...selection, word: selection.word.trim(), translation: translation.trim(), id,
      addedAt: existing?.addedAt ?? now, updatedAt: now,
    }
    await table.put(entry)
    return entry
  })
}
export function listWords(): Promise<VocabularyWord[]> {
  return words().orderBy('updatedAt').reverse().toArray()
}
export function removeWord(id: string): Promise<void> {
  const table = words()
  const db = database!
  return db.transaction('rw', table, db.reviews, db.reviewEvents, async () => {
    await table.delete(id)
    await db.reviews.delete(id)
    await db.reviewEvents.where('wordId').equals(id).delete()
  })
}

export async function reviewSnapshot(): Promise<{ words: VocabularyWord[]; states: ReviewState[] }> {
  const table = words()
  const db = database!
  return db.transaction('r', table, db.reviews, async () => ({
    words: await table.orderBy('updatedAt').reverse().toArray(),
    states: await db.reviews.toArray(),
  }))
}

export async function recordReview(id: string, rating: Rating, now = Date.now()): Promise<ReviewState> {
  if (!ratings.includes(rating)) throw new Error('Invalid review rating.')
  const table = words()
  const db = database!
  return db.transaction('rw', table, db.reviews, db.reviewEvents, async () => {
    if (!await table.get(id)) throw new Error('This word was removed.')
    const previous = await db.reviews.get(id)
    const next = scheduleReview(id, previous, rating, now)
    await db.reviews.put(next)
    await db.reviewEvents.add({ wordId: id, rating, reviewedAt: now })
    return next
  })
}

export async function exportVocabulary() {
  const table = words()
  const db = database!
  return db.transaction('r', table, db.reviews, db.reviewEvents, async () => ({
    words: await table.toArray(), states: await db.reviews.toArray(), events: await db.reviewEvents.toArray(),
  }))
}

export async function importVocabulary(data: Awaited<ReturnType<typeof exportVocabulary>>) {
  const table = words()
  const db = database!
  await db.transaction('rw', table, db.reviews, db.reviewEvents, async () => {
    for (const word of data.words) if (!await table.get(word.id)) await table.add(word)
    for (const state of data.states) if (await table.get(state.wordId) && !await db.reviews.get(state.wordId)) await db.reviews.add(state)
    const existing = new Set((await db.reviewEvents.toArray()).map(e => e.wordId + ':' + e.reviewedAt + ':' + e.rating))
    for (const event of data.events) {
      const key = event.wordId + ':' + event.reviewedAt + ':' + event.rating
      if (!existing.has(key) && await table.get(event.wordId)) {
        await db.reviewEvents.add({ wordId: event.wordId, rating: event.rating, reviewedAt: event.reviewedAt })
        existing.add(key)
      }
    }
  })
}
