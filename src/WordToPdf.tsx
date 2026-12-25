import { useRef, useState } from 'react'
import { acceptTypes, convertFiles, formatNames, outputs, type InputFormat, type OutputFormat } from './converter'
import { Icon } from './icons'
import { CONVERSION_LIMIT_MB, fileSizeError } from './file-limits'

function WandArt() {
  return <svg className="converter-wand" viewBox="0 0 260 190" aria-hidden="true">
    <defs><linearGradient id="wand-wood" x1="0" y1="1" x2="1" y2="0"><stop stopColor="#67452e"/><stop offset=".5" stopColor="#a87a50"/><stop offset="1" stopColor="#60402c"/></linearGradient></defs>
    <g transform="translate(37 148) rotate(-38)">
      <path d="M0 0 Q-4 -5 3 -9 L29 -12 49 -8 70 -10 94 -7 119 -9 144 -4 158 0 139 3 117 2 93 6 69 3 47 8 27 5 5 7 Q-3 5 0 0Z" fill="url(#wand-wood)" stroke="#503724" strokeWidth="2"/>
      <path d="M5 -8l14 13m-6-15L27 5m-3-17 14 18m3-15 10 14m4-14 12 12m7-12 9 12m13-10 8 9m17-8 7 6" fill="none" stroke="#d2aa77" strokeWidth="2" opacity=".8"/>
      <path d="M0 0q10-4 24-2t27-2 31 1 29-2 26 0" fill="none" stroke="#533826" strokeWidth="1.5"/>
    </g>
    {[[164, 74, 7], [183, 53, 6], [207, 39, 5], [190, 82, 4], [221, 19, 4], [231, 53, 3]].map(([x,y,r], i) =>
      <path key={i} className="wand-spark" style={{ animationDelay: `${-i * .35}s` }} d={`M${x} ${y-r}l${r} ${r} -${r} ${r} -${r} -${r}Z`} fill="var(--room-primary)"/>)}
  </svg>
}

export function WordToPdf() {
  const input = useRef<HTMLInputElement>(null)
  const [from, setFrom] = useState<InputFormat>('word')
  const [to, setTo] = useState<OutputFormat>('pdf')
  const [files, setFiles] = useState<File[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<{ blob: Blob; extension: string } | null>(null)
  const [progress, setProgress] = useState(0)
  function reset() { setFiles([]); setResult(null); setError(''); setProgress(0) }
  async function convert() {
    if (!files.length || busy) return
    setBusy(true); setError(''); setResult(null)
    try {
      const converted = await convertFiles(files, from, to, setProgress)
      setProgress(100); setResult(converted)
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not convert this file.') }
    finally { setBusy(false) }
  }
  function download() {
    if (!result || !files[0]) return
    const url = URL.createObjectURL(result.blob), anchor = document.createElement('a')
    anchor.href = url; anchor.download = files[0].name.replace(/\.[^.]+$/, '') + '.' + result.extension
    anchor.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1500)
  }
  return <section className="converter-panel converter-workspace">
    <input ref={input} hidden type="file" accept={acceptTypes[from]} multiple={from === 'images'} onChange={event => {
      const selected = Array.from(event.target.files ?? []); reset(); event.target.value = ''
      const sizeError = fileSizeError(selected, CONVERSION_LIMIT_MB, 'Conversion files')
      if (sizeError) { setError(sizeError); return }
      setFiles(selected)
    }}/>
    <button className="converter-stage" onClick={() => input.current?.click()} disabled={busy}>
      <WandArt/><strong>{files.length ? files.length === 1 ? files[0].name : `${files.length} images selected` : `Choose ${from === 'images' ? 'images' : formatNames[from] + ' file'}`}</strong>
      <small>{files.length ? 'Tap to change selection' : 'Select a file from your device'}</small>
    </button>
    <div className="converter-format"><span>Convert from</span>
      <label className="format-select"><select aria-label="Source format" value={from} disabled={busy} onChange={event => {
        const next = event.target.value as InputFormat; setFrom(next); setTo(outputs[next][0]); reset()
      }}>{(Object.keys(outputs) as InputFormat[]).map(format => <option key={format} value={format}>{formatNames[format]}</option>)}</select><Icon name="chevron" size={16}/></label>
      <span>to</span><label className="format-select"><select aria-label="Output format" value={to} disabled={busy} onChange={event => {
        setTo(event.target.value as OutputFormat); setResult(null); setError(''); setProgress(0)
      }}>{outputs[from].map(format => <option key={format} value={format}>{formatNames[format]}</option>)}</select><Icon name="chevron" size={16}/></label>
    </div>
    {result ? <button className="confirm-add-button" onClick={download}>Download {result.extension.toUpperCase()}<Icon name="right" size={19}/></button> :
      <button className="confirm-add-button" onClick={() => void convert()} disabled={!files.length || busy}>{busy ? `Converting ${progress}%` : 'Confirm'}<Icon name="right" size={19}/></button>}
    {busy && <div className="conversion-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}><span style={{ width: `${progress}%` }}/></div>}
    {error && <p className="error" role="alert">{error}</p>}
    <p className="converter-note">Maximum {CONVERSION_LIMIT_MB} MB total per conversion. Files are converted on your device. Word and PDF text conversion may simplify formatting.</p>
  </section>
}
