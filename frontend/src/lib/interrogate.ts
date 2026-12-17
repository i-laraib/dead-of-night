/* Free-text questioning without any paid AI: a small keyword-and-pattern intent parser.
   It maps what the detective types onto the same moves as the buttons. */
import type { TraitCat } from './api'

export type Intent =
  | { kind: 'alibi'; slot: number }
  | { kind: 'alibi-when' }
  | { kind: 'observe'; cat: TraitCat }
  | { kind: 'motive' }
  | { kind: 'key' }
  | { kind: 'other'; name: string }
  | { kind: 'evidence'; clueId: string }
  | { kind: 'accuse' }
  | { kind: 'victim' }
  | { kind: 'greet' }
  | { kind: 'unknown' }

const WORD_NUM: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, twelve: 0, half: 30, quarter: 15, ten: 10, fourteen: 14, forty: 40, fifty: 50, thirty: 30, twenty: 20 }

/** Pull a clock time (in minutes after midnight) out of free text, if there is one. */
export function findTime(t: string): number | null {
  const m = t.match(/\b(\d{1,2})[:.](\d{2})\b/)
  if (m) return (Number(m[1]) % 12) * 60 + Number(m[2])
  const hp = t.match(/\bhalf past (one|two|three|1|2|3)\b/)
  if (hp) return ((WORD_NUM[hp[1]] ?? Number(hp[1])) % 12) * 60 + 30
  const qp = t.match(/\bquarter past (one|two|three|1|2|3)\b/)
  if (qp) return ((WORD_NUM[qp[1]] ?? Number(qp[1])) % 12) * 60 + 15
  const tf = t.match(/\btwenty to (two|three|2|3)\b/)
  if (tf) return ((WORD_NUM[tf[1]] ?? Number(tf[1])) % 12) * 60 - 20
  const ten = t.match(/\bten to (two|three|2|3)\b/)
  if (ten) return ((WORD_NUM[ten[1]] ?? Number(ten[1])) % 12) * 60 - 10
  return null
}

const has = (t: string, words: string[]) => words.some((w) => new RegExp(`\\b${w}`).test(t))

export function parseQuestion(
  raw: string,
  ctx: { times: Record<string, string>; crimeTime: string; others: string[]; victim?: string; clues: { id: string; title: string }[] },
): Intent {
  const t = raw.toLowerCase().replace(/[’']/g, "'")
  if (!t.trim()) return { kind: 'unknown' }

  // the time of the murder, by name
  const crimeSlot = Number(Object.entries(ctx.times).find(([, v]) => v === ctx.crimeTime)?.[0])
  const min = findTime(t)
  if (min !== null) {
    let best = -1
    let gap = 1e9
    for (const [slot, v] of Object.entries(ctx.times)) {
      const [h, mm] = v.split(':').map(Number)
      const d = Math.abs(((h % 12) * 60 + mm) - min)
      if (d < gap) { gap = d; best = Number(slot) }
    }
    if (gap <= 10) return { kind: 'alibi', slot: best }
  }
  if (has(t, ['time of (the )?(death|murder)', 'when (it|the murder) happened', 'when (he|she|they) died', 'at the time'])) return { kind: 'alibi', slot: crimeSlot }

  // presenting evidence: "explain the cufflink", "what about the footprints"
  for (const c of ctx.clues) {
    const keys = c.title.toLowerCase().replace(/^(a|an|the)\s+/, '').split(/\s+/).filter((w) => w.length > 4)
    if (keys.some((k) => t.includes(k)) && has(t, ['explain', 'what about', 'how do you', 'this', 'found', 'look at', 'evidence', 'why was', 'why is', 'care to'])) return { kind: 'evidence', clueId: c.id }
  }

  if (has(t, ['shoe', 'feet', 'foot', 'boots?', 'size'])) return { kind: 'observe', cat: 'shoe' }
  if (has(t, ['coat', 'jacket', 'wear', 'dress', 'cloth', 'suit'])) return { kind: 'observe', cat: 'fabric' }
  if (has(t, ['smell', 'perfume', 'cologne', 'scent', 'fragrance', 'aftershave'])) return { kind: 'observe', cat: 'scent' }
  if (has(t, ['write', 'writing', 'handwriting', 'sign', 'signature', 'statement down', 'pen'])) return { kind: 'observe', cat: 'hand' }

  if (has(t, ['you did it', 'you killed', 'murderer', 'killer', 'confess', 'arrest', 'guilty', 'liar'])) return { kind: 'accuse' }
  if (has(t, ['key', 'keycard', 'card', 'access', 'unlock', 'lock'])) return { kind: 'key' }
  if (has(t, ['motive', 'why would', 'money', 'debt', 'hate', 'grudge', 'inherit', 'affair', 'owe', 'quarrel', 'argu'])) return { kind: 'motive' }
  for (const n of ctx.others) if (t.includes(n.toLowerCase())) return { kind: 'other', name: n }
  if ((ctx.victim && t.includes(ctx.victim.toLowerCase())) || has(t, ['victim', 'the dead', 'the deceased', 'body', 'know (him|her|them)'])) return { kind: 'victim' }
  if (has(t, ['where were you', 'where have you', 'alibi', 'whereabouts', 'what were you doing', 'tonight'])) return { kind: 'alibi-when' }
  if (has(t, ['hello', 'good evening', 'hi\\b', 'evening', 'sit down', 'thank'])) return { kind: 'greet' }
  return { kind: 'unknown' }
}
