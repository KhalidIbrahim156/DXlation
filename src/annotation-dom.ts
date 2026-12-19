import type { TextSegment } from './annotations'

// Store offsets within the same sentence text that the reader renders.
export function captureSegments(range: Range, root: HTMLElement): TextSegment[] {
  const segments: TextSegment[] = []
  for (const element of root.querySelectorAll<HTMLElement>('[data-speech-index]')) {
    if (!range.intersectsNode(element)) continue
    const part = document.createRange()
    part.selectNodeContents(element)
    if (part.compareBoundaryPoints(Range.START_TO_START, range) < 0) part.setStart(range.startContainer, range.startOffset)
    if (part.compareBoundaryPoints(Range.END_TO_END, range) > 0) part.setEnd(range.endContainer, range.endOffset)
    if (!part.toString().length) continue
    const prefix = document.createRange()
    prefix.selectNodeContents(element)
    prefix.setEnd(part.startContainer, part.startOffset)
    const start = prefix.toString().length
    segments.push({ sentence: Number(element.dataset.speechIndex), start, end: start + part.toString().length })
  }
  return segments
}
