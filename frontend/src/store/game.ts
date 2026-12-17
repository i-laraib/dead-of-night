import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Clue, GameInfo, Interrogation, RoomId, TimelineCheck, TraitCat, Verdict } from '../lib/api'

export const START_MIN = 3 * 60      // the investigation starts at 03:00
export const DAWN_MIN = 7 * 60       // dawn at 07:00: the case goes cold (four hours from 03:00)
export const POWER_FAIL_MIN = 4 * 60  // 04:00: the manor's generator gives out
export const PATIENCE = 8

export const COST = { search: 2, walk: 1, question: 3, observe: 2, inspect: 2, deduce: 5, safe: 0, timeline: 4, footage: 1, theory: 4 }

export type JournalEntry = { m: number; text: string; kind: 'auto' | 'note' }

type GameState = {
  game: GameInfo | null
  clues: Record<string, Clue>          // every clue the player has FOUND, by id
  roomClues: Partial<Record<RoomId, Clue[]>>
  interviews: Record<string, Interrogation>
  asked: Record<string, number[]>
  confronted: Record<string, number[]>
  observed: Record<string, Partial<Record<TraitCat, string>>>
  patience: Record<string, number>
  inspected: Record<string, true>
  searched: Record<string, true>
  opened: Record<string, true>          // safes opened, by `${room}:${spot}`
  codes: Record<string, string>         // safe codes the player has found, by the safe's room
  minutes: number                       // game clock, minutes after midnight
  journal: JournalEntry[]
  timeline: Record<string, string>      // the player's reconstruction, "Name@slot" -> room
  timelineScore: TimelineCheck | null
  footage: Record<string, true>         // CCTV clips watched, by `${room}@${slot}`
  phoneSeen: boolean
  visited: Record<string, true>
  coldCase: boolean
  visit: (room: string) => void
  closeCold: () => void
  place: (key: string, room: string | null) => void
  setTimelineScore: (t: TimelineCheck) => void
  watch: (key: string) => void
  seePhone: () => void
  writeNote: (text: string) => void
  log: (text: string) => void
  verdict: Verdict | null
  startGame: (g: GameInfo) => void
  cacheRoom: (room: RoomId, clues: Clue[]) => void
  find: (c: Clue) => void
  saveInterview: (i: Interrogation) => void
  ask: (name: string, slot: number) => void
  confront: (name: string, slot: number) => void
  observe: (name: string, cat: TraitCat, value: string) => void
  drainPatience: (name: string) => void
  inspect: (id: string) => void
  search: (key: string) => void
  open: (key: string) => void
  learnCode: (room: string, code: string) => void
  spend: (min: number) => void
  setVerdict: (v: Verdict) => void
  reset: () => void
}

const blank = {
  game: null, clues: {}, roomClues: {}, interviews: {}, asked: {}, confronted: {}, observed: {}, patience: {},
  inspected: {}, searched: {}, opened: {}, codes: {}, minutes: START_MIN, verdict: null, journal: [] as JournalEntry[], timeline: {} as Record<string, string>, timelineScore: null as TimelineCheck | null, footage: {} as Record<string, true>, phoneSeen: false, visited: {} as Record<string, true>, coldCase: false,
}

