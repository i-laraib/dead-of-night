import { create } from 'zustand'
import { persist } from 'zustand/middleware'

/** Across all cases: achievements and best ranks. */
type Profile = {
  achievements: Record<string, number>
  best: Record<string, string>
  solved: Record<string, true>
  unlock: (ids: string[]) => string[]
  record: (loc: string, rank: string, solved: boolean) => void
}
const ORDER = ['F', 'C', 'B', 'A', 'S']

export const useProfile = create<Profile>()(
  persist(
    (set, get) => ({
      achievements: {},
      best: {},
      solved: {},
      unlock: (ids) => {
        const fresh = ids.filter((i) => !get().achievements[i])
        if (fresh.length) set((s) => ({ achievements: { ...s.achievements, ...Object.fromEntries(fresh.map((i) => [i, Date.now()])) } }))
        return fresh
      },
      record: (loc, rank, solved) =>
        set((s) => ({
          best: ORDER.indexOf(rank) > ORDER.indexOf(s.best[loc] ?? 'F') || !s.best[loc] ? { ...s.best, [loc]: rank } : s.best,
          solved: solved ? { ...s.solved, [loc]: true } : s.solved,
        })),
    }),
    { name: 'dead-of-night-profile' },
  ),
)
