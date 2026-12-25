import { lazy, Suspense } from 'react'
import { Icon, type IconName } from './icons'
import { BOOK_LIMIT_MB } from './file-limits'

const WordToPdf = lazy(() => import('./WordToPdf').then(module => ({ default: module.WordToPdf })))

export type View = 'reader' | 'library' | 'history' | 'features' | 'add' | 'convert' | 'vocabulary' | 'flashcards' | 'settings' | 'more' | 'guide' | 'notes' | 'quiz' | 'statistics' | 'speaking' | 'study' | 'challenge'
const tabs: { view: View; label: string; icon: IconName; active: View[] }[] = [
  { view: 'library', label: 'Library', icon: 'library', active: ['library', 'reader', 'add'] },
  { view: 'history', label: 'History', icon: 'history', active: ['history'] },
  { view: 'features', label: 'Features', icon: 'spark', active: ['features', 'convert', 'flashcards', 'notes', 'quiz', 'speaking', 'study', 'challenge', 'guide'] },
  { view: 'vocabulary', label: 'Dictionary', icon: 'vocabulary', active: ['vocabulary'] },
  { view: 'more', label: 'More', icon: 'more', active: ['more', 'settings', 'statistics'] },
]

export function WorkspaceNavigation({ view, onNavigate, disabled }: { view: View; onNavigate: (view: View) => void; disabled: boolean }) {
  return <nav className="sanctuary-nav" aria-label="Main navigation">{tabs.map(tab => {
    const active = tab.active.includes(view)
    return <button key={tab.view} aria-label={tab.label} title={tab.label} aria-current={active ? 'page' : undefined} disabled={disabled} onClick={() => onNavigate(tab.view)}>
      <span className="nav-icon"><Icon name={tab.icon} size={24}/></span>
    </button>
  })}</nav>
}

export function MoreView({ onNavigate }: { onNavigate: (view: View) => void }) {
  const links: { view: View; title: string; description: string; icon: IconName }[] = [
    { view: 'settings', title: 'Settings', description: 'Appearance, translation, reading and backup preferences.', icon: 'settings' },
    { view: 'statistics', title: 'Statistics', description: 'Reading time, page visits, saved words and quiz activity.', icon: 'chart' },
  ]
  return <div className="content sanctuary-content more-content">
    <div className="simple-page-heading"><span className="library-heading-icon"><Icon name="more" size={21}/></span><h1>More</h1></div>
    <section className="more-links" aria-label="More options">
      {links.map(link => <button className="more-link" key={link.view} onClick={() => onNavigate(link.view)}>
        <span className="more-link-icon"><Icon name={link.icon} size={21}/></span>
        <span className="more-link-copy"><strong>{link.title}</strong><small>{link.description}</small></span>
        <Icon name="chevron" size={19}/>
      </button>)}
    </section>
  </div>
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
      {file ? <div className="selected-file-book"><div><small>File name</small><strong>{file.name}</strong></div><div><small>Pages</small><strong>{pageCount === null ? 'Loading…' : pageCount}</strong></div></div> :
        <button className="add-book-portal" onClick={onBrowse} disabled={busy}><span className="portal-book"><Icon name="upload" size={48}/></span><strong>Browse files</strong><small>PDF up to {BOOK_LIMIT_MB} MB</small></button>}
      {file && <button className="confirm-add-button" onClick={onAdd} disabled={busy || pageCount === null}>{busy ? 'Opening PDF…' : 'Add'}<Icon name="right" size={19}/></button>}
      {file && <button className="change-file-button" onClick={onBrowse} disabled={busy}>Choose a different file</button>}
    </div>
  </div>
}

export function ConverterView({ onBack }: { onBack: () => void }) {
  return <div className="content sanctuary-content"><div className="simple-page-heading"><button className="subpage-back" aria-label="Back to features" onClick={onBack}><Icon name="left" size={20}/></button><span className="library-heading-icon"><Icon name="upload" size={21}/></span><h1>Converter</h1></div><Suspense fallback={<p className="empty">Preparing converter…</p>}><WordToPdf/></Suspense></div>
}
