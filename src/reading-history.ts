const KEY = 'dxlation-hidden-history'
function hidden(): Set<string> {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return new Set(Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : [])
  } catch { return new Set() }
}
function save(ids: Set<string>) { localStorage.setItem(KEY, JSON.stringify([...ids])) }
export function historyVisible(id: string) { return !hidden().has(id) }
export function hideHistory(ids: string[]) { const set = hidden(); ids.forEach(id => set.add(id)); save(set) }
export function markHistoryOpened(id: string) { try { const set = hidden(); if (set.delete(id)) save(set) } catch { /* Storage may be unavailable. */ } }

export function historyDay(timestamp: number, now = new Date()): string {
  const date = new Date(timestamp)
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const yesterday = new Date(today); yesterday.setDate(today.getDate() - 1)
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const daysAgo = Math.round((+today - +day) / 86_400_000)
  return daysAgo === 0 ? 'Today' : daysAgo === 1 ? 'Yesterday' : daysAgo < 7 ? `${daysAgo} days ago` : day.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })
}
