import { useEffect, useState } from 'react'
import { listWords } from './vocabulary'
import { makeQuiz, type Question } from './quiz'
import { logActivity } from './activity'

export function QuizView({ onVocabulary }: { onVocabulary: () => void }) {
  const [questions, setQuestions] = useState<Question[] | null>(null)
  const [index, setIndex] = useState(0)
  const [answer, setAnswer] = useState<string | null>(null)
  const [correct, setCorrect] = useState(0)
  const [error, setError] = useState('')
  const [finished, setFinished] = useState(false)
  async function start() {
    setError('')
    try {
      setQuestions(makeQuiz(await listWords())); setIndex(0); setAnswer(null); setCorrect(0); setFinished(false)
    } catch { setError('Could not load vocabulary.'); setQuestions([]) }
  }
  useEffect(() => { void start() }, [])
  const question = questions?.[index]
  function choose(option: string) {
    if (answer !== null || !question) return
    setAnswer(option)
    if (option === question.answer) setCorrect(n => n + 1)
  }
  function next() {
    if (!questions || answer === null) return
    if (index + 1 === questions.length) {
      setFinished(true)
      void logActivity({ kind: 'quiz', at: Date.now(), correct, total: questions.length })
        .catch(() => setError('Could not save the quiz result.'))
    } else { setIndex(n => n + 1); setAnswer(null) }
  }
  return <div className="content">
    <div className="intro"><div className="eyebrow"><span/> READING WORKSPACE</div><h1>Vocabulary quiz</h1>
      <p>Choose the Arabic meaning of each saved English word.</p></div>
    {error && <div className="error" role="alert">{error}</div>}
    {questions === null ? <p>Loading quiz…</p> : !questions.length
      ? <section className="library-empty"><h2>More vocabulary needed</h2><p>Save at least two different translations in the same Arabic style to start.</p>
          <button className="browse" onClick={onVocabulary}>Open vocabulary</button></section>
      : finished ? <section className="library-empty"><h2>Quiz complete</h2><p>Score · {correct} of {questions.length}</p>
          <button className="browse" onClick={() => void start()}>Try another quiz</button></section>
      : question && <section className="flashcard-session">
          <p className="word-meta">Question {index + 1} of {questions.length} · Score {correct}</p>
          <div className="flashcard-face"><h2 lang="en">{question.word.word}</h2>
            <div className="quiz-options">{question.options.map(option => <button className="translation-button" lang="ar" dir="rtl" key={option}
              disabled={answer !== null} onClick={() => choose(option)}>{option}</button>)}</div>
            {answer !== null && <p role="status">{answer === question.answer ? 'Correct.' : 'Answer: ' + question.answer}</p>}
          </div>
          <button className="browse" disabled={answer === null} onClick={next}>{index + 1 === questions.length ? 'Finish quiz' : 'Next question'}</button>
        </section>}
  </div>
}
