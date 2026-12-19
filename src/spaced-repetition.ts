export const DAY = 86_400_000
export const ratings = ['again', 'hard', 'good', 'easy'] as const
export type Rating = typeof ratings[number]
export type ReviewState = {
  wordId: string
  dueAt: number
  intervalDays: number
  ease: number
  streak: number
  lapses: number
  reviews: number
  lastReviewedAt: number
}
export type ReviewEvent = { id?: number; wordId: string; rating: Rating; reviewedAt: number }

export function scheduleReview(wordId: string, previous: ReviewState | undefined, rating: Rating, now: number): ReviewState {
  const ease = Math.max(1.3, Math.min(3, (previous?.ease ?? 2.5) +
    (rating === 'again' ? -0.2 : rating === 'hard' ? -0.15 : rating === 'easy' ? 0.15 : 0)))
  const oldInterval = previous?.intervalDays ?? 0
  const oldStreak = previous?.streak ?? 0
  const intervalDays = rating === 'again' ? 0 : Math.min(3650, rating === 'hard'
    ? Math.max(1, Math.round(oldInterval * 1.2))
    : rating === 'easy' ? Math.max(4, Math.round(oldInterval * ease * 1.3))
    : oldStreak === 0 ? 1 : oldStreak === 1 ? 3 : Math.max(1, Math.round(oldInterval * ease)))
  return {
    wordId, ease, intervalDays,
    dueAt: now + (rating === 'again' ? 10 * 60_000 : intervalDays * DAY),
    streak: rating === 'again' ? 0 : oldStreak + 1,
    lapses: (previous?.lapses ?? 0) + (rating === 'again' ? 1 : 0),
    reviews: (previous?.reviews ?? 0) + 1, lastReviewedAt: now,
  }
}

export function reviewQueue<T extends { id: string }>(words: T[], states: ReviewState[], now: number): T[] {
  const byId = new Map(states.map(state => [state.wordId, state]))
  const due = words.filter(word => (byId.get(word.id)?.dueAt ?? Infinity) <= now)
    .sort((a, b) => byId.get(a.id)!.dueAt - byId.get(b.id)!.dueAt)
  const fresh = words.filter(word => !byId.has(word.id))
  return [...due, ...fresh]
}
