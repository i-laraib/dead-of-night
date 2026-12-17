import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import EvidenceCard from '../components/EvidenceCard'
import { api, BACKEND_HINT } from '../lib/api'
import type { Clue, RoomId } from '../lib/api'
import { assignClues } from '../three/assign'
import { ROOMS3D } from '../three/rooms'
import type { Room3D, Spot } from '../three/types'
import World from '../three/World'
import type { SpotState } from '../three/World'
import { fpEmit, useWorld } from '../three/worldStore'
import Tutorial from '../components/Tutorial'
import Keypad from '../components/Keypad'
import CCTV from '../components/CCTV'
import { codeFor, codeSpots } from '../three/safes'
import { useSettings } from '../store/settings'
import { clockText, COST, DAWN_MIN, POWER_FAIL_MIN, useGame } from '../store/game'

export default function Room() {
  const { id } = useParams<{ id: RoomId }>()
  const nav = useNavigate()
  const from = (useLocation().state as { from?: string } | null)?.from
  const { game, roomClues, cacheRoom, clues, find, searched, search, spend, minutes, opened, open: openSafe, codes, learnCode } = useGame()
  const locked = useWorld((s) => s.locked)
  const hud = useSettings((s) => s.hud)
  const setSettings = useSettings((s) => s.set)
  const g = game!
  const room = g.rooms.find((r) => r.id === id)
  const room3d = room ? ROOMS3D[g.location.id][room.id] : null
  const list = room ? roomClues[room.id] : undefined
  const near = useWorld((s) => s.near)
  const [open, setOpen] = useState<{ clue: Clue; fresh: boolean } | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [torch, setTorch] = useState(true)
  const [note, setNote] = useState<NonNullable<Room3D['notes']>[number] | null>(null)
  const [keypad, setKeypad] = useState<Spot | null>(null)
  const [cctv, setCctv] = useState(false)

  const visit = useGame((s) => s.visit)
  useEffect(() => {
    if (room) visit(room.id)
  }, [room, visit])

  useEffect(() => {
    if (!room || list) return
    api.room(g.game_id, room.id).then((l) => cacheRoom(room.id, l)).catch(() => setError(BACKEND_HINT))
  }, [room, list, g.game_id, cacheRoom])

  const outNow = g.location.id === 'manor' && minutes >= POWER_FAIL_MIN
  const [wasOut, setWasOut] = useState(outNow)
  if (outNow !== wasOut) {
    setWasOut(outNow)
    if (outNow) setToast('The generator coughs and dies. The house goes dark.')
  }
  const prevOut = useRef(outNow)
  useEffect(() => {
    if (outNow && !prevOut.current) {
      fpEmit('power')
      useGame.getState().log('The generator failed. The house is dark.')
    }
    prevOut.current = outNow
  }, [outNow])

  useEffect(() => {
    if (!toast) return
    const t = window.setTimeout(() => setToast(null), 2200)
    return () => window.clearTimeout(t)
  }, [toast])

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'INPUT') return
      const k = e.key.toLowerCase()
      if (k === 'f') {
        setTorch((t) => !t)
        fpEmit('torch')
      }
      if (k === 'h') setSettings({ hud: !useSettings.getState().hud })
      if (e.key === 'Escape') {
        setOpen(null)
        setNote(null)
      }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [setSettings])

  const scraps = useMemo(() => (room ? codeSpots(g.seed, g.location.id, room.id) : {}), [g.seed, g.location.id, room])
  const hidden = useMemo(
    () => (room3d && list ? assignClues(room3d, list, g.seed, room!.id, Object.keys(scraps)) : {}),
    [room3d, list, g.seed, room, scraps],
  )

  const spotState = useMemo(() => {
    const out: Record<string, SpotState> = {}
    if (!room3d || !room) return out
    for (const s of room3d.spots) {
      const cs = hidden[s.id] ?? []
      out[s.id] = {
        searched: !!searched[`${room.id}:${s.id}`],
        hasClue: cs.length > 0,
        clueTaken: cs.length > 0 && cs.every((c) => clues[c.id]),
        locked: s.kind === 'safe' && !opened[`${room.id}:${s.id}`] ? 'code' : null,
        label: s.label,
      }
    }
    return out
  }, [room3d, room, hidden, searched, clues, opened])

  const onSpot = useCallback(
    (s: Spot) => {
      if (!room || open) return
      const key = `${room.id}:${s.id}`
      if (s.kind === 'safe' && !opened[key]) {
        setKeypad(s)
        return
      }
      if (scraps[s.id]) {
        const sr = scraps[s.id]
        if (!searched[key]) {
          search(key)
          spend(COST.search)
        }
        const code = codeFor(g.seed, sr)
        learnCode(sr, code)
        const where = g.rooms.find((r) => r.id === sr)?.name ?? sr
        window.setTimeout(
          () =>
            setNote({
              id: 'scrap',
              p: [0, 0, 0],
              label: '',
              title: 'A scrap of paper',
              text: `Four digits pencilled on the back of a torn envelope, pressed hard enough to dent the paper:\n\n${code.split('').join('  ')}\n\nUnderneath, smaller: "${where}. Behind the panel."\n\nWritten into your notebook.`,
            }),
          350,
        )
        return
      }
      const cs = hidden[s.id] ?? []
      if (!searched[key]) {
        search(key)
        spend(COST.search)
      }
      if (cs.length === 0) {
        setToast(['Nothing here.', 'Nothing of interest.', 'Just dust.', 'Empty.'][s.id.length % 4])
        return
      }
      const fresh = cs.find((c) => !useGame.getState().clues[c.id])
      cs.forEach((c) => find(c))
      if (fresh && fresh.kind !== 'herring') window.dispatchEvent(new Event('discovery'))
      window.setTimeout(() => setOpen({ clue: fresh ?? cs[0], fresh: !!fresh }), 450)
    },
    [room, open, hidden, searched, search, find, spend, opened, scraps, g, learnCode],
  )

  const onDoor = useCallback(
    (to: RoomId) => {
      spend(COST.walk)
      nav(`/room/${to}`, { state: { from: room?.id } })
    },
    [nav, spend, room],
  )

  const powerOut = outNow
  const onNote = useCallback((n: NonNullable<Room3D['notes']>[number]) => {
    if (open) return
    if (n.id === 'wall') setCctv(true)
    else setNote(n)
  }, [open])

  if (!room || !room3d) return <div className="p-10 text-fog">No such room.</div>

  const found = (list ?? []).filter((c) => clues[c.id]).length
  const total = list?.length ?? room.clue_count
  const allFound = Object.keys(clues).length
  const doorNames = Object.fromEntries(g.rooms.map((r) => [r.id, r.name]))
  const bodySearched = !!searched[`${room.id}:body`]
  const objective = room.extra
    ? 'Staff only. Nothing was left here, but read what the staff wrote down.'
    : room.id === g.crime_room && !bodySearched
      ? 'Examine the body'
      : found < total
        ? 'Search the room. Most places hide nothing.'
        : 'Nothing more here. Try another room, or question the suspects.'
  const late = DAWN_MIN - minutes <= 30
  const paused = !!open || !!note || !!keypad || cctv

  return (
    <div className="relative h-full w-full overflow-hidden bg-black">
      <div className="absolute inset-0">
        <World room={room3d} roomKey={room.id} doorNames={doorNames} spotState={spotState} onSpot={onSpot} onDoor={onDoor} onNote={onNote} storm={g.location.id === 'manor'} powerOut={powerOut} torch={torch} paused={paused} from={from} />
      </div>

      {/* crosshair */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
        <div className={`rounded-full transition-all duration-150 ${near ? 'h-3 w-3 border-2 border-brass' : 'h-1.5 w-1.5 bg-paper/70'}`} />
      </div>

      {/* interaction prompt */}
      <AnimatePresence>
        {near && !open && (
          <motion.div key={near.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="pointer-events-none absolute left-1/2 top-[56%] -translate-x-1/2">
            <div className="flex items-center gap-3 rounded-sm bg-black/55 px-4 py-2 backdrop-blur-sm">
              <kbd className="rounded border border-brass/60 px-2 py-0.5 font-sans text-xs text-brass">E</kbd>
              <span className="font-display text-xl text-paper">{near.label}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* HUD */}
      <AnimatePresence>
        {hud && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="pointer-events-none absolute inset-0">
            <div className="absolute left-6 top-5">
              <div className="eyebrow">{g.location.name}</div>
              <h1 className="font-display text-4xl text-paper drop-shadow-lg">
                {room.name} {room.id === g.crime_room && <span className="ml-2 align-middle text-sm uppercase tracking-[0.25em] text-crimson">Crime scene</span>}
              </h1>
              <div className="mt-2 flex items-center gap-2 text-sm text-paper/90">
                <span className="inline-block h-2 w-2 rotate-45 bg-brass" /> {objective}
              </div>
              {powerOut && (
                <div className="mt-1 flex items-center gap-2 text-sm text-crimson/90">
                  <span className="inline-block h-2 w-2 rotate-45 bg-crimson" /> The power is out. Candles, the fire and your torch are all the light left.
                </div>
              )}
            </div>
            <div className="absolute right-6 top-5 flex items-start gap-3">
              <div className="rounded-sm bg-black/50 px-4 py-2 text-right backdrop-blur-sm">
                <div className={`font-type text-2xl ${late ? 'text-crimson' : 'text-paper'}`}>{clockText(minutes)}</div>
                <div className="text-[10px] uppercase tracking-[0.2em] text-fog">{g.location.id === 'manor' && !powerOut ? 'Generator · ' : ''}Dawn at 07:00</div>
              </div>
              <div className="rounded-sm bg-black/50 px-4 py-2 text-right backdrop-blur-sm">
                <div className="font-type text-2xl text-paper"><span className="text-brass">{found}</span>/{total}</div>
                <div className="text-[10px] uppercase tracking-[0.2em] text-fog">Evidence here · {allFound} total</div>
              </div>
              <div className="rounded-sm bg-black/50 px-4 py-2 text-right backdrop-blur-sm">
                <div className={`font-type text-2xl ${torch ? 'text-brass' : 'text-fog/50'}`}>{torch ? 'ON' : 'OFF'}</div>
                <div className="text-[10px] uppercase tracking-[0.2em] text-fog">Torch · F</div>
              </div>
            </div>
            <div className="pointer-events-auto absolute bottom-5 right-6 flex gap-2">
              {[
                ['/map', 'Floor plan'],
                ['/suspects', 'Suspects'],
                ['/evidence', 'Case file'],
                ['/corkboard', 'Corkboard'],
                ['/board', 'Deductions'],
                ['/accuse', 'Accuse'],
              ].map(([to, label]) => (
                <Link key={to} to={to} className={`rounded-sm bg-black/55 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.2em] backdrop-blur-sm ${to === '/accuse' ? 'text-crimson hover:text-paper' : 'text-fog hover:text-paper'}`}>
                  {label}
                </Link>
              ))}
            </div>
            <div className="absolute bottom-5 left-6 text-[11px] uppercase tracking-[0.2em] text-fog/70">
              WASD move · Shift run · Mouse look · E search · F torch · Right mouse zoom · Tab notebook · H hide HUD · Esc free mouse
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <Tutorial />

      {/* click to play */}
      <AnimatePresence>
        {!locked && !open && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="pointer-events-none absolute left-1/2 top-[38%] -translate-x-1/2 text-center">
            <div className="rounded-sm bg-black/50 px-6 py-3 backdrop-blur-sm">
              <div className="font-display text-2xl text-paper">Click to look around</div>
              <div className="mt-1 text-[11px] uppercase tracking-[0.2em] text-fog">or drag with the mouse · Esc gives the mouse back</div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="pointer-events-none absolute left-1/2 top-[30%] -translate-x-1/2 font-display text-2xl italic text-paper/80 drop-shadow-lg">
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      {error && <div className="glass absolute bottom-16 right-6 p-3 font-type text-sm text-crimson">{error}</div>}

      <AnimatePresence>
        {open && <EvidenceCard clue={open.clue} roomName={room.name} fresh={open.fresh} onClose={() => setOpen(null)} />}
      </AnimatePresence>

      <AnimatePresence>{cctv && <CCTV onClose={() => setCctv(false)} />}</AnimatePresence>

      <AnimatePresence>
        {keypad && (
          <Keypad
            title={`${room.name} · Safe`}
            known={codes[room.id]}
            onClose={() => setKeypad(null)}
            onTry={(code) => {
              spend(COST.safe)
              const ok = code === codeFor(g.seed, room.id)
              if (ok) {
                const s = keypad
                openSafe(`${room.id}:${s.id}`)
                window.setTimeout(() => {
                  setKeypad(null)
                  const cs = hidden[s.id] ?? []
                  if (cs.length === 0) {
                    setToast('The safe is empty apart from some old letters.')
                    return
                  }
                  const fresh = cs.find((c) => !useGame.getState().clues[c.id])
                  cs.forEach((c) => find(c))
                  setOpen({ clue: fresh ?? cs[0], fresh: !!fresh })
                }, 900)
              }
              return ok
            }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {note && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-30 grid place-items-center bg-black/60 p-6 backdrop-blur-[2px]" onClick={() => setNote(null)}>
            <motion.div
              initial={{ y: 30, rotate: -2, opacity: 0 }}
              animate={{ y: 0, rotate: -0.6, opacity: 1 }}
              exit={{ y: 20, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-lg bg-[#e9e0c9] px-8 py-7 text-[#2a2218] shadow-[0_30px_80px_rgba(0,0,0,.7)]"
              style={{ backgroundImage: 'repeating-linear-gradient(transparent 0 27px, rgba(80,110,160,.18) 27px 28px)' }}
            >
              <div className="font-type text-[11px] uppercase tracking-[0.25em] text-[#7a1a14]">{room.name}</div>
              <h3 className="mt-1 font-display text-3xl">{note.title}</h3>
              <p className="mt-3 whitespace-pre-line font-type text-[15px] leading-7">{note.text.replace('{guests}', g.suspects.map((x) => x.name).join(', '))}</p>
              <button className="mt-6 border border-[#2a2218]/40 px-4 py-1.5 font-type text-xs uppercase tracking-widest hover:bg-[#2a2218]/10" onClick={() => setNote(null)}>
                Put it down · Esc
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
