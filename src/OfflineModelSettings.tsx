import { useEffect, useState } from 'react'
import { offlineModel } from './offline-model.ts'

export function OfflineModelSettings() {
  const [ready, setReady] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [message, setMessage] = useState('')

  useEffect(() => {
    let active = true
    let remove: (() => Promise<void>) | undefined
    offlineModel.status().then(s => { if (active) { setReady(s.ready); setDownloading(s.downloading) } })
      .catch(() => { if (active) setMessage('Could not check the offline model.') })
    void offlineModel.addListener('progress', event => {
      if (!active) return
      setProgress(event.progress)
      if (event.progress >= 1) { setReady(true); setDownloading(false) }
    }).then(listener => { if (active) remove = () => listener.remove(); else void listener.remove() })
    return () => { active = false; if (remove) void remove() }
  }, [])

  useEffect(() => {
    if (!downloading) return
    const timer = window.setInterval(() => {
      void offlineModel.status().then(status => {
        if (!status.downloading) {
          setDownloading(false); setReady(status.ready)
          if (!status.ready) setMessage('Download did not finish. Try again to resume.')
        }
      }).catch(() => {})
    }, 2000)
    return () => window.clearInterval(timer)
  }, [downloading])

  async function download() {
    setDownloading(true); setProgress(0); setMessage('')
    try { await offlineModel.download(); setReady(true); setMessage('Model downloaded. Offline translation is ready.') }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Download failed. Try again.') }
    finally { setDownloading(false) }
  }
  async function removeModel() {
    setMessage('')
    try { await offlineModel.remove(); setReady(false); setProgress(0); setMessage('Model removed.') }
    catch { setMessage('Could not remove the model.') }
  }
  return <div className="provider-fields">
    <strong>OPUS-MT English → Arabic</strong>
    <small>Download once over the internet. Allow roughly 120 MB of free space for the model. Produces Modern Standard Arabic only.</small>
    {downloading && <progress max={1} value={progress} aria-label="Model download progress"/>}
    <button className="translation-button" disabled={downloading} onClick={() => void (ready ? removeModel() : download())}>
      {downloading ? `Downloading… ${Math.round(progress * 100)}%` : ready ? 'Remove offline model' : 'Download offline model'}
    </button>
    {message && <small role="status">{message}</small>}
    <small>Model by <a href="https://huggingface.co/Xenova/opus-mt-en-ar" target="_blank" rel="noreferrer">Xenova / Helsinki-NLP</a> · <a href="https://huggingface.co/Helsinki-NLP/opus-mt-en-ar" target="_blank" rel="noreferrer">Apache 2.0 base model</a></small>
  </div>
}
