import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import type { GameInfo } from '../lib/api'

/** A short title sequence before the briefing: place, time, the blackout, the body. */
export default function CinematicIntro({ game, onDone }: { game: GameInfo; onDone: () => void }) {
  const hotel = game.location.id === 'hotel'
  const lines = [
    { eyebrow: hotel ? 'The city · 02:14' : 'The moors · 02:14', text: game.location.name },
    { eyebrow: 'The storm takes the power', text: hotel ? 'Every light on the seventh floor goes dark.' : 'Every lamp in the house goes out at once.' },
    { eyebrow: 'Four minutes of darkness', text: 'When the lights return, someone is screaming.' },
    { eyebrow: game.location.victim.title, text: game.location.victim.name },
    { eyebrow: `Case #${game.seed}`, text: `${countWord(game.suspects.length)} suspects. One of them is lying.` },
  ]
  const [i, setI] = useState(0)

  useEffect(() => {
    if (i >= lines.length) {
      onDone()
      return
    }
    const t = setTimeout(() => setI((n) => n + 1), i === 2 ? 3400 : 2700)
    return () => clearTimeout(t)
  }, [i, lines.length, onDone])

  useEffect(() => {
    const skip = () => onDone()
    window.addEventListener('keydown', skip)
    return () => window.removeEventListener('keydown', skip)
  }, [onDone])

  useEffect(() => {
    if (i === 2) window.dispatchEvent(new Event('lightning'))
  }, [i])

  return (
    <motion.div className="fixed inset-0 z-[90] flex cursor-pointer items-center justify-center bg-black" exit={{ opacity: 0 }} transition={{ duration: 1 }} onClick={onDone}>
      <div className="pointer-events-none absolute inset-0 grain opacity-60" />
      <AnimatePresence mode="wait">
        {i < lines.length && (
          <motion.div
            key={i}
            className="px-8 text-center"
            initial={{ opacity: 0, y: 12, filter: 'blur(8px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -8, filter: 'blur(6px)' }}
            transition={{ duration: 0.9 }}
          >
            <div className={`eyebrow mb-4 ${i === 3 ? '!text-crimson' : ''}`}>{lines[i].eyebrow}</div>
            <div className={`${i === 0 ? 'title-xl text-5xl md:text-7xl' : 'font-display text-3xl italic md:text-5xl'} text-paper`}>{lines[i].text}</div>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="absolute bottom-8 text-[11px] uppercase tracking-[0.3em] text-fog/50">Click or press any key to skip</div>
    </motion.div>
  )
}

export function countWord(n: number) {
  return ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'][n] ?? String(n)
}
