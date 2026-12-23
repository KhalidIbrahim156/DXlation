import type { BookTranslationProgress } from './translate-book.ts'

export function BookTranslationControls({ progress, total, provider, onStart, onCancel }: {
  progress: BookTranslationProgress | null; total: number; provider: string; onStart: () => void; onCancel: () => void
}) {
  const active = progress?.status === 'running' || progress?.status === 'cancelling'
  return <div className="book-translation-controls" data-no-selection>
    <details>
      <summary>Translate entire PDF</summary>
      <p className="word-meta">Translate all {total} pages using {provider}. Cloud providers may charge for each request. Saved pages are reused when you resume.</p>
      <button className="translation-button primary" disabled={active} onClick={onStart}>Start full PDF translation</button>
    </details>
    {progress && <div className="book-translation-progress" role="status">
      <span>{progress.status === 'complete' ? 'PDF translation complete' : progress.status === 'cancelled' ? 'Translation paused' :
        progress.status === 'error' ? 'Translation stopped' : progress.status === 'cancelling' ? 'Stopping after this page…' : 'Translating PDF'} · {progress.done} / {progress.total} pages</span>
      <progress value={progress.done} max={Math.max(1, progress.total)} aria-label="Full PDF translation progress"/>
      {active && <button className="translation-button" disabled={progress.status === 'cancelling'} onClick={onCancel}>Stop after this page</button>}
      {progress.message && <p className="error" role="alert">{progress.message}</p>}
    </div>}
  </div>
}
