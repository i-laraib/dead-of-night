import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useSettings } from '../store/settings'

const STEPS = [
  { ev: 'lock', text: 'Click the scene to take control of the camera' },
  { ev: 'look', text: 'Move the mouse to look around' },
  { ev: 'move', text: 'Walk with W A S D' },
  { ev: 'run', text: 'Hold Shift to run' },
  { ev: 'torch', text: 'Press F to switch your torch off and on' },
  { ev: 'zoom', text: 'Hold the right mouse button to look closer' },
  { ev: 'use', text: 'Aim the dot at a drawer, rug or painting and press E' },
] as const

/** First-time controls checklist: each line ticks itself when the player does it. */
export default function Tutorial() {
  const seen = useSettings((s) => s.tutorialSeen)
  const set = useSettings((s) => s.set)
  const [done, setDone] = useState<Record<string, true>>({})

  useEffect(() => {
    if (seen) return
    const on = (e: Event) => {
      const t = (e as CustomEvent).detail?.type as string
      setDone((d) => (d[t] ? d : { ...d, [t]: true }))
    }
    window.addEventListener('fp', on)
    return () => window.removeEventListener('fp', on)
  }, [seen])

  const all = STEPS.every((s) => done[s.ev])
  useEffect(() => {
    if (!all || seen) return
    const t = setTimeout(() => set({ tutorialSeen: true }), 1800)
    return () => clearTimeout(t)
  }, [all, seen, set])

  return (
    <AnimatePresence>
      {!seen && (
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          className="glass pointer-events-auto absolute left-6 top-40 w-80 p-5"
        >
          <div className="flex items-center justify-between">
            <div className="eyebrow">Getting started</div>
            <button className="text-[10px] uppercase tracking-[0.2em] text-fog hover:text-paper" onClick={() => set({ tutorialSeen: true })}>Skip</button>
          </div>
          <ul className="mt-3 space-y-2 text-sm">
            {STEPS.map((s) => (
              <li key={s.ev} className={`flex items-start gap-2 transition-colors ${done[s.ev] ? 'text-fog/50 line-through' : 'text-paper'}`}>
                <span className={`mt-0.5 inline-block h-3.5 w-3.5 shrink-0 border ${done[s.ev] ? 'border-brass bg-brass' : 'border-fog/50'}`} />
                {s.text}
              </li>
            ))}
          </ul>
          {all && <div className="mt-3 font-display text-lg italic text-brass">You're ready, detective.</div>}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
