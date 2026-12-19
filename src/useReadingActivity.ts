import { useEffect } from 'react'
import { logActivity } from './activity'

export function useReadingActivity(active: boolean, bookId: string | undefined, page: number) {
  useEffect(() => {
    if (!active || !bookId) return
    let started = document.visibilityState === 'visible' ? Date.now() : 0
    const write = (seconds?: number, visit = false) => {
      void logActivity({ kind: 'reading', at: Date.now(), bookId, ...(visit ? { page } : {}), seconds })
        .catch(() => {})
    }
    const flush = () => {
      if (!started) return
      const seconds = Math.min(60, Math.max(0, (Date.now() - started) / 1000))
      if (seconds >= 1) write(seconds)
      started = Date.now()
    }
    const visibility = () => {
      flush()
      started = document.visibilityState === 'visible' ? Date.now() : 0
    }
    write(undefined, true)
    const timer = window.setInterval(flush, 30_000)
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('pagehide', flush)
    return () => {
      window.clearInterval(timer); flush()
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('pagehide', flush)
    }
  }, [active, bookId, page])
}
