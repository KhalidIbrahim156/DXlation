import { Icon, type IconName } from './icons'

export type View = 'reader' | 'library' | 'history' | 'features' | 'add' | 'vocabulary' | 'flashcards' | 'settings' | 'guide' | 'notes' | 'quiz' | 'statistics' | 'speaking' | 'study' | 'challenge'
const tabs: { view: View; label: string; icon: IconName; active: View[] }[] = [
  { view: 'library', label: 'Library', icon: 'library', active: ['library', 'reader', 'add'] },
  { view: 'history', label: 'History', icon: 'history', active: ['history'] },
  { view: 'features', label: 'Features', icon: 'spark', active: ['features', 'flashcards', 'notes', 'quiz', 'statistics', 'speaking', 'study', 'challenge', 'guide'] },
  { view: 'vocabulary', label: 'Dictionary', icon: 'vocabulary', active: ['vocabulary'] },
  { view: 'settings', label: 'Settings', icon: 'settings', active: ['settings'] },
]

export function WorkspaceHeader({ view, onNavigate, hasBook, disabled }: {
  view: View; onNavigate: (view: View) => void; hasBook: boolean; disabled: boolean
}) {
  return <header className="workspace-header">
    <button className="workspace-brand" onClick={() => onNavigate('library')} disabled={disabled} aria-label="DXlation library">
      <img src={`${import.meta.env.BASE_URL}icon-192.png`} alt=""/><span><strong>DXlation</strong><small>Reading sanctuary</small></span>
    </button>
    {view !== 'reader' && <button className="continue-reading" disabled={disabled} onClick={() => onNavigate('reader')}>
      <Icon name="book" size={18}/><span>{hasBook ? 'Continue reading' : 'Open reader'}</span>
    </button>}
  </header>
}

export function WorkspaceNavigation({ view, onNavigate, disabled }: { view: View; onNavigate: (view: View) => void; disabled: boolean }) {
  return <nav className="sanctuary-nav" aria-label="Main navigation">{tabs.map(tab => {
    const active = tab.active.includes(view)
    return <button key={tab.view} aria-current={active ? 'page' : undefined} disabled={disabled} onClick={() => onNavigate(tab.view)}>
      <span className="nav-icon"><Icon name={tab.icon} size={23}/></span><span>{tab.label}</span>
    </button>
  })}</nav>
}

const features: { view: View; title: string; description: string; icon: IconName }[] = [
  { view: 'add', title: 'Add a file', description: 'Import a PDF to your library', icon: 'upload' },
  { view: 'reader', title: 'PDF reader', description: 'Read and translate pages', icon: 'book' },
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
    <div className="intro sanctuary-intro"><div className="eyebrow">WORKSPACE</div><h1>Features</h1><p>Explore the tools in your reading sanctuary.</p></div>
    <div className="feature-orbits">{features.filter(feature => showGuide || feature.view !== 'guide').map(feature =>
      <button key={feature.view} className="feature-orb" onClick={() => onNavigate(feature.view)}>
        <span className="orb-icon"><Icon name={feature.icon} size={30}/></span><strong>{feature.title}</strong><small>{feature.description}</small>
      </button>)}</div>
  </div>
}

export function AddFileView({ onBrowse, busy }: { onBrowse: () => void; busy: boolean }) {
  return <div className="content sanctuary-content">
    <div className="intro sanctuary-intro"><div className="eyebrow">LIBRARY</div><h1>Add a file</h1><p>Choose a PDF to place in your reading collection.</p></div>
    <button className="add-book-portal" onClick={onBrowse} disabled={busy}>
      <span className="portal-book"><Icon name="book" size={76}/></span><strong>Browse files</strong><small>Choose a PDF from your device</small>
    </button>
  </div>
}
