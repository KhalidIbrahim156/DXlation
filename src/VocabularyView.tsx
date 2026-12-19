import { useEffect, useState } from 'react'
import { listWords, removeWord, type VocabularyWord } from './vocabulary'
import { Icon } from './icons'
import { speakEnglish, speechAvailable } from './speech'

export function VocabularyView({ onRead, onReview }: { onRead: () => void; onReview: () => void }) {
  const [words, setWords] = useState<VocabularyWord[] | null>(null)
  const [query, setQuery] = useState('')
  const [confirm, setConfirm] = useState<string | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    listWords().then(items => { if (active) setWords(items) })
      .catch(() => { if (active) { setError('Could not load saved words from browser storage.'); setWords([]) } })
    return () => { active = false }
  }, [])

  async function remove(id: string) {
    try {
      await removeWord(id)
      setWords(previous => previous?.filter(word => word.id !== id) ?? [])
      setConfirm(null); setError('')
    } catch { setError('Could not remove this word. Please try again.') }
  }
  const filtered = words?.filter(word => (word.word + ' ' + word.translation).toLowerCase().includes(query.trim().toLowerCase()))
  return <div className="content vocabulary-content">
    <div className="library-intro"><div className="intro"><div className="eyebrow"><span/> READING WORKSPACE</div><h1>Vocabulary</h1><p>Your saved English words and Arabic translations.</p></div>
      <button className="browse" onClick={onReview}><Icon name="cards" size={17}/> Review flashcards</button></div>
    {error && <div className="error" role="alert">{error}</div>}
    {words === null ? <p className="empty">Loading vocabulary…</p> : words.length === 0
      ? <section className="library-empty"><span className="library-empty-icon"><Icon name="vocabulary" size={28}/></span>
          <h2>No saved words yet</h2><p>Select an English word in the reader to add it here.</p>
          <button className="browse" onClick={onRead}><Icon name="reader" size={17}/> Go to reader</button>
        </section>
      : <>
          <label className="vocab-search">Search vocabulary
            <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="English or Arabic"/>
          </label>
          {!filtered?.length ? <p className="empty">No matching words.</p> : <div className="vocab-list">{filtered.map(word =>
            <article className="vocab-card" key={word.id}>
              <div className="vocab-heading"><div className="word-pronunciation"><h2 lang="en" dir="ltr">{word.word}</h2>
                <button className="translation-button speech-button" disabled={!speechAvailable()} onClick={() => speakEnglish(word.word)} aria-label={`Play pronunciation of ${word.word}`} title="Play pronunciation"><Icon name="volume" size={18}/></button></div>
                <span className="type-badge">{word.style === 'egyptian' ? 'Egyptian' : 'MSA'}</span></div>
              <p className="arabic-sentence" lang="ar" dir="rtl">{word.translation}</p>
              <p className="word-context" lang="en" dir="ltr">{word.context}</p>
              <p className="word-meta">{word.book === 'DXlation interface' ? word.book : word.book + ' · Page ' + (word.page + 1)}</p>
              {confirm === word.id ? <div className="book-confirm"><span>Remove this saved word?</span><div>
                <button className="translation-button danger" onClick={() => void remove(word.id)}>Remove</button>
                <button className="translation-button" onClick={() => setConfirm(null)}>Cancel</button></div></div>
                : <button className="translation-button" onClick={() => setConfirm(word.id)}>Remove word</button>}
            </article>)}</div>}
        </>}
  </div>
}
