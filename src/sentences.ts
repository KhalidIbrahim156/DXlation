export type Sentence = { en: string; paragraph: number }
export type SentencePair = Sentence & { ar: string }

const abbreviation = /(?:\b(?:Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St|vs|e\.g|i\.e)|\b[A-Z])\.$/i

export function splitSentences(text: string): Sentence[] {
  const segmenter = typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter('en', { granularity: 'sentence' })
    : null
  return text.split(/\n\n+/).flatMap((paragraph, index) => {
    const parts = segmenter
      ? Array.from(segmenter.segment(paragraph), part => part.segment)
      : paragraph.split(/(?<=[.!?])\s+(?=[A-Z“"‘(])/)
    const sentences: string[] = []
    for (const part of parts) {
      const value = part.trim()
      if (!value) continue
      if (sentences.length && abbreviation.test(sentences[sentences.length - 1])) {
        sentences[sentences.length - 1] += ' ' + value
      } else sentences.push(value)
    }
    return sentences.map(en => ({ en, paragraph: index }))
  })
}
