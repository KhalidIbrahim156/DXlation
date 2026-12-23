import { lazy, Suspense } from 'react'
import { Icon, type IconName } from './icons'

const WordToPdf = lazy(() => import('./WordToPdf').then(module => ({ default: module.WordToPdf })))

export type View = 'reader' | 'library' | 'history' | 'features' | 'add' | 'convert' | 'vocabulary' | 'flashcards' | 'settings' | 'guide' | 'notes' | 'quiz' | 'statistics' | 'speaking' | 'study' | 'challenge'
const tabs: { view: View; label: string; icon: IconName; active: View[] }[] = [
  { view: 'library', label: 'Library', icon: 'library', active: ['library', 'reader', 'add'] },
  { view: 'history', label: 'History', icon: 'history', active: ['history'] },
  { view: 'features', label: 'Features', icon: 'spark', active: ['features', 'convert', 'flashcards', 'notes', 'quiz', 'statistics', 'speaking', 'study', 'challenge', 'guide'] },
  { view: 'vocabulary', label: 'Dictionary', icon: 'vocabulary', active: ['vocabulary'] },
  { view: 'settings', label: 'Settings', icon: 'settings', active: ['settings'] },
]

export function WorkspaceHeader({ onNavigate, disabled }: {
  onNavigate: (view: View) => void; disabled: boolean
}) {
  return <header className="workspace-header">
    <button className="workspace-brand" onClick={() => onNavigate('library')} disabled={disabled} aria-label="DXlation library">
      <img src={`${import.meta.env.BASE_URL}icon-192.png`} alt=""/>
    </button>
  </header>
}

export function WorkspaceNavigation({ view, onNavigate, disabled }: { view: View; onNavigate: (view: View) => void; disabled: boolean }) {
  return <nav className="sanctuary-nav" aria-label="Main navigation">{tabs.map(tab => {
    const active = tab.active.includes(view)
    return <button key={tab.view} aria-label={tab.label} title={tab.label} aria-current={active ? 'page' : undefined} disabled={disabled} onClick={() => onNavigate(tab.view)}>
      <span className="nav-icon"><Icon name={tab.icon} size={24}/></span>
    </button>
  })}</nav>
}

const features: { view: View; title: string; description: string; icon: IconName }[] = [
  { view: 'convert', title: 'Converter', description: 'Turn a Word file into a PDF', icon: 'file' },
  { view: 'add', title: 'Add a file', description: 'Import a PDF to your library', icon: 'upload' },
  { view: 'study', title: 'AI Summarize', description: 'Explore the current page', icon: 'layers' },
  { view: 'speaking', title: 'Speaking practice', description: 'Read aloud and compare', icon: 'mic' },
  { view: 'flashcards', title: 'Flashcards', description: 'Review saved words', icon: 'cards' },
  { view: 'quiz', title: 'Vocabulary quiz', description: 'Test your recall', icon: 'quiz' },
  { view: 'notes', title: 'Highlights & notes', description: 'Revisit marked passages', icon: 'file' },
  { view: 'study', title: 'AI study', description: 'Ask about the current page', icon: 'layers' },
  { view: 'challenge', title: 'Daily challenge', description: 'Practice a little each day', icon: 'spark' },
  { view: 'statistics', title: 'Statistics', description: 'See your reading activity', icon: 'chart' },
  { view: 'guide', title: 'Feature guide', description: 'Explore the workspace', icon: 'reader' },
]

export function FeatureHub({ onNavigate, showGuide }: { onNavigate: (view: View) => void; showGuide: boolean }) {
  return <div className="content sanctuary-content">
    <div className="simple-page-heading"><span className="library-heading-icon"><Icon name="spark" size={21}/></span><h1>Features</h1></div>
    <div className="feature-orbits">{features.filter(feature => showGuide || feature.view !== 'guide').map((feature, index) =>
      <button key={feature.view} className={`feature-orb feature-orb-${index % 6}`} onClick={() => onNavigate(feature.view)}>
        <span className="orb-icon"><Icon name={feature.icon} size={27}/></span><strong>{feature.title}</strong>
      </button>)}
      {Array.from({ length: 30 }, (_, index) => <span key={index} className="water-bubble" aria-hidden="true" style={{
        left: `${(index * 47 + 11) % 94}%`, top: `${(index * 31 + 8) % 96}%`,
        width: `${7 + index % 3 * 3}px`, height: `${7 + index % 3 * 3}px`, animationDelay: `${-index % 7}s`,
      }}/>) }
    </div>
  </div>
}

export function AddFileView({ onBrowse, onAdd, onBack, file, pageCount, busy }: { onBrowse: () => void; onAdd: () => void; onBack: () => void; file: File | null; pageCount: number | null; busy: boolean }) {
  return <div className="content sanctuary-content">
    <div className="simple-page-heading"><button className="subpage-back" aria-label="Back to library" onClick={onBack}><Icon name="left" size={20}/></button><span className="library-heading-icon"><Icon name="upload" size={21}/></span><h1>Add file</h1></div>
    <div className="add-file-stage">
      {file ? <div className="selected-file-card"><Icon name="file" size={46}/><strong title={file.name}>{file.name}</strong><span>{pageCount === null ? 'Reading PDF details…' : `${pageCount} ${pageCount === 1 ? 'page' : 'pages'}`}</span></div> :
        <button className="add-book-portal" onClick={onBrowse} disabled={busy}><span className="portal-book"><Icon name="upload" size={48}/></span><strong>Browse files</strong><small>Choose a PDF from your device</small></button>}
      {file && <button className="confirm-add-button" onClick={onAdd} disabled={busy || pageCount === null}>{busy ? 'Opening PDF…' : 'Add'}<Icon name="right" size={19}/></button>}
      <button className="change-file-button" onClick={onBrowse} disabled={busy}>{file ? 'Choose a different file' : 'Select PDF'}</button>
    </div>
  </div>
}

export function ConverterView({ onBack }: { onBack: () => void }) {
  return <div className="content sanctuary-content"><div className="simple-page-heading"><button className="subpage-back" aria-label="Back to features" onClick={onBack}><Icon name="left" size={20}/></button><span className="library-heading-icon"><Icon name="upload" size={21}/></span><h1>Converter</h1></div><Suspense fallback={<p className="empty">Preparing converter…</p>}><WordToPdf/></Suspense></div>
}
