/* Safes: each locked safe holds one real piece of evidence. Its four-digit code is
   written on a scrap of paper hidden in another room. Everything here is derived
   from the case seed, so it is the same every time the case is loaded. */
import type { Clue, CaseRoomId, LocationId } from '../lib/api'
import { ROOMS3D } from './rooms'
import type { Room3D } from './types'

export function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

const CASE_ROOMS: CaseRoomId[] = ['scene', 'passage', 'hub', 'service', 'outside', 'private']

export function safeSpot(room: Room3D | undefined) {
  return room?.spots.find((s) => s.kind === 'safe')
}

/** Rooms of this location that have a safe. */
export function safeRooms(loc: LocationId): CaseRoomId[] {
  return CASE_ROOMS.filter((r) => safeSpot(ROOMS3D[loc][r]))
}

export function codeFor(seed: number, room: string) {
  return String(1000 + (hash(`code-${seed}-${room}`) % 9000))
}

/** Which room hides the code for the safe in `room`. */
export function codeRoomFor(seed: number, loc: LocationId, room: CaseRoomId): CaseRoomId {
  const others = CASE_ROOMS.filter((r) => r !== room && ROOMS3D[loc][r])
  return others[hash(`holder-${seed}-${room}`) % others.length]
}

/** Spots in `roomId` that hold a code scrap, mapped to the safe room they open. */
export function codeSpots(seed: number, loc: LocationId, roomId: string): Record<string, CaseRoomId> {
  const room = ROOMS3D[loc][roomId as CaseRoomId]
  const out: Record<string, CaseRoomId> = {}
  if (!room) return out
  const pool = room.spots
    .filter((s) => s.kind !== 'body' && s.kind !== 'safe')
    .sort((a, b) => hash(`scrap-${seed}-${roomId}-${a.id}`) - hash(`scrap-${seed}-${roomId}-${b.id}`))
  let i = 0
  for (const sr of safeRooms(loc)) {
    if (codeRoomFor(seed, loc, sr) === roomId && pool[i]) out[pool[i++].id] = sr
  }
  return out
}

/** The clue a safe keeps: a motive if the room has one, else access, else a physical trace. */
export function safeClue(clues: Clue[]): Clue | undefined {
  const rank: Record<string, number> = { motive: 0, access: 1, trace: 2, note: 3 }
  const pick = clues.filter((c) => c.kind in rank).sort((a, b) => rank[a.kind] - rank[b.kind] || a.id.localeCompare(b.id))
  // only lock something away if the room still has other evidence to find in the open
  return clues.filter((c) => c.kind !== 'crime').length >= 2 ? pick[0] : undefined
}
