export type CaseRoomId = 'hub' | 'service' | 'outside' | 'passage' | 'scene' | 'private'
/** Case rooms plus explorable staff areas (no case evidence). */
export type RoomId = CaseRoomId | 'security' | 'kitchen'
export type LocationId = 'manor' | 'hotel'

export type Suspect = { name: string; full: string; age: number; role: string; bio: string; denial: string }
export type RoomInfo = { id: RoomId; name: string; blurb: string; clue_count: number; in?: string; extra?: boolean }

export type GameInfo = {
  game_id: string
  seed: number
  location: {
    id: LocationId
    name: string
    tagline: string
    intro: string
    victim: { name: string; title: string; found: string }
    keyword: string
    escape: { from: string; to: string; noun: string }
  }
  rooms: RoomInfo[]
  edges: [RoomId, RoomId][]
  crime_room: RoomId
  suspects: Suspect[]
  times: Record<string, string>
  crime_time: string
  difficulty?: Difficulty
}
export type Difficulty = 'standard' | 'hard'

export type ClueKind = 'crime' | 'access' | 'motive' | 'trace' | 'witness' | 'herring' | 'note'
export type Fact = (string | number)[]
export type TraitCat = 'shoe' | 'scent' | 'fabric' | 'hand' | 'initials'
export type Trait = { category: TraitCat; value: string; room: RoomId; slot: number; kind: 'trace' | 'witness' }
export type Clue = { id: string; room: RoomId; kind: ClueKind; title: string; text: string; facts: Fact[]; trait?: Trait }

export type Statement = { slot: number; time: string; room: RoomId; text: string }
export type Interrogation = { name: string; full: string; denial: string; statements: Statement[] }

export type Why = { fact: Fact; rule: string; description: string; because: Why[] }

export type Deduction = {
  present_at_scene: string[]
  liars: [string, number][]
  cleared: string[]
  no_key: string[]
  prime_suspects: string[]
  strong_suspects: string[]
  explanations: Record<string, Why>
  facts_known: number
  risk?: Record<string, number>
}

export type TheoryAlgo = 'hill' | 'anneal'
export type TheoryResult = {
  algo: TheoryAlgo
  culprit: string
  cost: number
  steps: number
  history: number[]
  violations: { weight: number; kind: string; who: string | null; slot: number | null }[]
  timeline: Record<string, Record<string, RoomId>>
}
export type Autopsy = {
  readings: { body_temp: number; room_temp: number; mass: number; clothing: number; rigor: number }
  exam_time: string
  hours_since_death: number
  estimate: string
  error_min: number
  metrics: { r2: number; mae_min: number; raw_mae_min: number; baseline_mae_min: number; train: number; test: number }
}
export type AIReport = {
  csp: Record<'plain' | 'fc' | 'mac', number>
  search: Record<Algo, { expanded: number; optimal: number; of: number }>
  ml: {
    time_of_death: Autopsy['metrics'] & { raw_r2: number; weights: Record<string, number> }
    suspect_risk: { accuracy: number; precision: number; recall: number; f1: number; top1: number; train_cases: number; test_cases: number; confusion: Record<'tp' | 'fp' | 'tn' | 'fn', number>; weights: Record<string, number> }
  }
}

export type Verdict = {
  correct: boolean
  culprit: string
  culprit_full: string
  confession: string
  explanation: Why
  timeline: { time: string; room: RoomId; claimed: RoomId }[]
  assessment: Assessment
  accused_full?: string
}

export type Assessment = {
  culprit: boolean
  motive: boolean | null
  method: boolean | null
  motive_truth: string
  method_truth: string
  evidence_strong: number
  evidence_junk: number
  evidence_chosen: number
  timeline_culprit: number
  timeline_all: number
  score: number
}
export type AccuseExtra = { motive?: string; method?: 'key' | 'no_key'; evidence?: string[]; timeline?: Record<string, string> }

export type NetNode = { id: string; x: number; y: number; type: string; blocked: boolean }
export type NetEdge = { a: string; b: string; cost: number }
export type Algo = 'bfs' | 'dfs' | 'ucs' | 'greedy' | 'astar'
export type Trace = { algo: Algo; found: boolean; path: string[]; cost: number; expanded: string[]; n_expanded: number; hops?: number }
export type NetworkData = { seed: number; entry: string; target: string; nodes: NetNode[]; edges: NetEdge[]; trace: Trace }

export type Battle = {
  battle_id: string
  status: 'ongoing' | 'hacker_wins' | 'player_wins'
  hacker: string
  trail: string[]
  blocked: string[]
  firewalls_left: number
  spent: number
  time_limit: number
  target: string
  ai: { move: string; value: number; nodes: number; cutoffs: number; depth: number } | null
}

async function req<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init)
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`)
  return (await res.json()) as T
}
const post = <T,>(url: string, body?: unknown) =>
  req<T>(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })

export type TimelineCheck = { correct: number; placed: number; total: number; crime_row: boolean }
export type Footage = { camera: string; room: RoomId; slot: number; time: string; signal: boolean; coats: string[] }
export type Digital = {
  cctv: Footage[]
  phone: { owner: string; battery: number; messages: { from: string; time: string; text: string }[]; calls: { time: string; kind: string; from: string; length?: string }[] }
}

export const api = {
  health: () => req<{ status: string }>('/api/health'),
  newGame: (location: LocationId, seed?: number, difficulty: Difficulty = 'standard') => post<GameInfo>('/api/game/new', { location, seed, difficulty }),
  theory: (gid: string, algo: TheoryAlgo, clues: string[], heard: string[], observed: string[]) => post<TheoryResult>(`/api/game/${gid}/theory`, { algo, clues, heard, observed }),
  autopsy: (gid: string) => req<Autopsy>(`/api/game/${gid}/autopsy`),
  aiReport: () => req<AIReport>('/api/ai/report'),
  room: (gid: string, room: RoomId) => req<Clue[]>(`/api/game/${gid}/room/${room}`),
  interrogate: (gid: string, name: string) => req<Interrogation>(`/api/game/${gid}/interrogate/${name}`),
  deduce: (gid: string, clues: string[], heard: string[], observed: string[]) => post<Deduction>(`/api/game/${gid}/deduce`, { clues, heard, observed }),
  observe: (gid: string, name: string, cat: TraitCat) => req<{ value: string }>(`/api/game/${gid}/observe/${name}/${cat}`),
  timeline: (gid: string, entries: Record<string, string>) => post<TimelineCheck>(`/api/game/${gid}/timeline`, { entries }),
  digital: (gid: string) => req<Digital>(`/api/game/${gid}/digital`),
  accuse: (gid: string, name: string, extra: AccuseExtra = {}) => post<Verdict>(`/api/game/${gid}/accuse`, { name, ...extra }),
  network: (seed: number, algo: Algo) => req<NetworkData>(`/api/network?seed=${seed}&algo=${algo}`),
  battleStart: (seed: number) => post<Battle>(`/api/battle/start?seed=${seed}`),
  battleDefend: (bid: string, action: 'block' | 'pass', node?: string) =>
    post<Battle>(`/api/battle/${bid}/defend`, { action, node }),
  battleHint: (bid: string) => req<{ action: string; node: string | null; value: number; nodes: number }>(`/api/battle/${bid}/hint`),
}

export const BACKEND_HINT = import.meta.env.PROD
  ? 'Cannot reach the case server. A free server sleeps when nobody plays: wait about a minute while it wakes up, then try again.'
  : 'Cannot reach the case server. Start it in /backend with:  python -m uvicorn main:app --reload'
