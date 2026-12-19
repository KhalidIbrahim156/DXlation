import 'fake-indexeddb/auto'
import test from 'node:test'
import assert from 'node:assert/strict'
import { addAnnotation, pageAnnotations, listAnnotations, updateAnnotation, deleteAnnotation, marksForSentence } from '../src/annotations.ts'

test('persists, filters, edits and removes highlights with sentence offsets', async () => {
  const entry = await addAnnotation({ bookId: 'book', book: 'Story', page: 2, text: 'light',
    segments: [{ sentence: 1, start: 4, end: 9 }], color: 'yellow', note: '  example  ' })
  assert.equal(entry.note, 'example')
  assert.equal((await pageAnnotations('book', 2)).length, 1)
  assert.deepEqual(await pageAnnotations('book', 3), [])
  assert.deepEqual(marksForSentence([entry], 1), [{ start: 4, end: 9, color: 'yellow' }])
  assert.deepEqual(marksForSentence([entry], 0), [])
  await updateAnnotation(entry.id, 'blue', 'updated')
  assert.equal((await listAnnotations())[0].note, 'updated')
  assert.equal((await listAnnotations())[0].color, 'blue')
  await deleteAnnotation(entry.id)
  assert.deepEqual(await listAnnotations(), [])
  await assert.rejects(addAnnotation({ bookId: '', book: '', page: 0, text: '', segments: [], color: 'yellow', note: '' }))
})
