import { useEffect, useState } from 'react'
import { englishVoices, speakEnglish, speechAvailable } from './speech'
import { loadSpeechPreferences, saveSpeechPreferences, type SpeechPreferences } from './speech-settings'
import { isNativeAndroid } from './native-speech.ts'

export function SpeechSettings() {
  const [preferences, setPreferences] = useState(loadSpeechPreferences)
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])
  const [warning, setWarning] = useState('')
  useEffect(() => {
    if (!speechAvailable() || isNativeAndroid) return
    const refresh = () => setVoices(englishVoices())
    refresh()
    window.speechSynthesis.addEventListener('voiceschanged', refresh)
    return () => window.speechSynthesis.removeEventListener('voiceschanged', refresh)
  }, [])
  function update(next: SpeechPreferences) {
    setPreferences(next)
    setWarning(saveSpeechPreferences(next) ? '' : 'Speech settings could not be saved.')
  }
  return <section className="settings-section">
    <h2>Voice and audio</h2><p>Choose an English voice and adjust how it sounds. Available voices depend on your browser and device. Some voices may use a network service.</p>
    <div className="speech-settings">
      <label>English voice <select value={isNativeAndroid ? '' : preferences.voiceURI} disabled={!speechAvailable() || isNativeAndroid}
        onChange={e => update({ ...preferences, voiceURI: e.target.value })}>
        <option value="">Automatic</option>
        {preferences.voiceURI && !voices.some(v => v.voiceURI === preferences.voiceURI) &&
          <option value={preferences.voiceURI}>Previously selected voice (unavailable)</option>}
        {voices.map(voice => <option key={voice.voiceURI} value={voice.voiceURI}>{voice.name} · {voice.lang}</option>)}
      </select></label>
      {isNativeAndroid && <p className="word-meta">Android uses the English voice selected in your device's text to speech settings.</p>}
      {(['rate', 'pitch', 'volume'] as const).map(key => <label key={key}>
        {key === 'rate' ? 'Speed' : key === 'pitch' ? 'Pitch' : 'Volume'} · {Math.round(preferences[key] * 100)}%
        <input type="range" min={key === 'rate' ? 0.6 : key === 'pitch' ? 0.5 : 0} max={key === 'volume' ? 1 : 1.5}
          step={0.05} value={preferences[key]} onChange={e => update({ ...preferences, [key]: Number(e.target.value) })}/>
      </label>)}
      <button className="translation-button" disabled={!speechAvailable()} onClick={() =>
        speakEnglish('The quiet of the morning has a particular quality.', preferences)}>Preview voice</button>
      {!speechAvailable() && <p>Speech is unavailable in this browser.</p>}
      {warning && <p role="alert">{warning}</p>}
    </div>
  </section>
}
