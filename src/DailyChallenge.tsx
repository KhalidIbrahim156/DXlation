import { useEffect, useState } from 'react'
import { listWords } from './vocabulary'
import { makeQuiz, type Question } from './quiz'
import { logActivity } from './activity'
import { activityDay } from './activity'

const today = () => activityDay(Date.now())
export function DailyChallenge() {
  const [questions, setQuestions] = useState<Question[] | null>(null)
  const [index, setIndex] = useState(0)
  const [answer, setAnswer] = useState<string | null>(null)
  const [score, setScore] = useState(0)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    try { setDone(localStorage.getItem('dxlation-daily-challenge') === today()) } catch { /* Continue without daily persistence. */ }
    listWords().then(words => setQuestions(makeQuiz(words).slice(0, 5))).catch(() => { setQuestions([]); setError('Could not load saved vocabulary.') })
  }, [])
  function next() {
    if (!questions || answer === null) return
    if (index + 1 === questions.length) {
      setDone(true); try { localStorage.setItem('dxlation-daily-challenge', today()) } catch { /* best effort */ }
      void logActivity({ kind: 'quiz', at: Date.now(), correct: score, total: questions.length })
    } else { setIndex(n => n + 1); setAnswer(null) }
  }
  const item = questions?.[index]
  return <div className="content"><div className="intro"><div className="eyebrow"><span/> READING WORKSPACE</div><h1>Daily vocabulary challenge</h1><p>A quick five word review using your saved vocabulary. Your progress stays on this device.</p></div>
    {error && <div className="error" role="alert">{error}</div>}
    {questions === null ? <p>Loading today’s challenge…</p> : done ? <section className="library-empty"><h2>Today’s challenge complete</h2><p>Come back tomorrow for another review.</p></section>
      : !questions.length ? <section className="library-empty"><h2>Save a few words first</h2><p>Add at least two translated words to Vocabulary before starting a challenge.</p></section>
      : item && <section className="flashcard-session"><p className="word-meta">Question {index + 1} of {questions.length} · Score {score}</p><div className="flashcard-face"><h2 lang="en">{item.word.word}</h2><div className="quiz-options">{item.options.map(option => <button className="translation-button" lang="ar" dir="rtl" key={option} disabled={answer !== null} onClick={() => { setAnswer(option); if (option === item.answer) setScore(n => n + 1) }}>{option}</button>)}</div>{answer !== null && <p role="status">{answer === item.answer ? 'Correct.' : 'Answer: ' + item.answer}</p>}</div><button className="browse" disabled={answer === null} onClick={next}>{index + 1 === questions.length ? 'Finish challenge' : 'Next question'}</button></section>}
  </div>
}
