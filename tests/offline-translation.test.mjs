import test from 'node:test'
import assert from 'node:assert/strict'
import { translateWithProvider } from '../src/providers.ts'
import { askStudyAssistant } from '../src/study.ts'
import { translationCacheKey } from '../src/translation-cache.ts'

test('offline translation reports unsupported platforms and AI-only requests', async () => {
  const sentences = [{ en: 'Hello.', paragraph: 0 }]
  await assert.rejects(translateWithProvider(sentences, { provider: 'offline' }), /Android app/)
  await assert.rejects(translateWithProvider(sentences, { provider: 'offline', explanationContext: 'Hello.' }), /cannot explain/)
  await assert.rejects(askStudyAssistant('Summarize', { provider: 'offline' }), /only translates/)
})

test('offline translations have their own cache entries', async () => {
  assert.notEqual(await translationCacheKey('Hello.', { provider: 'offline' }),
    await translationCacheKey('Hello.', { provider: 'gemini' }))
})
