import type { Sentence, SentencePair } from './sentences'
import { dictionaryInstruction, explanationInstruction, parseTranslation, removeArabicDiacritics, translatePage, translationInput, translationInstructionFor, translationSchema } from './translate.ts'
import type { ArabicStyle } from './settings'
import { offlineTranslate } from './offline-model.ts'
import { translateNative } from './native-translation.ts'

export const providers = ['gemini', 'claude', 'groq', 'ollama', 'offline', 'opus'] as const
export type Provider = typeof providers[number]
export type CloudProvider = Exclude<Provider, 'ollama' | 'offline' | 'opus'>
export const providerNames: Record<Provider, string> = {
  gemini: 'Gemini', claude: 'Claude', groq: 'Groq', ollama: 'Ollama (local)', offline: 'Offline translation (Google ML Kit)', opus: 'Offline translation (OPUS-MT)',
}
export const defaultModels: Record<Provider, string> = {
  gemini: 'gemini-3.5-flash-lite',
  claude: 'claude-haiku-5-5',
  groq: 'qwen/qwen3.8-27b',
  ollama: 'qwen3:8b',
  offline: 'google-mlkit-en-ar', opus: 'Xenova/opus-mt-en-ar',
}
export type ProviderConfig = { provider: Provider; apiKey?: string; ollamaModel?: string; arabicStyle?: ArabicStyle; wordContext?: string; explanationContext?: string; dictionaryContext?: string }

export async function translateWithProvider(
  sentences: Sentence[], config: ProviderConfig, signal?: AbortSignal, fetcher: typeof fetch = fetch,
): Promise<SentencePair[]> {
  const { provider } = config
  if (!sentences.length) return []
  if (provider === 'offline' || provider === 'opus') {
    if (config.explanationContext !== undefined || config.dictionaryContext !== undefined) {
      throw new Error('Offline translation cannot explain or define text. Choose an AI provider for this feature.')
    }
    const translated = await (provider === 'offline' ? translateNative : offlineTranslate)(sentences.map(sentence => sentence.en), signal)
    return sentences.map((sentence, i) => ({ ...sentence, ar: removeArabicDiacritics(translated[i]) }))
  }
  const key = config.apiKey?.trim() ?? ''
  if (provider !== 'ollama' && !key) throw new Error(`Add a ${providerNames[provider]} API key in Provider settings or .env.local.`)
  if (provider === 'claude') return translatePage(sentences, key, signal, fetcher, config.arabicStyle, config.wordContext, config.explanationContext, config.dictionaryContext)

  const input = translationInput(sentences, config.dictionaryContext ?? config.explanationContext ?? config.wordContext)
  const translationInstruction = config.dictionaryContext !== undefined ? dictionaryInstruction(config.arabicStyle)
    : config.explanationContext !== undefined ? explanationInstruction(config.arabicStyle)
    : translationInstructionFor(config.arabicStyle, config.wordContext !== undefined)
  let url: string
  let headers: Record<string, string> = { 'content-type': 'application/json' }
  let payload: object
  if (provider === 'gemini') {
    url = `https://generativelanguage.googleapis.com/v1beta/models/${defaultModels.gemini}:generateContent`
    headers['x-goog-api-key'] = key
    payload = {
      systemInstruction: { parts: [{ text: translationInstruction }] },
      contents: [{ role: 'user', parts: [{ text: input }] }],
      generationConfig: { responseMimeType: 'application/json', responseJsonSchema: translationSchema, maxOutputTokens: 16384 },
    }
  } else if (provider === 'groq') {
    url = 'https://api.groq.com/openai/v1/chat/completions'
    headers.authorization = 'Bearer ' + key
    payload = {
      model: defaultModels.groq,
      messages: [{ role: 'system', content: translationInstruction }, { role: 'user', content: input }],
      response_format: { type: 'json_schema', json_schema: { name: 'translation', strict: true, schema: translationSchema } },
      max_completion_tokens: 8192, reasoning_effort: 'none',
    }
  } else {
    const model = config.ollamaModel?.trim() || defaultModels.ollama
    if (/cloud/i.test(model)) throw new Error('Choose a locally installed Ollama model.')
    url = 'http://127.0.0.1:11434/api/chat'
    payload = {
      model, stream: false, format: translationSchema,
      messages: [{ role: 'system', content: translationInstruction }, { role: 'user', content: input }],
      ...(model.startsWith('qwen3') ? { think: false } : {}),
      options: { num_ctx: 16384, num_predict: 8192 },
    }
  }
  const response = await fetcher(url, { method: 'POST', headers, body: JSON.stringify(payload), signal })
  if (!response.ok) {
    if (response.status === 401 || response.status === 403) throw new Error(`${providerNames[provider]} rejected the key or request.`)
    if (response.status === 429) throw new Error(`${providerNames[provider]} rate limit reached. Try again later.`)
    throw new Error(`${providerNames[provider]} could not translate this page (HTTP ${response.status}).`)
  }
  const body = await response.json() as {
    candidates?: { finishReason?: string; content?: { parts?: { text?: string; thought?: boolean }[] } }[]
    choices?: { finish_reason?: string; message?: { content?: string } }[]
    message?: { content?: string }; done_reason?: string
  }
  if (body.candidates?.[0]?.finishReason === 'MAX_TOKENS' || body.choices?.[0]?.finish_reason === 'length' || body.done_reason === 'length') {
    throw new Error('The translation was too long for one response.')
  }
  const text = provider === 'gemini'
    ? body.candidates?.[0]?.content?.parts?.filter(p => !p.thought).map(p => p.text ?? '').join('')
    : provider === 'groq' ? body.choices?.[0]?.message?.content : body.message?.content
  return parseTranslation(text, sentences)
}
