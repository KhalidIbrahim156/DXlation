import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react'
import { getBook, saveCover, type BookSummary } from './library'
import { Icon } from './icons'

// Render one PDF at a time to keep memory usage bounded in large libraries.
let renders: Promise<unknown> = Promise.resolve()
function queueRender<T>(job: () => Promise<T>): Promise<T> {
  const result = renders.then(job)
  renders = result.catch(() => {})
  return result
}

async function imageCover(file: File): Promise<Blob> {
  if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type) || file.size > 10 * 1024 * 1024) {
    throw new Error('Choose a JPG, PNG, WebP or GIF image under 10 MB.')
  }
  const bitmap = await createImageBitmap(file)
  try {
    const scale = Math.min(1, 480 / bitmap.width, 680 / bitmap.height)
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Could not process the image.')
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob(
      blob => blob ? resolve(blob) : reject(new Error('Could not encode the image.')), 'image/webp', 0.85))
  } finally { bitmap.close() }
}

export type BookCoverActions = { choose: () => void; restorePdf: () => void }

export function BookCover({ book, onUpdate, expandedActions = false, hideOptions = false, ref }: {
  book: BookSummary; onUpdate: (book: BookSummary) => void; expandedActions?: boolean; hideOptions?: boolean; ref?: Ref<BookCoverActions>
}) {
  const frame = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const [url, setUrl] = useState<string>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!book.cover) { setUrl(undefined); return }
    const objectUrl = URL.createObjectURL(book.cover)
    setUrl(objectUrl)
    return () => URL.revokeObjectURL(objectUrl)
  }, [book.cover])

  async function fromPdf(replace = false) {
    await queueRender(async () => {
      const saved = await getBook(book.id)
      if (!saved) throw new Error('Book not found.')
      if (saved.cover && !replace) return
      const { renderPdfCover } = await import('./pdf')
      const cover = await renderPdfCover(saved.pdf)
      const updated = await saveCover(book.id, cover, 'pdf', replace)
      if (updated) onUpdate(updated)
    })
  }

  useEffect(() => {
    if (book.kind === 'custom' || book.cover || !frame.current) return
    let started = false
    const start = () => {
      if (started) return
      started = true
      // Failure leaves the placeholder available for manual replacement.
      void fromPdf().catch(() => setError('Could not generate the PDF cover. You can choose an image or retry.'))
    }
    if (!('IntersectionObserver' in window)) { start(); return }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) { start(); observer.disconnect() }
    }, { rootMargin: '150px' })
    observer.observe(frame.current)
    return () => observer.disconnect()
    // The book ID and cover determine whether a thumbnail is needed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book.id, book.cover, book.kind])

  async function choose(file: File) {
    setBusy(true); setError('')
    try {
      const updated = await saveCover(book.id, await imageCover(file), 'custom', true)
      if (updated) onUpdate(updated)
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not save this image.') }
    finally { setBusy(false) }
  }

  async function reset() {
    setBusy(true); setError('')
    try { await fromPdf(true) }
    catch { setError('Could not generate the PDF cover.') }
    finally { setBusy(false) }
  }

  useImperativeHandle(ref, () => ({
    choose: () => { if (!busy) input.current?.click() },
    restorePdf: () => { if (!busy) void reset() },
  }))

  return <>
    <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden
      onChange={e => { const file = e.target.files?.[0]; e.target.value = ''; if (file) void choose(file) }}/>
    <div className="book-cover-frame" ref={frame}>
      {url ? <img src={url} alt="" className="book-cover-image"/> : <span className="book-cover-placeholder"><Icon name="book" size={32}/></span>}
    </div>
    {!hideOptions && <div className="cover-options">{expandedActions ? <span className="cover-options-label">Cover</span> : null}<div className="cover-actions">
      <button className="translation-button" disabled={busy} onClick={() => input.current?.click()}><Icon name="upload" size={16}/> Change cover</button>
      {book.kind !== 'custom' && book.coverSource !== 'pdf' && <button className="translation-button" disabled={busy} onClick={() => void reset()}><Icon name="file" size={16}/> Use PDF cover</button>}
    </div></div>}
    {error && <p className="cover-error" role="alert">{error}</p>}
  </>
}
