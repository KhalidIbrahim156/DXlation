import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'
import { createRoot } from 'react-dom/client'
import { Icon } from './icons'
import { samplePages } from './sample'
import { defaultModels, providerNames, providers, type Provider, type CloudProvider } from './providers'
import { offlineAvailable } from './offline-model.ts'
import { usePageTranslations } from './usePageTranslations'
import { WorkspaceNavigation, FeatureHub, MoreView, AddFileView, ConverterView, type View } from './WorkspaceNavigation'
import { HistoryView } from './HistoryView'
import { markHistoryOpened } from './reading-history'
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
import { detectChapters, type Chapter } from './chapters'
import { useReadingActivity } from './useReadingActivity'
import { StudyView } from './StudyView'
import { DailyChallenge } from './DailyChallenge'
import { pageAnnotations, type Annotation } from './annotations'
import type { WordSelection } from './vocabulary'
import { loadSettings, saveSettings } from './settings'
import { loadApiKeys, saveApiKey } from './api-keys'
import { findPalette } from './palettes'
import { AmbientBubbles } from './AmbientBubbles'
import { BOOK_LIMIT_MB, fileSizeError } from './file-limits'
import librarySceneUrl from './assets/library-scene.svg?url'
import { getBook, lastBook, saveBook, savePosition, updateBookPages, type Book } from './library'
import '@fontsource/noto-naskh-arabic/arabic-400.css'
import './style.css'
import './reader-features.css'
import './settings.css'
import './vocabulary.css'
import './palettes.css'
import './sanctuary.css'

