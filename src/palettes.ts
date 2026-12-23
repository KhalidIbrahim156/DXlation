export const palettes = [
  { id: 'forest', name: 'Forest', accent: '#527457', deep: '#203c31', ink: '#36583e', bright: '#a9c59e' },
  { id: 'ocean', name: 'Ocean', accent: '#347ba0', deep: '#193949', ink: '#245a78', bright: '#91c7e3' },
  { id: 'lavender', name: 'Lavender', accent: '#8063ad', deep: '#382c50', ink: '#604586', bright: '#c5adeb' },
  { id: 'amber', name: 'Amber', accent: '#a26b28', deep: '#49351e', ink: '#77501f', bright: '#e8bc78' },
  { id: 'crimson', name: 'Crimson', accent: '#ad4954', deep: '#48252d', ink: '#85333f', bright: '#e9a1aa' },
  { id: 'sakura', name: 'Sakura', accent: '#bd5c83', deep: '#482638', ink: '#914160', bright: '#edabc2' },
  { id: 'mint', name: 'Mint', accent: '#368675', deep: '#193c37', ink: '#24695c', bright: '#91d7c1' },
  { id: 'slate', name: 'Slate', accent: '#63758e', deep: '#293442', ink: '#495c75', bright: '#b2c2d8' },
  { id: 'gray', name: 'Gray', accent: '#77808c', deep: '#30343a', ink: '#515a66', bright: '#c3c9d1' },
  { id: 'cocoa', name: 'Cocoa', accent: '#9b6d52', deep: '#443329', ink: '#775039', bright: '#ddb394' },
  { id: 'sky', name: 'Sky', accent: '#477fc1', deep: '#1e3655', ink: '#315e91', bright: '#9ec5f2' },
  { id: 'grape', name: 'Grape', accent: '#7953ac', deep: '#302343', ink: '#593a88', bright: '#c3a5e9' },
] as const

export type PaletteId = typeof palettes[number]['id']
export function findPalette(id: unknown) {
  return palettes.find(palette => palette.id === id) ?? palettes[0]
}
