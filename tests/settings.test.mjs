import test from 'node:test'
import assert from 'node:assert/strict'
import { parseSettings, defaultSettings } from '../src/settings.ts'
import { palettes, findPalette } from '../src/palettes.ts'
import { samplePairs } from '../src/sample-ar.ts'
import { translateWithProvider } from '../src/providers.ts'
import { translationCacheKey } from '../src/translation-cache.ts'

test('validates and clamps saved reader settings', () => {
  assert.deepEqual(parseSettings(null), defaultSettings)
  assert.deepEqual(parseSettings({ fontSize: 100, darkMode: true, arabicStyle: 'egyptian' }),
    { fontSize: 32, darkMode: true, arabicStyle: 'egyptian', palette: 'forest', workspaceGuide: true })
  assert.deepEqual(parseSettings({ fontSize: NaN, darkMode: 'yes', arabicStyle: 'unknown' }), defaultSettings)
  assert.equal(parseSettings({ fontSize: 2 }).fontSize, 14)
  assert.equal(parseSettings({ workspaceGuide: false }).workspaceGuide, false)
  assert.equal(parseSettings({ workspaceGuide: 'false' }).workspaceGuide, true)
})

test('color palettes are validated and old settings retain the default theme', () => {
  assert.equal(parseSettings({}).palette, 'forest')
  assert.equal(parseSettings({ palette: 'unknown' }).palette, 'forest')
  assert.equal(parseSettings({ palette: 'crimson', darkMode: true }).palette, 'crimson')
  assert.equal(findPalette('crimson').name, 'Crimson')
  for (const palette of palettes) assert.equal(parseSettings({ palette: palette.id }).palette, palette.id)
})

test('sample translations and cache entries distinguish Arabic styles', async () => {
  assert.notEqual(samplePairs('msa')[0][0].ar, samplePairs('egyptian')[0][0].ar)
  for (const pairs of Object.values(samplePairs('egyptian'))) {
    for (const pair of pairs) assert.match(pair.ar, /[\u0600-\u06ff]/)
  }
  const config = { provider: 'gemini' }
  assert.equal(await translationCacheKey('Hello.', config), await translationCacheKey('Hello.', { ...config, arabicStyle: 'msa' }))
  assert.notEqual(await translationCacheKey('Hello.', config), await translationCacheKey('Hello.', { ...config, arabicStyle: 'egyptian' }))
})

test('all providers receive the selected Egyptian style', async () => {
  const json = JSON.stringify({ sentences: [{ en: 'Hello.', ar: 'أهلًا.' }] })
  for (const provider of ['gemini', 'claude', 'groq', 'ollama']) {
    const fetcher = async (_url, options) => {
      assert.match(options.body, /Egyptian colloquial Arabic/)
      if (provider === 'gemini') return Response.json({ candidates: [{ content: { parts: [{ text: json }] } }] })
      if (provider === 'claude') return Response.json({ content: [{ type: 'text', text: json }] })
      if (provider === 'groq') return Response.json({ choices: [{ message: { content: json } }] })
      return Response.json({ message: { content: json } })
    }
    const pairs = await translateWithProvider([{ en: 'Hello.', paragraph: 0 }],
      { provider, apiKey: 'test', arabicStyle: 'egyptian' }, undefined, fetcher)
    assert.equal(pairs[0].ar, 'أهلًا.')
  }
})
