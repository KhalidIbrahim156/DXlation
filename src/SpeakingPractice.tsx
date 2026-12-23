import { useEffect, useRef, useState } from 'react'
import { compareSpeech, recognitionConstructor, type Recognition } from './speaking-practice'
import { listWords, type VocabularyWord } from './vocabulary'
import { speakEnglish, speechAvailable } from './speech'
import { Icon } from './icons'
import { isNativeAndroid, nativeSpeech } from './native-speech.ts'

export function SpeakingPractice({ initialText, inline = false, onOpenFull, onClose }: {
  initialText: string; inline?: boolean; onOpenFull?: () => void; onClose?: () => void
}) {
  const [target, setTarget] = useState(initialText.slice(0, 500))
  const [words, setWords] = useState<VocabularyWord[]>([])
  const [listening, setListening] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [error, setError] = useState('')
  const recognition = useRef<Recognition | null>(null)
  const Constructor = recognitionConstructor()
  useEffect(() => {
    let active = true
    if (!inline) listWords().then(items => { if (active) setWords(items) }).catch(() => {})
    return () => {
      active = false
      const current = recognition.current
      recognition.current = null
      if (current) { current.onresult = null; current.onerror = null; current.onend = null; current.abort() }
    }
  }, [inline])

  function start() {
    if (isNativeAndroid && target.trim()) {
      setError(''); setTranscript(''); setListening(true)
      void nativeSpeech.recognize().then(result => setTranscript(result.text.trim().slice(0, 2000)))
        .catch(err => setError(err instanceof Error ? err.message : 'Speech recognition failed.'))
        .finally(() => setListening(false))
      return
    }
    if (!Constructor || !target.trim() || recognition.current) return
    setError(''); setTranscript('')
    const current = new Constructor()
    recognition.current = current
    current.lang = 'en-US'; current.continuous = false; current.interimResults = true
    current.onresult = event => {
      const text = Array.from(event.results, result => result[0].transcript).join(' ').trim().slice(0, 2000)
      setTranscript(text)
    }
    current.onerror = event => {
      setError(event.error === 'not-allowed' || event.error === 'service-not-allowed'
        ? 'Microphone access was denied. Check browser permissions.'
        : 'Speech recognition failed: ' + event.error)
      if (recognition.current === current) { recognition.current = null; setListening(false) }
    }
    current.onend = () => { if (recognition.current === current) { recognition.current = null; setListening(false) } }
    try { current.start(); setListening(true) }
    catch { recognition.current = null; setListening(false); setError('Could not start the microphone.') }
  }
  const comparison = transcript ? compareSpeech(target, transcript) : null
  return <div className={inline ? 'inline-practice' : 'content'}>
    {inline ? <div className="settings-heading"><strong>Practice this sentence</strong>
      <button className="translation-button" onClick={onClose}>Close</button></div>
      : <div className="intro"><div className="eyebrow"><span/> READING WORKSPACE</div><h1>Speaking practice</h1>
        <p>Read an English word or sentence aloud and compare the recognized text.</p></div>}
    <section className={inline ? '' : 'flashcard-session'}>
      {inline ? <p className="practice-target" lang="en" dir="ltr">{target}</p> : <>
        <label className="word-label" htmlFor="practice-target">Practice text</label>
        <textarea className="practice-input" id="practice-target" value={target} maxLength={500} rows={3} disabled={listening}
          onChange={e => { setTarget(e.target.value); setTranscript('') }}/></>}
      {initialText.length > 500 && <p className="word-meta">The practice text was shortened to 500 characters.</p>}
      {words.length > 0 && <label className="word-label">Choose a saved word
        <select disabled={listening} value="" onChange={e => { setTarget(e.target.value); setTranscript('') }}>
          <option value="">Select a word</option>{words.map(word => <option key={word.id} value={word.word}>{word.word}</option>)}
        </select></label>}
      <div className="book-actions">
        <button className="translation-button" disabled={!speechAvailable() || !target.trim() || listening} onClick={() => speakEnglish(target)}>
          <Icon name="volume" size={17}/> Listen to example</button>
        {listening ? isNativeAndroid ? <button className="browse" disabled>Listening…</button> : <button className="browse" onClick={() => recognition.current?.stop()}>Stop microphone</button>
          : <button className="browse" disabled={(!Constructor && !isNativeAndroid) || !target.trim()} onClick={start}>Start microphone</button>}
        {inline && <button className="translation-button" onClick={onOpenFull}>Open full practice page</button>}
      </div>
      <p className="word-meta">Starting the microphone lets your browser's speech recognition service process audio. It may use an online service. DXlation does not save recordings.</p>
      {!Constructor && !isNativeAndroid && <p role="alert">Speech recognition is unavailable in this browser.</p>}
      {error && <div className="error" role="alert">{error}</div>}
      {comparison && <div className="flashcard-face" aria-live="polite">
        <strong>Text match · {comparison.score}%</strong><p>{transcript}</p>
        <p>{comparison.words.map((word, i) => <span key={i} className={word.matched ? 'speech-matched' : 'speech-missed'}>{word.word} </span>)}</p>
        <p className="word-meta">This compares recognized words with the target. It does not measure pronunciation or accent quality.</p>
      </div>}
    </section>
  </div>
}
