import test from 'node:test'
import assert from 'node:assert/strict'
import { translateWithProvider } from '../src/providers.ts'

test('all providers receive contextual explanation instructions and selected text', async () => {
  const result = JSON.stringify({ sentences: [{ en: 'hold its breath', ar: 'شرح التعبير' }] })
  for (const provider of ['gemini', 'claude', 'groq', 'ollama']) {
    const fetcher = async (_url, options) => {
      assert.match(options.body, /Explain the selected English passage/)
      assert.match(options.body, /Egyptian Arabic/)
      assert.match(options.body, /The world seems to hold its breath/)
      if (provider === 'gemini') return Response.json({ candidates: [{ content: { parts: [{ text: result }] } }] })
      if (provider === 'claude') return Response.json({ content: [{ type: 'text', text: result }] })
      if (provider === 'groq') return Response.json({ choices: [{ message: { content: result } }] })
      return Response.json({ message: { content: result } })
    }
    const [pair] = await translateWithProvider([{ en: 'hold its breath', paragraph: 0 }],
      { provider, apiKey: 'test', arabicStyle: 'egyptian', explanationContext: 'The world seems to hold its breath' }, undefined, fetcher)
    assert.equal(pair.ar, 'شرح التعبير')
  }
})
