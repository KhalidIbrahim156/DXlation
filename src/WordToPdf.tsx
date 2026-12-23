import { useRef, useState } from 'react'
import mammoth from 'mammoth'
import { jsPDF } from 'jspdf'
import { Icon } from './icons'

type Block = { text: string; kind: 'paragraph' | 'heading' | 'list' }

function wordBlocks(html: string): Block[] {
  const document = new DOMParser().parseFromString(html, 'text/html')
  const blocks: Block[] = []
  for (const element of document.body.querySelectorAll('h1,h2,h3,h4,h5,h6,p,li,blockquote,td,th')) {
    const text = element.textContent?.replace(/\s+/g, ' ').trim()
    if (!text) continue
    blocks.push({ text, kind: element.matches('h1,h2,h3,h4,h5,h6') ? 'heading' : element.matches('li') ? 'list' : 'paragraph' })
  }
  if (!blocks.length) {
    const text = document.body.textContent?.replace(/\s+/g, ' ').trim()
    if (text) blocks.push({ text, kind: 'paragraph' })
  }
  return blocks
}

function makePdf(blocks: Block[]): Blob {
  const pdf = new jsPDF({ unit: 'pt', format: 'a4', compress: true })
  const pageWidth = pdf.internal.pageSize.getWidth()
  const pageHeight = pdf.internal.pageSize.getHeight()
  const left = 52, right = 52, bottom = 52
  let y = 54
  for (const block of blocks) {
    const size = block.kind === 'heading' ? 15 : 11
    const leading = block.kind === 'heading' ? 21 : 16
    pdf.setFont('helvetica', block.kind === 'heading' ? 'bold' : 'normal')
    pdf.setFontSize(size)
    const text = block.kind === 'list' ? `•  ${block.text}` : block.text
    const lines = pdf.splitTextToSize(text, pageWidth - left - right) as string[]
    if (y + lines.length * leading > pageHeight - bottom) { pdf.addPage(); y = 54 }
    pdf.text(lines, left, y, { lineHeightFactor: leading / size })
    y += lines.length * leading + (block.kind === 'heading' ? 8 : 7)
  }
  return pdf.output('blob')
}

export function WordToPdf() {
  const input = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<Blob | null>(null)
  const [progress, setProgress] = useState(0)

  async function convert() {
    if (!file || busy) return
    setBusy(true); setError(''); setResult(null); setProgress(15)
    try {
      const { value } = await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() })
      setProgress(65)
      const pdfBlob = makePdf(wordBlocks(value))
      setProgress(100); setResult(pdfBlob)
    } catch { setError('Could not convert this Word file. Please try another .docx file.') }
    finally { setBusy(false) }
  }

  function download() {
    if (!result || !file) return
    const url = URL.createObjectURL(result)
    const anchor = document.createElement('a')
    anchor.href = url; anchor.download = file.name.replace(/\.docx$/i, '') + '.pdf'
    anchor.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1500)
  }

  return <section className="converter-panel">
    <input ref={input} hidden type="file" accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={event => {
      setFile(event.target.files?.[0] ?? null); setResult(null); setError(''); setProgress(0); event.target.value = ''
    }}/>
    <button className="converter-pick" onClick={() => input.current?.click()} disabled={busy}>
      <span className="converter-art"><Icon name="file" size={38}/><span className="converter-sparkles" aria-hidden="true">◇　◇<br/>　◇</span></span>
      <span><strong>{file?.name ?? 'Choose a Word file'}</strong><small>{file ? 'DOCX file selected' : 'Select a .docx file from your device'}</small></span>
    </button>
    <div className="converter-format"><span>Convert from</span><strong>Word</strong><span>to</span><strong>PDF</strong></div>
    {!result && <button className="confirm-add-button" onClick={() => void convert()} disabled={!file || busy}>{busy ? 'Converting…' : 'Convert'}<Icon name="right" size={19}/></button>}
    {busy && <div className="conversion-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}><span style={{ width: `${progress}%` }}/></div>}
    {result && <button className="confirm-add-button" onClick={download}>Download PDF<Icon name="right" size={19}/></button>}
    {error && <p className="error" role="alert">{error}</p>}
    <p className="converter-note">Files are converted on your device.</p>
  </section>
}
