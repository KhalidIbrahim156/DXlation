export type Match = { start: number; end: number }
export type SearchResult = { page: number; snippet: string; start: number }

export function findMatches(text: string, query: string): Match[] {
  const needle = query.trim().toLowerCase()
  if (!needle) return []
  const haystack = text.toLowerCase()
  const matches: Match[] = []
  let from = 0
  while (from < haystack.length) {
    const start = haystack.indexOf(needle, from)
    if (start < 0) break
    matches.push({ start, end: start + needle.length })
    from = start + needle.length
  }
  return matches
}

export function searchPages(pages: string[], query: string, limit = 200): SearchResult[] {
  const results: SearchResult[] = []
  if (!query.trim()) return results
  for (let page = 0; page < pages.length; page++) {
    for (const match of findMatches(pages[page], query)) {
      results.push({ page, start: match.start, snippet: (match.start > 70 ? '…' : '') +
        pages[page].slice(Math.max(0, match.start - 70), Math.min(pages[page].length, match.end + 90)).replace(/\s+/g, ' ') +
        (match.end + 90 < pages[page].length ? '…' : '') })
      if (results.length >= limit) return results
    }
  }
  return results
}
