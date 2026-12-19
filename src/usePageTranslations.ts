import { useEffect, useRef, useState } from 'react'
import { TranslationSession } from './translation-cache'
import type { ProviderConfig } from './providers'
import type { SentencePair } from './sentences'
import { samplePairs } from './sample-ar'

type DocumentPages = { pages: string[]; sample: boolean }

export function usePageTranslations(document: DocumentPages, page: number, config: ProviderConfig) {
  const { provider, apiKey, ollamaModel, arabicStyle = 'msa' } = config
  const session = useRef<TranslationSession | null>(null)
  const force = useRef<{ session: TranslationSession; page: number } | null>(null)
  const [enabled, setEnabled] = useState<TranslationSession | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [generation, setGeneration] = useState(0)
  const [translations, setTranslations] = useState<Record<number, SentencePair[]>>({})
  const [sources, setSources] = useState<Record<number, string>>({})
  const [translating, setTranslating] = useState(false)
  const [error, setError] = useState('')
  const [storageWarning, setStorageWarning] = useState(false)

  useEffect(() => {
    let active = true
    const current = new TranslationSession(document.pages, { provider, apiKey, ollamaModel, arabicStyle }, undefined, undefined, () => {
      if (active) setStorageWarning(true)
    })
    session.current = current
    force.current = null
    setEnabled(null)
    setTranslations(document.sample ? samplePairs(arabicStyle) : {})
    setSources({})
    setError('')
    setTranslating(false)
    setStorageWarning(false)
    return () => {
      active = false
      current.close()
      if (session.current === current) session.current = null
    }
  }, [document, provider, apiKey, ollamaModel, arabicStyle, generation])

  useEffect(() => {
    const current = session.current
    if (!current || !document.pages[page]?.trim()) {
      setTranslating(false)
      setError('')
      return
    }
    let active = true
    const automatic = enabled === current
    const forced = force.current?.session === current && force.current.page === page
    if (forced) force.current = null
    setError('')
    setTranslating(automatic)
    const publish = (pairs: SentencePair[]) => {
      if (!active) return
      setTranslations(previous => ({ ...previous, [page]: pairs }))
      setSources(previous => ({ ...previous, [page]: provider }))
    }
    async function load() {
      try {
        if (!automatic && !forced) {
          const cached = await current!.read(page)
          if (cached) publish(cached)
          return
        }
        const pairs = await current!.translate(page, forced)
        if (!active) return
        publish(pairs)
        setTranslating(false)
        // Warm the next two pages in order. Navigation can reuse an in-flight request.
        await current!.prefetchAfter(page, () => active)
      } catch (err) {
        if (active) setError(err instanceof TypeError
          ? (provider === 'ollama' ? 'Could not connect to local Ollama. Check that it is running and allows this browser origin.' : 'Could not connect to the provider. Check your connection and browser access.')
          : err instanceof Error ? err.message : 'Translation failed. Please try again.')
      } finally {
        if (active) setTranslating(false)
      }
    }
    void load()
    return () => { active = false }
  }, [page, document, provider, apiKey, ollamaModel, arabicStyle, enabled, attempt])

  function start(retranslate: boolean) {
    const current = session.current
    if (!current) return
    if (retranslate) force.current = { session: current, page }
    setEnabled(current)
    setAttempt(n => n + 1)
  }
  function stop() {
    session.current?.close()
    setEnabled(null)
    setGeneration(n => n + 1)
  }
  return { translations, sources, translating, error, storageWarning, automatic: !!enabled, start, stop }
}
