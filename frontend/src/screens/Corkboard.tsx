import { useEffect, useRef, useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import type { Clue } from '../lib/api'
import EvidenceCard from '../components/EvidenceCard'
import Portrait from '../components/Portrait'
import { KIND_LABEL } from '../components/ClueIcon'
import { useBoard } from '../store/board'
import type { Pin } from '../store/board'
import { useGame } from '../store/game'

const W = 1800
const H = 1100
const SIZE: Record<string, [number, number]> = { s: [130, 170], c: [190, 96], n: [160, 120] }

/** Free corkboard: drag suspects, evidence and notes around, and run red string between them. */
export default function Corkboard() {
  const g = useGame((s) => s.game)!
  const clues = useGame((s) => s.clues)
  const b = useBoard()
  const { ensure } = b
  const [tool, setTool] = useState<'move' | 'string'>('move')
  const [first, setFirst] = useState<string | null>(null)
  const [open, setOpen] = useState<Clue | null>(null)
  const area = useRef<HTMLDivElement>(null)
  const drag = useRef<{ id: string; dx: number; dy: number; moved: boolean } | null>(null)
  useEffect(() => ensure(g.game_id), [ensure, g.game_id])

  const clueList = Object.values(clues).sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1)))
  const items: { id: string; type: 's' | 'c' | 'n'; def: Pin }[] = [
    ...g.suspects.map((s, i) => ({ id: `s:${s.name}`, type: 's' as const, def: { x: 60 + i * 175, y: 40 } })),
    ...clueList.map((c, i) => ({ id: `c:${c.id}`, type: 'c' as const, def: { x: 60 + (i % 7) * 230, y: 300 + Math.floor(i / 7) * 140 + (i % 2) * 18 } })),
    ...b.notes.map((n) => ({ id: n.id, type: 'n' as const, def: { x: n.x, y: n.y } })),
  ]
  const at = (id: string) => {
    const it = items.find((x) => x.id === id)
    if (!it) return null
    const p = b.pos[id] ?? it.def
    const [w, h] = SIZE[it.type]
    return { x: p.x + w / 2, y: p.y + 14, w, h }
  }
  const local = (e: React.PointerEvent | PointerEvent) => {
    const r = area.current!.getBoundingClientRect()
    return { x: e.clientX - r.left + area.current!.scrollLeft, y: e.clientY - r.top + area.current!.scrollTop }
  }

  const onDown = (id: string, e: React.PointerEvent) => {
    e.stopPropagation()
    if (tool === 'string') {
      if (!first) setFirst(id)
      else {
        b.link(first, id)
        setFirst(null)
      }
      return
    }
    const it = items.find((x) => x.id === id)!
    const p = b.pos[id] ?? it.def
    const m = local(e)
    drag.current = { id, dx: m.x - p.x, dy: m.y - p.y, moved: false }
    ;(e.target as HTMLElement).setPointerCapture?.(e.pointerId)
  }
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d) return
    const m = local(e)
    d.moved = true
    b.move(d.id, { x: Math.max(0, Math.min(W - 60, m.x - d.dx)), y: Math.max(0, Math.min(H - 60, m.y - d.dy)) })
  }
  const onUp = (id: string) => {
    const d = drag.current
    drag.current = null
    if (d && !d.moved && id.startsWith('c:')) setOpen(clues[id.slice(2)] ?? null)
  }

  return (
    <div className="mx-auto max-w-[1600px] px-6 py-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="eyebrow">Investigation board</div>
          <h1 className="mt-1 font-display text-4xl text-paper">Corkboard</h1>
          <p className="mt-1 text-sm text-fog">Drag things around. Use the string to connect them. Double-click the cork to pin a note. Saved as you go.</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => { setTool('move'); setFirst(null) }} className={`btn !py-2 !text-[11px] ${tool === 'move' ? '!border-brass !text-paper' : ''}`}>✥ Move</button>
          <button onClick={() => setTool('string')} className={`btn !py-2 !text-[11px] ${tool === 'string' ? 'btn-blood' : ''}`}>〰 Red string</button>
          <button onClick={() => b.addNote({ x: 80 + Math.random() * 300, y: 820 + Math.random() * 100 })} className="btn !py-2 !text-[11px]">+ Note</button>
        </div>
      </div>
      {tool === 'string' && (
        <div className="mt-3 text-sm text-crimson">{first ? 'Now click what it connects to.' : 'Click the first thing to connect. Click a string to cut it.'}</div>
      )}
      <div
        ref={area}
        className="cork relative mt-4 h-[72vh] overflow-auto rounded-sm shadow-[inset_0_0_80px_rgba(0,0,0,.7)]"
        onPointerMove={onMove}
        onDoubleClick={(e) => {
          if (e.target !== e.currentTarget && !(e.target as HTMLElement).dataset.cork) return
          const m = local(e as unknown as PointerEvent)
          b.addNote({ x: m.x - 80, y: m.y - 20 })
        }}
      >
        <div data-cork="1" className="relative" style={{ width: W, height: H }}>
          <svg className="absolute inset-0" width={W} height={H} style={{ pointerEvents: tool === 'string' ? 'auto' : 'none' }}>
            {b.strings.map(([a, c], i) => {
              const p = at(a), q = at(c)
              if (!p || !q) return null
              const mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2 + Math.min(80, Math.hypot(q.x - p.x, q.y - p.y) * 0.12)
              return (
                <g key={i} onClick={() => tool === 'string' && b.unlink(i)} className={tool === 'string' ? 'cursor-pointer' : ''}>
                  <path d={`M${p.x} ${p.y} Q${mx} ${my} ${q.x} ${q.y}`} stroke="rgba(0,0,0,.4)" strokeWidth="4" fill="none" transform="translate(2 4)" />
                  <path d={`M${p.x} ${p.y} Q${mx} ${my} ${q.x} ${q.y}`} stroke="#b0201a" strokeWidth="2.5" fill="none" />
                  <path d={`M${p.x} ${p.y} Q${mx} ${my} ${q.x} ${q.y}`} stroke="transparent" strokeWidth="14" fill="none" />
                </g>
              )
            })}
          </svg>
          {items.map((it, idx) => {
            const p = b.pos[it.id] ?? it.def
            const sel = first === it.id
            const tilt = ((idx * 37) % 7) - 3
            const common = {
              onPointerDown: (e: React.PointerEvent) => onDown(it.id, e),
              onPointerUp: () => onUp(it.id),
              style: { left: p.x, top: p.y, width: SIZE[it.type][0], transform: `rotate(${tilt * 0.6}deg)` },
              className: `absolute select-none touch-none ${tool === 'string' ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'} ${sel ? 'ring-2 ring-crimson' : ''}`,
            }
            const pin = <div className="absolute left-1/2 top-1 z-10 h-3.5 w-3.5 -translate-x-1/2 rounded-full bg-gradient-to-br from-[#e0453a] to-[#7a1010] shadow-[0_2px_3px_rgba(0,0,0,.6)]" />
            if (it.type === 's') {
              const s = g.suspects.find((x) => `s:${x.name}` === it.id)!
              return (
                <div key={it.id} {...common}>
                  {pin}
                  <div className="bg-[#efe6d0] p-2 pb-3 shadow-[0_8px_20px_rgba(0,0,0,.55)]">
                    <Portrait name={s.name} className="pointer-events-none h-[120px] w-full" />
                    <div className="mt-1 text-center font-type text-[12px] text-[#2a2218]">{s.full}</div>
                  </div>
                </div>
              )
            }
            if (it.type === 'c') {
              const c = clues[it.id.slice(2)]
              return (
                <div key={it.id} {...common}>
                  {pin}
                  <div className="paper p-3 pt-4 shadow-[0_8px_20px_rgba(0,0,0,.55)]">
                    <div className="font-type text-[10px] uppercase tracking-widest text-[#7a5a2a]">{c.id.replace('c', '#')} · {KIND_LABEL[c.kind]}</div>
                    <div className="mt-0.5 font-display text-[17px] font-semibold leading-tight text-[#2a2218]">{c.title}</div>
                  </div>
                </div>
              )
            }
            const n = b.notes.find((x) => x.id === it.id)!
            return (
              <div key={it.id} {...common}>
                {pin}
                <div className="relative bg-[#f3e27a] p-3 pt-5 shadow-[0_8px_20px_rgba(0,0,0,.55)]">
                  <textarea
                    value={n.text}
                    onPointerDown={(e) => e.stopPropagation()}
                    onChange={(e) => b.editNote(n.id, e.target.value)}
                    placeholder="Write here…"
                    className="h-[80px] w-full resize-none bg-transparent font-type text-[13px] leading-snug text-[#2a2218] placeholder:text-[#7a6a2a] focus:outline-none"
                  />
                  <button onPointerDown={(e) => e.stopPropagation()} onClick={() => b.dropNote(n.id)} className="absolute right-1.5 top-1 text-xs text-[#7a5a2a] hover:text-[#7a1010]">✕</button>
                </div>
              </div>
            )
          })}
        </div>
      </div>
      <AnimatePresence>{open && <EvidenceCard clue={open} roomName={g.rooms.find((r) => r.id === open.room)?.name ?? open.room} onClose={() => setOpen(null)} />}</AnimatePresence>
    </div>
  )
}
