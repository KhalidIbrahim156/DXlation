import { loadSpeechPreferences, type SpeechPreferences } from './speech-settings.ts'
import { isNativeAndroid, nativeSpeech } from './native-speech.ts'

export function speechAvailable(): boolean {
  return isNativeAndroid || (typeof window !== 'undefined' && !!window.speechSynthesis && typeof SpeechSynthesisUtterance === 'function')
}

export function englishVoices(): SpeechSynthesisVoice[] {
  if (isNativeAndroid || !speechAvailable()) return []
  return window.speechSynthesis.getVoices().filter(voice => /^en([-_]|$)/i.test(voice.lang))
}

// Short utterances avoid browser speech engines cutting off long passages.
export function speechChunks(text: string, limit = 180): string[] {
  const chunks: string[] = []
  let rest = text.trim()
  while (rest.length > limit) {
    const prefix = rest.slice(0, limit + 1)
    const punctuation = Math.max(prefix.lastIndexOf(', '), prefix.lastIndexOf('; '), prefix.lastIndexOf(': '))
    const space = prefix.lastIndexOf(' ')
    const end = punctuation >= limit / 2 ? punctuation + 1 : space > 0 ? space : limit
    chunks.push(rest.slice(0, end).trim())
    rest = rest.slice(end).trim()
  }
  if (rest) chunks.push(rest)
  return chunks
}

export function englishUtterance(text: string, rate?: number, preferences: SpeechPreferences = loadSpeechPreferences()): SpeechSynthesisUtterance {
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = 'en-US'
  const voices = englishVoices()
  const voice = voices.find(v => v.voiceURI === preferences.voiceURI && !!preferences.voiceURI) ??
    voices.find(v => v.lang.toLowerCase() === 'en-us' && v.localService) ??
    voices.find(v => v.lang.toLowerCase() === 'en-us') ?? voices[0]
  if (voice) { utterance.voice = voice; utterance.lang = voice.lang }
  utterance.rate = rate ?? preferences.rate
  utterance.pitch = preferences.pitch
  utterance.volume = preferences.volume
  return utterance
}

export function speakEnglish(word: string, preferences?: SpeechPreferences): boolean {
  if (!speechAvailable() || !word.trim()) return false
  if (isNativeAndroid) {
    const settings = preferences ?? loadSpeechPreferences()
    void nativeSpeech.speak({ text: word, rate: settings.rate, pitch: settings.pitch, volume: settings.volume }).catch(() => {})
    return true
  }
  try {
    const synthesis = window.speechSynthesis
    const utterance = englishUtterance(word, undefined, preferences)
    synthesis.cancel()
    synthesis.speak(utterance)
    return true
  } catch { return false }
}

