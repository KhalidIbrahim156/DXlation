import { useState } from 'react'
import { searchPages, type SearchResult } from './book-search'
import { Icon } from './icons'

export function BookSearch({ pages, onSearch, onPage, open, onToggle }: {
  pages: string[]; onSearch: (query: string) => void; onPage: (page: number) => void; open: boolean; onToggle: () => void
}) {
  const [input, setInput] = useState('')
  const [results, setResults] = useState<SearchResult[] | null>(null)
  function search() {
    const query = input.trim()
    onSearch(query)
    setResults(query ? searchPages(pages, query) : null)
  }
  return <div className="reader-search reader-search-menu" data-reader-menu>
    <button className="reader-menu-trigger" type="button" aria-label="Search this book" aria-expanded={open} onClick={onToggle}><Icon name="search" size={18}/></button>
    {open && <div className="reader-popover">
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
    </div>}
  </div>
}
