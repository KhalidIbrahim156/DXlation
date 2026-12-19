import test from 'node:test'
import assert from 'node:assert/strict'
import { splitSentences } from '../src/sentences.ts'
import { samplePairs } from '../src/sample-ar.ts'
import { translatePage, CLAUDE_MODEL } from '../src/translate.ts'

test('splits sentences while retaining paragraph numbers and common titles', () => {
  assert.deepEqual(splitSentences('Dr. Smith arrived. It was late.\n\nA new day.'), [
    { en: 'Dr. Smith arrived.', paragraph: 0 },
    { en: 'It was late.', paragraph: 0 },
    { en: 'A new day.', paragraph: 1 },
  ])
})

test('every sample sentence has an Arabic translation', () => {
  for (const pairs of Object.values(samplePairs())) {
    assert.ok(pairs.length)
    for (const pair of pairs) assert.match(pair.ar, /[\u0600-\u06ff]/)
  }
})

test('sends the current page to Claude and preserves sentence alignment', async () => {
  const sentences = splitSentences('Hello.\n\nGoodbye.')
  const fakeFetch = async (url, options) => {
    assert.equal(url, 'https://api.anthropic.com/v1/messages')
    assert.equal(options.headers['x-api-key'], 'test-key')
    const body = JSON.parse(options.body)
    assert.equal(body.model, CLAUDE_MODEL)
    assert.deepEqual(JSON.parse(body.messages[0].content), ['Hello.', 'Goodbye.'])
    return Response.json({ stop_reason: 'end_turn', content: [{
      type: 'text', text: JSON.stringify({ sentences: [
        { en: 'Hello.', ar: 'مرحبًا.' }, { en: 'Goodbye.', ar: 'وداعًا.' },
      ] }),
    }] })
  }
  assert.deepEqual(await translatePage(sentences, 'test-key', undefined, fakeFetch), [
    { en: 'Hello.', ar: 'مرحبًا.', paragraph: 0 },
    { en: 'Goodbye.', ar: 'وداعًا.', paragraph: 1 },
  ])
})

test('rejects missing keys, failed responses and misaligned translations', async () => {
  const sentences = splitSentences('Hello.')
  await assert.rejects(translatePage(sentences, ''), /ANTHROPIC_API_KEY/)
  await assert.rejects(translatePage(sentences, 'test', undefined, async () => new Response('', { status: 429 })), /rate limit/)
  await assert.rejects(translatePage(sentences, 'test', undefined, async () => Response.json({
    content: [{ type: 'text', text: '{"sentences":[{"en":"Changed.","ar":"ترجمة"}]}' }],
  })), /sentence order/)
})
