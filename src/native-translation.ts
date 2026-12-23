import { registerPlugin } from '@capacitor/core'
import { offlineAvailable } from './offline-model.ts'

export const nativeTranslation = registerPlugin<{
  status(): Promise<{ ready: boolean }>
  download(): Promise<void>
  remove(): Promise<void>
  translate(options: { texts: string[] }): Promise<{ texts: string[] }>
}>('NativeTranslation')

let queue: Promise<unknown> = Promise.resolve()
export function translateNative(texts: string[], signal?: AbortSignal): Promise<string[]> {
  if (!offlineAvailable) return Promise.reject(new Error('Native translation is available in the Android app.'))
  const operation = queue.then(async () => {
    const check = () => { if (signal?.aborted) throw new DOMException('Aborted', 'AbortError') }
    const results: string[] = []
    check()
    const { ready } = await nativeTranslation.status()
    if (!ready) throw new Error('Download the Google translation model in Settings first.')
    for (let offset = 0; offset < texts.length; offset += 8) {
      check()
      const result = await nativeTranslation.translate({ texts: texts.slice(offset, offset + 8) })
      check()
      if (result.texts.length !== Math.min(8, texts.length - offset) || result.texts.some(text => !text.trim())) {
        throw new Error('The native translator returned an incomplete translation.')
      }
      results.push(...result.texts)
    }
    return results
  })
  queue = operation.catch(() => {})
  return operation
}
