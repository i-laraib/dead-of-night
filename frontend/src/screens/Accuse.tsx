import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import Portrait from '../components/Portrait'
import Typewriter from '../components/Typewriter'
import WhyTree from '../components/WhyTree'
import { KIND_LABEL } from '../components/ClueIcon'
import { api, BACKEND_HINT } from '../lib/api'
import type { Clue } from '../lib/api'
import { ACHIEVEMENTS, ENDINGS, earned, endingOf, rankOf } from '../lib/assessment'
import type { CaseStats } from '../lib/assessment'
import { clockText, DAWN_MIN, useGame } from '../store/game'
import { useProfile } from '../store/profile'

const STEPS = ['Who', 'Why', 'How', 'Proof', 'Arrest'] as const

function useStats(): CaseStats {
  const st = useGame()
  const g = st.game!
  return {
    location: g.location.id,
    minutes: st.minutes,
    found: Object.keys(st.clues).length,
    total: g.rooms.reduce((n, r) => n + r.clue_count, 0),
    inspected: Object.keys(st.inspected).length,
    lies: Object.values(st.confronted).reduce((n, l) => n + l.length, 0),
    safes: Object.keys(st.opened).length,
    footage: Object.keys(st.footage).filter((k) => Number(k.split('@')[1]) < 3).length,
    visited: Object.keys(st.visited).length,
    rooms: g.rooms.length,
  }
}

