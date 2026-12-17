import { lazy, Suspense, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import ErrorBoundary from '../components/ErrorBoundary'
import Settings from '../components/Settings'
import { api, BACKEND_HINT } from '../lib/api'
import type { Difficulty, LocationId } from '../lib/api'
import { useProfile } from '../store/profile'
import { ACHIEVEMENTS } from '../lib/assessment'
import { useGame } from '../store/game'
import { HotelArt, ManorArt } from './LocationArt'

const MenuBackdrop = lazy(() => import('../three/MenuBackdrop'))

const CASES: { id: LocationId; name: string; tagline: string; detail: string; Art: () => React.ReactElement }[] = [
  { id: 'manor', name: 'Ravenmoor Manor', tagline: 'A country house. A storm. A locked study.', detail: 'Six rooms · storm · power cut at 02:14', Art: ManorArt },
  { id: 'hotel', name: 'The Meridian Hotel', tagline: 'Seventh floor. Suite 714. Do not disturb.', detail: 'Six rooms · city blackout · 02:14', Art: HotelArt },
]

type Panel = 'menu' | 'cases' | 'how' | 'awards'

const HOW = [
  ['Explore', 'Walk each room. Drawers, rugs, paintings and coats can all hide something, but most hide nothing. Searching costs time.'],
  ['Read the traces', 'Clues name a shoe size, a scent, a coat fabric, handwriting or initials, never a name. Inspect them closely.'],
  ['Question', 'Ask suspects where they were, and observe them to learn their traits. Push too hard and they stop talking.'],
  ['Connect', 'Match traces to people on the board. A sighting that contradicts a statement is a lie.'],
  ['Accuse before dawn', 'The case goes cold at 07:00. Name the killer, their motive and your evidence.'],
]

export default function Title() {
  const { game, startGame } = useGame()
  const profile = useProfile()
  const nav = useNavigate()
  const [panel, setPanel] = useState<Panel>('menu')
  const [settings, setSettings] = useState(false)
  const [loading, setLoading] = useState<LocationId | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [difficulty, setDifficulty] = useState<Difficulty>('standard')

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setPanel('menu')
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [])

  async function open(id: LocationId) {
    setLoading(id)
    setError(null)
    try {
      startGame(await api.newGame(id, undefined, difficulty))
      nav('/briefing')
    } catch {
      setError(BACKEND_HINT)
    } finally {
      setLoading(null)
    }
  }

  const item = 'group flex items-baseline justify-center gap-4 py-1.5 font-display text-3xl text-paper/80 transition hover:text-paper md:text-4xl'

  return (
    <div className="relative h-full overflow-hidden">
      {/* 3D office behind the menu */}
      <div className="absolute inset-0">
        <ErrorBoundary label="menu-3d" compact>
          <Suspense fallback={<div className="h-full w-full bg-ink" />}>
            <MenuBackdrop />
          </Suspense>
        </ErrorBoundary>
      </div>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(7,8,11,0.88)_0%,rgba(7,8,11,0.6)_55%,rgba(7,8,11,0.92)_100%)]" />

      <div className="relative flex h-full flex-col items-center justify-center gap-6 overflow-y-auto px-6 py-6 text-center">
        <motion.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.4 }} className="flex flex-col items-center">
          <div className="eyebrow mb-4">A smart crime-solving game driven by AI reasoning</div>
          <h1 className="title-xl flicker text-6xl leading-[0.9] text-paper md:text-8xl">Dead of Night</h1>
          <p className="mt-4 max-w-xl font-display text-xl italic text-fog md:text-2xl">Search the scene, break the alibis, catch the killer before dawn.</p>
        </motion.div>

        <div className="w-full">
          <AnimatePresence mode="wait">
            {panel === 'menu' && (
              <motion.nav key="menu" initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} className="flex flex-col items-center" aria-label="Main menu">
                {game && (
                  <button className={item} onClick={() => nav('/map')}>
                    <span className="text-sm text-brass">I</span>Continue
                    <span className="font-sans text-xs uppercase tracking-[0.2em] text-fog">{game.location.name} · case #{game.seed}</span>
                  </button>
                )}
                <button className={item} onClick={() => setPanel('cases')}><span className="text-sm text-brass">{game ? 'II' : 'I'}</span>New case</button>
                <button className={item} onClick={() => setPanel('how')}><span className="text-sm text-brass">{game ? 'III' : 'II'}</span>How to play</button>
                <button className={item} onClick={() => setPanel('awards')}><span className="text-sm text-brass">{game ? 'IV' : 'III'}</span>Achievements</button>
                <button className={item} onClick={() => nav('/lab')}><span className="text-sm text-brass">{game ? 'V' : 'IV'}</span>Under the hood</button>
                <button className={item} onClick={() => setSettings(true)}><span className="text-sm text-brass">{game ? 'VI' : 'V'}</span>Settings</button>
              </motion.nav>
            )}

            {panel === 'cases' && (
              <motion.div key="cases" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }} className="mx-auto w-full max-w-4xl">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <button className="text-xs uppercase tracking-[0.25em] text-fog hover:text-paper" onClick={() => setPanel('menu')}>← Back</button>
                  <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.2em]" title="A genetic algorithm decides how much evidence the killer leaves behind">
                    <span className="text-fog">Evidence</span>
                    {(['standard', 'hard'] as Difficulty[]).map((d) => (
                      <button key={d} onClick={() => setDifficulty(d)} className={`border px-3 py-1.5 ${difficulty === d ? 'border-brass bg-brass/10 text-paper' : 'border-brass/20 text-fog hover:text-paper'}`}>
                        {d === 'standard' ? 'Standard' : 'Scarce'}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid gap-5 md:grid-cols-2">
                  {CASES.map(({ id, name, tagline, detail, Art }, i) => (
                    <motion.button
                      key={id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.12 }}
                      onClick={() => open(id)}
                      disabled={loading !== null}
                      className="group glass relative overflow-hidden text-left backdrop-blur-md transition-all duration-500 hover:-translate-y-1 hover:border-brass/60"
                    >
                      <div className="relative h-[clamp(90px,20vh,160px)] overflow-hidden">
                        <div className="h-full w-full transition-transform duration-[2s] group-hover:scale-105"><Art /></div>
                        <div className="absolute inset-0 bg-gradient-to-t from-[#0c0d11] via-transparent to-transparent" />
                      </div>
                      <div className="p-4">
                        <div className="eyebrow">Case file · {i === 0 ? 'I' : 'II'}</div>
                        <h2 className="mt-1 font-display text-2xl text-paper md:text-3xl">{name}</h2>
                        <p className="font-display text-lg italic text-fog">{tagline}</p>
                        <div className="mt-3 flex items-center justify-between text-[11px] uppercase tracking-[0.2em]">
                          <span className="text-fog/70">{detail}</span>
                          <span className="font-semibold text-brass group-hover:text-paper">{loading === id ? 'Building…' : 'Open →'}</span>
                        </div>
                      </div>
                    </motion.button>
                  ))}
                </div>
                {error && <div className="glass mx-auto mt-6 max-w-xl p-4 font-type text-sm text-crimson">{error}</div>}
              </motion.div>
            )}

            {panel === 'awards' && (
              <motion.div key="awards" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }} className="mx-auto max-w-2xl text-left">
                <button className="mb-5 text-xs uppercase tracking-[0.25em] text-fog hover:text-paper" onClick={() => setPanel('menu')}>← Back</button>
                <div className="mb-4 flex gap-6 font-type text-sm text-fog">
                  <span>Ravenmoor Manor best rank: <span className="text-brass">{profile.best.manor ?? '–'}</span></span>
                  <span>The Meridian Hotel best rank: <span className="text-brass">{profile.best.hotel ?? '–'}</span></span>
                </div>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {ACHIEVEMENTS.map((a) => {
                    const got = !!profile.achievements[a.id]
                    return (
                      <li key={a.id} className={`border-l-2 pl-3 ${got ? 'border-brass' : 'border-fog/20'}`}>
                        <div className={`font-display text-xl ${got ? 'text-paper' : 'text-fog/50'}`}>{got ? '★ ' : '☆ '}{a.name}</div>
                        <div className="text-xs text-fog">{a.how}</div>
                      </li>
                    )
                  })}
                </ul>
              </motion.div>
            )}

            {panel === 'how' && (
              <motion.div key="how" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }} className="mx-auto max-w-2xl text-left">
                <button className="mb-5 text-xs uppercase tracking-[0.25em] text-fog hover:text-paper" onClick={() => setPanel('menu')}>← Back</button>
                <ol className="space-y-4">
                  {HOW.map(([t, d], i) => (
                    <li key={t} className="grid grid-cols-[40px_1fr] gap-2 border-l border-brass/30 pl-4">
                      <span className="font-display text-2xl text-brass">{i + 1}</span>
                      <div>
                        <div className="font-display text-2xl text-paper">{t}</div>
                        <div className="text-sm leading-relaxed text-fog">{d}</div>
                      </div>
                    </li>
                  ))}
                </ol>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <p className="max-w-lg text-xs leading-relaxed text-fog/60">
          Every case is built fresh by a constraint solver: the killer, the alibis and the clues change each time you play.
        </p>
      </div>
      <Settings open={settings} onClose={() => setSettings(false)} />
    </div>
  )
}
