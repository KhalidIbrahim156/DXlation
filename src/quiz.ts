import type { VocabularyWord } from './vocabulary'

export type Question = { word: VocabularyWord; options: string[]; answer: string }
export function makeQuiz(words: VocabularyWord[], random: () => number = Math.random, limit = 10): Question[] {
  function shuffle<T>(items: T[]): T[] {
    const copy = [...items]
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1))
      ;[copy[i], copy[j]] = [copy[j], copy[i]]
    }
    return copy
  }
  return shuffle(words).flatMap(word => {
    const alternatives = [...new Set(words.filter(w => w.style === word.style && w.translation !== word.translation).map(w => w.translation))]
    if (!alternatives.length) return []
    return [{ word, answer: word.translation, options: shuffle([word.translation, ...shuffle(alternatives).slice(0, 3)]) }]
  }).slice(0, limit)
}
