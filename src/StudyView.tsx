import { useState } from 'react'
import { askStudyAssistant } from './study'
import type { ProviderConfig } from './providers'

export function StudyView({ text, config }: { text: string; config: ProviderConfig }) {
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  async function ask(task: string) {
    setLoading(true); setError(''); setAnswer('')
    try { setAnswer(await askStudyAssistant(task, config)) }
    catch (err) { setError(err instanceof Error ? err.message : 'Could not get a response.') }
    finally { setLoading(false) }
  }
  const excerpt = text.slice(0, 9000)
  return <div className="content"><div className="intro"><div className="eyebrow"><span/> READING WORKSPACE</div><h1>AI study assistant</h1>
    <p>Summarize the current page or ask a question about it. The selected provider receives the page text.</p></div>
    <div className="reader-card" style={{ padding: 24 }}>
      <p className="word-meta">Page context · {excerpt.length.toLocaleString()} characters</p>
      <div className="translation-actions"><button className="translation-button primary" disabled={loading || !excerpt.trim()} onClick={() => void ask('Summarize this English book passage in a few clear Arabic bullet points:\n' + excerpt)}>Summarize page</button></div>
      <label className="word-label" htmlFor="study-question">Ask about this page</label>
      <textarea id="study-question" rows={3} value={question} onChange={e => setQuestion(e.target.value)} placeholder="Ask about a phrase, character, idea, or grammar…" />
      <button className="translation-button" disabled={loading || !question.trim() || !excerpt.trim()} onClick={() => void ask('Answer this reader question using the English book passage as context. Explain in Arabic, retaining brief English examples when useful. Question: ' + question + '\nPassage:\n' + excerpt)}>Ask tutor</button>
      {loading && <p className="word-meta" role="status">Thinking…</p>}{error && <div className="error" role="alert">{error}</div>}
      {answer && <section className="dictionary-entry"><h2>Study notes</h2><p lang="ar" dir="rtl">{answer}</p></section>}
    </div>
  </div>
}
