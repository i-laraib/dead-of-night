import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Link, useParams } from 'react-router-dom'
import Portrait from '../components/Portrait'
import Typewriter from '../components/Typewriter'
import { api, BACKEND_HINT } from '../lib/api'
import type { Clue, TraitCat } from '../lib/api'
import { COST, PATIENCE, hasFact, initialsOf, sightings, useGame } from '../store/game'
import { parseQuestion } from '../lib/interrogate'

type Line = { who: 'you' | 'them' | 'note'; text: string; tone?: 'lie' | 'ok' }

const CRACKS = [
  'They look away. "Alright. I was in the {room}. I didn\'t want you getting the wrong idea."',
  'A long silence. "...Fine. The {room}. But that doesn\'t mean anything."',
  '"I must have been confused about the time. Yes. The {room}." Their hands are shaking.',
]

const OBSERVE: { cat: TraitCat; ask: string; note: (v: string) => string }[] = [
  { cat: 'shoe', ask: 'Glance at their shoes', note: (v) => `You note their shoes: size ${v}.` },
  { cat: 'fabric', ask: 'Study their coat', note: (v) => `Their coat is ${v}.` },
  { cat: 'scent', ask: 'Lean in closer', note: (v) => `They smell faintly of ${v}.` },
  { cat: 'hand', ask: 'Ask for a written statement', note: (v) => `Their handwriting is ${v}.` },
]
export const TRAIT_NAME: Record<TraitCat, string> = { shoe: 'Shoe size', fabric: 'Coat', scent: 'Scent', hand: 'Handwriting', initials: 'Initials' }

