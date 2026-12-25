import { useEffect, useMemo, useRef, useState } from 'react'
import { splitSentences, type SentencePair } from './sentences'
import { ReaderPlayer, type Playback } from './reader-player'
import { speechAvailable } from './speech'
import { WordText } from './WordText'
import { Icon } from './icons'
import { marksForSentence, type Annotation } from './annotations'
import { loadSpeechPreferences, saveSpeechPreferences } from './speech-settings'
import { findMatches } from './book-search'
import { SpeakingPractice } from './SpeakingPractice'
import { GoogleAttribution } from './GoogleAttribution'

type Props = {
  text: string
  translations?: SentencePair[]
  translationsVisible?: boolean
  annotations: Annotation[]
  search: string
  onWord: (word: string, context: string) => void
  onPractice: (text: string) => void
  googleAttribution?: boolean
  listeningMode: boolean
  onListeningModeChange: (enabled: boolean) => void
}

export function ReaderPassages({ text, translations, translationsVisible = true, annotations, search, onWord, onPractice, googleAttribution, listeningMode, onListeningModeChange }: Props) {
  const sentences = useMemo(() => splitSentences(text), [text])
  const [playback, setPlayback] = useState<Playback>({ status: 'idle', index: null, error: '' })
  const [player] = useState(() => new ReaderPlayer(setPlayback))
  const [rate, setRate] = useState(() => loadSpeechPreferences().rate)
  const [playerMinimized, setPlayerMinimized] = useState(false)
  const [playerLocation, setPlayerLocation] = useState<{ x: number; y: number } | null>(null)
  const [revealed, setRevealed] = useState<number | null>(null)
  const [practiceIndex, setPracticeIndex] = useState<number | null>(null)
  const content = useRef<HTMLDivElement>(null)
  const playerDrag = useRef<{ pointerId: number; startX: number; startY: number; centerX: number; centerY: number; moved: boolean } | null>(null)
  const suppressPlayerClick = useRef(false)
  const texts = useMemo(() => sentences.map(sentence => sentence.en), [sentences])

  useEffect(() => {
    player.stop()
    return () => player.stop()
  }, [player, sentences])
  useEffect(() => {
    if (!listeningMode) { player.stop(); setRevealed(null); setPlayerMinimized(false) }
  }, [listeningMode, player])

  useEffect(() => {
    if (playback.status !== 'playing' || playback.index === null) return
    content.current?.querySelector('[data-speech-index="' + playback.index + '"]')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [playback.index, playback.status])

  const available = speechAvailable()
  const playerPositionStyle = playerLocation ? { left: `${playerLocation.x}px`, top: `${playerLocation.y}px`, transform: 'translate(-50%, -50%)' } : undefined
  function startPlayerDrag(event: React.PointerEvent<HTMLElement>) {
    if ((event.target as HTMLElement).closest('select')) return
    const box = event.currentTarget.getBoundingClientRect()
    playerDrag.current = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY,
      centerX: playerLocation?.x ?? box.left + box.width / 2, centerY: playerLocation?.y ?? box.top + box.height / 2, moved: false }
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  function movePlayerDrag(event: React.PointerEvent<HTMLElement>) {
    const drag = playerDrag.current
    if (!drag || drag.pointerId !== event.pointerId) return
    const dx = event.clientX - drag.startX, dy = event.clientY - drag.startY
    if (!drag.moved && Math.hypot(dx, dy) < 5) return
    drag.moved = true
    setPlayerLocation({ x: Math.max(25, Math.min(window.innerWidth - 25, drag.centerX + dx)),
      y: Math.max(25, Math.min(window.innerHeight - 25, drag.centerY + dy)) })
  }
  function finishPlayerDrag(event: React.PointerEvent<HTMLElement>) {
    const drag = playerDrag.current
    if (drag?.pointerId === event.pointerId) suppressPlayerClick.current = drag.moved
    playerDrag.current = null
  }
  function capturePlayerClick(event: React.MouseEvent<HTMLElement>) {
    if (!suppressPlayerClick.current) return
    event.preventDefault(); event.stopPropagation(); suppressPlayerClick.current = false
  }
  const practicePanel = (index: number) => practiceIndex === index && <SpeakingPractice key={index} initialText={sentences[index].en}
    inline onClose={() => setPracticeIndex(null)} onOpenFull={() => { setPracticeIndex(null); onPractice(sentences[index].en) }}/>
  const playButton = (index: number) => <button type="button" className="sentence-play" data-no-selection
    disabled={!available} onClick={() => player.play(texts, index, true)} aria-label={'Read sentence ' + (index + 1)} title="Read this sentence">
    <Icon name="volume" size={16}/></button>
  const english = (index: number) => <span data-speech-index={index}
    className={playback.index === index ? 'spoken-sentence' : undefined}>
    <WordText text={sentences[index].en} marks={marksForSentence(annotations, index)}
      matches={findMatches(sentences[index].en, search)} onWord={onWord}/>{playButton(index)}
    <button type="button" className="sentence-play" data-no-selection onClick={() => setPracticeIndex(value => value === index ? null : index)}
      aria-expanded={practiceIndex === index} aria-label={'Practice sentence ' + (index + 1)} title="Practice speaking this sentence"><Icon name="mic" size={16}/></button>
  </span>

  return <>
    {listeningMode && !playerMinimized && <div className="audio-controls" data-no-selection style={playerPositionStyle}
      onPointerDown={startPlayerDrag} onPointerMove={movePlayerDrag} onPointerUp={finishPlayerDrag} onPointerCancel={finishPlayerDrag}
      onClickCapture={capturePlayerClick} onClick={event => event.stopPropagation()}>
      <button className="player-icon-button" aria-label="Exit listening mode" title="Exit listening mode" onClick={() => { onListeningModeChange(false); player.stop(); setRevealed(null) }}>×</button>
      <button className="player-icon-button" aria-label="Minimize listening controls" title="Minimize" onClick={() => setPlayerMinimized(true)}><Icon name="chevron" size={17}/></button>
      <button className="player-icon-button" aria-label={playback.status === 'playing' ? 'Pause reading' : 'Continue reading'} title={playback.status === 'playing' ? 'Pause' : 'Continue'} disabled={!available || !texts.length}
        onClick={() => playback.status === 'playing' ? player.pause() : playback.status === 'paused' ? player.resume() : player.play(texts)}>
        <span aria-hidden="true">{playback.status === 'playing' ? 'Ⅱ' : '▶'}</span></button>
      <label><select aria-label="Reading speed" value={rate} onChange={e => {
        const value = Number(e.target.value); setRate(value); player.setRate(value)
        saveSpeechPreferences({ ...loadSpeechPreferences(), rate: value })
      }}>
        {[0.6, 0.75, 0.9, 1, 1.25, 1.5].map(value => <option key={value} value={value}>{value}×</option>)}
      </select></label>
    </div>}
    {listeningMode && playerMinimized && <button className="player-minimized" data-no-selection aria-label="Show listening controls" title="Show listening controls" style={playerPositionStyle}
      onPointerDown={startPlayerDrag} onPointerMove={movePlayerDrag} onPointerUp={finishPlayerDrag} onPointerCancel={finishPlayerDrag}
      onClickCapture={capturePlayerClick} onClick={() => setPlayerMinimized(false)}>
      <span aria-hidden="true">{playback.status === 'playing' ? 'Ⅱ' : '▶'}</span></button>}
    {playback.error && <p className="word-meta" role="alert">{playback.error}</p>}
    <div ref={content}>
      {translations && googleAttribution && <GoogleAttribution/>}
      {translations
        ? <div className="bilingual">{sentences.map((sentence, index) =>
            <div className={'sentence-pair' + (index > 0 && sentences[index - 1].paragraph !== sentence.paragraph ? ' new-paragraph' : '')} key={index}>
              <p className="english-sentence" lang="en" dir="ltr">{listeningMode && revealed !== index ? <button className="translation-button" onClick={() => setRevealed(index)}>Reveal sentence {index + 1}</button> : english(index)}</p>
              {translations[index]?.ar && <p className={'arabic-sentence' + (translationsVisible ? '' : ' translation-hidden')} lang="ar" dir="rtl" aria-hidden={!translationsVisible}>{translations[index].ar}</p>}
              {practicePanel(index)}
            </div>)}</div>
        : <div className="prose">{Array.from(new Set(sentences.map(s => s.paragraph))).map(paragraph =>
            <div key={paragraph}><p lang="en" dir="ltr">{sentences.map((sentence, index) => sentence.paragraph === paragraph
              ? <span key={index}>{index > 0 && sentences[index - 1].paragraph === paragraph ? ' ' : ''}{english(index)}</span> : null)}</p>
              {practiceIndex !== null && sentences[practiceIndex]?.paragraph === paragraph && practicePanel(practiceIndex)}
            </div>)}</div>}
    </div>
    {!sentences.length && <p className="empty">No selectable text on this page.</p>}
  </>
}
