import type { CloudProvider } from './providers'

const STORAGE_KEY = 'dxlation-api-keys'
const providers: CloudProvider[] = ['gemini', 'claude', 'groq']

export function loadApiKeys(): Partial<Record<CloudProvider, string>> {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
    const stored = value as Record<string, unknown>
    return Object.fromEntries(providers.flatMap(provider =>
      typeof stored[provider] === 'string' && stored[provider] ? [[provider, stored[provider]]] : [],
    )) as Partial<Record<CloudProvider, string>>
  } catch { return {} }
}

export function saveApiKey(provider: CloudProvider, key: string): boolean {
  try {
    const keys = loadApiKeys()
    if (key) keys[provider] = key
    else delete keys[provider]
    localStorage.setItem(STORAGE_KEY, JSON.stringify(keys))
    return true
  } catch { return false }
}
