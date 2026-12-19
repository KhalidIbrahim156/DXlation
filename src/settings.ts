import { findPalette, type PaletteId } from './palettes.ts'

export type ArabicStyle = 'msa' | 'egyptian'
export type ReaderSettings = { fontSize: number; darkMode: boolean; arabicStyle: ArabicStyle; palette: PaletteId; workspaceGuide: boolean }
export const defaultSettings: ReaderSettings = { fontSize: 18, darkMode: false, arabicStyle: 'msa', palette: 'forest', workspaceGuide: true }
export const SETTINGS_KEY = 'margin-reader-settings'

export function parseSettings(value: unknown): ReaderSettings {
  const data = value && typeof value === 'object' ? value as Partial<ReaderSettings> : {}
  return {
    fontSize: typeof data.fontSize === 'number' && Number.isFinite(data.fontSize)
      ? Math.max(14, Math.min(32, Math.round(data.fontSize))) : defaultSettings.fontSize,
    darkMode: typeof data.darkMode === 'boolean' ? data.darkMode : defaultSettings.darkMode,
    arabicStyle: data.arabicStyle === 'egyptian' ? 'egyptian' : 'msa',
    palette: findPalette(data.palette).id,
    workspaceGuide: typeof data.workspaceGuide === 'boolean' ? data.workspaceGuide : defaultSettings.workspaceGuide,
  }
}

export function loadSettings(): ReaderSettings {
  try { return parseSettings(JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? 'null')) }
  catch { return { ...defaultSettings } }
}

export function saveSettings(settings: ReaderSettings): boolean {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(parseSettings(settings))); return true }
  catch { return false }
}
