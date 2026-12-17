import type { Fact, GameInfo } from './api'

/** Turn an engine fact into a sentence a player can read. */
export function factText(f: Fact, g: GameInfo): string {
  const who = (n: unknown) => g.suspects.find((s) => s.name === n)?.full ?? String(n)
  const room = (r: unknown) => g.rooms.find((x) => x.id === r)?.name ?? String(r)
  const time = (s: unknown) => g.times[String(s)] ?? String(s)
  switch (f[0]) {
    case 'crime': return `The murder happened in the ${room(f[1])} at ${time(f[2])}.`
    case 'has_access': return `${who(f[1])} had a ${g.location.keyword} to the ${room(f[2])}.`
    case 'has_motive': return `${who(f[1])} had a motive.`
    case 'claims_at': return `${who(f[1])} says they were in the ${room(f[2])} at ${time(f[3])}.`
    case 'trace': return `Physical evidence puts ${who(f[1])} in the ${room(f[2])} at ${time(f[3])}.`
    case 'witness': return `A witness saw ${who(f[1])} in the ${room(f[2])} at ${time(f[3])}.`
    case 'seen_at': return `${who(f[1])} was in the ${room(f[2])} at ${time(f[3])}.`
    case 'verified_alibi': return `${who(f[1])}'s story checks out for ${time(f[3])}.`
    case 'lied_about': return `${who(f[1])} lied about where they were at ${time(f[2])}.`
    case 'present_at_scene': return `${who(f[1])} was at the scene when it happened.`
    case 'unauthorized_entry': return `${who(f[1])} was at the scene without a ${g.location.keyword}.`
    case 'cleared': return `${who(f[1])} has a verified alibi for the murder.`
    case 'prime_suspect': return `${who(f[1])} was at the scene AND lied about it.`
    case 'strong_suspect': return `${who(f[1])} was at the scene, lied, and had a motive.`
    default: return f.join(' ')
  }
}
