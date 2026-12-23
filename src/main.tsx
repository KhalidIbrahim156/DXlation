import { useEffect, useLayoutEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react'
import { createRoot } from 'react-dom/client'
import { Icon } from './icons'
import { samplePages } from './sample'
import { defaultModels, providerNames, providers, type Provider, type CloudProvider } from './providers'
import { offlineAvailable } from './offline-model.ts'
import { usePageTranslations } from './usePageTranslations'
import { BookTranslationControls } from './BookTranslationControls'
import { ProviderSettings } from './ProviderSettings'
import { LibraryView } from './LibraryView'
import { ReaderSettings } from './ReaderSettings'
import { ReaderPassages } from './ReaderPassages'
import { WordDialog } from './WordDialog'
import { SelectionTranslator } from './SelectionTranslator'
import { speakEnglish } from './speech'
import { VocabularyView } from './VocabularyView'
import { FlashcardsView } from './FlashcardsView'
import { FeatureGuide } from './FeatureGuide'
import { NotesView } from './NotesView'
import { BookSearch } from './BookSearch'
import { QuizView } from './QuizView'
import { StatisticsView } from './StatisticsView'
import { SpeakingPractice } from './SpeakingPractice'
import { ChapterNavigation } from './ChapterNavigation'
import { useReadingActivity } from './useReadingActivity'
import { StudyView } from './StudyView'
import { DailyChallenge } from './DailyChallenge'
import { pageAnnotations, type Annotation } from './annotations'
import type { WordSelection } from './vocabulary'
import { loadSettings, saveSettings } from './settings'
import { findPalette } from './palettes'
import { getBook, lastBook, saveBook, savePosition, updateBookPages, type Book } from './library'
import '@fontsource/noto-naskh-arabic/arabic-400.css'
import './style.css'
import './reader-features.css'
import './settings.css'
import './vocabulary.css'
import './palettes.css'

type DocumentState = { id?: string; name: string; pages: string[]; sample: boolean; ocrLowConfidence?: number[] }
type View = 'reader' | 'library' | 'vocabulary' | 'flashcards' | 'settings' | 'guide' | 'notes' | 'quiz' | 'statistics' | 'speaking' | 'study' | 'challenge'
const sample: DocumentState = { name: 'A Quiet Morning', pages: samplePages, sample: true }
function documentFromBook(book: Book): DocumentState {
  return { id: book.id, name: book.title, pages: book.pages, sample: false, ocrLowConfidence: book.ocrLowConfidence }
}
const envKeys: Record<CloudProvider, string> = {
  gemini: import.meta.env.VITE_GEMINI_API_KEY ?? '',
  claude: import.meta.env.VITE_ANTHROPIC_API_KEY ?? '',
  groq: import.meta.env.VITE_GROQ_API_KEY ?? '',
}
function savedProvider(): Provider {
  try {
    const value = localStorage.getItem('margin-provider')
    return providers.find(p => p === value && ((p !== 'offline' && p !== 'opus') || offlineAvailable)) ?? 'gemini'
  } catch { return 'gemini' }
}

function App() {
  const [document, setDocument] = useState<DocumentState>(sample)
  const [page, setPage] = useState(0)
  const [pageDraft, setPageDraft] = useState('1')
  const [view, setView] = useState<View>('reader')
  const [settings, setSettings] = useState(loadSettings)
  const [settingsWarning, setSettingsWarning] = useState(false)
  const [selectedWord, setSelectedWord] = useState<WordSelection | null>(null)
  const [wordNotice, setWordNotice] = useState('')
  const [annotations, setAnnotations] = useState<Annotation[]>([])
  const [annotationRevision, setAnnotationRevision] = useState(0)
  const [annotationWarning, setAnnotationWarning] = useState('')
  const [libraryWarning, setLibraryWarning] = useState('')
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [dragging, setDragging] = useState(false)
  const [showArabic, setShowArabic] = useState(true)
  const [bookSearch, setBookSearch] = useState('')
  const [practiceText, setPracticeText] = useState('')
  const [pendingScan, setPendingScan] = useState<{ file: File; pages: string[] } | null>(null)
  const [ocrRunning, setOcrRunning] = useState(false)
  const [ocrNotice, setOcrNotice] = useState('')
  const ocrCancelled = useRef(false)
  const [provider, setProvider] = useState<Provider>(savedProvider)
  const [sessionKeys, setSessionKeys] = useState<Partial<Record<CloudProvider, string>>>({})
  const [ollamaModel, setOllamaModel] = useState(defaultModels.ollama)
  const apiKey = provider === 'ollama' || provider === 'offline' || provider === 'opus' ? undefined : sessionKeys[provider]?.trim() || envKeys[provider]
  const { translations, sources, translating, error: translationError, storageWarning, automatic, start, stop, bookProgress, startBook, cancelBook } =
    usePageTranslations(document, page, { provider, apiKey, ollamaModel, arabicStyle: settings.arabicStyle })
  const input = useRef<HTMLInputElement>(null)
  const translatingBook = bookProgress?.status === 'running' || bookProgress?.status === 'cancelling'
  const dragDepth = useRef(0)
  const request = useRef(0)
  const touched = useRef(false)
  const reading = useRef<HTMLElement>(null)
  const previousPage = useRef(0)
  const annotationBookId = document.id ?? (document.sample ? 'sample:quiet-morning' : undefined)
  useReadingActivity(view === 'reader', annotationBookId, page)
  const annotationsChanged = () => setAnnotationRevision(n => n + 1)
  useEffect(() => { setBookSearch('') }, [document])
  useEffect(() => { setPageDraft(String(page + 1)) }, [page])

  useEffect(() => {
    let active = true
    setAnnotations([]); setAnnotationWarning('')
    if (annotationBookId) pageAnnotations(annotationBookId, page).then(items => { if (active) setAnnotations(items) })
      .catch(() => { if (active) setAnnotationWarning('Could not load highlights from browser storage.') })
    return () => { active = false }
  }, [annotationBookId, page, annotationRevision])

  useEffect(() => {
    if (!wordNotice) return
    const timer = window.setTimeout(() => setWordNotice(''), 3000)
    return () => window.clearTimeout(timer)
  }, [wordNotice])

  function selectWord(word: string, context: string) {
    speakEnglish(word)
    setSelectedWord({ word, context, book: document.name, page, style: settings.arabicStyle })
  }

  useLayoutEffect(() => {
    const root = window.document.documentElement
    root.dataset.theme = settings.darkMode ? 'dark' : 'light'
    const palette = findPalette(settings.palette)
    root.dataset.palette = palette.id
    root.style.setProperty('--palette-accent', palette.accent)
    root.style.setProperty('--palette-deep', palette.deep)
    root.style.setProperty('--palette-ink', palette.ink)
    root.style.setProperty('--palette-bright', palette.bright)
    root.style.setProperty('--reader-size', settings.fontSize + 'px')
    setSettingsWarning(!saveSettings(settings))
  }, [settings])

  useEffect(() => {
    let active = true
    lastBook().then(book => {
      if (!active || touched.current || !book) return
      setDocument(documentFromBook(book))
      setPage(Math.max(0, Math.min(book.currentPage, book.pages.length - 1)))
    }).catch(() => {
      if (active) setLibraryWarning('Local library storage is unavailable. Books and progress may not be saved.')
    })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!document.id) return
    void savePosition(document.id, page).catch(() => {
      setLibraryWarning('Could not save reading progress. Check browser storage space and permissions.')
    })
  }, [document.id, page])

  function showBook(book: Book) {
    setDocument(documentFromBook(book))
    setPage(Math.max(0, Math.min(book.currentPage, book.pages.length - 1)))
    setShowArabic(true)
    setView('reader')
  }

  function changeView(next: View) {
    touched.current = true
    if (next !== 'reader' && automatic) stop()
    setView(next)
    window.scrollTo(0, 0)
  }

  async function openBook(id: string) {
    touched.current = true
    const token = ++request.current
    setBusy(true); setError('')
    try {
      const book = await getBook(id)
      if (token !== request.current) return
      if (!book) { setLibraryWarning('This book is no longer available.'); return }
      showBook(book)
      window.scrollTo(0, 0)
    } catch {
      setLibraryWarning('Could not open this saved book. Check browser storage permissions.')
    } finally { if (token === request.current) setBusy(false) }
  }

  async function openAnnotation(entry: Annotation) {
    touched.current = true
    if (entry.bookId === 'sample:quiet-morning') {
      setDocument(sample); setPage(Math.min(entry.page, sample.pages.length - 1)); setView('reader'); setShowArabic(true)
      window.scrollTo(0, 0)
      return
    }
    const token = ++request.current
    setBusy(true)
    try {
      const book = await getBook(entry.bookId)
      if (token !== request.current) return
      if (!book) { setLibraryWarning('The book for this highlight is no longer in the library.'); return }
      showBook(book)
      setPage(Math.max(0, Math.min(entry.page, book.pages.length - 1)))
      setLibraryWarning(''); window.scrollTo(0, 0)
    } catch { setLibraryWarning('Could not open the book for this highlight.') }
    finally { if (token === request.current) setBusy(false) }
  }

  function onRemoved(id: string) {
    if (document.id === id) {
      if (automatic) stop()
      setDocument(sample); setPage(0); setShowArabic(true)
    }
  }

  async function openFile(file?: File) {
    if (!file) return
    touched.current = true
    setPendingScan(null); setOcrNotice('')
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      setError('Please choose a PDF file.')
      return
    }
    const id = ++request.current
    setView('reader')
    setBusy(true); setError(''); setProgress(null)
    try {
      const { extractPdf } = await import('./pdf')
      const pages = await extractPdf(file, (done, total) => {
        if (id === request.current) setProgress({ done, total })
      })
      if (id !== request.current) return
      if (!pages.some(p => p.trim())) {
        setPendingScan({ file, pages })
        setError('')
      } else {
        try {
          const book = await saveBook(file, pages)
          if (id !== request.current) return
          setLibraryWarning('')
          showBook(book)
        } catch {
          if (id !== request.current) return
          setLibraryWarning('This PDF could not be saved locally. You can still read it during this session.')
          setDocument({ name: file.name.replace(/\.pdf$/i, ''), pages, sample: false })
          setPage(0); setShowArabic(true)
        }
      }
    } catch (err) {
      if (id === request.current) {
        const name = err instanceof Error ? err.name : ''
        setError(name === 'PasswordException' ? 'This PDF is password protected. Please use an unlocked copy.' : 'Could not read this PDF. Please try another file.')
      }
    } finally {
      if (id === request.current) { setBusy(false); setProgress(null) }
    }
  }
  async function runOcr() {
    if (ocrRunning || busy) return
    ocrCancelled.current = false
    setOcrRunning(true); setBusy(true); setError(''); setOcrNotice(''); setProgress(null)
    try {
      const saved = !pendingScan && document.id ? await getBook(document.id) : undefined
      const file = pendingScan?.file ?? saved?.pdf
      const pages = pendingScan?.pages ?? saved?.pages
      if (!file || !pages) throw new Error('Open a saved PDF first.')
      const { recognizePdf } = await import('./pdf')
      const result = await recognizePdf(file, pages, (done, total) => setProgress({ done, total }), () => ocrCancelled.current)
      result.lowConfidence = [...new Set([...result.lowConfidence,
        ...(saved?.ocrLowConfidence ?? []).filter(n => !!pages[n - 1]?.trim())])].sort((a, b) => a - b)
      if (!result.pages.some(p => p.trim())) throw new Error('OCR could not find readable English text.')
      if (pendingScan) {
        const book = await saveBook(pendingScan.file, result.pages)
        await updateBookPages(book.id, result.pages, result.lowConfidence)
        showBook({ ...book, ocrLowConfidence: result.lowConfidence }); setPendingScan(null)
      } else if (saved) {
        await updateBookPages(saved.id, result.pages, result.lowConfidence)
        setDocument(old => ({ ...old, pages: result.pages, ocrLowConfidence: result.lowConfidence }))
      }
      if (result.lowConfidence.length) setOcrNotice('Check OCR accuracy on pages ' + result.lowConfidence.join(', ') + '.')
      else setOcrNotice('English OCR completed and saved.')
    } catch (err) {
      setError(err instanceof DOMException && err.name === 'AbortError' ? 'OCR cancelled.'
        : err instanceof Error ? err.message : 'OCR failed.')
    } finally { setOcrRunning(false); setBusy(false); setProgress(null) }
  }
  function onChange(e: ChangeEvent<HTMLInputElement>) {
    void openFile(e.target.files?.[0])
    e.target.value = ''
  }
  function onDrop(e: DragEvent) {
    e.preventDefault(); dragDepth.current = 0; setDragging(false)
    if (!busy) void openFile(e.dataTransfer.files[0])
  }
  function move(delta: number) {
    touched.current = true
    setPage(p => Math.max(0, Math.min(document.pages.length - 1, p + delta)))
  }
  function goToPage() {
    const requested = Number(pageDraft)
    if (!pageDraft.trim() || !Number.isFinite(requested)) {
      setPageDraft(String(page + 1))
      return
    }
    const next = Math.max(1, Math.min(document.pages.length, Math.trunc(requested)))
    touched.current = true
    setPage(next - 1)
    setPageDraft(String(next))
  }
  function changeProvider(next: Provider) {
    setProvider(next)
    try { localStorage.setItem('margin-provider', next) } catch { /* Storage may be unavailable. */ }
  }
  useEffect(() => {
    if (previousPage.current !== page && reading.current && reading.current.getBoundingClientRect().top < 0) {
      reading.current.scrollIntoView({ block: 'start', behavior: 'instant' })
    }
    previousPage.current = page
  }, [page])
  useEffect(() => {
    function keydown(e: KeyboardEvent) {
      if (view !== 'reader' || selectedWord) return
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || (e.target instanceof HTMLElement && /INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName))) return
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        touched.current = true
        e.preventDefault()
        setPage(p => Math.max(0, Math.min(document.pages.length - 1, p + (e.key === 'ArrowRight' ? 1 : -1))))
      }
    }
    window.addEventListener('keydown', keydown)
    return () => window.removeEventListener('keydown', keydown)
  }, [document.pages.length, view, selectedWord])
  useEffect(() => {
    if (import.meta.env.PROD && import.meta.env.MODE !== 'android' && 'serviceWorker' in navigator) {
      const baseUrl = new URL(import.meta.env.BASE_URL, window.location.origin)
      void navigator.serviceWorker.register(new URL('sw.js', baseUrl), { scope: baseUrl.pathname }).catch(() => {})
    }
  }, [])

  return <SelectionTranslator config={{ provider, apiKey, ollamaModel, arabicStyle: settings.arabicStyle }}
    source={{ book: document.name, bookId: annotationBookId, page, style: settings.arabicStyle }} workspaceEnabled={settings.workspaceGuide}
    onAnnotationsChanged={annotationsChanged}><div className="app-shell flex min-h-screen">
    <aside className="sidebar">
      <div className="brand">
        <img className="brand-wordmark" src={`${import.meta.env.BASE_URL}dxlation-wordmark.png`} alt="DXlation"/>
        <div className="brand-compact"><img className="brand-icon" src={`${import.meta.env.BASE_URL}icon-192.png`} alt=""/>
          <div><strong>DXlation</strong><span>Reading workspace</span></div></div>
      </div>
      <div className="side-label">WORKSPACE</div>
      <nav className="side-nav" aria-label="Workspace">
        <button className={view === 'reader' ? 'side-active' : 'side-link'} aria-current={view === 'reader' ? 'page' : undefined} disabled={busy} onClick={() => changeView('reader')}><Icon name="reader" size={19}/> PDF reader {view === 'reader' && <span className="active-dot"/>}</button>
        <button className={view === 'library' ? 'side-active' : 'side-link'} aria-current={view === 'library' ? 'page' : undefined} disabled={busy} onClick={() => changeView('library')}><Icon name="library" size={19}/> Book library {view === 'library' && <span className="active-dot"/>}</button>
        <button className={view === 'vocabulary' ? 'side-active' : 'side-link'} aria-current={view === 'vocabulary' ? 'page' : undefined} disabled={busy} onClick={() => changeView('vocabulary')}><Icon name="vocabulary" size={19}/> Vocabulary {view === 'vocabulary' && <span className="active-dot"/>}</button>
        <button className={view === 'flashcards' ? 'side-active' : 'side-link'} aria-current={view === 'flashcards' ? 'page' : undefined} disabled={busy} onClick={() => changeView('flashcards')}><Icon name="cards" size={19}/> Flashcards {view === 'flashcards' && <span className="active-dot"/>}</button>
        <button className={view === 'notes' ? 'side-active' : 'side-link'} aria-current={view === 'notes' ? 'page' : undefined} disabled={busy} onClick={() => changeView('notes')}><Icon name="file" size={19}/> Highlights &amp; notes {view === 'notes' && <span className="active-dot"/>}</button>
        <button className={view === 'quiz' ? 'side-active' : 'side-link'} aria-current={view === 'quiz' ? 'page' : undefined} disabled={busy} onClick={() => changeView('quiz')}><Icon name="quiz" size={19}/> Vocabulary quiz {view === 'quiz' && <span className="active-dot"/>}</button>
        <button className={view === 'challenge' ? 'side-active' : 'side-link'} aria-current={view === 'challenge' ? 'page' : undefined} disabled={busy} onClick={() => changeView('challenge')}><Icon name="quiz" size={19}/> Daily challenge {view === 'challenge' && <span className="active-dot"/>}</button>
        <button className={view === 'study' ? 'side-active' : 'side-link'} aria-current={view === 'study' ? 'page' : undefined} disabled={busy} onClick={() => changeView('study')}><Icon name="layers" size={19}/> AI study {view === 'study' && <span className="active-dot"/>}</button>
        <button className={view === 'statistics' ? 'side-active' : 'side-link'} aria-current={view === 'statistics' ? 'page' : undefined} disabled={busy} onClick={() => changeView('statistics')}><Icon name="chart" size={19}/> Statistics {view === 'statistics' && <span className="active-dot"/>}</button>
        <button className={view === 'speaking' ? 'side-active' : 'side-link'} aria-current={view === 'speaking' ? 'page' : undefined} disabled={busy} onClick={() => { setPracticeText(''); changeView('speaking') }}><Icon name="mic" size={19}/> Speaking practice {view === 'speaking' && <span className="active-dot"/>}</button>
        <button className={view === 'settings' ? 'side-active' : 'side-link'} aria-current={view === 'settings' ? 'page' : undefined} disabled={busy} onClick={() => changeView('settings')}><Icon name="settings" size={19}/> Settings {view === 'settings' && <span className="active-dot"/>}</button>
        {settings.workspaceGuide && <button className={view === 'guide' ? 'side-active' : 'side-link'} aria-current={view === 'guide' ? 'page' : undefined} disabled={busy} onClick={() => changeView('guide')}><Icon name="layers" size={19}/> Feature guide {view === 'guide' && <span className="active-dot"/>}</button>}
      </nav>
      <div className="side-divider"/>
      <div className="side-label">OPEN DOCUMENT</div>
      <div className="side-document"><span className="side-file"><Icon name="file" size={19}/></span><div><strong title={document.name}>{document.name}</strong><small>{document.sample ? 'Sample document' : 'Local PDF'}</small></div></div>
      <div className="sidebar-bottom"><div className="privacy-icon"><Icon name="shield" size={21}/></div><div><strong>Local PDF files</strong><p>Cloud translation sends page text to your provider.</p></div></div>
    </aside>
    <main className="main min-w-0 flex-1">
      <header className="topbar"><div className="breadcrumbs"><span>Workspace</span><Icon name="chevron" size={15}/><strong>{{ reader: 'PDF reader', library: 'Book library', vocabulary: 'Vocabulary', flashcards: 'Flashcards', notes: 'Highlights and notes', guide: 'Feature guide', settings: 'Settings', quiz: 'Vocabulary quiz', statistics: 'Statistics', speaking: 'Speaking practice', study: 'AI study assistant', challenge: 'Daily challenge' }[view]}</strong></div><span className="local-badge"><span/> Local workspace</span></header>
      <nav className="mobile-nav" aria-label="Workspace">
        <button aria-current={view === 'reader' ? 'page' : undefined} disabled={busy} onClick={() => changeView('reader')}><Icon name="reader" size={17}/> Reader</button>
        <button aria-current={view === 'library' ? 'page' : undefined} disabled={busy} onClick={() => changeView('library')}><Icon name="library" size={17}/> Library</button>
        <button aria-current={view === 'vocabulary' ? 'page' : undefined} disabled={busy} onClick={() => changeView('vocabulary')}><Icon name="vocabulary" size={17}/> Vocabulary</button>
        <button aria-current={view === 'flashcards' ? 'page' : undefined} disabled={busy} onClick={() => changeView('flashcards')}><Icon name="cards" size={17}/> Flashcards</button>
        <button aria-current={view === 'notes' ? 'page' : undefined} disabled={busy} onClick={() => changeView('notes')}><Icon name="file" size={17}/> Notes</button>
        <button aria-current={view === 'quiz' ? 'page' : undefined} disabled={busy} onClick={() => changeView('quiz')}><Icon name="quiz" size={17}/> Quiz</button>
        <button aria-current={view === 'challenge' ? 'page' : undefined} disabled={busy} onClick={() => changeView('challenge')}><Icon name="quiz" size={17}/> Daily</button>
        <button aria-current={view === 'study' ? 'page' : undefined} disabled={busy} onClick={() => changeView('study')}><Icon name="layers" size={17}/> AI study</button>
        <button aria-current={view === 'statistics' ? 'page' : undefined} disabled={busy} onClick={() => changeView('statistics')}><Icon name="chart" size={17}/> Stats</button>
        <button aria-current={view === 'speaking' ? 'page' : undefined} disabled={busy} onClick={() => { setPracticeText(''); changeView('speaking') }}><Icon name="mic" size={17}/> Speaking</button>
        <button aria-current={view === 'settings' ? 'page' : undefined} disabled={busy} onClick={() => changeView('settings')}><Icon name="settings" size={17}/> Settings</button>
        {settings.workspaceGuide && <button aria-current={view === 'guide' ? 'page' : undefined} disabled={busy} onClick={() => changeView('guide')}><Icon name="layers" size={17}/> Guide</button>}
      </nav>
      <input ref={input} type="file" accept=".pdf,application/pdf" onChange={onChange} hidden/>
      {libraryWarning && <div className="library-warning" role="status">{libraryWarning}</div>}
      {settingsWarning && <div className="library-warning" role="status">Settings could not be saved in browser storage.</div>}
      {view === 'study' ? <StudyView text={document.pages[page] ?? ''} config={{ provider, apiKey, ollamaModel, arabicStyle: settings.arabicStyle }}/> : view === 'challenge' ? <DailyChallenge/> : view === 'speaking' ? <SpeakingPractice key={practiceText} initialText={practiceText}/> : view === 'quiz' ? <QuizView onVocabulary={() => changeView('vocabulary')}/> : view === 'statistics' ? <StatisticsView/> : view === 'notes' ? <NotesView onOpen={entry => void openAnnotation(entry)} onChanged={annotationsChanged}/> : view === 'guide' ? <FeatureGuide/> : view === 'settings' ? <ReaderSettings settings={settings} onChange={setSettings} provider={provider} onProvider={changeProvider} sessionKeys={sessionKeys} configured={{ gemini: !!envKeys.gemini, claude: !!envKeys.claude, groq: !!envKeys.groq }} onKey={(p, key) => setSessionKeys(previous => ({ ...previous, [p]: key }))} ollamaModel={ollamaModel} onOllamaModel={setOllamaModel}/> : view === 'vocabulary' ? <VocabularyView onRead={() => changeView('reader')} onReview={() => changeView('flashcards')}/> : view === 'flashcards' ? <FlashcardsView onVocabulary={() => changeView('vocabulary')}/> : view === 'library' ? <LibraryView onOpen={id => void openBook(id)} onAdd={() => input.current?.click()} onRemoved={onRemoved} busy={busy}/> : <div className="content">
        <div className="intro"><div className="eyebrow"><span/> READING WORKSPACE</div><h1>Reading desk</h1><p>Read English books with Arabic translations, sentence by sentence.</p></div>
        <section className={'upload-zone' + (dragging ? ' dragging' : '')}
          onDragEnter={e => { e.preventDefault(); dragDepth.current++; setDragging(true) }}
          onDragOver={e => e.preventDefault()}
          onDragLeave={e => { e.preventDefault(); if (--dragDepth.current <= 0) setDragging(false) }}
          onDrop={onDrop}>
          <div className="upload-icon"><Icon name="upload" size={25}/></div>
          <div className="upload-copy"><h2>{busy ? 'Extracting text…' : 'Open a PDF'}</h2><p>{busy ? (progress ? `Processing page ${progress.done} of ${progress.total}` : 'Loading document…') : 'Drag and drop a file here, or browse your device.'}</p></div>
          <button className="browse" disabled={busy} onClick={() => input.current?.click()}><Icon name="file" size={17}/> Browse files</button>
        </section>
        {pendingScan && <section className="ocr-prompt"><h2>Scanned PDF detected</h2>
          <p>Recognize English text locally to make this book readable.</p>
          <button className="translation-button primary" disabled={busy} onClick={() => void runOcr()}>Run English OCR</button>
          <button className="translation-button" disabled={busy} onClick={() => setPendingScan(null)}>Dismiss</button></section>}
        {!pendingScan && document.id && document.pages.some(p => !p.trim()) &&
          <button className="translation-button" disabled={busy} onClick={() => void runOcr()}>Recognize empty pages</button>}
        {ocrRunning && <div className="ocr-prompt" role="status">Recognizing pages {progress ? progress.done + ' of ' + progress.total : '…'}
          <button className="translation-button" onClick={() => { ocrCancelled.current = true }}>Cancel after current page</button></div>}
        {ocrNotice && <p className="word-meta" role="status">{ocrNotice}</p>}
        {error && <div className="error" role="alert">{error}</div>}
        <section className="reader-card" ref={reading} aria-label="Extracted text reader">
          <div className="reader-header"><div className="document-heading"><span className="document-icon"><Icon name="file" size={22}/></span><div><div className="overline">CURRENT DOCUMENT</div><h2 title={document.name}>{document.name}</h2></div></div><span className="type-badge">{document.sample ? 'Sample' : 'PDF'}</span></div>
          <ProviderSettings provider={provider} onProvider={changeProvider} sessionKeys={sessionKeys}
            configured={{ gemini: !!envKeys.gemini, claude: !!envKeys.claude, groq: !!envKeys.groq }}
            onKey={(p, key) => setSessionKeys(previous => ({ ...previous, [p]: key }))}
            ollamaModel={ollamaModel} onOllamaModel={setOllamaModel}/>
          <BookSearch key={document.id ?? document.name} pages={document.pages} onSearch={setBookSearch}
            onPage={next => { touched.current = true; setPage(next); reading.current?.scrollIntoView({ block: 'start' }) }}/>
          <ChapterNavigation key={document.id ?? document.name} bookId={document.id} pages={document.pages} page={page}
            onPage={next => { touched.current = true; setPage(next); reading.current?.scrollIntoView({ block: 'start' }) }}/>
          <div className="reading-area" key={page}>
            <div className="reader-tools">
              <div className="page-kicker"><Icon name="layers" size={15}/> {translations[page] && showArabic ? 'ENGLISH + ARABIC' : 'EXTRACTED TEXT'}</div>
              <div className="translation-actions">{document.pages[page] && (translations[page]
                ? <button className="translation-button" aria-pressed={!showArabic} onClick={() => setShowArabic(value => !value)}>{showArabic ? 'Hide translations' : 'Show translations'}</button>
                : null)}
                {document.pages[page] && translations[page] && !automatic &&
                  <button className="translation-button" onClick={() => { setShowArabic(true); start(false) }}>Enable auto-translation</button>}
                {document.pages[page] && <button className={'translation-button' + (!translations[page] ? ' primary' : '')} disabled={translating || translatingBook} onClick={() => { setShowArabic(true); start(!!translations[page]) }}>{translating ? 'Translating…' : translations[page] ? 'Translate again' : 'Translate page'}</button>}
              </div>
            </div>
            <div className="cache-status">
              <span>{automatic ? 'Auto-translation on · next 2 pages prepared' : 'Translate to enable automatic preparation of the next 2 pages.'}</span>
              {automatic && <button className="translation-button" disabled={translatingBook} onClick={stop}>Stop auto-translation</button>}
            </div>
            {!document.sample && <BookTranslationControls progress={bookProgress} total={document.pages.length} provider={providerNames[provider]}
              onStart={() => { setShowArabic(true); void startBook() }} onCancel={cancelBook}/>}
            {sources[page] && <p className="translation-source">Translated with {providerNames[sources[page] as Provider]}</p>}
            {storageWarning && <p className="translation-source" role="status">Browser storage is unavailable. Translations will remain in memory for this session.</p>}
            {annotationWarning && <p className="translation-source" role="status">{annotationWarning}</p>}
            {document.ocrLowConfidence?.includes(page + 1) && <p className="translation-source" role="status">OCR confidence is low on this page. Check the extracted text against the PDF.</p>}
            <p className="word-hint">Click a word to look it up, or select English text to translate it.</p>
            {translationError && <div className="error translation-error" role="alert">{translationError}</div>}
            <ReaderPassages text={document.pages[page] ?? ''} translations={showArabic ? translations[page] : undefined}
              googleAttribution={sources[page] === 'offline'}
              annotations={annotations.filter(entry => entry.bookId === annotationBookId && entry.page === page)} search={bookSearch} onWord={selectWord}
              onPractice={text => { if (!busy) { setPracticeText(text); changeView('speaking') } }}/>
          </div>
          <footer className="reader-footer">
            <div className="page-status" aria-live="polite"><input className="page-number page-number-input" type="text" inputMode="numeric" pattern="[0-9]*"
              aria-label={`Current page, enter a number from 1 to ${document.pages.length}`} title="Enter a page number and press Enter"
              value={pageDraft} onChange={e => setPageDraft(e.target.value)} onBlur={goToPage}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); goToPage(); e.currentTarget.blur() } }}/>
              <span>of {document.pages.length} pages</span></div>
            <div className="nav-buttons"><button onClick={() => move(-1)} disabled={page === 0}><Icon name="left" size={17}/> Previous</button><button className="next" onClick={() => move(1)} disabled={page === document.pages.length - 1}>Next <Icon name="right" size={17}/></button></div>
          </footer>
        </section>
        <div className="footnote"><Icon name="shield" size={15}/> Extraction is local. Cloud translation sends the current page text to the selected provider.</div>
      </div>}
      {wordNotice && <div className="word-toast" role="status">{wordNotice}</div>}
      {selectedWord && <WordDialog selection={selectedWord} config={{ provider, apiKey, ollamaModel, arabicStyle: settings.arabicStyle }}
        onClose={() => setSelectedWord(null)} onSaved={() => { setSelectedWord(null); setWordNotice('Word saved to vocabulary.') }}/>}
    </main>
  </div></SelectionTranslator>
}

createRoot(window.document.getElementById('root')!).render(<App/>)
