import { useEffect, useRef, useState } from 'react'
import { translateWithProvider, providerNames, type ProviderConfig } from './providers'
import { getWord, saveWord, type WordSelection } from './vocabulary'
import { speakEnglish, speechAvailable } from './speech'
import { Icon } from './icons'
import { GoogleAttribution } from './GoogleAttribution'

type Props = { selection: WordSelection; config: ProviderConfig; onClose: () => void; onSaved: () => void }

export function WordDialog({ selection, config, onClose, onSaved }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const request = useRef<AbortController | null>(null)
  const [translation, setTranslation] = useState('')
  const [existing, setExisting] = useState(false)
  const [loading, setLoading] = useState(true)
  const [working, setWorking] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [dictionary, setDictionary] = useState('')

  useEffect(() => {
    dialog.current?.showModal()
    let active = true
    getWord(selection.word, selection.style).then(entry => {
      if (active && entry) { setTranslation(entry.translation); setExisting(true) }
    }).catch(() => { if (active) setError('Local vocabulary storage is unavailable.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false; request.current?.abort() }
  }, [selection])

  async function lookup() {
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    setWorking(true); setError('')
    try {
      const [pair] = await translateWithProvider([{ en: selection.word, paragraph: 0 }],
        { ...config, wordContext: selection.context }, controller.signal)
      if (!controller.signal.aborted) setTranslation(pair.ar)
    } catch (err) {
      if (!controller.signal.aborted) setError(err instanceof TypeError
        ? 'Could not connect to the selected provider.' : err instanceof Error ? err.message : 'Translation failed.')
    } finally {
      if (request.current === controller) { request.current = null; setWorking(false) }
    }
  }

  async function save() {
    setSaving(true); setError('')
    try {
      await saveWord(selection, translation)
      onSaved()
    } catch { setError('Could not save this word. Check browser storage permissions or space.') }
    finally { setSaving(false) }
  }

  async function details() {
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    setWorking(true); setError(''); setDictionary('')
    try {
      const [pair] = await translateWithProvider([{ en: selection.word, paragraph: 0 }],
        { ...config, dictionaryContext: selection.context }, controller.signal)
      if (!controller.signal.aborted) setDictionary(pair.ar)
    } catch (err) {
      if (!controller.signal.aborted) setError(err instanceof TypeError ? 'Could not connect to the selected provider.'
        : err instanceof Error ? err.message : 'Dictionary lookup failed.')
    } finally { if (request.current === controller) { request.current = null; setWorking(false) } }
  }

  return <dialog ref={dialog} className="word-dialog" onCancel={e => { e.preventDefault(); onClose() }}
    onClick={e => { if (e.target === e.currentTarget) onClose() }} aria-labelledby="word-dialog-title">
    <div className="word-dialog-content">
      <div className="word-dialog-heading"><div><div className="overline">WORD LOOKUP</div><div className="word-pronunciation"><h2 id="word-dialog-title" lang="en" dir="ltr">{selection.word}</h2>
        <button className="translation-button speech-button" disabled={!speechAvailable()} onClick={() => speakEnglish(selection.word)} aria-label="Play English pronunciation" title="Play pronunciation"><Icon name="volume" size={18}/></button></div></div>
        <button className="translation-button" onClick={onClose} aria-label="Close word lookup">Close</button></div>
      {!speechAvailable() && <p className="word-meta">Pronunciation is unavailable in this browser.</p>}
      <p className="word-context" lang="en" dir="ltr">{selection.context}</p>
      <p className="word-meta">{selection.book} · Page {selection.page + 1} · {selection.style === 'egyptian' ? 'Egyptian Arabic' : 'Modern Standard Arabic'}</p>
      <label className="word-label" htmlFor="word-translation">Arabic translation</label>
      <textarea id="word-translation" lang="ar" dir="rtl" rows={2} value={translation} disabled={loading || working || saving}
        onChange={e => setTranslation(e.target.value)} placeholder="Enter a translation or request one from the provider"/>
      {translation && config.provider === 'offline' && <GoogleAttribution/>}
      <p className="word-meta">{config.provider === 'offline' || config.provider === 'opus' ? 'Translation runs on this device. Dictionary details require an AI provider.' : config.provider === 'ollama' ? 'Lookup uses local Ollama.' : `Lookup sends this word and its sentence to ${providerNames[config.provider]}.`}</p>
      {dictionary && <section className="dictionary-entry"><h3>Dictionary entry</h3><p lang="ar" dir="auto">{dictionary}</p></section>}
      {error && <div className="error" role="alert">{error}</div>}
      <div className="word-dialog-actions">
        <button className="translation-button" disabled={loading || working || saving} onClick={() => void lookup()}>{working ? 'Translating…' : 'Translate word'}</button>
        <button className="translation-button" disabled={loading || working || saving || config.provider === 'offline' || config.provider === 'opus'} onClick={() => void details()}>Dictionary details</button>
        <button className="translation-button primary" disabled={!translation.trim() || loading || working || saving} onClick={() => void save()}>
          {saving ? 'Saving…' : existing ? 'Update word' : 'Add to vocabulary'}
        </button>
      </div>
    </div>
  </dialog>
}
