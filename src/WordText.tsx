import { splitSentences } from './sentences'
import type { MarkRange } from './annotations'
import type { Match } from './book-search'

type Props = { text: string; context?: string; marks?: MarkRange[]; matches?: Match[]; onWord: (word: string, context: string) => void }
type DisplayMark = { start: number; end: number; color: MarkRange['color'] | 'search' }

function marked(text: string, offset: number, marks: DisplayMark[]): React.ReactNode {
  const end = offset + text.length
  const boundaries = [...new Set([offset, end, ...marks.flatMap(mark => [Math.max(offset, mark.start), Math.min(end, mark.end)])
    .filter(point => point > offset && point < end)])].sort((a, b) => a - b)
  return boundaries.slice(0, -1).map((start, index) => {
    const stop = boundaries[index + 1]
    const color = marks.find(mark => mark.start <= start && mark.end >= stop)?.color
    const value = text.slice(start - offset, stop - offset)
    return color ? <mark key={start} className={'mark-' + color}>{value}</mark> : value
  })
}

export function WordText({ text, context, marks = [], matches = [], onWord }: Props) {
  const displayMarks: DisplayMark[] = [...matches.map(match => ({ ...match, color: 'search' as const })), ...marks]
  const sentence = context ?? text
  const parts: React.ReactNode[] = []
  const pattern = /[A-Za-z]+(?:[’'][A-Za-z]+)*/g
  let end = 0
  for (const match of text.matchAll(pattern)) {
    const index = match.index!
    if (index > end) parts.push(marked(text.slice(end, index), end, displayMarks))
    const word = match[0]
    parts.push(<button type="button" className="word-link" key={index}
      aria-label={`Look up ${word}`} onClick={() => {
        if (!window.getSelection()?.isCollapsed) return
        onWord(word, sentence)
      }}>{marked(word, index, displayMarks)}</button>)
    end = index + word.length
  }
  if (end < text.length) parts.push(marked(text.slice(end), end, displayMarks))
  return <>{parts}</>
}

export function WordParagraph({ text, onWord }: Pick<Props, 'text' | 'onWord'>) {
  return <>{splitSentences(text).map((sentence, index) =>
    <span key={index}>{index > 0 && ' '}<WordText text={sentence.en} onWord={onWord}/></span>)}</>
}
