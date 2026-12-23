import test from 'node:test'
import assert from 'node:assert/strict'
import { translateBatches } from '../src/offline-batches.ts'

test('batches similar sentences and restores their original order', async () => {
  const calls = []
  const result = await translateBatches(['Longer sentence.', 'Hi.', 'Hello.'], async texts => {
    calls.push(texts)
    return texts.map(text => ({ translation_text: text.replace('>>ara<< ', '') }))
  })
  assert.deepEqual(result, ['Longer sentence.', 'Hi.', 'Hello.'])
  assert.equal(calls.length, 1)
  assert.ok(calls[0].every(text => text.startsWith('>>ara<< ')))
})

test('retries single sentences if a batch fails', async () => {
  const result = await translateBatches(['One', 'Two'], async texts => {
    if (texts.length > 1) throw new Error('Batch allocation failed')
    return [{ translation_text: texts[0] }]
  })
  assert.deepEqual(result, ['>>ara<< One', '>>ara<< Two'])
})

test('stops before inference when cancelled', async () => {
  const controller = new AbortController()
  controller.abort()
  await assert.rejects(translateBatches(['Hello'], async () => { throw new Error('Unexpected call') }, controller.signal), { name: 'AbortError' })
})
