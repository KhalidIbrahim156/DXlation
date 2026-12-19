export function speechWords(text: string): string[] {
  return text.toLowerCase().replace(/[’']/g, "'").match(/[a-z]+(?:'[a-z]+)*/g) ?? []
}

export function compareSpeech(target: string, transcript: string) {
  const expected = speechWords(target)
  const heard = speechWords(transcript)
  const matrix = Array.from({ length: expected.length + 1 }, (_, i) =>
    Array.from({ length: heard.length + 1 }, (_, j) => i === 0 ? j : j === 0 ? i : 0))
  for (let i = 1; i <= expected.length; i++) for (let j = 1; j <= heard.length; j++) {
    matrix[i][j] = Math.min(matrix[i - 1][j] + 1, matrix[i][j - 1] + 1,
      matrix[i - 1][j - 1] + (expected[i - 1] === heard[j - 1] ? 0 : 1))
  }
  const matched = Array<boolean>(expected.length).fill(false)
  let i = expected.length, j = heard.length
  while (i || j) {
    if (i && j && matrix[i][j] === matrix[i - 1][j - 1] + (expected[i - 1] === heard[j - 1] ? 0 : 1)) {
      matched[i - 1] = expected[i - 1] === heard[j - 1]; i--; j--
    } else if (i && matrix[i][j] === matrix[i - 1][j] + 1) i--
    else j--
  }
  return { score: expected.length ? Math.max(0, Math.round(100 * (1 - matrix[expected.length][heard.length] / expected.length))) : 0,
    words: expected.map((word, index) => ({ word, matched: matched[index] })) }
}

export type RecognitionResult = { isFinal: boolean; [index: number]: { transcript: string } }
export type Recognition = {
  lang: string; continuous: boolean; interimResults: boolean
  onresult: ((event: { resultIndex: number; results: ArrayLike<RecognitionResult> }) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  start(): void; stop(): void; abort(): void
}
type RecognitionConstructor = new () => Recognition
export function recognitionConstructor(): RecognitionConstructor | undefined {
  if (typeof window === 'undefined') return undefined
  const browser = window as unknown as { SpeechRecognition?: RecognitionConstructor; webkitSpeechRecognition?: RecognitionConstructor }
  return browser.SpeechRecognition ?? browser.webkitSpeechRecognition
}
