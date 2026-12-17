import { useCallback, useState } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import Portrait from '../components/Portrait'
import Typewriter from '../components/Typewriter'
import { useGame } from '../store/game'
import { useSettings } from '../store/settings'
import CinematicIntro, { countWord } from '../components/CinematicIntro'
import { AnimatePresence } from 'framer-motion'

export default function Briefing() {
  const game = useGame((s) => s.game)!
  const nav = useNavigate()
  const [done, setDone] = useState(false)
  const [skip, setSkip] = useState(false)
  const L = game.location
  const introSeen = useSettings((s) => !!s.introSeen[game.game_id])
  const setSettings = useSettings((s) => s.set)
  const markIntro = useCallback(() => setSettings({ introSeen: { ...useSettings.getState().introSeen, [game.game_id]: true } }), [game.game_id, setSettings])

  return (
    <div className="h-full overflow-y-auto px-6 py-10">
      <AnimatePresence>{!introSeen && <CinematicIntro game={game} onDone={markIntro} />}</AnimatePresence>
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <div className="eyebrow">Case #{game.seed} · Homicide</div>
            <h1 className="mt-2 font-display text-5xl text-paper md:text-6xl">{L.name}</h1>
          </div>
          <button className="text-xs uppercase tracking-[0.25em] text-fog hover:text-paper" onClick={() => nav('/')}>← Cases</button>
        </div>

        <div className="grid gap-10 lg:grid-cols-[1fr_300px]">
          <motion.div initial={{ rotate: -1, y: 20, opacity: 0 }} animate={{ rotate: -0.6, y: 0, opacity: 1 }} className="manila relative p-8 md:p-10">
            <div className="absolute -top-6 left-8 h-8 w-40 rounded-t-md bg-[#b89656]" />
            <span className="stamp absolute right-8 top-6 text-sm">Confidential</span>
            <div className="font-type text-xs uppercase tracking-widest text-[#5a4320]">Police report · Night of the storm</div>
            <div className="mt-6 min-h-[16rem] font-type text-[16px] leading-[1.9]">
              {introSeen && <Typewriter text={L.intro} instant={skip} speed={16} onDone={() => setDone(true)} />}
            </div>
            {!done && !skip && (
              <button className="mt-4 font-type text-sm underline" onClick={() => setSkip(true)}>
                Skip
              </button>
            )}
          </motion.div>

          <motion.div initial={{ rotate: 6, opacity: 0, y: 30 }} animate={{ rotate: 3, opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="self-start bg-[#efe9dc] p-3 pb-10 shadow-2xl">
            <Portrait name="Haroon" className="w-full" mood="red" />
            <div className="mt-3 text-center font-type text-[#2a2318]">
              <div className="text-lg">{L.victim.name}</div>
              <div className="text-xs opacity-70">{L.victim.title}</div>
              <div className="mt-2 text-xs italic text-[#8f1d1d]">{L.victim.found}</div>
            </div>
          </motion.div>
        </div>

        <motion.section initial={{ opacity: 0 }} animate={{ opacity: done || skip ? 1 : 0.25 }} transition={{ duration: 0.8 }} className="mt-14">
          <div className="flex items-end justify-between">
            <div>
              <div className="eyebrow">Persons of interest</div>
              <h2 className="mt-1 font-display text-3xl text-paper">{countWord(game.suspects.length)} people. One of them did it.</h2>
            </div>
            <div className="hidden text-right text-xs text-fog md:block">
              Times to check: {Object.values(game.times).join(' · ')}
              <br />
              <span className="text-crimson">Time of death: {game.crime_time}</span>
            </div>
          </div>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(170px,1fr))]">
            {game.suspects.map((s, i) => (
              <motion.div
                key={s.name}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 + i * 0.1 }}
                className="glass group overflow-hidden"
              >
                <Portrait name={s.name} className="w-full transition-transform duration-700 group-hover:scale-105" />
                <div className="p-4">
                  <div className="font-display text-xl leading-tight text-paper">{s.full}</div>
                  <div className="eyebrow mt-1 !tracking-[0.2em]">{s.role}</div>
                  <p className="mt-2 text-xs leading-relaxed text-fog">{s.bio}</p>
                </div>
              </motion.div>
            ))}
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-[1fr_auto] md:items-center">
            <ol className="grid gap-3 text-sm text-fog sm:grid-cols-4">
              {[
                ['Search', 'Sweep each room with your torch for clues.'],
                ['Question', 'Ask every suspect where they were.'],
                ['Connect', 'Pin stories against evidence. Find the lie.'],
                ['Accuse', 'Name the killer. You get one shot.'],
              ].map(([t, d], i) => (
                <li key={t} className="border-l border-brass/30 pl-4">
                  <div className="font-display text-lg text-paper">{i + 1}. {t}</div>
                  <div className="text-xs leading-relaxed">{d}</div>
                </li>
              ))}
            </ol>
            <button className="btn btn-solid" onClick={() => nav('/map')}>Begin investigation</button>
          </div>
        </motion.section>
      </div>
    </div>
  )
}
