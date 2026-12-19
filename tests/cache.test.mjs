import 'fake-indexeddb/auto'
import test from 'node:test'
import assert from 'node:assert/strict'
import { TranslationSession, createTranslationStore, translationCacheKey } from '../src/translation-cache.ts'

const config = { provider: 'gemini', apiKey: 'test-key' }
const pages = ['Hello.', 'Good morning.', 'Good night.']
function translated(sentences) {
  return sentences.map(s => ({ ...s, ar: 'ترجمة ' + s.en }))
}
function memoryStore() {
  const entries = new Map()
  return {
    async get(id) { return entries.get(id) },
    async put(entry) { entries.set(entry.id, entry) },
  }
}

test('cache keys distinguish text, provider and model without including credentials', async () => {
  const key = await translationCacheKey(pages[0], config)
  assert.equal(key, await translationCacheKey(pages[0], { ...config, apiKey: 'another-key' }))
  assert.notEqual(key, await translationCacheKey(pages[1], config))
  assert.notEqual(key, await translationCacheKey(pages[0], { provider: 'groq' }))
  assert.notEqual(await translationCacheKey(pages[0], { provider: 'ollama', ollamaModel: 'a' }),
    await translationCacheKey(pages[0], { provider: 'ollama', ollamaModel: 'b' }))
})

test('persists translations in IndexedDB and reuses them in a new session', async () => {
  let calls = 0
  const translate = async sentences => { calls++; return translated(sentences) }
  const store = createTranslationStore()
  const first = new TranslationSession(pages, config, store, translate)
  const pairs = await first.translate(0)
  first.close()
  const second = new TranslationSession(pages, config, createTranslationStore(), translate)
  assert.deepEqual(await second.read(0), pairs)
  assert.deepEqual(await second.translate(0), pairs)
  assert.equal(calls, 1)
  await second.translate(0, true)
  assert.equal(calls, 2)
  second.close()
})

test('deduplicates simultaneous requests for the same page', async () => {
  let calls = 0
  const session = new TranslationSession(pages, config, memoryStore(), async sentences => {
    calls++; return translated(sentences)
  })
  const [a, b] = await Promise.all([session.translate(1), session.translate(1)])
  assert.deepEqual(a, b)
  assert.equal(calls, 1)
  session.close()
})

test('prefetches only the next two pages and reuses the results', async () => {
  const calls = []
  const session = new TranslationSession([...pages, 'Fourth page.'], config, memoryStore(), async sentences => {
    calls.push(sentences[0].en)
    return translated(sentences)
  })
  await session.translate(0)
  await session.prefetchAfter(0, () => true)
  await session.translate(1)
  assert.deepEqual(calls, ['Hello.', 'Good morning.', 'Good night.'])
  await session.prefetchAfter(2, () => false)
  assert.equal(calls.length, 3)
  session.close()
})

test('continues in memory when IndexedDB is unavailable', async () => {
  let warnings = 0
  const broken = { async get() { throw Error('blocked') }, async put() { throw Error('blocked') } }
  const session = new TranslationSession(pages, config, broken, async s => translated(s), () => warnings++)
  const pairs = await session.translate(0)
  assert.deepEqual(await session.read(0), pairs)
  assert.equal(warnings, 1)
  session.close()
})

test('closing a session aborts in-flight work', async () => {
  let started
  const ready = new Promise(resolve => { started = resolve })
  const session = new TranslationSession(pages, config, memoryStore(), (_s, _c, signal) =>
    new Promise((_resolve, reject) => {
      signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')), { once: true })
      started()
    }))
  const pending = session.translate(0)
  await ready
  session.close()
  await assert.rejects(pending, { name: 'AbortError' })
})
