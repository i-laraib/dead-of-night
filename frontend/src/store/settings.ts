import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Quality = 'low' | 'medium' | 'high'

type Settings = {
  quality: Quality
  master: number
  music: number
  ambience: number
  sfx: number
  muted: boolean
  hud: boolean
  tutorialSeen: boolean
  introSeen: Record<string, true>
  set: (p: Partial<Omit<Settings, 'set'>>) => void
}

export const useSettings = create<Settings>()(
  persist(
    (set) => ({
      quality: 'medium',
      master: 0.9,
      music: 0.7,
      ambience: 0.7,
      sfx: 0.8,
      muted: false,
      hud: true,
      tutorialSeen: false,
      introSeen: {},
      set: (p) => set(p),
    }),
    {
      name: 'dead-of-night-settings',
      version: 2,
      // v2 added background music: bring old saved volumes up to the new defaults
      migrate: (old) => ({ ...(old as object), master: 0.9, music: 0.7, muted: false }) as Settings,
    },
  ),
)

/** Render settings for each quality preset. */
export const QUALITY = {
  low: { dpr: 1, shadows: false, ao: false, bloom: true, msaa: 0, dof: false },
  medium: { dpr: 1.25, shadows: true, ao: false, bloom: true, msaa: 2, dof: true },
  high: { dpr: 1.75, shadows: true, ao: true, bloom: true, msaa: 4, dof: true },
} as const
