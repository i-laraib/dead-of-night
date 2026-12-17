import type { Clue } from '../lib/api'
import { hash, safeClue } from './safes'
import type { Room3D } from './types'

/** Deterministically hide a room's clues in its search spots. Most spots stay empty.
    `reserved` spots (code scraps) never get a clue; a safe keeps its best clue locked. */
export function assignClues(room: Room3D, clues: Clue[], seed: number, roomId: string, reserved: string[] = []): Record<string, Clue[]> {
  const out: Record<string, Clue[]> = {}
  room.spots.forEach((s) => (out[s.id] = []))
  const body = room.spots.find((s) => s.kind === 'body')
  const safe = room.spots.find((s) => s.kind === 'safe')
  const locked = safe ? safeClue(clues) : undefined
  if (safe && locked) out[safe.id].push(locked)
  const pool = room.spots
    .filter((s) => s.kind !== 'body' && s.kind !== 'safe' && !reserved.includes(s.id))
    .sort((a, b) => hash(`${seed}-${roomId}-${a.id}`) - hash(`${seed}-${roomId}-${b.id}`))
  let i = 0
  for (const c of [...clues].sort((a, b) => a.id.localeCompare(b.id))) {
    if (c === locked) continue
    if (c.kind === 'crime' && body) {
      out[body.id].push(c)
      continue
    }
    const spot = pool[i % pool.length]
    out[spot.id].push(c)
    i++
  }
  return out
}
