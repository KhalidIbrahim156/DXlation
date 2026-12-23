import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { translateWithProvider, providerNames, type ProviderConfig } from './providers'
import { getWord, saveWord, type WordSelection } from './vocabulary'
import type { ArabicStyle } from './settings'
import { captureSegments } from './annotation-dom'
import type { AnnotationInput, TextSegment } from './annotations'
import { AnnotationEditor } from './AnnotationEditor'
import { GoogleAttribution } from './GoogleAttribution'

const MAX_SELECTION = 12000
type Source = { book: string; bookId?: string; page: number; style: ArabicStyle }
type Selected = { text: string; context: string; source: Source; segments: TextSegment[]; x: number; y: number; host: HTMLDialogElement | null }
type Action = 'translate' | 'explain'

function readSelection(root: HTMLElement, readerSource: Source, workspaceEnabled: boolean): Selected | null {
  const selection = window.getSelection()
  if (!selection || selection.isCollapsed || !selection.rangeCount ||
    !selection.anchorNode || !selection.focusNode ||
    !root.contains(selection.anchorNode) || !root.contains(selection.focusNode)) return null
  const parent = (node: Node) => node instanceof Element ? node : node.parentElement
  const anchor = parent(selection.anchorNode)
  const focus = parent(selection.focusNode)
  const excluded = 'input, textarea, select, [contenteditable], [data-no-selection], [lang="ar"], .arabic-sentence'
  if (!anchor || !focus || anchor.closest(excluded) || focus.closest(excluded)) return null
  if (!workspaceEnabled && (!anchor.closest('.reading-area') || !focus.closest('.reading-area'))) return null
  const host = anchor.closest('dialog[open]') as HTMLDialogElement | null
  if (host !== focus.closest('dialog[open]')) return null
  const range = selection.getRangeAt(0)
  const fragment = range.cloneContents()
  fragment.querySelectorAll('[lang="ar"], .arabic-sentence, [data-no-selection], input, textarea, select, [contenteditable]').forEach(node => node.remove())
  fragment.querySelectorAll('p, .sentence-pair, li, h1, h2, h3').forEach(node => node.append(' '))
  const text = (fragment.textContent ?? '').replace(/\s+/g, ' ').trim()
  if (!/[A-Za-z]/.test(text)) return null
  const rect = range.getBoundingClientRect()
  if (!rect.width && !rect.height) return null
  const readingArea = anchor.closest<HTMLElement>('.reading-area')
  const source: Source = readingArea && readingArea === focus.closest('.reading-area')
    ? readerSource : { book: 'DXlation interface', page: 0, style: readerSource.style }
  const segments = readingArea && source.bookId ? captureSegments(range, readingArea) : []
  const passage = anchor.closest('.english-sentence, .prose p')
  const context = passage && passage === focus.closest('.english-sentence, .prose p')
    ? (passage.textContent ?? text).trim().slice(0, 3000) : text
  return { text, context, source, segments, host, x: Math.max(160, Math.min(window.innerWidth - 160, rect.left + rect.width / 2)),
    y: rect.top > 52 ? rect.top - 44 : Math.min(window.innerHeight - 44, rect.bottom + 8) }
}

