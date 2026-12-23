import { translateLocally } from './offline-runtime'

type Request = { id: number; root: string; texts: string[] } | { cancel: number }
const controllers = new Map<number, AbortController>()
const scope = self as unknown as { onmessage: (event: MessageEvent<Request>) => void; postMessage: (message: unknown) => void }

scope.onmessage = ({ data }) => {
  if ('cancel' in data) { controllers.get(data.cancel)?.abort(); return }
  const controller = new AbortController()
  controllers.set(data.id, controller)
  void translateLocally(data.root, data.texts, controller.signal)
    .then(texts => scope.postMessage({ id: data.id, texts }))
    .catch(error => scope.postMessage({ id: data.id, error: error instanceof Error ? error.message : 'Offline translation failed.' }))
    .finally(() => controllers.delete(data.id))
}
