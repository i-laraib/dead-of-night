/* "Reconstruct the night": local search (hill climbing / simulated annealing)
   over complete theories, scored against the player's own evidence. */
import { useState } from 'react'
import { api, BACKEND_HINT } from '../lib/api'
import type { TheoryAlgo, TheoryResult } from '../lib/api'
import { COST, traitReadable, useGame } from '../store/game'

const KIND: Record<string, string> = {
  evidence: 'goes against a piece of evidence',
  claim: 'disagrees with what they told you',
  movement: 'jumps between rooms that are not connected',
  scene: 'puts the killer away from the scene',
  access: 'puts someone without access in the room',
  capacity: 'crowds the crime room',
  motive: 'gives the killer no known motive',
}

let lastRun = ''

export default function TheoryPanel() {
  const st = useGame()
  const g = st.game!
  const [algo, setAlgo] = useState<TheoryAlgo>('hill')
  const [res, setRes] = useState<TheoryResult | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const roomName = (id: string) => g.rooms.find((r) => r.id === id)?.name ?? id
  const full = (n: string | null) => (n ? g.suspects.find((s) => s.name === n)?.full ?? n : 'the room')
  const slots = Object.keys(g.times)

  async function run() {
    setBusy(true)
    setError(null)
    try {
      const heard = Object.entries(st.asked).flatMap(([n, ss]) => ss.map((s) => `${n}@${s}`))
      const obs = Object.entries(st.observed).flatMap(([n, o]) => Object.keys(o ?? {}).map((c) => `${n}:${c}`))
      const usable = Object.values(st.clues).filter((c) => !c.trait || traitReadable(c, st.inspected)).map((c) => c.id)
      const key = `${g.game_id}|${algo}|${usable.length}|${heard.length}|${obs.length}`
      if (key !== lastRun) st.spend(COST.theory)
      lastRun = key
      setRes(await api.theory(g.game_id, algo, usable, heard, obs))
    } catch {
      setError(BACKEND_HINT)
    } finally {
      setBusy(false)
    }
  }

  const max = res ? Math.max(1, ...res.history) : 1
  return (
    <section className="glass mt-8 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="eyebrow">Reconstruct the night · local search</div>
          <h2 className="mt-1 font-display text-2xl text-paper">Which story fits your evidence best?</h2>
          <p className="mt-1 max-w-2xl text-xs text-fog">
            The analyst tries thousands of complete stories (who did it, and where everyone was at each time) and keeps the one that breaks the fewest facts you have found.
            Hill climbing always takes the best small change; simulated annealing sometimes accepts a worse one early on to escape dead ends.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {(['hill', 'anneal'] as TheoryAlgo[]).map((a) => (
            <button key={a} onClick={() => setAlgo(a)} className={`border px-3 py-2 text-xs uppercase tracking-widest ${algo === a ? 'border-brass bg-brass/10 text-paper' : 'border-brass/20 text-fog'}`}>
              {a === 'hill' ? 'Hill climbing' : 'Simulated annealing'}
            </button>
          ))}
          <button className="btn" onClick={run} disabled={busy}>{busy ? 'Searching…' : `Reconstruct · ${COST.theory} min`}</button>
        </div>
      </div>
      {error && <p className="mt-4 font-type text-sm text-crimson">{error}</p>}
      {res && (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] font-type text-[12px]">
              <thead>
                <tr className="text-[10px] uppercase tracking-widest text-fog">
                  <th className="py-1 text-left font-normal">Suspect</th>
                  {slots.map((s) => <th key={s} className={`font-normal ${g.times[s] === g.crime_time ? 'text-crimson' : ''}`}>{g.times[s]}</th>)}
                </tr>
              </thead>
              <tbody>
                {Object.entries(res.timeline).map(([n, row]) => (
                  <tr key={n} className={n === res.culprit ? 'text-crimson' : 'text-paper'}>
                    <td className="py-1">{full(n)}{n === res.culprit && ' · killer in this story'}</td>
                    {slots.map((s) => <td key={s} className="text-center">{roomName(row[s])}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="space-y-3 text-sm">
            <div className="border border-brass/15 p-3">
              <div className="eyebrow !text-fog">Facts broken (cost)</div>
              <div className={`mt-1 font-display text-3xl ${res.cost === 0 ? 'text-[#9fc29a]' : 'text-paper'}`}>{res.cost}</div>
              <div className="text-[11px] text-fog">{res.steps} search steps</div>
              <svg viewBox="0 0 120 30" className="mt-2 h-10 w-full" aria-label="Cost while searching">
                <polyline fill="none" stroke="#c9a45c" strokeWidth="1.2" points={res.history.map((c, i) => `${(i / Math.max(1, res.history.length - 1)) * 120},${30 - (c / max) * 28}`).join(' ')} />
              </svg>
            </div>
            {res.violations.length > 0 ? (
              <ul className="space-y-1 text-[12px] text-fog">
                {res.violations.slice(0, 6).map((v, i) => (
                  <li key={i}>• This story {KIND[v.kind]} ({full(v.who)}{v.slot ? ` at ${g.times[v.slot]}` : ''}).</li>
                ))}
              </ul>
            ) : (
              <p className="text-[12px] text-fog">Nothing you have found contradicts this story. That does not make it true: with little evidence, many stories fit.</p>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
