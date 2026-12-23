import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { cleanPages, type RawPage } from './text'
import { textLines } from './pdf-lines'
import type { Chapter } from './chapters'

GlobalWorkerOptions.workerSrc = workerUrl

export async function extractOutline(file: Blob): Promise<Chapter[]> {
  const task = getDocument({ data: new Uint8Array(await file.arrayBuffer()) })
  try {
    const pdf = await task.promise
    const outline = await pdf.getOutline()
    const chapters: Chapter[] = []
    async function visit(items: NonNullable<typeof outline>, depth: number) {
      if (depth > 12) return
      for (const item of items) {
        if (chapters.length >= 5000) break
        try {
          const dest = typeof item.dest === 'string' ? await pdf.getDestination(item.dest) : item.dest
          if (Array.isArray(dest) && dest.length) {
            const ref = dest[0]
            const page = typeof ref === 'number' ? ref : ref && typeof ref === 'object' ? await pdf.getPageIndex(ref) : -1
            if (Number.isInteger(page) && page >= 0 && page < pdf.numPages && item.title?.trim()) {
              chapters.push({ title: item.title.trim(), page, depth })
            }
          }
        } catch { /* Skip broken or external destinations. */ }
        if (item.items?.length) await visit(item.items, depth + 1)
      }
    }
    if (outline) await visit(outline, 0)
    return chapters
  } finally { await task.destroy() }
}

function canvasBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob(
    blob => blob ? resolve(blob) : reject(new Error('Could not encode cover.')), 'image/webp', 0.85))
}

export async function renderPdfCover(file: Blob): Promise<Blob> {
  const task = getDocument({ data: new Uint8Array(await file.arrayBuffer()) })
  const canvas = document.createElement('canvas')
  try {
    const pdf = await task.promise
    const page = await pdf.getPage(1)
    const original = page.getViewport({ scale: 1 })
    const viewport = page.getViewport({ scale: Math.min(480 / original.width, 680 / original.height) })
    canvas.width = Math.max(1, Math.ceil(viewport.width))
    canvas.height = Math.max(1, Math.ceil(viewport.height))
    await page.render({ canvas, viewport }).promise
    return await canvasBlob(canvas)
  } finally {
    canvas.width = canvas.height = 0
    await task.destroy()
  }
}

export async function extractPdf(file: File, progress: (done: number, total: number) => void): Promise<string[]> {
  const data = new Uint8Array(await file.arrayBuffer())
  const task = getDocument({ data })
  try {
    const pdf = await task.promise
    const pages: RawPage[] = []
    progress(0, pdf.numPages)
    for (let number = 1; number <= pdf.numPages; number++) {
      const page = await pdf.getPage(number)
      const viewport = page.getViewport({ scale: 1 })
      const content = await page.getTextContent()
      pages.push({ lines: textLines(content.items), height: viewport.height })
      page.cleanup()
      progress(number, pdf.numPages)
    }
    return cleanPages(pages)
  } finally {
    await task.destroy()
  }
}

export async function countPdfPages(file: File): Promise<number> {
  const task = getDocument({ data: new Uint8Array(await file.arrayBuffer()) })
  try { return (await task.promise).numPages }
  finally { await task.destroy() }
}

export async function recognizePdf(file: Blob, existing: string[], progress: (done: number, total: number) => void,
  cancelled: () => boolean): Promise<{ pages: string[]; lowConfidence: number[] }> {
  const task = getDocument({ data: new Uint8Array(await file.arrayBuffer()) })
  const canvas = document.createElement('canvas')
  let worker: Awaited<ReturnType<typeof import('./ocr-engine')['createLocalOcr']>> | undefined
  try {
    const pdf = await task.promise
    const pages = Array.from({ length: pdf.numPages }, (_, i) => existing[i] ?? '')
    const lowConfidence: number[] = []
    for (let number = 1; number <= pdf.numPages; number++) {
      if (cancelled()) throw new DOMException('Cancelled', 'AbortError')
      if (!pages[number - 1].trim()) {
        worker ??= await (await import('./ocr-engine')).createLocalOcr()
        const page = await pdf.getPage(number)
        const original = page.getViewport({ scale: 1 })
        const viewport = page.getViewport({ scale: Math.min(2, 3000 / Math.max(original.width, original.height)) })
        canvas.width = Math.ceil(viewport.width); canvas.height = Math.ceil(viewport.height)
        await page.render({ canvas, viewport }).promise
        const { data } = await worker.recognize(canvas)
        pages[number - 1] = data.text.trim()
        if (data.confidence < 65 || !pages[number - 1]) lowConfidence.push(number)
        page.cleanup()
      }
      progress(number, pdf.numPages)
    }
    if (cancelled()) throw new DOMException('Cancelled', 'AbortError')
    return { pages, lowConfidence }
  } finally {
    if (worker) await worker.terminate()
    canvas.width = canvas.height = 0
    await task.destroy()
  }
}
