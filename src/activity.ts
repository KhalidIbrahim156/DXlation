import Dexie, { type Table } from 'dexie'

export type Activity = { id?: number; at: number; kind: 'reading' | 'quiz'; bookId?: string; page?: number; seconds?: number; correct?: number; total?: number }
class ActivityDatabase extends Dexie {
  events!: Table<Activity, number>
  constructor() { super('margin-activity'); this.version(1).stores({ events: '++id, at, kind' }) }
}
let database: ActivityDatabase | undefined
function events() { database ??= new ActivityDatabase(); return database.events }
export function logActivity(activity: Activity) { return events().add(activity) }
export function listActivity() { return events().orderBy('at').toArray() }
export async function importActivity(items: Activity[]) {
  const table = events()
  await database!.transaction('rw', table, async () => {
    const key = (e: Activity) => JSON.stringify([e.at, e.kind, e.bookId, e.page, e.seconds, e.correct, e.total])
    const existing = new Set((await table.toArray()).map(key))
    for (const item of items) {
      if (existing.has(key(item))) continue
      const { id: _id, ...value } = item
      await table.add(value); existing.add(key(item))
    }
  })
}

export function activityDay(at: number) {
  const date = new Date(at)
  return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0')
}
export function dailyActivity(items: Activity[], wordDates: number[] = []) {
  const days = new Map<string, { day: string; seconds: number; pages: number; quizzes: number; correct: number; total: number; words: number }>()
  const rowFor = (at: number) => {
    const day = activityDay(at)
    const row = days.get(day) ?? { day, seconds: 0, pages: 0, quizzes: 0, correct: 0, total: 0, words: 0 }
    days.set(day, row)
    return row
  }
  for (const item of items) {
    const row = rowFor(item.at)
    if (item.kind === 'reading') { row.seconds += item.seconds ?? 0; if (item.page !== undefined) row.pages++ }
    else { row.quizzes++; row.correct += item.correct ?? 0; row.total += item.total ?? 0 }
  }
  for (const at of wordDates) rowFor(at).words++
  return [...days.values()].sort((a, b) => b.day.localeCompare(a.day))
}
