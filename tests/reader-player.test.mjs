import test from 'node:test'
import assert from 'node:assert/strict'
import { ReaderPlayer } from '../src/reader-player.ts'

test('plays a page in order, pauses, changes speed and ignores stale events', () => {
  const spoken = []
  const calls = []
  globalThis.SpeechSynthesisUtterance = class { constructor(text) { this.text = text } }
  globalThis.window = { speechSynthesis: {
    getVoices: () => [], cancel: () => calls.push('cancel'), resume: () => calls.push('resume'),
    pause: () => calls.push('pause'), speak: utterance => spoken.push(utterance),
  } }
  try {
    const states = []
    const player = new ReaderPlayer(state => states.push(state))
    player.play(['First.', 'Second.'])
    assert.equal(states.at(-1).index, 0)
    player.pause()
    assert.equal(states.at(-1).status, 'paused')
    player.resume()
    spoken[0].onend()
    assert.equal(spoken[1].text, 'Second.')
    player.setRate(1.25)
    assert.equal(spoken[2].rate, 1.25)
    spoken[1].onend()
    assert.equal(states.at(-1).status, 'playing')
    spoken[2].onend()
    assert.equal(states.at(-1).status, 'idle')
    player.play(['First.', 'Second.'], 0, true)
    spoken.at(-1).onend()
    assert.equal(states.at(-1).status, 'idle')
    player.play(['First.'])
    const pending = spoken.at(-1)
    player.stop()
    pending.onend()
    assert.equal(states.at(-1).status, 'idle')
    assert.ok(calls.includes('pause'))
  } finally { delete globalThis.window; delete globalThis.SpeechSynthesisUtterance }
})
