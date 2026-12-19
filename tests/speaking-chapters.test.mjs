import test from 'node:test'
import assert from 'node:assert/strict'
import { compareSpeech, speechWords, recognitionConstructor } from '../src/speaking-practice.ts'
import { detectChapters } from '../src/chapters.ts'

test('compares recognized words without punctuation or case differences', () => {
  assert.deepEqual(speechWords('Don’t stop!'), ["don't", 'stop'])
  assert.equal(compareSpeech('The light shines.', 'the light shines').score, 100)
  const result = compareSpeech('The light shines.', 'The bright light shines.')
  assert.ok(result.score < 100)
  assert.ok(result.words.every(word => word.matched))
  assert.equal(compareSpeech('One two three', 'One three').words[1].matched, false)
  assert.equal(recognitionConstructor(), undefined)
})

test('detects chapter headings at the start of pages', () => {
  assert.deepEqual(detectChapters(['Preface', 'Chapter 1\nThe beginning', 'Text mentions Chapter 2', 'Part II: Return']),
    [{ title: 'Chapter 1', page: 1, depth: 1 }, { title: 'Part II: Return', page: 3, depth: 0 }])
})