export const useGame = create<GameState>()(
  persist(
    (set, get) => ({
      ...blank,
      startGame: (game) => set({ ...blank, game }),
      cacheRoom: (room, list) => set((s) => ({ roomClues: { ...s.roomClues, [room]: list } })),
      find: (c) => {
        if (!get().clues[c.id]) get().log(`Found "${c.title}" in the ${roomLabel(get().game, c.room)}.`)
        set((s) => ({ clues: { ...s.clues, [c.id]: c } }))
      },
      log: (text) => set((s) => ({ journal: [...s.journal, { m: s.minutes, text, kind: 'auto' as const }].slice(-300) })),
      writeNote: (text) => set((s) => ({ journal: [...s.journal, { m: s.minutes, text, kind: 'note' as const }] })),
      saveInterview: (i) => set((s) => ({ interviews: { ...s.interviews, [i.name]: i } })),
      ask: (name, slot) => set((s) => ({ journal: [...s.journal, { m: s.minutes, text: `Asked ${name} where they were at ${s.game?.times[slot]}.`, kind: 'auto' as const }], asked: { ...s.asked, [name]: [...new Set([...(s.asked[name] ?? []), slot])] } })),
      confront: (name, slot) => set((s) => ({ journal: [...s.journal, { m: s.minutes, text: `Caught ${name} lying about ${s.game?.times[slot]}. Their story changed.`, kind: 'auto' as const }], confronted: { ...s.confronted, [name]: [...new Set([...(s.confronted[name] ?? []), slot])] } })),
      observe: (name, cat, value) => set((s) => ({ journal: [...s.journal, { m: s.minutes, text: `Noted ${name}'s ${cat === 'fabric' ? 'coat' : cat === 'hand' ? 'handwriting' : cat === 'shoe' ? 'shoe size' : cat}: ${value}.`, kind: 'auto' as const }], observed: { ...s.observed, [name]: { ...(s.observed[name] ?? {}), [cat]: value } } })),
      drainPatience: (name) => set((s) => ({ patience: { ...s.patience, [name]: Math.max(0, (s.patience[name] ?? PATIENCE) - 1) } })),
      inspect: (id) => set((s) => ({ journal: [...s.journal, { m: s.minutes, text: `Examined exhibit ${id.replace('c', '#')} under UV.`, kind: 'auto' as const }], inspected: { ...s.inspected, [id]: true } })),
      search: (key) => set((s) => ({ searched: { ...s.searched, [key]: true } })),
      open: (key) => set((s) => ({ journal: [...s.journal, { m: s.minutes, text: `Opened the safe in the ${roomLabel(s.game, key.split(':')[0])}.`, kind: 'auto' as const }], opened: { ...s.opened, [key]: true } })),
      learnCode: (room, code) => set((s) => s.codes[room] ? s : ({ journal: [...s.journal, { m: s.minutes, text: `Found a code, ${code}, for the safe in the ${roomLabel(s.game, room)}.`, kind: 'auto' as const }], codes: { ...s.codes, [room]: code } })),
      spend: (min) => set((s) => ({ minutes: Math.min(DAWN_MIN, s.minutes + min) })),
      place: (key, room) =>
        set((s) => {
          const t = { ...s.timeline }
          if (room) t[key] = room
          else delete t[key]
          return { timeline: t }
        }),
      setTimelineScore: (timelineScore) => set({ timelineScore }),
      watch: (key) => set((s) => ({ footage: { ...s.footage, [key]: true } })),
      seePhone: () => set((s) => (s.phoneSeen ? s : { phoneSeen: true, journal: [...s.journal, { m: s.minutes, text: "Went through the victim's phone.", kind: 'auto' as const }] })),
      visit: (room) => set((s) => (s.visited[room] ? s : { visited: { ...s.visited, [room]: true } })),
      closeCold: () => set((s) => ({ coldCase: true, journal: [...s.journal, { m: s.minutes, text: 'Closed the file without an arrest.', kind: 'auto' as const }] })),
      setVerdict: (verdict) => set({ verdict }),
      reset: () => set(blank),
    }),
    { name: 'blackout-case-v3', merge: (persisted, current) => ({ ...current, ...(persisted as object), codes: (persisted as { codes?: Record<string, string> })?.codes ?? {}, journal: (persisted as { journal?: JournalEntry[] })?.journal ?? [], timeline: (persisted as { timeline?: Record<string, string> })?.timeline ?? {}, footage: (persisted as { footage?: Record<string, true> })?.footage ?? {}, visited: (persisted as { visited?: Record<string, true> })?.visited ?? {} }) },
  ),
)

function roomLabel(g: GameInfo | null, id: string) {
  return g?.rooms.find((r) => r.id === id)?.name ?? id
}

export function clockText(min: number) {
  return `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`
}

export function initialsOf(full: string) {
  return full.replace('Dr. ', '').split(' ').filter((w) => /[A-Za-z]/.test(w[0])).map((w) => w[0]).join('.') + '.'
}

/** Can the player read this clue's trait yet? Physical traces need inspecting first. */
export function traitReadable(c: Clue, inspected: Record<string, true>) {
  return !!c.trait && (c.trait.kind === 'witness' || c.trait.category === 'initials' || !!inspected[c.id])
}

/** Who (as far as the player knows) does this trait clue point to? */
export function ownerOf(c: Clue, g: GameInfo, observed: GameState['observed'], inspected: Record<string, true>): string | null {
  if (!c.trait || !traitReadable(c, inspected)) return null
  const t = c.trait
  for (const s of g.suspects) {
    if (t.category === 'initials' ? initialsOf(s.full) === t.value : observed[s.name]?.[t.category] === t.value) return s.name
  }
  return null
}

/** Evidence the player can tie to `name` that places them somewhere at `slot`. */
export function sightings(st: Pick<GameState, 'clues' | 'observed' | 'inspected' | 'game'>, name: string, slot: number) {
  const out: { clue: Clue; room: RoomId }[] = []
  if (!st.game) return out
  for (const c of Object.values(st.clues)) {
    if (c.trait && c.trait.slot === slot && ownerOf(c, st.game, st.observed, st.inspected) === name) out.push({ clue: c, room: c.trait.room })
  }
  return out
}

export function hasFact(clues: Record<string, Clue>, pred: (f: (string | number)[]) => boolean) {
  return Object.values(clues).some((c) => c.facts.some(pred))
}
