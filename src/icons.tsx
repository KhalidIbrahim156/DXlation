import type { CSSProperties } from 'react'

export type IconName = 'book' | 'reader' | 'library' | 'vocabulary' | 'settings' | 'upload' | 'file' | 'left' | 'right' | 'shield' | 'layers' | 'check' | 'chevron' | 'volume' | 'headphones' | 'cards' | 'quiz' | 'chart' | 'mic' | 'history' | 'spark' | 'search' | 'home' | 'sort' | 'trash' | 'sun' | 'moon' | 'edit' | 'eye' | 'eye-off' | 'more' | 'plus'
const paths: Record<IconName, React.ReactNode> = {
  eye: <><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></>,
  'eye-off': <><path d="m3 3 18 18M10.6 6.2A10.9 10.9 0 0 1 12 6c6.5 0 10 6 10 6a16 16 0 0 1-3 3.5M6.2 6.2C3.5 8 2 12 2 12s3.5 6 10 6c1.4 0 2.7-.3 3.8-.8"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></>,
  more: <><circle cx="5" cy="12" r="1.25"/><circle cx="12" cy="12" r="1.25"/><circle cx="19" cy="12" r="1.25"/></>,
  plus: <path d="M12 5v14M5 12h14"/>,
  edit: <><path d="m4 16 11-11 4 4L8 20H4zM13 7l4 4M4 20h16"/></>,
  sun: <><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2"/></>,
  moon: <path d="M20 15.5A9 9 0 0 1 8.5 4a9 9 0 1 0 11.5 11.5Z"/>,
  history: <><path d="M3 12a9 9 0 1 0 3-6.7L3 8m0-5v5h5"/><path d="M12 7v5l3.5 2"/></>,
  spark: <><path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z"/></>,
  search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></>,
  sort: <><path d="M4 6h16M7 12h10m-7 6h4"/></>,
  trash: <><path d="M4 7h16M10 11v7m4-7v7M6 7l1 14h10l1-14M9 7V4h6v3"/></>,
  home: <><path d="m3 11 9-8 9 8M5 10v10h14V10M9 20v-7h6v7"/></>,
  book: <><path d="M12 6.5C9 4.4 5.7 4.1 3 5.2v13c3.1-1.1 6.3-.7 9 1.3 2.7-2 5.9-2.4 9-1.3v-13c-2.7-1.1-6-.8-9 1.3Z"/><path d="M12 6.5v13"/></>,
  reader: <><rect x="4" y="3.5" width="16" height="17" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></>,
  library: <><path d="M3 5h4v15H3zM9 5h4v15H9zM15 6l4-1 3 14-4 1z"/></>,
  vocabulary: <><rect x="4" y="3" width="16" height="18" rx="2"/><path d="m8 15 3-8 3 8m-5-3h4m3 4h2"/></>,
  settings: <><path d="m9.5 3-.6 2.3-2 .9-2-1.2-2.4 4.1 1.8 1.6v2.6l-1.8 1.6 2.4 4.1 2-1.2 2 .9.6 2.3h5l.6-2.3 2-.9 2 1.2 2.4-4.1-1.8-1.6v-2.6l1.8-1.6-2.4-4.1-2 1.2-2-.9L14.5 3z"/><circle cx="12" cy="12" r="3"/></>,
  upload: <><path d="M12 16V4m-4 4 4-4 4 4"/><path d="M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/></>,
  file: <><path d="M6 3h8l5 5v13H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/><path d="M14 3v6h5M8 13h7M8 17h7"/></>,
  left: <path d="m14 6-6 6 6 6"/>,
  right: <path d="m10 6 6 6-6 6"/>,
  shield: <><path d="M12 2.8 20 6v5.5c0 4.6-3.2 7.7-8 9.7-4.8-2-8-5.1-8-9.7V6l8-3.2Z"/><path d="m8.5 12 2.4 2.4 4.8-5"/></>,
  layers: <><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5M3 16l9 5 9-5"/></>,
  check: <path d="m5 12 4 4L19 6"/>,
  chevron: <path d="m9 6 6 6-6 6"/>,
  volume: <><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9a4 4 0 0 1 0 6m2-9a8 8 0 0 1 0 12"/></>,
  headphones: <><path d="M3 13v-2a9 9 0 0 1 18 0v2"/><rect x="3" y="12" width="4" height="8" rx="1.5"/><rect x="17" y="12" width="4" height="8" rx="1.5"/></>,
  cards: <><rect x="7" y="5" width="14" height="15" rx="2"/><path d="M4 16V5a2 2 0 0 1 2-2h11M11 10h6m-6 4h4"/></>,
  quiz: <><circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 4 2c-1 .7-1.5 1.2-1.5 2.5M12 17h.01"/></>,
  chart: <><path d="M4 20h16M7 17v-5m5 5V5m5 12V9"/></>,
  mic: <><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4m-4 0h8"/></>,
}
export function Icon({ name, size = 20, style }: { name: IconName; size?: number; style?: CSSProperties }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" style={style}>{paths[name]}</svg>
}
