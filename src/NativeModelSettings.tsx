import { useEffect, useState } from 'react'
import { nativeTranslation } from './native-translation.ts'
import { GoogleAttribution } from './GoogleAttribution'

export function NativeModelSettings() {
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  useEffect(() => {
    let active = true
    nativeTranslation.status().then(result => { if (active) setReady(result.ready) })
      .catch(() => { if (active) setMessage('Could not check the translation model.') })
    return () => { active = false }
  }, [])
  async function change() {
    setBusy(true); setMessage('')
    try {
      if (ready) await nativeTranslation.remove()
      else await nativeTranslation.download()
      setReady(!ready); setMessage(ready ? 'Model removed.' : 'Offline translation is ready.')
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Model operation failed.') }
    finally { setBusy(false) }
  }
  return <div className="provider-fields">
    <strong>Google ML Kit · English → Arabic</strong>
    <small>Runs on the device. Download the language model once using an internet connection. Arabic dialect selection is unavailable.</small>
    <button className="translation-button" disabled={busy} onClick={() => void change()}>
      {busy ? 'Please wait…' : ready ? 'Remove Google model' : 'Download Google model'}
    </button>
    {message && <small role="status">{message}</small>}
    <GoogleAttribution/>
    <small>Translations are automatic and may contain errors. Google provides no warranty of accuracy.</small>
  </div>
}
