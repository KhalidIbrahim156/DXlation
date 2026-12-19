export type Chapter = { title: string; page: number; depth: number }

export function detectChapters(pages: string[]): Chapter[] {
  const chapters: Chapter[] = []
  const heading = /^(chapter|part|section|book)\s+(?:\d+|[ivxlcdm]+|one|two|three|four|five|six|seven|eight|nine|ten)\b/i
  pages.forEach((text, page) => {
    const line = text.split(/\n+/).slice(0, 4).map(s => s.trim()).find(s => heading.test(s))
    if (line) chapters.push({ title: line.slice(0, 100), page, depth: /^chapter\b/i.test(line) ? 1 : 0 })
  })
  return chapters
}
