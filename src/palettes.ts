export const palettes = [
  { id: 'forest', name: 'Forest', accent: '#527457', deep: '#203c31', ink: '#36583e', bright: '#a9c59e' },
  { id: 'ocean', name: 'Ocean', accent: '#347ba0', deep: '#193949', ink: '#245a78', bright: '#91c7e3' },
  { id: 'lavender', name: 'Lavender', accent: '#8063ad', deep: '#382c50', ink: '#604586', bright: '#c5adeb' },
  { id: 'amber', name: 'Amber', accent: '#a26b28', deep: '#49351e', ink: '#77501f', bright: '#e8bc78' },
  { id: 'crimson', name: 'Crimson', accent: '#ad4954', deep: '#48252d', ink: '#85333f', bright: '#e9a1aa' },
] as const

export type PaletteId = typeof palettes[number]['id']
export function findPalette(id: unknown) {
  return palettes.find(palette => palette.id === id) ?? palettes[0]
}
