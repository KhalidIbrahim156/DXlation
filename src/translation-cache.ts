import Dexie, { type Table } from 'dexie'
import { defaultModels, translateWithProvider, type ProviderConfig } from './providers.ts'
import { splitSentences, type SentencePair } from './sentences.ts'
import { parseTranslation } from './translate.ts'

type CacheEntry = { id: string; pairs: SentencePair[]; updatedAt: number }
export interface TranslationStore {
  get(id: string): Promise<CacheEntry | undefined>
  put(entry: CacheEntry): Promise<unknown>
}

class MarginDatabase extends Dexie {
  translations!: Table<CacheEntry, string>
  constructor() {
    super('margin-translations')
    this.version(1).stores({ translations: '&id, updatedAt' })
  }
}

export function createTranslationStore(): TranslationStore {
  return new MarginDatabase().translations
}

// The key includes the text, model and prompt version. Credentials never enter the cache.
export async function translationCacheKey(text: string, config: ProviderConfig): Promise<string> {
  const model = config.provider === 'ollama'
    ? config.ollamaModel?.trim() || defaultModels.ollama
    : defaultModels[config.provider]
  // Keep the original key for MSA so earlier translations remain available.
  const parts = ['translation-v2-unvocalized', config.provider === 'opus' ? 'offline' : config.provider, model, text]
  if (config.arabicStyle === 'egyptian') parts.push('egyptian')
  const bytes = new TextEncoder().encode(JSON.stringify(parts))
  const hash = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, '0')).join('')
}

type Translate = typeof translateWithProvider

export class TranslationSession {
  private controller = new AbortController()
  private memory = new Map<number, SentencePair[]>()
  private pending = new Map<number, Promise<SentencePair[]>>()
  private keys = new Map<number, string>()
  private waiting: (() => void)[] = []
  private active = 0
  private storageFailed = false
  private pages: string[]
  private config: ProviderConfig
  private store: TranslationStore
  private translatePage: Translate
  private onStorageFailure: () => void

  constructor(
    pages: string[],
    config: ProviderConfig,
    store: TranslationStore = createTranslationStore(),
    translatePage: Translate = translateWithProvider,
    onStorageFailure: () => void = () => {},
  ) {
    this.pages = pages
    this.config = config
    this.store = store
    this.translatePage = translatePage
    this.onStorageFailure = onStorageFailure
  }

  close() {
    this.controller.abort()
    this.waiting.splice(0).forEach(wake => wake())
  }

  private storageError() {
    if (!this.storageFailed) { this.storageFailed = true; this.onStorageFailure() }
  }

  private async key(page: number) {
    const existing = this.keys.get(page)
    if (existing) return existing
    const key = await translationCacheKey(this.pages[page], this.config)
    this.keys.set(page, key)
    return key
  }

  async read(page: number): Promise<SentencePair[] | undefined> {
    if (this.controller.signal.aborted || !this.pages[page]?.trim()) return undefined
    const cached = this.memory.get(page)
    if (cached) return cached
    if (this.storageFailed) return undefined
    try {
      const entry = await this.store.get(await this.key(page))
      if (!entry || this.controller.signal.aborted) return undefined
      let pairs: SentencePair[]
      try {
        pairs = parseTranslation(JSON.stringify({ sentences: entry.pairs }), splitSentences(this.pages[page]))
      } catch { return undefined }
      this.memory.set(page, pairs)
      return pairs
    } catch {
      if (!this.controller.signal.aborted) this.storageError()
      return undefined
    }
  }

  translate(page: number, force = false): Promise<SentencePair[]> {
    const existing = this.pending.get(page)
    if (existing) return existing
    const operation = this.run(page, force).finally(() => this.pending.delete(page))
    this.pending.set(page, operation)
    return operation
  }

  async prefetchAfter(page: number, isActive: () => boolean): Promise<void> {
    for (let next = page + 1; next <= Math.min(page + 2, this.pages.length - 1); next++) {
      if (!isActive() || this.controller.signal.aborted) break
      if (!this.pages[next].trim()) continue
      try { await this.translate(next) } catch { /* Retry when the reader opens this page. */ }
    }
  }

  private async run(page: number, force: boolean): Promise<SentencePair[]> {
    if (!this.pages[page]?.trim()) return []
    if (!force) {
      const cached = await this.read(page)
      if (cached) return cached
    }
    if (this.controller.signal.aborted) throw new DOMException('Aborted', 'AbortError')
    if (this.active >= 2) await new Promise<void>(resolve => this.waiting.push(resolve))
    else this.active++
    try {
      if (this.controller.signal.aborted) throw new DOMException('Aborted', 'AbortError')
      const pairs = await this.translatePage(splitSentences(this.pages[page]), this.config, this.controller.signal)
      if (this.controller.signal.aborted) throw new DOMException('Aborted', 'AbortError')
      this.memory.set(page, pairs)
      if (!this.storageFailed) {
        try { await this.store.put({ id: await this.key(page), pairs, updatedAt: Date.now() }) }
        catch { this.storageError() }
      }
      return pairs
    } finally {
      const next = this.waiting.shift()
      if (next) next()
      else this.active--
    }
  }
}
