import { Capacitor, registerPlugin } from '@capacitor/core'

type OfflineModelPlugin = {
  status(): Promise<{ ready: boolean; downloading: boolean; root: string }>
  download(): Promise<void>
  remove(): Promise<void>
  addListener(event: 'progress', callback: (event: { progress: number }) => void): Promise<{ remove(): Promise<void> }>
}

export const offlineModel = registerPlugin<OfflineModelPlugin>('OfflineModel')
export const offlineAvailable = Capacitor.getPlatform() === 'android'

export async function offlineTranslate(texts: string[], signal?: AbortSignal): Promise<string[]> {
  if (!offlineAvailable) throw new Error('Offline translation is available in the Android app.')
  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError')
  const { ready, root } = await offlineModel.status()
  if (!ready) throw new Error('Download the offline model in Settings first.')
  const { translateLocally } = await import('./offline-runtime')
  return translateLocally(Capacitor.convertFileSrc(root), texts, signal)
}
