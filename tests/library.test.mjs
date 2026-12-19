import 'fake-indexeddb/auto'
import test from 'node:test'
import assert from 'node:assert/strict'
import { bookId, saveBook, savePosition, listBooks, getBook, lastBook, removeBook, saveCover } from '../src/library.ts'

const file = (name, contents) => new File([contents], name, { type: 'application/pdf' })

test('saves books, resumes progress and deduplicates identical PDFs', async () => {
  const original = file('Story.pdf', 'pdf-one')
  const first = await saveBook(original, ['One.', 'Two.', 'Three.'])
  assert.equal(first.id, await bookId(original))
  assert.equal(first.currentPage, 0)
  await Promise.all([savePosition(first.id, 1), savePosition(first.id, 2)])
  const duplicate = await saveBook(file('Renamed.pdf', 'pdf-one'), ['ignored'])
  assert.equal(duplicate.id, first.id)
  assert.equal(duplicate.currentPage, 2)
  assert.deepEqual(duplicate.pages, ['One.', 'Two.', 'Three.'])
  assert.equal((await listBooks()).length, 1)
  assert.equal((await lastBook()).id, first.id)
  assert.equal((await getBook(first.id)).pdf.size, original.size)
  await removeBook(first.id)
  assert.equal(await getBook(first.id), undefined)
  assert.deepEqual(await listBooks(), [])
})

test('clamps positions and lists metadata without PDF content', async () => {
  const book = await saveBook(file('Other.pdf', 'pdf-two'), ['A.', 'B.'])
  await savePosition(book.id, 500)
  const [summary] = await listBooks()
  assert.equal(summary.currentPage, 1)
  assert.equal(summary.pageCount, 2)
  assert.equal('pdf' in summary, false)
  assert.equal('pages' in summary, false)
  await savePosition(book.id, -10)
  assert.equal((await getBook(book.id)).currentPage, 0)
  await removeBook(book.id)
})

test('stores covers and protects custom covers from late PDF renders', async () => {
  const book = await saveBook(file('Cover.pdf', 'pdf-cover'), ['One.', 'Two.'])
  const pdf = new Blob(['pdf image'], { type: 'image/webp' })
  const custom = new Blob(['custom image'], { type: 'image/webp' })
  await savePosition(book.id, 1)
  await saveCover(book.id, pdf, 'pdf')
  await saveCover(book.id, custom, 'custom', true)
  await saveCover(book.id, pdf, 'pdf')
  const [summary] = await listBooks()
  assert.equal(summary.coverSource, 'custom')
  assert.equal(await summary.cover.text(), 'custom image')
  assert.equal(summary.currentPage, 1)
  await saveCover(book.id, pdf, 'pdf', true)
  assert.equal((await getBook(book.id)).coverSource, 'pdf')
  await removeBook(book.id)
  assert.equal(await saveCover(book.id, pdf, 'pdf'), undefined)
})
