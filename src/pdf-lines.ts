import type { TextLine } from './text'

type Item = { str: string; transform: number[]; height: number; width: number; hasEOL: boolean }

export function textLines(items: (Item | object)[]): TextLine[] {
  const lines: TextLine[] = []
  let current: TextLine | undefined
  let endX = 0
  for (const item of items) {
    if (!('str' in item)) continue
    const textItem = item as Item
    const x = textItem.transform[4]
    const y = textItem.transform[5]
    const size = Math.hypot(textItem.transform[2], textItem.transform[3]) || textItem.height || 10
    if (current && Math.abs(current.y - y) > Math.max(2, size * 0.35)) {
      lines.push(current)
      current = undefined
    }
    if (!current) current = { text: textItem.str, y, size }
    else {
      const space = x - endX > size * 0.15 && !/\s$/.test(current.text) && !/^\s/.test(textItem.str)
      current.text += (space ? ' ' : '') + textItem.str
      current.size = Math.max(current.size, size)
    }
    endX = x + textItem.width
    if (textItem.hasEOL) {
      lines.push(current)
      current = undefined
    }
  }
  if (current) lines.push(current)
  return lines
}
