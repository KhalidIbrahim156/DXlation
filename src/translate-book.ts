import type { SentencePair } from './sentences.ts'

export type BookTranslationProgress = { done: number; total: number; status: 'running' | 'cancelling' | 'complete' | 'cancelled' | 'error'; message?: string }

// Work in page order so an interrupted run can reuse the saved page translations.
export async function translateBook(
  pages: string[], translate: (page: number) => Promise<SentencePair[]>, signal: AbortSignal,
  onPage: (done: number, page: number, pairs: SentencePair[]) => void,
): Promise<'complete' | 'cancelled'> {
  for (let page = 0; page < pages.length; page++) {
    if (signal.aborted) return 'cancelled'
    const pairs = pages[page].trim() ? await translate(page) : []
    onPage(page + 1, page, pairs)
  }
  return signal.aborted ? 'cancelled' : 'complete'
}
