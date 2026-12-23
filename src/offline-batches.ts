export type BatchTranslator = (texts: string[]) => Promise<{ translation_text: string }[]>

// Similar lengths reduce padding. Restore the original sentence order afterward.
export async function translateBatches(texts: string[], translate: BatchTranslator, signal?: AbortSignal): Promise<string[]> {
  const check = () => { if (signal?.aborted) throw new DOMException('Aborted', 'AbortError') }
  const sorted = texts.map((text, index) => ({ text, index })).sort((a, b) => a.text.length - b.text.length)
  const results = new Array<string>(texts.length)
  for (let offset = 0; offset < sorted.length;) {
    check()
    const batch = [sorted[offset++]]
    while (offset < sorted.length && batch.length < 3 && (batch.length + 1) * sorted[offset].text.length <= 600) {
      batch.push(sorted[offset++])
    }
    const run = async (items: typeof batch) => {
      check()
      const output = await translate(items.map(item => '>>ara<< ' + item.text))
      check()
      if (output.length !== items.length || output.some(item => !item.translation_text?.trim())) {
        throw new Error('The offline model returned an incomplete translation.')
      }
      items.forEach((item, i) => { results[item.index] = output[i].translation_text.trim() })
    }
    try { await run(batch) }
    catch (error) {
      check()
      if (batch.length === 1) throw error
      // Some phones cannot allocate a batch. Retry one sentence at a time.
      for (const item of batch) await run([item])
    }
  }
  return results
}
