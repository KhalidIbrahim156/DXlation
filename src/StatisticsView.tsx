import { useEffect, useState } from 'react'
import { dailyActivity, listActivity } from './activity'
import { listWords } from './vocabulary'

export function StatisticsView() {
  const [rows, setRows] = useState<ReturnType<typeof dailyActivity> | null>(null)
  const [words, setWords] = useState(0)
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    Promise.all([listActivity(), listWords()]).then(([events, vocabulary]) => {
      if (active) { setRows(dailyActivity(events, vocabulary.map(word => word.addedAt))); setWords(vocabulary.length) }
    }).catch(() => { if (active) { setError('Could not load reading statistics.'); setRows([]) } })
    return () => { active = false }
  }, [])
  const seconds = rows?.reduce((sum, row) => sum + row.seconds, 0) ?? 0
  const visits = rows?.reduce((sum, row) => sum + row.pages, 0) ?? 0
  return <div className="content">
    <div className="intro"><div className="eyebrow"><span/> READING WORKSPACE</div><h1>Reading statistics</h1>
      <p>See reading time, page visits and quiz activity recorded on this device.</p></div>
    {error && <div className="error" role="alert">{error}</div>}
    {rows === null ? <p>Loading statistics…</p> : <>
      <div className="stat-grid">
        {[['Reading minutes', Math.round(seconds / 60)], ['Page visits', visits], ['Saved words', words]].map(([label, value]) =>
          <div className="guide-card" key={label}><strong>{value}</strong><span>{label}</span></div>)}
      </div>
      <h2 className="stats-title">Daily activity</h2>
      {!rows.length ? <p className="word-meta">Read a page or complete a quiz to start tracking activity.</p>
        : <div className="stats-table"><table><thead><tr><th>Date</th><th>Minutes</th><th>Page visits</th><th>New words</th><th>Quiz score</th></tr></thead>
          <tbody>{rows.map(row => <tr key={row.day}><td>{row.day}</td><td>{(row.seconds / 60).toFixed(1)}</td>
            <td>{row.pages}</td><td>{row.words}</td><td>{row.quizzes ? row.correct + '/' + row.total : '—'}</td></tr>)}</tbody></table></div>}
    </>}
  </div>
}
