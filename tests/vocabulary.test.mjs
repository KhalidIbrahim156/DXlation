import 'fake-indexeddb/auto'
import test from 'node:test'
import assert from 'node:assert/strict'
import { wordId, saveWord, getWord, listWords, removeWord } from '../src/vocabulary.ts'
import { translateWithProvider } from '../src/providers.ts'

const selection = { word: 'Light', context: 'The light filled the room.', book: 'Story', page: 2, style: 'msa' }

test('saves, updates, searches by identity and removes vocabulary locally', async () => {
  const first = await saveWord(selection, 'ضوء')
  assert.equal(first.id, wordId('light', 'msa'))
  assert.equal((await getWord('LIGHT', 'msa')).translation, 'ضوء')
  const updated = await saveWord({ ...selection, word: 'light' }, 'الضوء')
  assert.equal(updated.addedAt, first.addedAt)
  await saveWord({ ...selection, style: 'egyptian' }, 'نور')
  assert.equal((await listWords()).length, 2)
  await removeWord(first.id)
  assert.equal(await getWord('light', 'msa'), undefined)
  await removeWord(wordId('light', 'egyptian'))
  assert.equal(wordId("don’t", 'msa'), wordId("don't", 'msa'))
  await assert.rejects(saveWord(selection, '  '), /required/)
})

test('word lookup supplies context to each provider and validates the selected word', async () => {
  const result = JSON.stringify({ sentences: [{ en: 'Light', ar: 'ضوء' }] })
  for (const provider of ['gemini', 'claude', 'groq', 'ollama']) {
    const fetcher = async (_url, options) => {
      assert.match(options.body, /The light filled the room/)
      assert.match(options.body, /selected English word/)
      if (provider === 'gemini') return Response.json({ candidates: [{ content: { parts: [{ text: result }] } }] })
      if (provider === 'claude') return Response.json({ content: [{ type: 'text', text: result }] })
      if (provider === 'groq') return Response.json({ choices: [{ message: { content: result } }] })
      return Response.json({ message: { content: result } })
    }
    const pairs = await translateWithProvider([{ en: 'Light', paragraph: 0 }],
      { provider, apiKey: 'test', wordContext: selection.context }, undefined, fetcher)
    assert.equal(pairs[0].ar, 'ضوء')
  }
})
