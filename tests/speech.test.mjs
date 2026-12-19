import test from 'node:test'
import assert from 'node:assert/strict'
import { speechAvailable, speakEnglish } from '../src/speech.ts'

test('speech safely handles unavailable browser APIs', () => {
  assert.equal(speechAvailable(), false)
  assert.equal(speakEnglish('hello'), false)
})

test('speaks English with a preferred voice and cancels previous speech', () => {
  const calls = []
  const voice = { lang: 'en-US' }
  globalThis.SpeechSynthesisUtterance = class { constructor(text) { this.text = text } }
  globalThis.window = { speechSynthesis: {
    getVoices: () => [{ lang: 'ar' }, voice],
    cancel: () => calls.push('cancel'),
    speak: utterance => calls.push(utterance),
  } }
  try {
    assert.equal(speakEnglish('hello'), true)
    assert.equal(calls[0], 'cancel')
    assert.equal(calls[1].text, 'hello')
    assert.equal(calls[1].voice, voice)
    assert.equal(calls[1].lang, 'en-US')
    assert.equal(speakEnglish(' '), false)
  } finally {
    delete globalThis.window
    delete globalThis.SpeechSynthesisUtterance
  }
})
