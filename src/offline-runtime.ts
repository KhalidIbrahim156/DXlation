import { env, pipeline } from '@huggingface/transformers'
import wasmUrl from '../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm?url'
import moduleUrl from '../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.mjs?url'
import { translateBatches } from './offline-batches'

type Translator = (texts: string[], options: { max_new_tokens: number; num_beams: number; do_sample: boolean }) => Promise<{ translation_text: string }[]>
let loaded: Promise<Translator> | undefined
let loadedRoot = ''
let queue: Promise<unknown> = Promise.resolve()

function getTranslator(root: string): Promise<Translator> {
  if (!loaded || loadedRoot !== root) {
    loadedRoot = root
    env.allowLocalModels = true
    env.allowRemoteModels = false
    env.useBrowserCache = false
    env.useFSCache = false
    env.localModelPath = root.endsWith('/') ? root : root + '/'
    const wasm = env.backends.onnx.wasm
    if (wasm) {
      wasm.numThreads = 1
      wasm.wasmPaths = { wasm: wasmUrl, mjs: moduleUrl }
    }
    loaded = pipeline('translation', 'opus-en-ar', { dtype: 'q8', device: 'wasm', local_files_only: true })
      .then(value => value as unknown as Translator)
      .catch(error => { loaded = undefined; throw error })
  }
  return loaded
}

// Serialize inference so page prefetch and word lookup cannot compete for memory.
export function translateLocally(root: string, texts: string[], signal?: AbortSignal): Promise<string[]> {
  const operation = queue.then(async () => {
    const check = () => { if (signal?.aborted) throw new DOMException('Aborted', 'AbortError') }
    check()
    const translator = await getTranslator(root)
    return translateBatches(texts, batch => translator(batch, { max_new_tokens: 512, num_beams: 1, do_sample: false }), signal)
  })
  queue = operation.catch(() => {})
  return operation
}
