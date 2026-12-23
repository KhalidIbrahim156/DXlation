import { Capacitor, registerPlugin } from '@capacitor/core'

type OfflineModelPlugin = {
  status(): Promise<{ ready: boolean; downloading: boolean; root: string }>
  download(): Promise<void>
  remove(): Promise<void>
  addListener(event: 'progress', callback: (event: { progress: number }) => void): Promise<{ remove(): Promise<void> }>
}

export const offlineModel = registerPlugin<OfflineModelPlugin>('OfflineModel')
export const offlineAvailable = Capacitor.getPlatform() === 'android'

type Pending = { resolve: (texts: string[]) => void; reject: (error: Error) => void }
let worker: Worker | undefined
let nextId = 0
const pending = new Map<number, Pending>()

function translationWorker(): Worker {
  if (worker) return worker
  const current = new Worker(new URL('./offline-worker.ts', import.meta.url), { type: 'module' })
  current.onmessage = ({ data }: MessageEvent<{ id: number; texts?: string[]; error?: string }>) => {
    const request = pending.get(data.id)
    if (!request) return
    pending.delete(data.id)
    if (data.error || !data.texts) request.reject(new Error(data.error || 'Invalid offline translation.'))
    else request.resolve(data.texts)
  }
  const failed = () => {
    current.terminate()
    if (worker !== current) return
    worker = undefined
    for (const request of pending.values()) request.reject(new Error('Offline translation stopped. Try again.'))
    pending.clear()
  }
  current.onerror = failed
  current.onmessageerror = failed
  worker = current
  return current
}

export async function offlineTranslate(texts: string[], signal?: AbortSignal): Promise<string[]> {
  if (!offlineAvailable) throw new Error('Offline translation is available in the Android app.')
  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError')
  const { ready, root } = await offlineModel.status()
  if (!ready) throw new Error('Download the offline model in Settings first.')
  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError')
  const current = translationWorker()
  const id = ++nextId
  return new Promise<string[]>((resolve, reject) => {
    const cleanup = () => signal?.removeEventListener('abort', abort)
    const abort = () => {
      pending.delete(id); cleanup()
      current.postMessage({ cancel: id })
      reject(new DOMException('Aborted', 'AbortError'))
    }
    pending.set(id, { resolve: value => { cleanup(); resolve(value) }, reject: error => { cleanup(); reject(error) } })
    signal?.addEventListener('abort', abort, { once: true })
    try { current.postMessage({ id, root: Capacitor.convertFileSrc(root), texts }) }
    catch (error) {
      pending.delete(id); cleanup()
      reject(error instanceof Error ? error : new Error('Could not start offline translation.'))
    }
  })
}
