import mammoth from 'mammoth'
import { jsPDF } from 'jspdf'
import { strToU8, zipSync } from 'fflate'
import { getDocument } from 'pdfjs-dist'
import { extractPdf } from './pdf'
import { CONVERSION_LIMIT_MB, fileSizeError } from './file-limits'

export type InputFormat = 'word' | 'pdf' | 'text' | 'images'
export type OutputFormat = 'pdf' | 'word' | 'text' | 'png' | 'jpg'
export const outputs: Record<InputFormat, OutputFormat[]> = {
  word: ['pdf', 'text'], pdf: ['text', 'word', 'png', 'jpg'], text: ['pdf'], images: ['pdf'],
}
export const formatNames = { word: 'Word', pdf: 'PDF', text: 'TXT', images: 'Images', png: 'PNG', jpg: 'JPG' }
export const acceptTypes: Record<InputFormat, string> = {
  word: '.docx', pdf: '.pdf,application/pdf', text: '.txt,text/plain', images: 'image/png,image/jpeg,image/webp',
}
type Result = { blob: Blob; extension: string }

function zip(files: Record<string, Uint8Array>): Blob {
  return new Blob([new Uint8Array(zipSync(files)).buffer], { type: 'application/zip' })
}
function makeTextPdf(text: string): Blob {
  const pdf = new jsPDF({ unit: 'pt', format: 'a4', compress: true })
  const width = pdf.internal.pageSize.getWidth(), height = pdf.internal.pageSize.getHeight()
  const margin = 48, leading = 16
  pdf.setFont('helvetica', 'normal'); pdf.setFontSize(11)
  let y = margin
  for (const paragraph of text.split(/\r?\n/)) {
    const lines = paragraph ? pdf.splitTextToSize(paragraph, width - margin * 2) as string[] : ['']
    for (const line of lines) {
      if (y > height - margin) { pdf.addPage(); y = margin }
      pdf.text(line, margin, y); y += leading
    }
  }
  return pdf.output('blob')
}
function wordPdf(html: string): Blob {
  const body = new DOMParser().parseFromString(html, 'text/html').body
  const blocks = Array.from(body.querySelectorAll('h1,h2,h3,h4,h5,h6,p,li,blockquote,td,th'))
  if (!blocks.length) return makeTextPdf(body.textContent ?? '')
  const pdf = new jsPDF({ unit: 'pt', format: 'a4', compress: true })
  const width = pdf.internal.pageSize.getWidth(), height = pdf.internal.pageSize.getHeight()
  let y = 52
  for (const block of blocks) {
    const text = block.textContent?.replace(/\s+/g, ' ').trim()
    if (!text) continue
    const heading = /^H[1-6]$/.test(block.tagName), size = heading ? 15 : 11, leading = heading ? 21 : 16
    pdf.setFont('helvetica', heading ? 'bold' : 'normal'); pdf.setFontSize(size)
    const lines = pdf.splitTextToSize(block.tagName === 'LI' ? `•  ${text}` : text, width - 104) as string[]
    for (const line of lines) {
      if (y > height - 52) { pdf.addPage(); y = 52 }
      pdf.text(line, 52, y); y += leading
    }
    y += heading ? 8 : 7
  }
  return pdf.output('blob')
}
function xml(text: string) {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
}
function makeWord(pages: string[]): Blob {
  const paragraphs = pages.flatMap(page => page.split(/\n+/)).map(line =>
    `<w:p><w:r><w:t xml:space="preserve">${xml(line)}</w:t></w:r></w:p>`).join('')
  const archive = zip({
    '[Content_Types].xml': strToU8('<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'),
    '_rels/.rels': strToU8('<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'),
    'word/document.xml': strToU8(`<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${paragraphs}<w:sectPr/></w:body></w:document>`),
  })
  return archive.slice(0, archive.size, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document')
}
function canvasBlob(canvas: HTMLCanvasElement, type: string): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Could not encode image.')), type, .9))
}
async function pdfImages(file: File, format: 'png' | 'jpg', progress: (value: number) => void): Promise<Result> {
  const task = getDocument({ data: new Uint8Array(await file.arrayBuffer()) })
  const images: Record<string, Uint8Array> = {}
  let single: Blob | null = null
  try {
    const pdf = await task.promise
    for (let n = 1; n <= pdf.numPages; n++) {
      const page = await pdf.getPage(n), original = page.getViewport({ scale: 1 })
      const scale = Math.min(1.5, Math.sqrt(12_000_000 / (original.width * original.height)))
      const viewport = page.getViewport({ scale }), canvas = document.createElement('canvas')
      canvas.width = Math.ceil(viewport.width); canvas.height = Math.ceil(viewport.height)
      try {
        await page.render({ canvas, viewport }).promise
        const blob = await canvasBlob(canvas, format === 'jpg' ? 'image/jpeg' : 'image/png')
        if (pdf.numPages === 1) single = blob
        else images[`page-${String(n).padStart(3, '0')}.${format}`] = new Uint8Array(await blob.arrayBuffer())
      } finally { canvas.width = canvas.height = 0; page.cleanup() }
      progress(Math.round(n / pdf.numPages * 95))
    }
    return single ? { blob: single, extension: format } : { blob: zip(images), extension: 'zip' }
  } finally { await task.destroy() }
}
async function imagesPdf(files: File[], progress: (value: number) => void): Promise<Blob> {
  const pdf = new jsPDF({ unit: 'pt', format: 'a4', compress: true })
  const width = pdf.internal.pageSize.getWidth(), height = pdf.internal.pageSize.getHeight()
  for (let i = 0; i < files.length; i++) {
    const bitmap = await createImageBitmap(files[i])
    try {
      const canvas = document.createElement('canvas')
      const scale = Math.min(1, 2400 / Math.max(bitmap.width, bitmap.height))
      canvas.width = Math.max(1, Math.round(bitmap.width * scale)); canvas.height = Math.max(1, Math.round(bitmap.height * scale))
      const context = canvas.getContext('2d')
      if (!context) throw new Error('Could not process image.')
      context.fillStyle = '#fff'; context.fillRect(0, 0, canvas.width, canvas.height); context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
      const fit = Math.min((width - 48) / canvas.width, (height - 48) / canvas.height)
      const w = canvas.width * fit, h = canvas.height * fit
      if (i) pdf.addPage()
      pdf.addImage(canvas.toDataURL('image/jpeg', .9), 'JPEG', (width - w) / 2, (height - h) / 2, w, h)
      canvas.width = canvas.height = 0
    } finally { bitmap.close() }
    progress(Math.round((i + 1) / files.length * 95))
  }
  return pdf.output('blob')
}

