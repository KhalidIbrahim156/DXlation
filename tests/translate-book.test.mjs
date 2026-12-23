import test from 'node:test'
import assert from 'node:assert/strict'
import { translateBook } from '../src/translate-book.ts'

test('translates pages in order, skipping blank pages', async () => {
  const calls = [], progress = []
  const status = await translateBook(['First', ' ', 'Third'], async page => {
    calls.push(page)
    return [{ en: String(page), ar: 'ترجمة', paragraph: 0 }]
  }, new AbortController().signal, (done, page, pairs) => progress.push([done, page, pairs.length]))
  assert.equal(status, 'complete')
  assert.deepEqual(calls, [0, 2])
  assert.deepEqual(progress, [[1, 0, 1], [2, 1, 0], [3, 2, 1]])
})

test('stops after the current page when cancelled', async () => {
  const controller = new AbortController(), calls = []
  const status = await translateBook(['First', 'Second'], async page => {
    calls.push(page); controller.abort(); return []
  }, controller.signal, () => {})
  assert.equal(status, 'cancelled')
  assert.deepEqual(calls, [0])
})

test('reports failures to the caller so a later run can resume from cache', async () => {
  await assert.rejects(translateBook(['First'], async () => { throw new Error('Unavailable') },
    new AbortController().signal, () => {}), /Unavailable/)
})
