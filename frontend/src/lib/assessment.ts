/* Phase 9: endings, ranks and achievements, all worked out from the verdict and the case state. */
import type { GameInfo, Verdict } from './api'

export type Rank = 'S' | 'A' | 'B' | 'C' | 'F'
export type EndingId = 'airtight' | 'arrest' | 'released' | 'innocent' | 'cold'

export function rankOf(v: Verdict | null, cold: boolean): Rank {
  if (cold || !v || !v.correct) return 'F'
  const s = v.assessment?.score ?? 40
  return s >= 90 ? 'S' : s >= 75 ? 'A' : s >= 60 ? 'B' : 'C'
}

export function endingOf(v: Verdict | null, cold: boolean): EndingId {
  if (cold || !v) return 'cold'
  if (!v.correct) return 'innocent'
  const s = v.assessment?.score ?? 40
  return s >= 85 ? 'airtight' : s >= 60 ? 'arrest' : 'released'
}

export const ENDINGS: Record<EndingId, { eyebrow: string; title: string; text: (killer: string, accused: string, g: GameInfo) => string; tone: 'win' | 'mixed' | 'lose' }> = {
  airtight: {
    eyebrow: 'Ending 1 of 5 · Airtight',
    title: 'The case holds.',
    text: (k) => `You laid it out piece by piece: the motive, the way in, the evidence, every movement of the night. ${k} stops arguing halfway through. There will be no clever lawyer for this one.`,
    tone: 'win',
  },
  arrest: {
    eyebrow: 'Ending 2 of 5 · Arrest made',
    title: 'You got them.',
    text: (k) => `${k} is in handcuffs, and the right person is going to trial. There are holes in the file, though, and a good barrister will find every one.`,
    tone: 'win',
  },
  released: {
    eyebrow: 'Ending 3 of 5 · Released',
    title: 'Right name, no case.',
    text: (k) => `You named the killer. But when the inspector reads your file at dawn there is too little in it. ${k} is released without charge and walks out into the morning, smiling.`,
    tone: 'mixed',
  },
  innocent: {
    eyebrow: 'Ending 4 of 5 · An innocent in the cells',
    title: 'The wrong person.',
    text: (k, a) => `${a} spends the morning in a cell for something they did not do. Somewhere in the house, ${k} pours a cup of tea and lets you believe you have won.`,
    tone: 'lose',
  },
  cold: {
    eyebrow: 'Ending 5 of 5 · Cold case',
    title: 'The file stays open.',
    text: (_k, _a, g) => `Dawn comes up over ${g.location.name} and nobody is charged. The guests go home. One of them is a murderer, and now they know you could not prove it.`,
    tone: 'lose',
  },
}

export type CaseStats = {
  location: string
  minutes: number
  found: number
  total: number
  inspected: number
  lies: number
  safes: number
  footage: number
  visited: number
  rooms: number
}

export const ACHIEVEMENTS: { id: string; name: string; how: string }[] = [
  { id: 'first', name: 'First collar', how: 'Arrest the real killer.' },
  { id: 'srank', name: 'Airtight', how: 'Finish a case with an S rank.' },
  { id: 'fast', name: 'Before the birds', how: 'Solve a case before 04:30.' },
  { id: 'thorough', name: 'Fine-tooth comb', how: 'Find every piece of evidence in a case.' },
  { id: 'lab', name: 'Under the lamp', how: 'Examine three exhibits under UV in one case.' },
  { id: 'safe', name: 'Safecracker', how: 'Open a locked safe.' },
  { id: 'lies', name: 'Liar, liar', how: 'Catch three lies in one case.' },
  { id: 'tapes', name: 'The watcher', how: 'Watch every clip the hotel cameras recorded.' },
  { id: 'every', name: 'Every door', how: 'Set foot in every room of a location.' },
  { id: 'both', name: 'Both houses', how: 'Solve a case at Ravenmoor Manor and at The Meridian Hotel.' },
  { id: 'wrong', name: 'Wrong man', how: 'Arrest an innocent person. It happens.' },
  { id: 'cold', name: 'Cold feet', how: 'Close a file without an arrest.' },
]

export function earned(v: Verdict | null, cold: boolean, st: CaseStats, solvedBefore: Record<string, true>): string[] {
  const out: string[] = []
  const solved = !!v?.correct && !cold
  if (solved) out.push('first')
  if (solved && rankOf(v, cold) === 'S') out.push('srank')
  if (solved && st.minutes <= 270) out.push('fast')
  if (st.found >= st.total && st.total > 0) out.push('thorough')
  if (st.inspected >= 3) out.push('lab')
  if (st.safes > 0) out.push('safe')
  if (st.lies >= 3) out.push('lies')
  if (st.footage >= 8) out.push('tapes')
  if (st.visited >= st.rooms) out.push('every')
  const both = { ...solvedBefore, ...(solved ? { [st.location]: true as const } : {}) }
  if (both.manor && both.hotel) out.push('both')
  if (v && !v.correct) out.push('wrong')
  if (cold) out.push('cold')
  return out
}