export default function Accuse() {
  const st = useGame()
  const { game, verdict, setVerdict, clues, timeline, minutes, coldCase, closeCold } = st
  const g = game!
  const [step, setStep] = useState(0)
  const [pick, setPick] = useState<string | null>(null)
  const [motive, setMotive] = useState<string>('none')
  const [method, setMethod] = useState<'key' | 'no_key' | null>(null)
  const [proof, setProof] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const roomName = (id: string) => g.rooms.find((r) => r.id === id)?.name ?? id
  const found = Object.values(clues).sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1)))
  const motives = found.filter((c) => c.kind === 'motive')
  const dawn = minutes >= DAWN_MIN
  const pickFull = g.suspects.find((s) => s.name === pick)?.full ?? ''

  async function accuse() {
    if (!pick) return
    setBusy(true)
    try {
      setVerdict(await api.accuse(g.game_id, pick, { motive, method: method ?? undefined, evidence: proof, timeline }))
      useGame.getState().log(`Arrested ${pickFull}.`)
    } catch {
      setError(BACKEND_HINT)
    } finally {
      setBusy(false)
    }
  }

  if (verdict || coldCase) return <Outcome accusedName={pick} />

  const next = () => setStep((s) => Math.min(STEPS.length - 1, s + 1))
  const canNext = step === 0 ? !!pick : step === 2 ? !!method : true

  return (
    <div className="mx-auto max-w-7xl px-6 py-10">
      <div className="text-center">
        <div className="eyebrow !text-crimson">{dawn ? 'Dawn · the case goes cold now' : 'The accusation'}</div>
        <h1 className="mt-2 font-display text-5xl text-paper">Who killed {g.location.victim.name}?</h1>
        <p className="mt-2 text-sm text-fog">
          One chance. The inspector will want the killer, the motive, how they got in, your best evidence and their movements.
          {found.length < 6 && ' You have barely searched the place.'}
        </p>
      </div>

      <div className="mx-auto mt-8 flex max-w-3xl items-center justify-between">
        {STEPS.map((s, i) => (
          <button key={s} disabled={i > step && !(i === step + 1 && canNext)} onClick={() => setStep(i)} className="flex flex-1 items-center gap-2">
            <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border font-type text-sm ${i === step ? 'border-crimson text-crimson' : i < step ? 'border-brass bg-brass/15 text-brass' : 'border-fog/30 text-fog/50'}`}>{i + 1}</span>
            <span className={`text-[11px] uppercase tracking-[0.2em] ${i === step ? 'text-paper' : 'text-fog'}`}>{s}</span>
            {i < STEPS.length - 1 && <span className="mx-2 h-px flex-1 bg-brass/15" />}
          </button>
        ))}
      </div>

      <div className="mt-8 min-h-[380px]">
        {step === 0 && (
          <div className="relative overflow-hidden border border-brass/10 bg-[#0c0d10] px-6 pb-8 pt-10">
            <div className="pointer-events-none absolute inset-0 opacity-30">
              {Array.from({ length: 9 }).map((_, i) => (
                <div key={i} className="absolute left-0 right-0 border-t border-paper/40" style={{ top: `${8 + i * 10}%` }}>
                  <span className="ml-2 text-[10px] text-paper/70">{7 - i * 0.5}′</span>
                </div>
              ))}
            </div>
            <div className="relative grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-5">
              {g.suspects.map((s, i) => (
                <button key={s.name} onClick={() => setPick(s.name)} className={`group text-center transition-all duration-500 ${pick && pick !== s.name ? 'opacity-35' : ''}`}>
                  <div className={`relative overflow-hidden border-2 transition-all ${pick === s.name ? 'border-crimson shadow-[0_0_40px_rgba(194,49,42,.35)]' : 'border-transparent group-hover:border-brass/40'}`}>
                    <Portrait name={s.name} className="w-full" mood={pick === s.name ? 'red' : 'neutral'} />
                    <div className="absolute left-2 top-2 bg-black/60 px-2 py-0.5 font-type text-xs text-paper">{i + 1}</div>
                  </div>
                  <div className="mt-3 font-display text-xl text-paper">{s.full}</div>
                  <div className="eyebrow !tracking-[0.2em]">{s.role}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="mx-auto max-w-3xl space-y-2">
            <h2 className="font-display text-3xl text-paper">Why did {pickFull} do it?</h2>
            <p className="text-sm text-fog">Point to the evidence of a motive, or say none came to light.</p>
            {[{ id: 'none', title: 'No motive came to light', text: '' }, ...motives].map((c) => (
              <label key={c.id} className={`glass flex cursor-pointer gap-3 p-4 ${motive === c.id ? '!border-crimson/60' : ''}`}>
                <input type="radio" name="motive" checked={motive === c.id} onChange={() => setMotive(c.id)} className="mt-1 accent-[#c2312a]" />
                <div>
                  <div className="font-display text-xl text-paper">{c.title}</div>
                  {c.text && <div className="mt-1 line-clamp-2 text-sm text-fog">{c.text}</div>}
                </div>
              </label>
            ))}
          </div>
        )}

        {step === 2 && (
          <div className="mx-auto max-w-3xl">
            <h2 className="font-display text-3xl text-paper">How did they get into the {roomName(g.crime_room)}?</h2>
            <p className="mt-1 text-sm text-fog">The room was kept locked. Who held a {g.location.keyword} is in the access records, if you found them.</p>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {([['key', `They had a ${g.location.keyword} and let themselves in`], ['no_key', `They had no ${g.location.keyword} and got in some other way`]] as const).map(([v, t]) => (
                <button key={v} onClick={() => setMethod(v)} className={`glass p-5 text-left font-display text-xl ${method === v ? '!border-crimson/60 text-paper' : 'text-paper/80 hover:text-paper'}`}>{t}</button>
              ))}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="mx-auto max-w-4xl">
            <h2 className="font-display text-3xl text-paper">Your three best pieces of evidence</h2>
            <p className="mt-1 text-sm text-fog">Pick up to three exhibits that tie {pickFull} to the murder. Dead ends count against you. Their movements come from your timeline ({Object.keys(timeline).filter((k) => k.startsWith(pick + '@')).length} of 4 placed for them).</p>
            <div className="mt-4 grid gap-2 md:grid-cols-2">
              {found.map((c: Clue) => {
                const on = proof.includes(c.id)
                return (
                  <button
                    key={c.id}
                    onClick={() => setProof((p) => (on ? p.filter((x) => x !== c.id) : p.length < 3 ? [...p, c.id] : p))}
                    className={`glass flex items-start gap-3 p-3 text-left ${on ? '!border-crimson/60' : ''} ${!on && proof.length >= 3 ? 'opacity-40' : ''}`}
                  >
                    <span className={`mt-1 grid h-5 w-5 shrink-0 place-items-center border text-xs ${on ? 'border-crimson bg-crimson/20 text-crimson' : 'border-fog/40'}`}>{on ? '✓' : ''}</span>
                    <span>
                      <span className="block font-display text-lg text-paper">{c.title}</span>
                      <span className="text-[10px] uppercase tracking-[0.2em] text-fog">{c.id.replace('c', '#')} · {KIND_LABEL[c.kind]} · {roomName(c.room)}</span>
                    </span>
                  </button>
                )
              })}
              {found.length === 0 && <p className="text-fog">You have no evidence at all.</p>}
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="mx-auto max-w-2xl text-center">
            <div className="paper mx-auto p-8 text-left font-type text-[15px] leading-relaxed">
              <div className="text-xs uppercase tracking-widest text-[#7a5a2a]">Charge sheet · {clockText(minutes)}</div>
              <p className="mt-3"><b>Accused:</b> {pickFull}</p>
              <p><b>Motive:</b> {motive === 'none' ? 'none established' : clues[motive]?.title}</p>
              <p><b>Means of entry:</b> {method === 'key' ? `own ${g.location.keyword}` : `no ${g.location.keyword}`}</p>
              <p><b>Evidence:</b> {proof.length ? proof.map((id) => clues[id]?.title).join('; ') : 'none offered'}</p>
              <p><b>Movements:</b> {Object.values(g.times).map((t, i) => `${t} ${timeline[`${pick}@${i + 1}`] ? roomName(timeline[`${pick}@${i + 1}`]) : '?'}`).join(' · ')}</p>
            </div>
            <button className="btn btn-blood mt-6 !px-10 !py-4 !text-sm" disabled={busy} onClick={accuse}>
              {busy ? 'Making the arrest…' : `Arrest ${pickFull}`}
            </button>
          </div>
        )}
      </div>

      <div className="mt-6 flex items-center justify-between">
        <button className="text-xs uppercase tracking-[0.25em] text-fog hover:text-paper disabled:opacity-30" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>← Back</button>
        <button
          className="text-xs uppercase tracking-[0.25em] text-fog/70 hover:text-crimson"
          onClick={() => {
            if (window.confirm('Close the file without arresting anyone? The killer will walk free.')) closeCold()
          }}
        >
          Close the file without an arrest
        </button>
        {step < STEPS.length - 1 && <button className="btn !px-6" disabled={!canNext} onClick={next}>Next →</button>}
        {step === STEPS.length - 1 && <span />}
      </div>
      {error && <p className="mt-4 text-center font-type text-sm text-crimson">{error}</p>}
    </div>
  )
}

function Outcome({ accusedName }: { accusedName: string | null }) {
  const { game, verdict, reset, coldCase, journal } = useGame()
  const g = game!
  const nav = useNavigate()
  const stats = useStats()
  const profile = useProfile()
  const [fresh, setFresh] = useState<string[]>([])
  const done = useRef(false)
  const roomName = (id: string) => g.rooms.find((r) => r.id === id)?.name ?? id
  const rank = rankOf(verdict, coldCase)
  const ending = endingOf(verdict, coldCase)
  const E = ENDINGS[ending]
  const a = verdict?.assessment
  const accused = verdict?.accused_full ?? g.suspects.find((s) => s.name === accusedName)?.full ?? 'The accused'
  const killer = verdict?.culprit_full ?? 'the killer'

  useEffect(() => {
    if (done.current) return
    done.current = true
    const ids = earned(verdict, coldCase, stats, profile.solved)
    profile.record(g.location.id, rank, !!verdict?.correct && !coldCase)
    setFresh(profile.unlock(ids))
  }, [verdict, coldCase, stats, profile, g.location.id, rank])

  const report = useMemo(() => {
    const lines = [
      `DEAD OF NIGHT · CASE REPORT · ${g.location.name} · case #${g.seed}`,
      `Victim: ${g.location.victim.name}. Time of death ${g.crime_time}.`,
      '',
      `Outcome: ${E.eyebrow}. Rank ${rank}${a ? `, score ${a.score}/100` : ''}.`,
      coldCase ? 'No arrest was made.' : `Accused: ${accused}. Killer: ${killer}.`,
      ...(a ? [
        `Motive: ${a.motive ? 'correct' : 'wrong'} (${a.motive_truth}).`,
        `Means of entry: ${a.method ? 'correct' : 'wrong'} (${a.method_truth}).`,
        `Evidence: ${a.evidence_strong} of ${a.evidence_chosen} exhibits tie the killer to the crime${a.evidence_junk ? `, ${a.evidence_junk} dead end(s)` : ''}.`,
        `Timeline: ${a.timeline_culprit}/4 of the killer's movements right, ${a.timeline_all} placements right overall.`,
      ] : []),
      `Investigation: ${stats.found}/${stats.total} exhibits, ${stats.inspected} examined under UV, ${stats.lies} lies caught, finished at ${clockText(stats.minutes)}.`,
      '',
      'NOTEBOOK',
      ...journal.map((j) => `${clockText(j.m)}  ${j.text}`),
    ]
    return lines.join('\n')
  }, [g, E, rank, a, coldCase, accused, killer, stats, journal])

  const download = () => {
    const blob = new Blob([report], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const el = document.createElement('a')
    el.href = url
    el.download = `dead-of-night-case-${g.seed}.txt`
    el.click()
    URL.revokeObjectURL(url)
  }

  const row = (label: string, ok: boolean | null | undefined, detail: string, pts: string) => (
    <div className="flex items-start justify-between gap-4 border-b border-brass/10 py-2.5 text-sm">
      <div>
        <div className="text-paper">{label}</div>
        <div className="text-xs text-fog">{detail}</div>
      </div>
      <div className={`shrink-0 font-type ${ok ? 'text-brass' : 'text-crimson'}`}>{ok ? '✓' : '✗'} {pts}</div>
    </div>
  )

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <motion.div initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1 }} className="text-center">
        <div className="eyebrow">{E.eyebrow}</div>
        <h1 className={`mt-3 font-display text-6xl ${E.tone === 'win' ? 'text-paper' : 'text-crimson'}`}>{E.title}</h1>
        <p className="mx-auto mt-4 max-w-3xl font-display text-xl italic leading-snug text-fog">{E.text(killer, accused, g)}</p>
      </motion.div>

      <div className="mt-10 grid gap-6 md:grid-cols-[220px_1fr_1fr]">
        <motion.div initial={{ scale: 0.6, opacity: 0, rotate: -12 }} animate={{ scale: 1, opacity: 1, rotate: -4 }} transition={{ delay: 0.6, type: 'spring' }} className="glass grid h-80 place-items-center self-start p-6">
          <div className="eyebrow">Rank</div>
          <div className={`font-display text-[120px] leading-none ${rank === 'F' ? 'text-crimson' : rank === 'S' ? 'text-brass drop-shadow-[0_0_30px_rgba(201,164,92,.5)]' : 'text-paper'}`}>{rank}</div>
          {a && <div className="font-type text-sm text-fog">{a.score} / 100</div>}
        </motion.div>
        <div className="glass p-5">
          <div className="eyebrow mb-2">The inspector's assessment</div>
          {a ? (
            <>
              {row('The killer', a.culprit, a.culprit ? 'Right person.' : `It was ${killer}.`, '40')}
              {row('Motive', a.motive, a.motive_truth, '15')}
              {row('Way in', a.method, a.method_truth, '10')}
              {row('Evidence', a.evidence_strong >= 2 && !a.evidence_junk, `${a.evidence_strong} of ${a.evidence_chosen} exhibits tie them to it${a.evidence_junk ? `, ${a.evidence_junk} dead end` : ''}`, '20')}
              {row("Killer's movements", a.timeline_culprit >= 3, `${a.timeline_culprit} of 4 right on your timeline`, '15')}
            </>
          ) : (
            <p className="text-sm text-fog">No arrest, no assessment.</p>
          )}
        </div>
        <div className="glass p-5">
          <div className="eyebrow mb-2">Achievements</div>
          <ul className="space-y-1.5 text-sm">
            {ACHIEVEMENTS.map((x) => {
              const got = !!profile.achievements[x.id]
              const isNew = fresh.includes(x.id)
              return (
                <li key={x.id} className={`flex items-start gap-2 ${got ? 'text-paper' : 'text-fog/40'}`}>
                  <span className={got ? 'text-brass' : ''}>{got ? '★' : '☆'}</span>
                  <span>
                    {x.name} {isNew && <span className="ml-1 rounded-sm bg-brass/20 px-1.5 text-[10px] uppercase tracking-widest text-brass">new</span>}
                    <span className="block text-[11px] text-fog">{x.how}</span>
                  </span>
                </li>
              )
            })}
          </ul>
        </div>
      </div>

      {verdict && (
        <div className="mt-10 grid gap-10 lg:grid-cols-[320px_1fr]">
          <motion.div initial={{ rotate: -6, opacity: 0 }} animate={{ rotate: -2, opacity: 1 }} transition={{ delay: 0.4 }} className="self-start bg-[#efe9dc] p-3 pb-8 shadow-2xl">
            <div className="relative">
              <Portrait name={verdict.culprit} className="w-full" mood="red" />
              <span className="stamp absolute bottom-4 right-4 bg-black/20 text-lg !text-[#ff6b5e]">{ending === 'released' ? 'Released' : 'Guilty'}</span>
            </div>
            <div className="mt-3 text-center font-type text-lg text-[#2a2318]">{verdict.culprit_full}</div>
          </motion.div>

          <div className="space-y-8">
            {(ending === 'airtight' || ending === 'arrest') && (
              <div className="paper p-8 font-type text-[16px] leading-relaxed">
                <div className="mb-3 text-xs uppercase tracking-widest text-[#7a5a2a]">Confession</div>
                <Typewriter text={verdict.confession} speed={20} />
              </div>
            )}
            <div className="glass p-6">
              <div className="eyebrow mb-3">What really happened</div>
              <div className="grid grid-cols-4 gap-3 text-center text-sm">
                {verdict.timeline.map((t) => (
                  <div key={t.time} className={`border p-3 ${t.time === g.crime_time ? 'border-crimson/60 bg-[#8f1d1d]/15' : 'border-brass/15'}`}>
                    <div className="font-display text-xl text-paper">{t.time}</div>
                    <div className="mt-1 text-paper/90">{roomName(t.room)}</div>
                    {t.claimed !== t.room && <div className="mt-1 text-[11px] text-crimson">claimed: {roomName(t.claimed)}</div>}
                  </div>
                ))}
              </div>
            </div>
            <div className="glass p-6 font-type text-[13px]">
              <div className="eyebrow mb-3">The proof, step by step</div>
              <WhyTree why={verdict.explanation} game={g} />
            </div>
          </div>
        </div>
      )}

      <div className="mt-10 flex flex-wrap justify-center gap-3">
        {(ending === 'airtight' || ending === 'arrest') && (
          <button className="btn btn-blood" onClick={() => nav('/chase')}>They're running · stop them</button>
        )}
        <button className="btn" onClick={download}>Download the case report</button>
        <button className="btn" onClick={() => { reset(); nav('/') }}>New case</button>
      </div>
    </div>
  )
}
