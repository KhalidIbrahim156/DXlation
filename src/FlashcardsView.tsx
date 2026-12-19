import { useCallback, useEffect, useRef, useState } from 'react'
import { recordReview, reviewSnapshot, type VocabularyWord } from './vocabulary'
import { ratings, reviewQueue, scheduleReview, type Rating, type ReviewState } from './spaced-repetition'
import { Icon } from './icons'
import { speakEnglish, speechAvailable } from './speech'

const labels: Record<Rating, string> = { again: 'Again', hard: 'Hard', good: 'Good', easy: 'Easy' }

export function FlashcardsView({ onVocabulary }: { onVocabulary: () => void }) {
  const [queue, setQueue] = useState<VocabularyWord[] | null>(null)
  const [states, setStates] = useState<ReviewState[]>([])
  const [revealed, setRevealed] = useState(false)
  const [saving, setSaving] = useState(false)
  const [completed, setCompleted] = useState(0)
  const [error, setError] = useState('')
  const savingRef = useRef(false)

  const load = useCallback(async () => {
    setError('')
    try {
      const snapshot = await reviewSnapshot()
      setStates(snapshot.states)
      setQueue(reviewQueue(snapshot.words, snapshot.states, Date.now()))
      setRevealed(false); setCompleted(0)
    } catch { setError('Could not load flashcards from browser storage.'); setQueue([]) }
  }, [])

  useEffect(() => { void load() }, [load])

  const current = queue?.[0]
  const previous = states.find(state => state.wordId === current?.id)

  const rate = useCallback(async (rating: Rating) => {
    if (!current || !revealed || savingRef.current) return
    savingRef.current = true
    setSaving(true); setError('')
    try {
      const next = await recordReview(current.id, rating)
      setStates(old => [...old.filter(state => state.wordId !== current.id), next])
      setQueue(old => old?.filter(word => word.id !== current.id) ?? [])
      setCompleted(count => count + 1)
      setRevealed(false)
    } catch { setError('Could not save this review. Please try again.') }
    finally { savingRef.current = false; setSaving(false) }
  }, [current, revealed])

  useEffect(() => {
    function keydown(event: KeyboardEvent) {
      if (!current || event.altKey || event.ctrlKey || event.metaKey || event.repeat ||
        (event.target instanceof HTMLElement && /INPUT|TEXTAREA|SELECT|BUTTON/.test(event.target.tagName))) return
      if (event.code === 'Space' && !revealed) { event.preventDefault(); setRevealed(true) }
      const index = ['1', '2', '3', '4'].indexOf(event.key)
      if (revealed && index >= 0) { event.preventDefault(); void rate(ratings[index]) }
    }
    window.addEventListener('keydown', keydown)
    return () => window.removeEventListener('keydown', keydown)
  }, [current, revealed, rate])

  return <div className="content flashcards-content">
    <div className="intro"><div className="eyebrow"><span/> READING WORKSPACE</div><h1>Flashcards</h1>
      <p>Review saved words on a schedule based on your recall.</p></div>
    {error && <div className="error" role="alert">{error}</div>}
    {queue === null ? <p className="empty">Loading flashcards…</p> : current
      ? <section className="flashcard-session" aria-label="Flashcard review">
          <div className="flashcard-status" aria-live="polite"><span>{queue.length} remaining</span>
            <span className="type-badge">{previous ? 'Review' : 'New word'}</span></div>
          <div className="flashcard-face">
            <div className="word-pronunciation"><h2 lang="en" dir="ltr">{current.word}</h2>
              <button className="translation-button speech-button" disabled={!speechAvailable()} onClick={() => speakEnglish(current.word)}
                aria-label={`Play pronunciation of ${current.word}`}><Icon name="volume" size={18}/></button></div>
            {revealed ? <div className="flashcard-answer">
              <p className="arabic-sentence" lang="ar" dir="rtl">{current.translation}</p>
              <p className="word-context" lang="en" dir="ltr">{current.context}</p>
              <p className="word-meta">{current.book === 'DXlation interface' ? current.book : current.book + ' · Page ' + (current.page + 1)}</p>
            </div> : <p className="word-meta">Recall the Arabic meaning, then reveal it.</p>}
          </div>
          {!revealed ? <button className="browse" onClick={() => setRevealed(true)}>Show answer</button> :
            <div className="rating-options">{ratings.map((rating, index) => {
              const days = scheduleReview(current.id, previous, rating, 0).intervalDays
              return <button key={rating} className={`rating-button rating-${rating}`} disabled={saving} onClick={() => void rate(rating)}>
                <strong>{labels[rating]}</strong><span>{rating === 'again' ? '10 min' : `${days} day${days === 1 ? '' : 's'}`} · {index + 1}</span>
              </button>
            })}</div>}
          <p className="word-meta">Keyboard · Space to reveal, 1–4 to rate.</p>
        </section>
      : <section className="library-empty"><span className="library-empty-icon"><Icon name="check" size={28}/></span>
          <h2>{completed ? 'Review complete' : 'No cards due right now'}</h2>
          <p>{completed ? `Reviewed ${completed} card${completed === 1 ? '' : 's'} in this session.` : 'Add words from the reader or return when reviews are due.'}</p>
          {states.length > 0 && <p className="word-meta">Next review · {new Date(Math.min(...states.map(s => s.dueAt))).toLocaleString()}</p>}
          <div className="book-actions"><button className="translation-button" onClick={() => void load()}>Check due cards</button>
            <button className="browse" onClick={onVocabulary}>Open vocabulary</button></div>
        </section>}
  </div>
}
