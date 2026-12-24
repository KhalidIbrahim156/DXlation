import { useState } from 'react'
import { searchPages, type SearchResult } from './book-search'
import { Icon } from './icons'

export function BookSearch({ pages, onSearch, onPage }: {
  pages: string[]; onSearch: (query: string) => void; onPage: (page: number) => void
}) {
  const [input, setInput] = useState('')
  const [results, setResults] = useState<SearchResult[] | null>(null)
  function search() {
    const query = input.trim()
    onSearch(query)
    setResults(query ? searchPages(pages, query) : null)
  }
  return <details className="reader-search reader-search-menu" onToggle={event => {
    if (event.currentTarget.open) document.querySelector('.reader-topbar .chapter-navigation')?.removeAttribute('open')
  }}>
    <summary aria-label="Search this book"><Icon name="search" size={18}/><span>Search</span></summary>
    <div className="reader-popover">
      <form onSubmit={e => { e.preventDefault(); search() }}>
        <label>Search text <input type="search" value={input} onChange={e => setInput(e.target.value)} placeholder="Enter a word or phrase"/></label>
        <button className="translation-button primary" type="submit">Search</button>
        <button className="translation-button" type="button" onClick={() => { setInput(''); setResults(null); onSearch('') }}>Clear</button>
      </form>
      {results && <div className="search-results" aria-live="polite">
        <p className="word-meta">{results.length === 200 ? 'Showing the first 200 matches' : results.length + ' matches'}</p>
        {results.map(result => <button key={result.page + ':' + result.start} onClick={() => onPage(result.page)}>
          <strong>Page {result.page + 1}</strong><span>{result.snippet}</span></button>)}
      </div>}
    </div>
  </details>
}
