import { englishUtterance, speechAvailable, speechChunks } from './speech.ts'
import { loadSpeechPreferences } from './speech-settings.ts'

export type Playback = { status: 'idle' | 'playing' | 'paused'; index: number | null; error: string }
const idle: Playback = { status: 'idle', index: null, error: '' }

export class ReaderPlayer {
  private state: Playback = idle
  private token = 0
  private texts: string[] = []
  private chunks: string[][] = []
  private rate = loadSpeechPreferences().rate
  private single = false
  private publish: (state: Playback) => void

  constructor(publish: (state: Playback) => void) { this.publish = publish }
  private update(state: Playback) { this.state = state; this.publish(state) }

  play(texts: string[], index = 0, single = false) {
    if (!speechAvailable() || !texts[index]?.trim()) return
    const token = ++this.token
    this.texts = texts
    this.chunks = texts.map(text => speechChunks(text))
    this.single = single
    this.singleIndex = index
    try {
      window.speechSynthesis.cancel()
      window.speechSynthesis.resume()
      this.speak(index, token)
    } catch { this.update({ ...idle, error: 'Audio playback is unavailable.' }) }
  }

  private singleIndex = 0

  private speak(index: number, token: number, chunk = 0) {
    if (token !== this.token) return
    if (index >= this.texts.length || (this.single && index > this.singleIndex)) { this.update(idle); return }
    if (!this.texts[index].trim()) { this.speak(index + 1, token); return }
    const utterance = englishUtterance(this.chunks[index][chunk], this.rate)
    this.update({ status: 'playing', index, error: '' })
    utterance.onend = () => {
      if (token !== this.token) return
      try {
        if (chunk + 1 < this.chunks[index].length) this.speak(index, token, chunk + 1)
        else this.speak(index + 1, token)
      }
      catch { this.token++; this.update({ ...idle, error: 'Audio playback is unavailable.' }) }
    }
    utterance.onerror = event => {
      if (token !== this.token) return
      this.token++
      this.update({ ...idle, error: event.error === 'canceled' || event.error === 'interrupted' ? '' : 'Audio playback failed. Check your browser voice settings.' })
    }
    window.speechSynthesis.speak(utterance)
  }

  pause() {
    if (this.state.status !== 'playing') return
    window.speechSynthesis.pause()
    this.update({ ...this.state, status: 'paused' })
  }
  resume() {
    if (this.state.status !== 'paused') return
    window.speechSynthesis.resume()
    this.update({ ...this.state, status: 'playing' })
  }
  stop() {
    this.token++
    if (this.state.status !== 'idle' && speechAvailable()) window.speechSynthesis.cancel()
    this.update(idle)
  }
  setRate(rate: number) {
    if (!Number.isFinite(rate)) return
    this.rate = Math.max(0.6, Math.min(1.5, rate))
    const { status, index } = this.state
    if (status !== 'idle' && index !== null) {
      this.play(this.texts, index, this.single)
      if (status === 'paused') this.pause()
    }
  }
}
