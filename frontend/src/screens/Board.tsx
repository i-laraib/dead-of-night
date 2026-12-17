import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import EvidenceCard from '../components/EvidenceCard'
import Portrait from '../components/Portrait'
import WhyTree from '../components/WhyTree'
import TheoryPanel from '../components/TheoryPanel'
import { KIND_LABEL } from '../components/ClueIcon'
import { api, BACKEND_HINT } from '../lib/api'
import type { Clue, Deduction } from '../lib/api'
import { COST, hasFact, ownerOf, sightings, traitReadable, useGame } from '../store/game'
import { TRAIT_NAME } from './Interrogation'

let lastDeduced = ''

export default function Board() {
  const st = useGame()
  const { game, clues, interviews, asked, observed, inspected, spend } = st
  const g = game!
  const nav = useNavigate()
  const [open, setOpen] = useState<Clue | null>(null)
  const [ded, setDed] = useState<Deduction | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const slots = Object.keys(g.times).map(Number)
  const roomName = (id: string) => g.rooms.find((r) => r.id === id)?.name ?? id

  async function deduce() {
    setBusy(true)
    setError(null)
    try {
      const heard = Object.entries(asked).flatMap(([n, ss]) => ss.map((s) => `${n}@${s}`))
      const obs = Object.entries(observed).flatMap(([n, o]) => Object.keys(o ?? {}).map((c) => `${n}:${c}`))
      const usable = Object.values(clues).filter((c) => !c.trait || traitReadable(c, inspected)).map((c) => c.id)
      // only new evidence costs time: asking again about the same facts is free
      const key = `${g.game_id}|${[...usable].sort()}|${[...heard].sort()}|${[...obs].sort()}`
      if (key !== lastDeduced) spend(COST.deduce)
      lastDeduced = key
      setDed(await api.deduce(g.game_id, usable, heard, obs))
    } catch {
      setError(BACKEND_HINT)
    } finally {
      setBusy(false)
    }
  }

  const unlinked = Object.values(clues).filter((c) => c.trait && !ownerOf(c, g, observed, inspected))
  const byKind = Object.values(clues).sort((a, b) => a.kind.localeCompare(b.kind))

  return (
    <div className="mx-auto max-w-[1400px] px-6 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="eyebrow">Evidence board</div>
          <h1 className="mt-1 font-display text-4xl text-paper">Where was everyone?</h1>
          <p className="mt-1 text-sm text-fog">What each suspect told you, pinned against what the evidence says. Red means somebody lied.</p>
        </div>
        <button className="btn btn-blood" onClick={() => nav('/accuse')}>I know who did it</button>
      </div>

      <div className="cork mt-6 overflow-x-auto rounded-sm p-5 md:p-8">
        <div className="paper min-w-[900px] p-5">
          <div className="grid grid-cols-[220px_repeat(4,1fr)_140px] gap-px bg-[#2a2318]/20 font-type text-[13px]">
            <div className="bg-[#e9e0c9] p-3 text-xs uppercase tracking-widest text-[#7a5a2a]">Suspect</div>
            {slots.map((s) => (
              <div key={s} className={`p-3 text-center text-base ${g.times[s] === g.crime_time ? 'bg-[#8f1d1d] text-[#f3e6d0]' : 'bg-[#e9e0c9]'}`}>
                {g.times[s]} {g.times[s] === g.crime_time && <span className="block text-[10px] uppercase tracking-widest">time of death</span>}
              </div>
            ))}
            <div className="bg-[#e9e0c9] p-3 text-xs uppercase tracking-widest text-[#7a5a2a]">Notes</div>

            {g.suspects.map((p) => {
              const motive = hasFact(clues, (f) => f[0] === 'has_motive' && f[1] === p.name)
              const key = hasFact(clues, (f) => f[0] === 'has_access' && f[1] === p.name)
              return (
                <div key={p.name} className="contents">
                  <div className="flex items-center gap-3 bg-[#ece4d0] p-2">
                    <Portrait name={p.name} className="h-14 w-12 shrink-0" />
                    <div className="leading-tight">
                      <div className="text-[13px]">{p.full}</div>
                      <div className="text-[10px] uppercase tracking-wider text-[#7a5a2a]">{p.role}</div>
                    </div>
                  </div>
                  {slots.map((s) => {
                    const said = asked[p.name]?.includes(s) ? interviews[p.name]?.statements.find((x) => x.slot === s) : undefined
                    const seen = sightings(st, p.name, s)
                    const lie = said && seen.some((e) => e.room !== said.room)
                    const ok = said && seen.some((e) => e.room === said.room)
                    return (
                      <div key={s} className={`relative min-h-[76px] p-2 ${lie ? 'bg-[#f0c9bf]' : ok ? 'bg-[#dfe3c8]' : 'bg-[#ece4d0]'}`}>
                        {said ? <div>“{roomName(said.room)}”</div> : <div className="text-[#2a2318]/30">—</div>}
                        {seen.map((e) => (
                          <button key={e.clue.id} onClick={() => setOpen(e.clue)} className="mt-1 block text-left text-[11px] text-[#5a4320] underline decoration-dotted underline-offset-2">
                            Evidence: {roomName(e.room)}
                          </button>
                        ))}
                        {lie && <span className="stamp absolute bottom-1 right-1 !px-1.5 !py-0 text-[10px]">Lie</span>}
                      </div>
                    )
                  })}
                  <div className="flex flex-col gap-1 bg-[#ece4d0] p-2 text-[11px]">
                    {motive && <span className="text-[#8f1d1d]">● Motive</span>}
                    {key && <span className="text-[#7a5a2a]">● Has {g.location.keyword}</span>}
                    {!motive && !key && <span className="text-[#2a2318]/30">—</span>}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {unlinked.length > 0 && (
        <section className="mt-6 border border-brass/20 bg-black/30 p-5">
          <div className="eyebrow">Unlinked evidence · {unlinked.length}</div>
          <p className="mt-1 text-xs text-fog">These place <em>someone</em> in a room, but you don't yet know who. Inspect physical traces under the lamp, then observe the suspects to match them.</p>
          <div className="mt-3 grid gap-2 md:grid-cols-2 xl:grid-cols-3">
            {unlinked.map((c) => (
              <button key={c.id} onClick={() => setOpen(c)} className="glass p-3 text-left hover:border-brass/40">
                <div className="font-display text-base text-paper">{c.title}</div>
                <div className="mt-1 font-type text-[12px] text-fog">
                  {roomName(c.trait!.room)} at {g.times[c.trait!.slot]} ·{' '}
                  {traitReadable(c, inspected) ? <span className="text-brass">{TRAIT_NAME[c.trait!.category]}: {c.trait!.value}</span> : <span className="text-crimson">not yet inspected</span>}
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_420px]">
        <section className="glass p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="eyebrow">Deduction engine</div>
              <h2 className="mt-1 font-display text-2xl text-paper">Ask the engine what your evidence proves</h2>
              <p className="mt-1 text-xs text-fog">It reasons only from clues you've found and answers you've heard, using forward-chaining rules.</p>
            </div>
            <button className="btn" onClick={deduce} disabled={busy}>{busy ? 'Reasoning…' : `Run deduction · ${COST.deduce} min`}</button>
          </div>
          {error && <p className="mt-4 font-type text-sm text-crimson">{error}</p>}
          <AnimatePresence>
            {ded && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-6 space-y-5 text-sm">
                <div className="grid gap-3 sm:grid-cols-3">
                  {[
                    ['At the scene', ded.present_at_scene, 'text-paper'],
                    ['Caught lying', [...new Set(ded.liars.map(([n]) => n))], 'text-crimson'],
                    ['Cleared', ded.cleared, 'text-[#9fc29a]'],
                  ].map(([label, names, cls]) => (
                    <div key={label as string} className="border border-brass/15 p-3">
                      <div className="eyebrow !text-fog">{label as string}</div>
                      <div className={`mt-2 font-display text-lg ${cls}`}>
                        {(names as string[]).length ? (names as string[]).map((n) => g.suspects.find((s) => s.name === n)?.full).join(', ') : '—'}
                      </div>
                    </div>
                  ))}
                </div>
                {ded.prime_suspects.length ? (
                  ded.prime_suspects.map((p) => (
                    <div key={p} className="border border-crimson/40 bg-[#8f1d1d]/10 p-4 font-type text-[13px]">
                      <div className="eyebrow mb-2 !text-crimson">Chain of reasoning</div>
                      <WhyTree why={ded.explanations[p]} game={g} />
                    </div>
                  ))
                ) : (
                  <p className="font-display text-lg italic text-fog">
                    Not enough to name anyone yet. You need someone placed at the scene at {g.crime_time} who lied about where they were.
                  </p>
                )}
                {ded.risk && (
                  <div className="border border-brass/15 p-4">
                    <div className="eyebrow !text-fog">Analyst model · logistic regression</div>
                    <p className="mt-1 text-[11px] text-fog">A model trained on 240 past cases rates each suspect from the same evidence. It is a second opinion, not proof.</p>
                    <div className="mt-3 space-y-2">
                      {Object.entries(ded.risk).sort((a, b) => b[1] - a[1]).map(([n, p]) => (
                        <div key={n} className="grid grid-cols-[140px_1fr_44px] items-center gap-3 text-[12px]">
                          <span className="truncate text-paper">{g.suspects.find((s) => s.name === n)?.full}</span>
                          <span className="h-2 bg-brass/10"><span className="block h-2 bg-[#8f1d1d]" style={{ width: `${Math.round(p * 100)}%` }} /></span>
                          <span className="text-right font-type text-fog">{Math.round(p * 100)}%</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                <p className="text-xs text-fog/60">{ded.facts_known} facts known to the engine.</p>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        <section>
          <div className="eyebrow">Case file · {byKind.length} exhibits</div>
          <div className="mt-3 max-h-[520px] space-y-2 overflow-y-auto pr-1">
            {byKind.length === 0 && <p className="text-sm text-fog">Nothing yet. Go and search the rooms.</p>}
            {byKind.map((c) => (
              <button key={c.id} onClick={() => setOpen(c)} className="glass flex w-full items-center justify-between gap-3 p-3 text-left hover:border-brass/40">
                <div>
                  <div className="font-display text-lg leading-tight text-paper">{c.title}</div>
                  <div className="text-[11px] text-fog">{roomName(c.room)}</div>
                </div>
                <span className={`shrink-0 text-[10px] uppercase tracking-widest ${c.kind === 'motive' || c.kind === 'crime' ? 'text-crimson' : c.kind === 'herring' ? 'text-fog/50' : 'text-brass'}`}>{KIND_LABEL[c.kind]}</span>
              </button>
            ))}
          </div>
        </section>
      </div>
      <TheoryPanel />
      <AnimatePresence>{open && <EvidenceCard clue={open} roomName={roomName(open.room)} onClose={() => setOpen(null)} />}</AnimatePresence>
    </div>
  )
}
