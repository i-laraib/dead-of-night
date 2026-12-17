import { useState } from 'react'
import { api, BACKEND_HINT } from '../lib/api'
import type { CaseRoomId } from '../lib/api'
import Portrait from '../components/Portrait'
import { COST, sightings, useGame } from '../store/game'

/** Put every suspect somewhere at every time, then have it checked (it only tells you how many are right). */
let lastChecked = ''

export default function Timeline() {
  const st = useGame()
  const { game, timeline, place, interviews, asked, timelineScore, setTimelineScore, spend, footage } = st
  const g = game!
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const slots = Object.keys(g.times).map(Number)
  const rooms = g.rooms.filter((r) => !r.extra)
  const roomName = (id: string) => g.rooms.find((r) => r.id === id)?.name ?? id
  const placed = Object.keys(timeline).length
  const total = g.suspects.length * slots.length

  async function check() {
    setBusy(true)
    setError(null)
    try {
      // re-checking an unchanged timeline is free
      const key = `${g.game_id}|${JSON.stringify(Object.entries(timeline).sort())}`
      if (key !== lastChecked) spend(COST.timeline)
      lastChecked = key
      const r = await api.timeline(g.game_id, timeline)
      setTimelineScore(r)
      useGame.getState().log(`Had the timeline checked: ${r.correct} of ${r.placed} placements right.`)
    } catch {
      setError(BACKEND_HINT)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-[1400px] px-6 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="eyebrow">Reconstruction</div>
          <h1 className="mt-1 font-display text-4xl text-paper">Where was everyone, really?</h1>
          <p className="mt-1 max-w-3xl text-sm text-fog">
            Place each suspect where you believe they truly were, not where they say they were. Their own story and the evidence you can tie to them are shown in each cell. A check tells you how many placements are right, never which.
          </p>
        </div>
        <div className="text-right">
          <button className="btn btn-blood" disabled={busy || placed === 0} onClick={check}>Check reconstruction · {COST.timeline} min</button>
          <div className="mt-2 text-xs text-fog">{placed} / {total} placed</div>
        </div>
      </div>

      {timelineScore && (
        <div className="glass mt-5 flex flex-wrap items-center gap-6 p-4">
          <div className="font-display text-3xl text-paper"><span className="text-brass">{timelineScore.correct}</span> of {timelineScore.placed} right</div>
          <div className={`text-sm ${timelineScore.crime_row ? 'text-brass' : 'text-crimson'}`}>
            {timelineScore.crime_row ? `Your ${g.crime_time} row is complete and correct.` : `Your ${g.crime_time} row is not right yet.`}
          </div>
          <div className="text-xs text-fog">Change something and check again to narrow it down. Each check costs time.</div>
        </div>
      )}
      {error && <p className="mt-3 text-crimson">{error}</p>}

      <div className="mt-6 overflow-x-auto">
        <table className="w-full min-w-[980px] border-separate border-spacing-1 text-sm">
          <thead>
            <tr>
              <th className="w-56" />
              {slots.map((s) => (
                <th key={s} className={`p-2 text-center font-type text-lg ${g.times[s] === g.crime_time ? 'text-crimson' : 'text-paper'}`}>
                  {g.times[s]}
                  {g.times[s] === g.crime_time && <div className="text-[10px] uppercase tracking-widest">time of death</div>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {g.suspects.map((p) => (
              <tr key={p.name}>
                <td className="glass p-2">
                  <div className="flex items-center gap-3">
                    <Portrait name={p.name} className="h-12 w-10 shrink-0" />
                    <div>
                      <div className="font-display text-lg text-paper">{p.full}</div>
                      <div className="text-[10px] uppercase tracking-[0.2em] text-fog">{p.role}</div>
                    </div>
                  </div>
                </td>
                {slots.map((s) => {
                  const key = `${p.name}@${s}`
                  const claim = asked[p.name]?.includes(s) ? interviews[p.name]?.statements.find((x) => x.slot === s)?.room : undefined
                  const seen = sightings(st, p.name, s)
                  return (
                    <td key={s} className={`glass p-2 align-top ${g.times[s] === g.crime_time ? 'ring-1 ring-crimson/30' : ''}`}>
                      <select
                        value={timeline[key] ?? ''}
                        onChange={(e) => place(key, e.target.value || null)}
                        className="w-full rounded-sm border border-brass/25 bg-black/60 px-2 py-2 font-display text-base text-paper focus:border-brass/60 focus:outline-none"
                      >
                        <option value="">Unknown</option>
                        {rooms.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                      </select>
                      <div className="mt-1.5 space-y-0.5 text-[11px] leading-snug">
                        {claim && <div className="text-fog">Says: {roomName(claim)}</div>}
                        {seen.map((x) => (
                          <div key={x.clue.id} className={x.room === claim || !claim ? 'text-brass' : 'text-crimson'}>
                            Evidence: {roomName(x.room as CaseRoomId)} ({x.clue.id.replace('c', '#')})
                          </div>
                        ))}
                      </div>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {g.location.id === 'hotel' && Object.keys(footage).length === 0 && (
        <p className="mt-4 text-sm text-fog">The hotel's cameras recorded until the blackout. The footage is in the Security Office, off the Lobby.</p>
      )}
    </div>
  )
}