type DocumentState = { id?: string; name: string; pages: string[]; sample: boolean; ocrLowConfidence?: number[]; chapters?: Chapter[] }
const subviews: View[] = ['add', 'convert', 'flashcards', 'notes', 'quiz', 'statistics', 'settings', 'speaking', 'study', 'challenge', 'guide']
const sample: DocumentState = { name: 'A Quiet Morning', pages: samplePages, sample: true }
function documentFromBook(book: Book): DocumentState {
  return { id: book.id, name: book.title, pages: book.pages, sample: false, ocrLowConfidence: book.ocrLowConfidence, chapters: book.chapters }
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

function rgbFromHex(value: string): string {
  return value.slice(1).match(/.{2}/g)?.map(part => Number.parseInt(part, 16)).join(', ') ?? '32, 60, 49'
}

function App() {
  const [document, setDocument] = useState<DocumentState>(sample)
  const [page, setPage] = useState(0)
  const [pageDraft, setPageDraft] = useState('1')
  const [view, setView] = useState<View>('library')
  const viewTrail = useRef<View[]>([])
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
  const [addFile, setAddFile] = useState<File | null>(null)
  const [addPageCount, setAddPageCount] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [showArabic, setShowArabic] = useState(true)
  const [listeningMode, setListeningMode] = useState(false)
  const [readerChrome, setReaderChrome] = useState(false)
  const [readerMenu, setReaderMenu] = useState<'search' | 'chapters' | null>(null)
  const [profileId, setProfileId] = useState<string | null>(null)
  const [bookSearch, setBookSearch] = useState('')
  const [practiceText, setPracticeText] = useState('')
  const translateBookAfterOpen = useRef<string | null>(null)
  const [pendingScan, setPendingScan] = useState<{ file: File; pages: string[] } | null>(null)
  const [ocrRunning, setOcrRunning] = useState(false)
  const [ocrNotice, setOcrNotice] = useState('')
  const ocrCancelled = useRef(false)
  const [provider, setProvider] = useState<Provider>(savedProvider)
  const [sessionKeys, setSessionKeys] = useState<Partial<Record<CloudProvider, string>>>(loadApiKeys)
  const [ollamaModel, setOllamaModel] = useState(defaultModels.ollama)
  const apiKey = provider === 'ollama' || provider === 'offline' || provider === 'opus' ? undefined : sessionKeys[provider]?.trim() || envKeys[provider]
  const { translations, sources, translating, error: translationError, storageWarning, automatic, start, stop, bookProgress, startBook } =
    usePageTranslations(document, page, { provider, apiKey, ollamaModel, arabicStyle: settings.arabicStyle })
  const input = useRef<HTMLInputElement>(null)
  const translatingBook = bookProgress?.status === 'running' || bookProgress?.status === 'cancelling'
  useEffect(() => {
    if (view === 'reader' && document.id && translateBookAfterOpen.current === document.id) {
      translateBookAfterOpen.current = null
      setShowArabic(true)
      void startBook()
      setReaderChrome(true)
    }
  }, [document.id, view, startBook])
  const request = useRef(0)
  const addInspection = useRef(0)
  const touched = useRef(false)
  const reading = useRef<HTMLElement>(null)
  const previousPage = useRef(0)
  useEffect(() => {
    if (!readerChrome || view !== 'reader') { setReaderMenu(null); return }
    if (!readerMenu) return
    function closeOutside(event: PointerEvent) {
      if (!(event.target instanceof Element) || !event.target.closest('[data-reader-menu]')) setReaderMenu(null)
    }
    function closeOnEscape(event: KeyboardEvent) { if (event.key === 'Escape') setReaderMenu(null) }
    window.document.addEventListener('pointerdown', closeOutside)
    window.document.addEventListener('keydown', closeOnEscape)
    return () => {
      window.document.removeEventListener('pointerdown', closeOutside)
      window.document.removeEventListener('keydown', closeOnEscape)
    }
  }, [readerChrome, readerMenu, view])
  const annotationBookId = document.id ?? (document.sample ? 'sample:quiet-morning' : undefined)
  const chapterTitle = useMemo(() => (document.chapters?.length ? document.chapters : detectChapters(document.pages))
    .filter(chapter => chapter.page <= page).at(-1)?.title ?? document.name, [document.chapters, document.pages, document.name, page])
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
    root.style.setProperty('--palette-deep-rgb', rgbFromHex(palette.deep))
    root.style.setProperty('--palette-accent-rgb', rgbFromHex(palette.accent))
    root.style.setProperty('--palette-bright-rgb', rgbFromHex(palette.bright))
    root.style.setProperty('--library-scene', `url("${librarySceneUrl}")`)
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
    if (!document.id || view !== 'reader') return
    void savePosition(document.id, page).catch(() => {
      setLibraryWarning('Could not save reading progress. Check browser storage space and permissions.')
    })
  }, [document.id, page, view])

  function showBook(book: Book) {
    markHistoryOpened(book.id)
    setDocument(documentFromBook(book))
    setPage(Math.max(0, Math.min(book.currentPage, book.pages.length - 1)))
    setShowArabic(true)
    setListeningMode(false)
    setReaderChrome(false)
    setView('reader')
  }

  function changeView(next: View) {
    touched.current = true
    if (next !== view) {
      if (subviews.includes(next)) viewTrail.current.push(view)
      else viewTrail.current = []
    }
    setProfileId(null)
    if (next === 'reader' && document.id) markHistoryOpened(document.id)
    if (next !== 'reader' && automatic) stop()
    setView(next)
    window.scrollTo(0, 0)
  }

  function backFromSubview() {
    const previous = viewTrail.current.pop() ?? (view === 'add' ? 'library' : 'features')
    touched.current = true
    setView(previous)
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
    const sizeError = fileSizeError([file], BOOK_LIMIT_MB, 'Book PDF')
    if (sizeError) { setError(sizeError); return }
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
        setDocument({ name: file.name.replace(/\.pdf$/i, ''), pages, sample: false })
        setPage(0); setShowArabic(true); setReaderChrome(false)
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
    const file = e.target.files?.[0]
    const sizeError = file && fileSizeError([file], BOOK_LIMIT_MB, 'Book PDF')
    if (sizeError) {
      ++addInspection.current
      setAddFile(null); setAddPageCount(null); setError(sizeError); e.target.value = ''; return
    }
    if (view === 'add' && file) {
      const token = ++addInspection.current
      setAddFile(file); setAddPageCount(null); setError('')
      void import('./pdf').then(({ countPdfPages }) => countPdfPages(file)).then(count => { if (token === addInspection.current) setAddPageCount(count) }).catch(() => {
        if (token === addInspection.current) setError('Could not read this PDF file. Choose another file.')
      })
    } else void openFile(file)
    e.target.value = ''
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
  function changeApiKey(provider: CloudProvider, key: string) {
    setSessionKeys(previous => ({ ...previous, [provider]: key }))
    saveApiKey(provider, key)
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

  useLayoutEffect(() => {
    window.document.documentElement.dataset.dxlationHome = String(view === 'library' && !profileId)
  }, [view, profileId])

  useEffect(() => {
    function onAndroidBack() {
      if (selectedWord) { setSelectedWord(null); return }
      if (listeningMode) { setListeningMode(false); return }
      if (view === 'reader') { changeView('library'); return }
      if (view === 'library') { if (profileId) setProfileId(null); return }
      if (subviews.includes(view)) { backFromSubview(); return }
      changeView('library')
    }
    window.addEventListener('dxlation:android-back', onAndroidBack)
    return () => window.removeEventListener('dxlation:android-back', onAndroidBack)
  }, [view, profileId, selectedWord, listeningMode])

  return <SelectionTranslator config={{ provider, apiKey, ollamaModel, arabicStyle: settings.arabicStyle }}
    source={{ book: document.name, bookId: annotationBookId, page, style: settings.arabicStyle }} workspaceEnabled={settings.workspaceGuide}
    onAnnotationsChanged={annotationsChanged}><div className={`app-shell flex min-h-screen${view === 'reader' ? (readerChrome ? ' reader-chrome-visible' : ' reader-chrome-hidden') + (listeningMode ? ' reader-listening' : '') : ''}`}>
    <AmbientBubbles/>
    <main className="main min-w-0 flex-1">
      <input ref={input} type="file" accept=".pdf,application/pdf" onChange={onChange} hidden/>
      {libraryWarning && <div className="library-warning" role="status">{libraryWarning}</div>}
      {settingsWarning && <div className="library-warning" role="status">Settings could not be saved in browser storage.</div>}
      {subviews.includes(view) && view !== 'add' && view !== 'convert' && <div className="subview-back-row"><button className="subpage-back" onClick={backFromSubview} aria-label="Go back" title="Go back"><Icon name="left" size={20}/></button><span>Back</span></div>}
      {view === 'history' ? <HistoryView onOpen={id => void openBook(id)} busy={busy}/> : view === 'features' ? <FeatureHub showGuide={settings.workspaceGuide} onNavigate={next => { if (next === 'speaking') setPracticeText(''); changeView(next) }}/> : view === 'more' ? <MoreView onNavigate={changeView}/> : view === 'convert' ? <ConverterView onBack={backFromSubview}/> : view === 'add' ? <><AddFileView onBrowse={() => input.current?.click()} onAdd={() => void openFile(addFile ?? undefined)} onBack={backFromSubview} file={addFile} pageCount={addPageCount} busy={busy}/>{error && <div className="error add-file-error" role="alert">{error}</div>}</> : view === 'study' ? <StudyView text={document.pages[page] ?? ''} config={{ provider, apiKey, ollamaModel, arabicStyle: settings.arabicStyle }}/> : view === 'challenge' ? <DailyChallenge/> : view === 'speaking' ? <SpeakingPractice key={practiceText} initialText={practiceText}/> : view === 'quiz' ? <QuizView onVocabulary={() => changeView('vocabulary')}/> : view === 'statistics' ? <StatisticsView/> : view === 'notes' ? <NotesView onOpen={entry => void openAnnotation(entry)} onChanged={annotationsChanged}/> : view === 'guide' ? <FeatureGuide/> : view === 'settings' ? <ReaderSettings settings={settings} onChange={setSettings} provider={provider} onProvider={changeProvider} sessionKeys={sessionKeys} configured={{ gemini: !!envKeys.gemini, claude: !!envKeys.claude, groq: !!envKeys.groq }} onKey={changeApiKey} ollamaModel={ollamaModel} onOllamaModel={setOllamaModel}/> : view === 'vocabulary' ? <VocabularyView onRead={() => changeView('reader')} onReview={() => changeView('flashcards')}/> : view === 'flashcards' ? <FlashcardsView onVocabulary={() => changeView('vocabulary')}/> : view === 'library' ? <LibraryView profileId={profileId} onProfileChange={setProfileId} onOpenSearch={id => { void openBook(id).then(() => { setReaderChrome(true); setReaderMenu('search') }) }} onOpen={id => void openBook(id)} onOpenChapters={id => { void openBook(id).then(() => { setReaderChrome(true); setReaderMenu('chapters') }) }} onTranslateAll={id => { translateBookAfterOpen.current = id; void openBook(id) }} onAdd={() => changeView('add')} onRemoved={onRemoved} busy={busy}/> : <div className="content reader-content">
        {error && <div className="error" role="alert">{error}</div>}
        <section className="reader-card" ref={reading} aria-label="Extracted text reader">
          <div className={`reader-topbar${readerChrome ? ' is-open' : ''}`} onClick={event => event.stopPropagation()}>
            <button className="reader-exit reader-top-icon" onClick={() => changeView('library')} aria-label="Exit reader and return to library" title="Exit reader"><Icon name="left" size={20}/></button>
            <div className="reader-chapter-title" title={chapterTitle}><strong>{chapterTitle}</strong><small>{document.name}</small></div>
            <div className="reader-topbar-actions">
              <button className="reader-top-icon" aria-label={translations[page] ? (showArabic ? 'Hide translation' : 'Show translation') : 'Translate this page'} title={translations[page] ? (showArabic ? 'Hide translation' : 'Show translation') : 'Translate this page'} aria-pressed={!!translations[page] && showArabic} disabled={translating || translatingBook || busy}
                onClick={() => {
                  if (!document.pages[page]?.trim() && (pendingScan || document.pages.some(text => !text.trim()))) { void runOcr(); return }
                  if (translations[page]) setShowArabic(value => !value)
                  else { setShowArabic(true); start(false) }
                }}>{translations[page] ? <Icon name={showArabic ? 'eye' : 'eye-off'} size={21}/> : <Icon name="vocabulary" size={21}/>}</button>
              <button className="reader-top-icon" aria-label="Toggle listening mode" aria-pressed={listeningMode} title="Listening mode" onClick={() => setListeningMode(value => !value)}><Icon name="headphones" size={21}/></button>
              <BookSearch key={document.id ?? document.name} pages={document.pages} onSearch={setBookSearch}
                open={readerMenu === 'search'} onToggle={() => setReaderMenu(value => value === 'search' ? null : 'search')}
                onPage={next => { setReaderMenu(null); touched.current = true; setPage(next); reading.current?.scrollIntoView({ block: 'start' }) }}/>
              <ChapterNavigation key={document.id ?? document.name} bookId={document.id} pages={document.pages} page={page}
                open={readerMenu === 'chapters'} onToggle={() => setReaderMenu(value => value === 'chapters' ? null : 'chapters')}
                onPage={next => { setReaderMenu(null); touched.current = true; setPage(next); reading.current?.scrollIntoView({ block: 'start' }) }}/>
            </div>
          </div>
          <div className="reading-area" key={page} onClick={event => {
            if ((event.target as HTMLElement).closest('button, input, select, [data-no-selection]')) return
            setReaderChrome(value => !value)
          }}>
            <ReaderPassages text={document.pages[page] ?? ''} translations={translations[page]} translationsVisible={showArabic}
              googleAttribution={sources[page] === 'offline'}
              annotations={annotations.filter(entry => entry.bookId === annotationBookId && entry.page === page)} search={bookSearch} onWord={selectWord}
              onPractice={text => { if (!busy) { setPracticeText(text); changeView('speaking') } }}
              listeningMode={listeningMode} onListeningModeChange={setListeningMode}/>
          </div>
          <footer className="reader-footer">
            <div className="page-status" aria-live="polite"><input className="page-number page-number-input" type="text" inputMode="numeric" pattern="[0-9]*"
              aria-label={`Current page, enter a number from 1 to ${document.pages.length}`} title="Enter a page number and press Enter"
              value={pageDraft} onChange={e => setPageDraft(e.target.value)} onBlur={goToPage}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); goToPage(); e.currentTarget.blur() } }}/>
              <span>of {document.pages.length} pages</span></div>
            <div className="nav-buttons"><button onClick={() => move(-1)} disabled={page === 0}><Icon name="left" size={17}/> Previous</button><button className="next" onClick={() => move(1)} disabled={page === document.pages.length - 1}>Next <Icon name="right" size={17}/></button></div>
          </footer>
          {(translationError || storageWarning || annotationWarning || ocrNotice) && <div className="reader-status-toast" role="status">{translationError || annotationWarning || ocrNotice || storageWarning}</div>}
        </section>
      </div>}
      {wordNotice && <div className="word-toast" role="status">{wordNotice}</div>}
      {selectedWord && <WordDialog selection={selectedWord} config={{ provider, apiKey, ollamaModel, arabicStyle: settings.arabicStyle }}
        onClose={() => setSelectedWord(null)} onSaved={() => { setSelectedWord(null); setWordNotice('Word saved to vocabulary.') }}/>}
      {!subviews.includes(view) && !(view === 'library' && profileId) && (view !== 'reader' || readerChrome) ? <WorkspaceNavigation view={view} onNavigate={changeView} disabled={busy}/> : null}
    </main>
  </div></SelectionTranslator>
}

createRoot(window.document.getElementById('root')!).render(<App/>)
