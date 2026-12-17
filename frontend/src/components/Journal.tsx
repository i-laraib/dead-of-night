import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { clockText, useGame } from '../store/game'

/** The detective's notebook. Tab opens and closes it anywhere in a case. */
export default function Journal() {
  const [open, setOpen] = useState(false)
  const journal = useGame((s) => s.journal)
  const writeNote = useGame((s) => s.writeNote)
  const game = useGame((s) => s.game)
  const [text, setText] = useState('')
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return
      const el = e.target as HTMLElement
      if (el.tagName === 'INPUT' && !el.dataset.journal) return
      e.preventDefault()
      if (document.pointerLockElement) document.exitPointerLock()
      setOpen((o) => !o)
    }
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', k)
    window.addEventListener('keydown', esc)
    const toggle = () => setOpen((o) => !o)
    window.addEventListener('journal', toggle)
    return () => {
      window.removeEventListener('keydown', k)
      window.removeEventListener('keydown', esc)
      window.removeEventListener('journal', toggle)
    }
  }, [])
  useEffect(() => {
    if (open) end.current?.scrollIntoView({ block: 'end' })
  }, [open, journal.length])
  if (!game) return null
  return (
    <AnimatePresence>
      {open && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[75] flex justify-end bg-black/50 backdrop-blur-[2px]" onClick={() => setOpen(false)}>
          <motion.aside
            initial={{ x: 60, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 60, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-md flex-col bg-[#e9e0c9] text-[#2a2218] shadow-[-20px_0_60px_rgba(0,0,0,.6)]"
            style={{ backgroundImage: 'repeating-linear-gradient(transparent 0 27px, rgba(80,110,160,.16) 27px 28px)' }}
          >
            <div className="border-b border-[#2a2218]/20 px-6 py-4">
              <div className="font-type text-[11px] uppercase tracking-[0.25em] text-[#7a1a14]">Notebook · Tab to close</div>
              <div className="font-display text-3xl">{game.location.name}</div>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-4 font-type text-[14px] leading-7">
              {journal.length === 0 && <p className="italic text-[#6a5a3a]">Nothing written yet. What you find and hear goes in here by itself; add your own thoughts below.</p>}
              {journal.map((j, i) => (
                <div key={i} className={`flex gap-3 ${j.kind === 'note' ? 'text-[#1a3a7a]' : ''}`}>
                  <span className="shrink-0 text-[#7a5a2a]">{clockText(j.m)}</span>
                  <span className={j.kind === 'note' ? 'italic' : ''}>{j.text}</span>
                </div>
              ))}
              <div ref={end} />
            </div>
            <form
              className="flex gap-2 border-t border-[#2a2218]/20 p-4"
              onSubmit={(e) => {
                e.preventDefault()
                if (text.trim()) writeNote(text.trim())
                setText('')
              }}
            >
              <input data-journal="1" autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a note…" className="flex-1 border-b border-[#2a2218]/40 bg-transparent px-1 py-2 font-type text-[15px] placeholder:text-[#7a6a4a] focus:outline-none" />
              <button className="font-type text-sm uppercase tracking-widest text-[#7a1a14]">Add</button>
            </form>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
