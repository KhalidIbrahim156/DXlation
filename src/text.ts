export interface TextLine {
  text: string
  y: number
  size: number
}

export interface RawPage {
  lines: TextLine[]
  height: number
}

// Only repeated lines near page edges are considered running furniture.
export function cleanPages(pages: RawPage[]): string[] {
  const normalize = (s: string) => s.trim().toLowerCase().replace(/\d+/g, '#').replace(/\s+/g, ' ')
  const isEdge = (line: TextLine, page: RawPage) =>
    line.y > page.height * 0.92 || line.y < page.height * 0.08
  const occurrences = new Map<string, number>()
  for (const page of pages) {
    const keys = new Set(page.lines.filter(l => isEdge(l, page) && l.text.length < 120).map(l => normalize(l.text)))
    for (const key of keys) occurrences.set(key, (occurrences.get(key) ?? 0) + 1)
  }
  const threshold = Math.max(3, Math.ceil(pages.length * 0.6))
  return pages.map(page => {
    const lines = page.lines.filter(line => {
      const text = line.text.trim()
      if (!text) return false
      if (!isEdge(line, page)) return true
      if (/^(?:page\s*)?[-–—]?\s*\d+\s*[-–—]?$/i.test(text)) return false
      return (occurrences.get(normalize(text)) ?? 0) < threshold
    })
    let result = ''
    let previous: TextLine | undefined
    for (const line of lines) {
      const value = line.text.trim()
      if (!previous) result = value
      else if (/[a-z]-$/.test(result) && /^[a-z]/.test(value)) result = result.slice(0, -1) + value
      else {
        const gap = Math.abs(previous.y - line.y)
        const paragraph = gap > Math.max(previous.size, line.size, 8) * 1.8
        result += (paragraph ? '\n\n' : ' ') + value
      }
      previous = line
    }
    return result.trim()
  })
}
