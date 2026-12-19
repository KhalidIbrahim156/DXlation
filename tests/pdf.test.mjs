import test from 'node:test'
import assert from 'node:assert/strict'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { textLines } from '../src/pdf-lines.ts'
import { cleanPages } from '../src/text.ts'
import { makePdf } from './pdf-fixture.mjs'

test('extracts and cleans a real three-page PDF', async () => {
  const task = getDocument({ data: makePdf() })
  try {
    const pdf = await task.promise
    const pages = []
    for (let n = 1; n <= pdf.numPages; n++) {
      const page = await pdf.getPage(n)
      const content = await page.getTextContent()
      pages.push({ lines: textLines(content.items), height: page.getViewport({ scale: 1 }).height })
    }
    assert.deepEqual(cleanPages(pages), [1, 2, 3].map(n => `Page ${n} contains a simple English sentence.`))
  } finally {
    await task.destroy()
  }
})
