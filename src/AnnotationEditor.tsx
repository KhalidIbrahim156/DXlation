import { useEffect, useRef, useState } from 'react'
import { addAnnotation, updateAnnotation, highlightColors, type Annotation, type AnnotationInput, type HighlightColor } from './annotations'

export function AnnotationEditor({ entry, onClose, onChanged }: {
  entry: Annotation | AnnotationInput; onClose: () => void; onChanged: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [color, setColor] = useState<HighlightColor>(entry.color)
  const [note, setNote] = useState(entry.note)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => { dialog.current?.showModal() }, [])

  async function save() {
    setBusy(true); setError('')
    try {
      if ('id' in entry) await updateAnnotation(entry.id, color, note)
      else await addAnnotation({ ...entry, color, note })
      onChanged(); onClose()
    } catch { setError('Could not save this highlight. Check browser storage.') }
    finally { setBusy(false) }
  }
  return <dialog ref={dialog} className="word-dialog" aria-label="Highlight and note"
    onCancel={e => { e.preventDefault(); onClose() }} onClick={e => { if (e.target === e.currentTarget) onClose() }}>
    <div className="word-dialog-content">
      <div className="word-dialog-heading"><h2>Highlight and note</h2><button className="translation-button" onClick={onClose}>Close</button></div>
      <p className="word-context selection-text" lang="en" dir="ltr">{entry.text}</p>
      <fieldset className="highlight-colors"><legend>Highlight color</legend>
        {highlightColors.map(value => <label key={value}><input type="radio" name="highlight-color" value={value}
          checked={color === value} onChange={() => setColor(value)}/><span className={'highlight-swatch mark-' + value}/>{value}</label>)}
      </fieldset>
      <label className="word-label" htmlFor="annotation-note">Note (optional)</label>
      <textarea id="annotation-note" rows={4} value={note} onChange={e => setNote(e.target.value)} placeholder="Write a note"/>
      {error && <div className="error" role="alert">{error}</div>}
      <button className="translation-button primary" disabled={busy} onClick={() => void save()}>{busy ? 'Saving…' : 'Save highlight'}</button>
    </div>
  </dialog>
}
