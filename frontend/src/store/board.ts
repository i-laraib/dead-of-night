import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Pin = { x: number; y: number }
export type StickyNote = { id: string; x: number; y: number; text: string }
type BoardState = {
  gid: string | null
  pos: Record<string, Pin>
  strings: [string, string][]
  notes: StickyNote[]
  ensure: (gid: string) => void
  move: (id: string, p: Pin) => void
  link: (a: string, b: string) => void
  unlink: (i: number) => void
  addNote: (p: Pin) => void
  editNote: (id: string, text: string) => void
  dropNote: (id: string) => void
}

/** Layout of the corkboard, kept per case so it survives reloads. */
export const useBoard = create<BoardState>()(
  persist(
    (set, get) => ({
      gid: null,
      pos: {},
      strings: [],
      notes: [],
      ensure: (gid) => {
        if (get().gid !== gid) set({ gid, pos: {}, strings: [], notes: [] })
      },
      move: (id, p) => set((s) => ({ pos: { ...s.pos, [id]: p }, notes: s.notes.map((n) => (n.id === id ? { ...n, ...p } : n)) })),
      link: (a, b) =>
        set((s) => (a === b || s.strings.some(([x, y]) => (x === a && y === b) || (x === b && y === a)) ? s : { strings: [...s.strings, [a, b]] })),
      unlink: (i) => set((s) => ({ strings: s.strings.filter((_, j) => j !== i) })),
      addNote: (p) => set((s) => ({ notes: [...s.notes, { id: `n${Date.now()}`, ...p, text: '' }] })),
      editNote: (id, text) => set((s) => ({ notes: s.notes.map((n) => (n.id === id ? { ...n, text } : n)) })),
      dropNote: (id) => set((s) => ({ notes: s.notes.filter((n) => n.id !== id), strings: s.strings.filter(([a, b]) => a !== id && b !== id) })),
    }),
    { name: 'dead-of-night-board' },
  ),
)
