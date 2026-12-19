import 'fake-indexeddb/auto'
import test from 'node:test'
import assert from 'node:assert/strict'
import { findMatches, searchPages } from '../src/book-search.ts'
import { makeQuiz } from '../src/quiz.ts'
import { dailyActivity } from '../src/activity.ts'
import { speechChunks } from '../src/speech.ts'
import { parseSpeechPreferences } from '../src/speech-settings.ts'
import { saveBook, getBook, removeBook } from '../src/library.ts'
import { saveWord, getWord, removeWord, recordReview } from '../src/vocabulary.ts'
import { createBackup, parseBackup, restoreBackup } from '../src/backup.ts'

test('searches pages, bounds results and preserves match offsets', () => {
  assert.deepEqual(findMatches('Light light.', ' light '), [{ start: 0, end: 5 }, { start: 6, end: 11 }])
  assert.equal(searchPages(['one', 'two one'], 'one', 1).length, 1)
  assert.equal(searchPages(['one', 'two one'], 'one')[1].page, 1)
})

test('creates distinct quiz options and summarizes daily activity', () => {
  const words = ['ضوء', 'كتاب', 'باب'].map((translation, i) => ({ id: String(i), word: String(i), translation, style: 'msa' }))
  const questions = makeQuiz(words, () => 0.5)
  assert.equal(questions.length, 3)
  for (const q of questions) {
    assert.equal(new Set(q.options).size, q.options.length)
    assert.ok(q.options.includes(q.answer))
  }
  const rows = dailyActivity([{ kind: 'reading', at: 1000, page: 0 }, { kind: 'reading', at: 1000, seconds: 30 },
    { kind: 'quiz', at: 1000, correct: 2, total: 3 }])
  assert.equal(rows[0].seconds, 30)
  assert.equal(rows[0].pages, 1)
  assert.equal(rows[0].correct, 2)
})

test('splits long speech and clamps audio preferences', () => {
  const chunks = speechChunks('A long sentence, '.repeat(30))
  assert.ok(chunks.length > 1)
  assert.ok(chunks.every(chunk => chunk.length <= 180))
  assert.deepEqual(parseSpeechPreferences({ rate: 9, pitch: -1, volume: 5 }), { voiceURI: '', rate: 1.5, pitch: 0.5, volume: 1 })
})

test('exports and merges books and vocabulary with reviews', async () => {
  const book = await saveBook(new File(['%PDF-test'], 'Story.pdf'), ['First page.'])
  const word = await saveWord({ word: 'Light', context: 'The light.', book: 'Story', page: 0, style: 'msa' }, 'ضوء')
  await recordReview(word.id, 'good', 1000)
  const backup = parseBackup(await (await createBackup()).text())
  await removeBook(book.id)
  await removeWord(word.id)
  await restoreBackup(backup, false)
  await restoreBackup(backup, false)
  assert.equal((await getBook(book.id)).pages[0], 'First page.')
  assert.equal((await getWord('light', 'msa')).translation, 'ضوء')
  assert.throws(() => parseBackup('{"format":"other"}'))
  await removeBook(book.id)
  await removeWord(word.id)
})
