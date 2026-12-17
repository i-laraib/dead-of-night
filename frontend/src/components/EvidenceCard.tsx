import { lazy, Suspense, useState } from 'react'
import { motion } from 'framer-motion'
import type { Clue } from '../lib/api'
import { COST, traitReadable, useGame } from '../store/game'
import { KIND_LABEL } from './ClueIcon'

const Forensics = lazy(() => import('./Forensics'))

/** Physical traces hide their telling detail until examined on the bench. */
export function needsLab(c: Clue) {
  return !!c.trait && c.trait.kind === 'trace' && c.trait.category !== 'initials'
}

export function maskedText(c: Clue, inspected: Record<string, true>) {
  if (!c.trait || traitReadable(c, inspected)) return c.text
  const v = c.trait.value
  const re = new RegExp(v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi')
  return c.text.replace(re, '▒'.repeat(Math.min(10, Math.max(3, v.length))))
}

export default function EvidenceCard({ clue, roomName, onClose, fresh }: { clue: Clue; roomName: string; onClose: () => void; fresh?: boolean }) {
  const inspected = useGame((s) => s.inspected)
  const inspect = useGame((s) => s.inspect)
  const spend = useGame((s) => s.spend)
  const [bench, setBench] = useState(false)
  const lab = needsLab(clue)
  const done = !!inspected[clue.id]
  return (
    <motion.div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-6 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        initial={{ y: 40, rotate: -4, scale: 0.92 }}
        animate={{ y: 0, rotate: -1.2, scale: 1 }}
        transition={{ type: 'spring', stiffness: 160, damping: 16 }}
        className="paper relative w-full max-w-lg p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="absolute -top-3 left-1/2 h-6 w-24 -translate-x-1/2 rotate-2 bg-[#e8dcb8]/70 shadow" />
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="font-type text-xs tracking-widest text-[#7a5a2a] uppercase">
              Exhibit {clue.id.replace('c', '#')} · {roomName}
            </div>
            <h3 className="font-display mt-1 text-3xl font-semibold leading-tight">{clue.title}</h3>
          </div>
          <span className={`stamp mt-2 shrink-0 text-xs ${clue.kind === 'herring' ? '!text-[#555]' : ''}`}>{KIND_LABEL[clue.kind]}</span>
        </div>
        <div className="my-4 h-px bg-[#2a2318]/25" />
        <p className="font-type whitespace-pre-wrap text-[15px] leading-relaxed">{maskedText(clue, inspected)}</p>
        {lab && !done && (
          <div className="mt-4 border border-dashed border-[#8f1d1d]/50 p-3 font-type text-sm text-[#8f1d1d]">
            Too faint to read by lamplight. Take it to the bench and look at it under UV.
          </div>
        )}
        <div className="mt-6 flex items-center justify-between gap-3">
          <span className="font-type text-xs text-[#7a5a2a]">{fresh ? 'Added to your case file.' : 'In your case file.'}</span>
          <div className="flex items-center gap-4">
            {lab && (
              <button className="font-type border border-[#2a2318]/50 px-3 py-1 text-sm hover:bg-[#2a2318]/10" onClick={() => setBench(true)}>
                {done ? 'Look again' : `Examine · ${COST.inspect} min`}
              </button>
            )}
            <button className="font-type text-sm underline underline-offset-4 hover:text-[#8f1d1d]" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      </motion.div>
      {bench && (
        <Suspense fallback={null}>
          <Forensics
            clue={clue}
            done={done}
            onClose={() => setBench(false)}
            onFound={() => {
              if (!done) {
                inspect(clue.id)
                spend(COST.inspect)
              }
            }}
          />
        </Suspense>
      )}
    </motion.div>
  )
}
