export type SpeechPreferences = { voiceURI: string; rate: number; pitch: number; volume: number }
export const defaultSpeech: SpeechPreferences = { voiceURI: '', rate: 0.9, pitch: 1, volume: 1 }
const KEY = 'dxlation-speech-settings'
const clamp = (value: unknown, fallback: number, min: number, max: number) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback

export function parseSpeechPreferences(value: unknown): SpeechPreferences {
  const data = value && typeof value === 'object' ? value as Partial<SpeechPreferences> : {}
  return { voiceURI: typeof data.voiceURI === 'string' ? data.voiceURI : '',
    rate: clamp(data.rate, 0.9, 0.6, 1.5), pitch: clamp(data.pitch, 1, 0.5, 1.5), volume: clamp(data.volume, 1, 0, 1) }
}
export function loadSpeechPreferences(): SpeechPreferences {
  try { return parseSpeechPreferences(JSON.parse(localStorage.getItem(KEY) ?? 'null')) }
  catch { return { ...defaultSpeech } }
}
export function saveSpeechPreferences(value: SpeechPreferences): boolean {
  try { localStorage.setItem(KEY, JSON.stringify(parseSpeechPreferences(value))); return true }
  catch { return false }
}
