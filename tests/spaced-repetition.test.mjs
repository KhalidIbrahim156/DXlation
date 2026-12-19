import 'fake-indexeddb/auto'
import test from 'node:test'
import assert from 'node:assert/strict'
import Dexie from 'dexie'
import { DAY, scheduleReview, reviewQueue } from '../src/spaced-repetition.ts'
import { saveWord, reviewSnapshot, recordReview, removeWord } from '../src/vocabulary.ts'

test('schedules ratings and orders due cards before new cards', () => {
  const now = 1000
  const first = scheduleReview('a', undefined, 'good', now)
  assert.equal(first.dueAt, now + DAY)
  const second = scheduleReview('a', first, 'good', first.dueAt)
  assert.equal(second.intervalDays, 3)
  const again = scheduleReview('a', second, 'again', now)
  assert.equal(again.dueAt, now + 600000)
  assert.equal(again.streak, 0)
  assert.equal(again.lapses, 1)
  assert.equal(scheduleReview('a', again, 'easy', now).intervalDays, 4)
  assert.equal(scheduleReview('a', { ...again, ease: 1.3 }, 'again', now).ease, 1.3)
  assert.deepEqual(reviewQueue([{ id: 'new' }, { id: 'a' }, { id: 'later' }],
    [again, { ...first, wordId: 'later' }], now + 600000).map(w => w.id), ['a', 'new'])
})

test('upgrades existing vocabulary and persists reviews across edits and deletion', async () => {
  const old = new Dexie('margin-vocabulary')
  old.version(1).stores({ words: '&id, updatedAt' })
  await old.table('words').put({ id: 'msa:light', word: 'Light', translation: 'ضوء',
    context: 'The light.', book: 'Story', page: 0, style: 'msa', addedAt: 1, updatedAt: 1 })
  old.close()
  const snapshot = await reviewSnapshot()
  assert.equal(snapshot.words.length, 1)
  assert.equal(snapshot.states.length, 0)
  const state = await recordReview('msa:light', 'good', 1000)
  assert.equal(state.dueAt, 1000 + DAY)
  await saveWord(snapshot.words[0], 'الضوء')
  assert.equal((await reviewSnapshot()).states[0].reviews, 1)
  const inspector = new Dexie('margin-vocabulary')
  inspector.version(2).stores({ words: '&id, updatedAt', reviews: '&wordId, dueAt', reviewEvents: '++id, wordId, reviewedAt' })
  assert.equal(await inspector.table('reviewEvents').count(), 1)
  await removeWord('msa:light')
  assert.equal((await reviewSnapshot()).states.length, 0)
  assert.equal(await inspector.table('reviewEvents').count(), 0)
  await assert.rejects(recordReview('msa:light', 'good'), /removed/)
  inspector.close()
})
