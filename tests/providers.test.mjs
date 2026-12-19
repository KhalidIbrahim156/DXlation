import test from 'node:test'
import assert from 'node:assert/strict'
import { translateWithProvider, defaultModels } from '../src/providers.ts'

const sentences = [{ en: 'Hello.', paragraph: 0 }]
const result = JSON.stringify({ sentences: [{ en: 'Hello.', ar: 'مرحبًا.' }] })
const expected = [{ en: 'Hello.', ar: 'مرحبًا.', paragraph: 0 }]

test('Gemini uses generateContent and reads candidate text', async () => {
  const fetcher = async (url, options) => {
    assert.match(url, /gemini-3\.5-flash-lite:generateContent$/)
    assert.equal(options.headers['x-goog-api-key'], 'secret')
    assert.equal(JSON.parse(options.body).generationConfig.responseMimeType, 'application/json')
    return Response.json({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: result }] } }] })
  }
  assert.deepEqual(await translateWithProvider(sentences, { provider: 'gemini', apiKey: 'secret' }, undefined, fetcher), expected)
})

test('Groq uses chat completions with a structured response', async () => {
  const fetcher = async (url, options) => {
    assert.equal(url, 'https://api.groq.com/openai/v1/chat/completions')
    assert.equal(options.headers.authorization, 'Bearer secret')
    const body = JSON.parse(options.body)
    assert.equal(body.model, defaultModels.groq)
    assert.equal(body.response_format.type, 'json_schema')
    return Response.json({ choices: [{ finish_reason: 'stop', message: { content: result } }] })
  }
  assert.deepEqual(await translateWithProvider(sentences, { provider: 'groq', apiKey: 'secret' }, undefined, fetcher), expected)
})

test('Ollama uses the local chat endpoint without a key', async () => {
  const fetcher = async (url, options) => {
    assert.equal(url, 'http://127.0.0.1:11434/api/chat')
    const body = JSON.parse(options.body)
    assert.equal(body.model, 'qwen3:8b')
    assert.equal(body.stream, false)
    assert.equal(body.format.type, 'object')
    return Response.json({ done: true, message: { content: result } })
  }
  assert.deepEqual(await translateWithProvider(sentences, { provider: 'ollama' }, undefined, fetcher), expected)
})

test('rejects missing cloud keys, cloud Ollama models and truncated output', async () => {
  await assert.rejects(translateWithProvider(sentences, { provider: 'gemini' }), /API key/)
  await assert.rejects(translateWithProvider(sentences, { provider: 'ollama', ollamaModel: 'model:cloud' }), /locally installed/)
  await assert.rejects(translateWithProvider(sentences, { provider: 'gemini', apiKey: 'test' }, undefined,
    async () => Response.json({ candidates: [{ finishReason: 'MAX_TOKENS' }] })), /too long/)
})
