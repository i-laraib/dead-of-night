import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { sound } from '../lib/audio'

/** Brass safe keypad. Calls onTry with the four digits; the parent says if it was right. */
export default function Keypad({ title, known, onTry, onClose }: { title: string; known?: string; onTry: (code: string) => boolean; onClose: () => void }) {
  const [code, setCode] = useState('')
  const [state, setState] = useState<'idle' | 'wrong' | 'right'>('idle')
  const press = (d: string) => {
    if (state === 'right') return
    setState('idle')
    sound.beep()
    setCode((c) => (c.length >= 4 ? d : c + d))
  }
  const enter = () => {
    if (code.length !== 4) return
    const ok = onTry(code)
    setState(ok ? 'right' : 'wrong')
    if (!ok) sound.beep(false)
    else window.dispatchEvent(new Event('discovery'))
    if (!ok) window.setTimeout(() => setCode(''), 500)
  }
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) press(e.key)
      else if (e.key === 'Backspace') setCode((c) => c.slice(0, -1))
      else if (e.key === 'Enter') enter()
      else if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  })
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-40 grid place-items-center bg-black/70 backdrop-blur-sm" onClick={onClose}>
      <motion.div
        onClick={(e) => e.stopPropagation()}
        animate={state === 'wrong' ? { x: [0, -10, 10, -6, 6, 0] } : { x: 0 }}
        transition={{ duration: 0.35 }}
        className="w-[300px] rounded-md border border-brass/40 bg-gradient-to-b from-[#2a2418] to-[#14110b] p-6 shadow-[0_30px_80px_rgba(0,0,0,.8)]"
      >
        <div className="eyebrow text-center">{title}</div>
        <div className={`mt-4 rounded-sm border border-black/60 bg-[#0a1408] px-4 py-3 text-center font-type text-3xl tracking-[0.5em] ${state === 'wrong' ? 'text-crimson' : state === 'right' ? 'text-[#9fe0a0]' : 'text-[#8fd08a]'}`}>
          {state === 'right' ? 'OPEN' : code.padEnd(4, '·')}
        </div>
        <div className="mt-5 grid grid-cols-3 gap-2">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '↵'].map((d) => (
            <button
              key={d}
              onClick={() => (d === 'C' ? setCode('') : d === '↵' ? enter() : press(d))}
              className="rounded-full border border-brass/50 bg-gradient-to-b from-[#c9a45c] to-[#7a5e2a] py-3 font-type text-lg text-[#1a1208] shadow-inner hover:brightness-110 active:translate-y-px"
            >
              {d}
            </button>
          ))}
        </div>
        <div className="mt-4 text-center text-xs text-fog">
          {known ? <>Your notes say <span className="font-type text-brass">{known}</span>.</> : 'You have not found the code yet. Someone wrote it down somewhere.'}
          <div className="mt-1 text-[10px] uppercase tracking-[0.2em]">Each try costs a minute · Esc to step away</div>
        </div>
      </motion.div>
    </motion.div>
  )
}
