import { createWorker } from 'tesseract.js'
import workerUrl from 'tesseract.js/dist/worker.min.js?url'
import coreUrl from 'tesseract.js-core/tesseract-core-lstm.wasm.js?url'
import languageUrl from '@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz?url'

export async function createLocalOcr() {
  return createWorker('eng', 1, {
    workerPath: new URL(workerUrl, location.href).href,
    corePath: new URL(coreUrl, location.href).href,
    langPath: new URL('.', new URL(languageUrl, location.href)).href,
    workerBlobURL: false,
    cacheMethod: 'none',
    errorHandler: () => {},
  })
}