function SelectionDialog({ text, context, action, source, config, onClose }: {
  text: string; context: string; action: Action; source: Source; config: ProviderConfig; onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const request = useRef<AbortController | null>(null)
  const titleId = useId()
  const [translation, setTranslation] = useState('')
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  async function translate() {
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    setLoading(true); setError(''); setNotice('')
    try {
      const [pair] = await translateWithProvider([{ en: text, paragraph: 0 }],
        action === 'explain' ? { ...config, explanationContext: context } : config, controller.signal)
      if (!controller.signal.aborted) setTranslation(pair.ar)
    } catch (err) {
      if (!controller.signal.aborted) setError(err instanceof TypeError
        ? 'Could not connect to the selected provider.' : err instanceof Error ? err.message : 'Translation failed.')
    } finally {
      if (request.current === controller) { request.current = null; setLoading(false) }
    }
  }

  useEffect(() => {
    dialog.current?.showModal()
    void translate()
    return () => { request.current?.abort(); request.current = null }
    // Each dialog represents one selection.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function save() {
    if (!translation || saving) return
    setSaving(true); setError('')
    const selection: WordSelection = { ...source, word: text, context: text }
    try {
      if (await getWord(text, source.style)) setNotice('Already saved to vocabulary.')
      else { await saveWord(selection, translation); setNotice('Added to vocabulary.') }
    } catch { setError('Could not save this selection to vocabulary.') }
    finally { setSaving(false) }
  }

  return <dialog ref={dialog} className="word-dialog" aria-labelledby={titleId}
    onCancel={e => { e.preventDefault(); onClose() }}
    onClick={e => { if (e.target === e.currentTarget) onClose() }}>
    <div className="word-dialog-content">
      <div className="word-dialog-heading"><div><div className="overline">SELECTED TEXT</div><h2 id={titleId}>{action === 'explain' ? 'Context explanation' : 'Translation'}</h2></div>
        <button className="translation-button" onClick={onClose}>Close</button></div>
      <p className="word-context selection-text" lang="en" dir="ltr">{text}</p>
      <div aria-live="polite">
        {loading ? <p className="word-meta">{action === 'explain' ? 'Explaining…' : 'Translating…'}</p> : translation
          ? <p className="arabic-sentence selection-text" lang="ar" dir="rtl">{translation}</p> : null}
      </div>
      {translation && config.provider === 'offline' && <GoogleAttribution/>}
      <p className="word-meta">{config.provider === 'offline' || config.provider === 'opus' ? 'Translation runs on this device.' : config.provider === 'ollama' ? 'This request uses local Ollama.' : 'This request sends the selected text' + (action === 'explain' ? ' and its context' : '') + ' to ' + providerNames[config.provider] + '.'}</p>
      {error && <div className="error" role="alert">{error}</div>}
      {notice && <p className="word-meta" role="status">{notice}</p>}
      <div className="word-dialog-actions">
        <button className="translation-button" disabled={loading || saving} onClick={() => void translate()}>{action === 'explain' ? 'Explain again' : 'Translate again'}</button>
        {action === 'translate' && <button className="translation-button primary" disabled={!translation || loading || saving || !!notice} onClick={() => void save()}>
          {saving ? 'Saving…' : 'Add to vocabulary'}
        </button>}
      </div>
    </div>
  </dialog>
}

export function SelectionTranslator({ children, config, source, workspaceEnabled, onAnnotationsChanged }: {
  children: ReactNode; config: ProviderConfig; source: Source; workspaceEnabled: boolean; onAnnotationsChanged: () => void
}) {
  const root = useRef<HTMLDivElement>(null)
  const [selection, setSelection] = useState<Selected | null>(null)
  const [dialogs, setDialogs] = useState<(Selected & { action: Action })[]>([])
  const [highlight, setHighlight] = useState<AnnotationInput | null>(null)

  useEffect(() => {
    let frame = 0
    const update = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => setSelection(root.current ? readSelection(root.current, source, workspaceEnabled) : null))
    }
    document.addEventListener('selectionchange', update)
    document.addEventListener('pointerup', update)
    window.addEventListener('scroll', update, true)
    window.addEventListener('resize', update)
    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('selectionchange', update)
      document.removeEventListener('pointerup', update)
      window.removeEventListener('scroll', update, true)
      window.removeEventListener('resize', update)
    }
  }, [source.book, source.bookId, source.page, source.style, workspaceEnabled])

  function open(action: Action) {
    if (!selection || selection.text.length > MAX_SELECTION) return
    setDialogs(old => [...old, { ...selection, action }])
    setSelection(null)
    window.getSelection()?.removeAllRanges()
  }
  function mark() {
    if (!selection?.source.bookId || !selection.segments.length) return
    setHighlight({ bookId: selection.source.bookId, book: selection.source.book, page: selection.source.page,
      text: selection.text, segments: selection.segments, color: 'yellow', note: '' })
    setSelection(null)
    window.getSelection()?.removeAllRanges()
  }

  const toolbar = selection && <div className="selection-toolbar" data-no-selection
    style={{ left: selection.x, top: selection.y }} onPointerDown={e => e.preventDefault()}>
    <button onClick={() => open('translate')} disabled={selection.text.length > MAX_SELECTION}>
      {selection.text.length > MAX_SELECTION ? 'Selection too long' : 'Translate selection'}</button>
    <button onClick={() => open('explain')} disabled={selection.text.length > MAX_SELECTION || config.provider === 'offline' || config.provider === 'opus'}>Explain context</button>
    {selection.segments.length > 0 && <button onClick={mark}>Highlight / note</button>}
  </div>

  return <div ref={root} className="selectable-workspace" onClickCapture={e => {
    if (e.detail && !window.getSelection()?.isCollapsed && !(e.target as Element).closest('.selection-toolbar')) {
      e.preventDefault(); e.stopPropagation()
    }
  }}>
    {children}
    {selection?.host && toolbar ? createPortal(toolbar, selection.host) : toolbar}
    {dialogs.map((item, index) => <SelectionDialog key={index} text={item.text} context={item.context} action={item.action} source={item.source}
      config={config} onClose={() => setDialogs(old => old.slice(0, -1))}/>)}
    {highlight && <AnnotationEditor entry={highlight} onClose={() => setHighlight(null)} onChanged={onAnnotationsChanged}/>}
  </div>
}
