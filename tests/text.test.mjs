import test from 'node:test'
import assert from 'node:assert/strict'
import { cleanPages } from '../src/text.ts'

const line = (text, y, size = 10) => ({ text, y, size })
const page = (...lines) => ({ height: 1000, lines })

test('removes repeated running headers and numbered footers', () => {
  const pages = [1, 2, 3].map(n => page(
    line('A Book', 970), line('Body text ' + n, 700), line(String(n), 25)
  ))
  assert.deepEqual(cleanPages(pages), ['Body text 1', 'Body text 2', 'Body text 3'])
})

test('joins wrapped words and preserves paragraph gaps', () => {
  assert.deepEqual(cleanPages([page(
    line('An inter-', 800), line('esting story.', 788), line('Another paragraph.', 750)
  )]), ['An interesting story.\n\nAnother paragraph.'])
})

test('keeps unique headings and non-edge repeated text', () => {
  const pages = [1, 2, 3].map(() => page(line('Chapter One', 960), line('Repeated phrase', 500)))
  assert.equal(cleanPages(pages)[0], 'Repeated phrase')
  assert.equal(cleanPages([page(line('Unique heading', 960), line('Body', 800))])[0], 'Unique heading\n\nBody')
})