export async function convertFiles(files: File[], from: InputFormat, to: OutputFormat, progress: (value: number) => void): Promise<Result> {
  if (!files.length || !outputs[from].includes(to)) throw new Error('Choose a supported conversion.')
  const sizeError = fileSizeError(files, CONVERSION_LIMIT_MB, 'Conversion files')
  if (sizeError) throw new Error(sizeError)
  const file = files[0]
  progress(5)
  if (from === 'images') return { blob: await imagesPdf(files, progress), extension: 'pdf' }
  if (from === 'pdf' && (to === 'png' || to === 'jpg')) return pdfImages(file, to, progress)
  if (from === 'word' && to === 'pdf') {
    const { value } = await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() })
    progress(65)
    return { blob: wordPdf(value), extension: 'pdf' }
  }
  let pages: string[]
  if (from === 'pdf') pages = await extractPdf(file, (done, total) => progress(Math.round(done / total * 90)))
  else if (from === 'word') {
    const { value } = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() })
    pages = [value]; progress(65)
  } else pages = [await file.text()]
  const text = pages.join('\n\n')
  if (!text.trim()) throw new Error('No selectable text was found in this file.')
  if (to === 'text') return { blob: new Blob([text], { type: 'text/plain;charset=utf-8' }), extension: 'txt' }
  if (to === 'word') return { blob: makeWord(pages), extension: 'docx' }
  return { blob: makeTextPdf(text), extension: 'pdf' }
}