export default function Interrogation() {
  const { name } = useParams()
  const st = useGame()
  const { game, interviews, saveInterview, clues, asked, ask, confronted, confront, observed, observe, patience, drainPatience, spend } = st
  const g = game!
  const s = g.suspects.find((x) => x.name === name)
  const iv = name ? interviews[name] : undefined
  const [log, setLog] = useState<Line[]>([])
  const [typing, setTyping] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [q, setQ] = useState('')
  const end = useRef<HTMLDivElement>(null)
  const roomName = (id: string) => g.rooms.find((r) => r.id === id)?.name ?? id
  const left = name ? patience[name] ?? PATIENCE : 0

  useEffect(() => {
    if (!name || iv) return
    api.interrogate(g.game_id, name).then(saveInterview).catch(() => setError(BACKEND_HINT))
  }, [name, iv, g.game_id, saveInterview])

  // rebuild the transcript from what was already asked
  useEffect(() => {
    if (!iv || !name) return
    const lines: Line[] = []
    for (const slot of asked[name] ?? []) {
      const stt = iv.statements.find((x) => x.slot === slot)!
      lines.push({ who: 'you', text: `Where were you at ${stt.time}?` }, { who: 'them', text: `"${stt.text}"` })
    }
    for (const o of OBSERVE) {
      const v = observed[name]?.[o.cat]
      if (v) lines.push({ who: 'note', text: o.note(v) })
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLog(lines)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [iv])

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [log])

  if (!s) return <div className="p-10 text-fog">Unknown suspect.</div>

  const say = (lines: Line[]) => {
    setTyping(lines[lines.length - 1]?.who === 'them')
    setLog((l) => [...l, ...lines])
  }

  const tired = left <= 0
  const motiveClue = Object.values(clues).find((c) => c.facts.some((f) => f[0] === 'has_motive' && f[1] === s.name))
  const confrontables: { slot: number; time: string; claim: string; clue: Clue; room: string }[] = []
  const consistent: Record<number, Clue> = {}
  for (const slot of asked[s.name] ?? []) {
    const stt = iv?.statements.find((x) => x.slot === slot)
    if (!stt) continue
    for (const ev of sightings(st, s.name, slot)) {
      if (ev.room !== stt.room && !confronted[s.name]?.includes(slot)) confrontables.push({ slot, time: stt.time, claim: stt.room, clue: ev.clue, room: ev.room })
      if (ev.room === stt.room) consistent[slot] = ev.clue
    }
  }

  async function doObserve(cat: TraitCat) {
    if (!name || tired) return
    try {
      const { value } = await api.observe(g.game_id, name, cat)
      observe(name, cat, value)
      drainPatience(name)
      spend(COST.observe)
      const o = OBSERVE.find((x) => x.cat === cat)!
      say([{ who: 'you', text: o.ask + '.' }, { who: 'note', text: o.note(value) }])
    } catch {
      setError(BACKEND_HINT)
    }
  }

  function askSlot(slot: number) {
    const stt = iv?.statements.find((x) => x.slot === slot)
    if (!stt || !s) return
    if (asked[s.name]?.includes(slot)) {
      say([{ who: 'them', text: `"I've told you already. ${stt.text}"` }])
      return
    }
    ask(s.name, slot)
    drainPatience(s.name)
    spend(COST.question)
    say([{ who: 'them', text: `"${stt.text}"` }])
  }

  function doConfront(c: (typeof confrontables)[number]) {
    confront(s!.name, c.slot)
    say([{ who: 'you', text: `You said ${roomName(c.claim)} at ${c.time}. Then explain this: ${c.clue.title.toLowerCase()}.` }, { who: 'them', text: CRACKS[c.slot % 3].replace('{room}', roomName(c.room)), tone: 'lie' }])
  }

  const knowsAccess = hasFact(clues, (f) => f[0] === 'has_access' && f[1] === s.name)

  function freeText(e: React.FormEvent) {
    e.preventDefault()
    const text = q.trim()
    if (!text || typing || !s) return
    setQ('')
    setLog((l) => [...l, { who: 'you', text }])
    const intent = parseQuestion(text, {
      times: g.times,
      crimeTime: g.crime_time,
      others: g.suspects.filter((x) => x.name !== s.name).map((x) => x.name),
      victim: g.location.victim.name.split(' ').slice(-1)[0],
      clues: Object.values(clues).map((c) => ({ id: c.id, title: c.title })),
    })
    const free = intent.kind === 'unknown' || intent.kind === 'greet' || intent.kind === 'alibi-when' || intent.kind === 'evidence'
    if (tired && !free) {
      say([{ who: 'them', text: '"I\'ve said all I\'m going to say. Talk to my lawyer."' }])
      return
    }
    switch (intent.kind) {
      case 'alibi':
        return askSlot(intent.slot)
      case 'alibi-when':
        return say([{ who: 'them', text: `"Which time do you mean? I can't account for every minute of the night."` }, { who: 'note', text: `Try asking about ${Object.values(g.times).join(', ')}.` }])
      case 'observe':
        if (observed[s.name]?.[intent.cat]) return say([{ who: 'note', text: OBSERVE.find((o) => o.cat === intent.cat)!.note(observed[s.name]![intent.cat]!) + ' (already noted)' }])
        setLog((l) => l.slice(0, -1))
        return void doObserve(intent.cat)
      case 'motive':
        drainPatience(s.name)
        spend(COST.question)
        return say([{ who: 'them', text: motiveClue ? `"${s.denial} ...Yes, I knew about that. It changes nothing."` : `"${s.denial}"` }])
      case 'key':
        drainPatience(s.name)
        spend(COST.question)
        return say([{ who: 'them', text: knowsAccess ? `"Yes, I had a ${g.location.keyword}. So did others. Check your little list."` : `"A ${g.location.keyword}? Why would I need one of those?"` }])
      case 'other':
        drainPatience(s.name)
        spend(COST.question)
        return say([{ who: 'them', text: [`"${intent.name}? Ask them yourself. I'm not here to do your job."`, `"I barely spoke to ${intent.name} all night."`, `"If you want my opinion, keep an eye on ${intent.name}. That's all I'll say."`][intent.name.length % 3] }])
      case 'victim':
        drainPatience(s.name)
        spend(COST.question)
        return say([{ who: 'them', text: `"Everyone in this building had some reason to dislike ${g.location.victim.name}. That doesn't make us all murderers."` }])
      case 'evidence': {
        const c = confrontables.find((x) => x.clue.id === intent.clueId)
        if (c) return doConfront(c)
        const clue = clues[intent.clueId]
        return say([{ who: 'them', text: `"${clue?.title ?? 'That'}? I don't see what that has to do with me."` }, { who: 'note', text: 'Nothing ties that to their story yet. Match a trait to them first, and ask where they were at that time.' }])
      }
      case 'accuse':
        drainPatience(s.name)
        drainPatience(s.name)
        return say([{ who: 'them', text: '"How dare you. If you had proof, you\'d have arrested me already."', tone: 'lie' }])
      case 'greet':
        return say([{ who: 'them', text: '"Let\'s get this over with, Detective."' }])
      default:
        return say([{ who: 'them', text: '"I don\'t follow you, Detective."' }, { who: 'note', text: 'Ask about a time (02:14), their shoes, coat, scent or handwriting, a key, a motive, another guest, or a piece of evidence.' }])
    }
  }

  const contradictions = [
    ...(confronted[s.name] ?? []).map((slot) => ({ slot, done: true as const })),
    ...confrontables.map((c) => ({ slot: c.slot, done: false as const, c })),
  ]

  return (
    <div className="mx-auto grid h-full max-w-7xl gap-8 px-6 py-8 lg:grid-cols-[400px_1fr]">
      <div className="relative">
        <Link to="/suspects" className="text-xs uppercase tracking-[0.25em] text-fog hover:text-paper">← All suspects</Link>
        <div className="relative mt-4 overflow-hidden bg-black">
          <svg viewBox="0 0 400 120" className="absolute left-0 right-0 top-0 z-10 w-full">
            <line x1="200" y1="0" x2="200" y2="40" stroke="#333" strokeWidth="2" />
            <path d="M160 70 L240 70 L220 40 L180 40Z" fill="#1d1f24" />
            <ellipse cx="200" cy="70" rx="40" ry="6" fill="#ffe2a8" opacity="0.8" />
          </svg>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.2 }}>
            <Portrait name={s.name} className="w-full" mood={confronted[s.name]?.length ? 'red' : tired ? 'dim' : 'neutral'} />
          </motion.div>
          <div className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(ellipse at 50% 10%, rgba(255,226,168,.18), transparent 45%), linear-gradient(to top, rgba(0,0,0,.85), transparent 40%)' }} />
          <div className="absolute bottom-0 left-0 right-0 p-5">
            <div className="font-display text-3xl text-paper">{s.full}</div>
            <div className="eyebrow mt-1">{s.role} · {s.age}</div>
          </div>
        </div>
        <div className="mt-4">
          <div className="flex items-center justify-between text-xs text-fog">
            <span>Patience</span>
            <span className={tired ? 'text-crimson' : ''}>{tired ? 'Refuses to say more' : `${left} / ${PATIENCE}`}</span>
          </div>
          <div className="mt-1 flex gap-1">
            {Array.from({ length: PATIENCE }).map((_, i) => <div key={i} className={`h-1.5 flex-1 ${i < left ? 'bg-brass' : 'bg-ash'}`} />)}
          </div>
        </div>
        <div className="glass mt-4 p-4">
          <div className="eyebrow mb-2">Dossier</div>
          <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-sm">
            {(['initials', 'shoe', 'fabric', 'scent', 'hand'] as TraitCat[]).map((c) => (
              <div key={c} className="contents">
                <dt className="text-fog">{TRAIT_NAME[c]}</dt>
                <dd className="text-paper">{c === 'initials' ? initialsOf(s.full) : observed[s.name]?.[c] ?? <span className="text-fog/40">unknown</span>}</dd>
              </div>
            ))}
          </dl>
          {knowsAccess && <p className="mt-2 text-xs text-brass">Holds a {g.location.keyword} to the crime scene.</p>}
        </div>
        <div className="glass mt-4 p-4">
          <div className="eyebrow mb-2">Contradictions</div>
          {contradictions.length === 0 ? (
            <p className="text-xs text-fog">None yet. When evidence you can tie to them puts them somewhere other than where they said, it shows up here.</p>
          ) : (
            <ul className="space-y-1.5 text-sm">
              {contradictions.map((x) => (
                <li key={x.slot + String(x.done)} className={x.done ? 'text-crimson' : 'text-paper'}>
                  {g.times[x.slot]} · {x.done ? 'caught lying, story changed' : `claims ${roomName(x.c.claim)}, evidence says ${roomName(x.c.room)}`}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="flex min-h-[560px] flex-col">
        <div className="eyebrow">Interview transcript</div>
        <div className="glass mt-3 flex-1 overflow-y-auto p-6 font-type text-[15px] leading-relaxed">
          {log.length === 0 && <p className="text-fog/70">The suspect sits under the lamp, waiting. Every question costs time, and their patience is limited. Choose carefully.</p>}
          {log.map((l, i) => {
            const last = i === log.length - 1
            const cls = l.who === 'you' ? 'text-brass' : l.who === 'note' ? 'italic text-fog' : l.tone === 'lie' ? 'text-[#ff8a7e]' : 'text-paper'
            return (
              <div key={i} className={`mb-4 ${cls}`}>
                <span className="mr-2 text-[11px] uppercase not-italic tracking-widest opacity-60">{l.who === 'you' ? 'You' : l.who === 'note' ? 'Observed' : s.name}</span>
                {l.who === 'them' && last && typing ? <Typewriter text={l.text} speed={22} onDone={() => setTyping(false)} className="inline" /> : <span>{l.text}</span>}
              </div>
            )
          })}
          <div ref={end} />
          {error && <p className="text-crimson">{error}</p>}
        </div>

        <form onSubmit={freeText} className="mt-3 flex gap-2">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            disabled={typing}
            placeholder={tired ? 'They have stopped talking. You can still show them evidence.' : 'Type a question… e.g. "Where were you at 02:14?" or "Explain the cufflink."'}
            className="flex-1 rounded-sm border border-brass/25 bg-black/50 px-4 py-3 font-type text-[15px] text-paper placeholder:text-fog/50 focus:border-brass/60 focus:outline-none"
          />
          <button className="btn !px-5" disabled={typing || !q.trim()}>Ask</button>
        </form>
        <div className="mt-4 eyebrow !text-fog">Ask · {COST.question} min each</div>
        <div className="mt-2 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
          {iv?.statements.map((stt) => {
            const done = asked[s.name]?.includes(stt.slot)
            return (
              <button
                key={stt.slot}
                disabled={typing || done || tired}
                onClick={() => {
                  ask(s.name, stt.slot)
                  drainPatience(s.name)
                  spend(COST.question)
                  say([{ who: 'you', text: `Where were you at ${stt.time}?` }, { who: 'them', text: `"${stt.text}"` }])
                }}
                className={`btn !px-3 !py-3 !text-[11px] ${stt.time === g.crime_time ? 'btn-blood' : ''}`}
              >
                {done ? `✓ ${stt.time} · ${roomName(stt.room)}` : `Where were you at ${stt.time}?`}
                {done && consistent[stt.slot] && <span className="mt-1 block text-[9px] normal-case tracking-normal text-brass">matches evidence</span>}
              </button>
            )
          })}
        </div>
        <div className="mt-3 eyebrow !text-fog">Observe · {COST.observe} min each</div>
        <div className="mt-2 flex flex-wrap gap-2">
          {OBSERVE.map((o) => (
            <button key={o.cat} disabled={typing || tired || !!observed[s.name]?.[o.cat]} className="btn !py-2 !text-[11px]" onClick={() => doObserve(o.cat)}>
              {observed[s.name]?.[o.cat] ? `✓ ${TRAIT_NAME[o.cat]}` : o.ask}
            </button>
          ))}
          {motiveClue && (
            <button disabled={typing || tired} className="btn btn-blood !py-2 !text-[11px]" onClick={() => { drainPatience(s.name); say([{ who: 'you', text: `What about this? (${motiveClue.title})` }, { who: 'them', text: `"${s.denial} ...Yes, I knew about that. It changes nothing."` }]) }}>
              Show them the motive
            </button>
          )}
          {confrontables.map((c) => (
            <button
              key={c.slot + c.clue.id}
              disabled={typing}
              className="btn btn-blood !py-2 !text-[11px]"
              onClick={() => doConfront(c)}
            >
              Confront: {c.time} — {c.clue.title}
            </button>
          ))}
        </div>
        <p className="mt-3 text-xs text-fog/70">
          Clues describe a shoe size, a scent, a coat or handwriting, not a name. Observe suspects to learn their traits. When a clue matches someone and contradicts their story, a <span className="text-crimson">Confront</span> button appears. Confronting costs no patience.
        </p>
      </div>
    </div>
  )
}
