/* The hotel's CCTV recorder: four cameras, four times. Coats, never faces. */
import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { api, BACKEND_HINT } from '../lib/api'
import type { Digital, Footage } from '../lib/api'
import { COST, useGame } from '../store/game'

export const COAT: Record<string, string> = {
  'grey tweed': '#77746c', 'camel wool': '#b08a5a', 'black silk': '#141414', 'navy serge': '#22305a',
  'burgundy velvet': '#6a1626', 'green loden': '#35512e', 'white linen': '#dcd8cc', 'brown corduroy': '#5e3e24',
}

function draw(c: HTMLCanvasElement, f: Footage, t: number) {
  const g = c.getContext('2d')!
  const W = c.width, H = c.height
  g.fillStyle = '#0c0f0c'
  g.fillRect(0, 0, W, H)
  if (f.signal) {
    // a crude high-angle room: floor, back wall, a doorway
    g.strokeStyle = 'rgba(190,220,190,.35)'
    g.lineWidth = 2
    g.beginPath()
    g.moveTo(0, H * 0.42); g.lineTo(W, H * 0.42)
    g.moveTo(W * 0.15, H); g.lineTo(W * 0.32, H * 0.42)
    g.moveTo(W * 0.85, H); g.lineTo(W * 0.68, H * 0.42)
    g.stroke()
    g.fillStyle = 'rgba(0,0,0,.6)'
    g.fillRect(W * 0.62, H * 0.16, W * 0.09, H * 0.26)
    f.coats.forEach((coat, i) => {
      const phase = t * 0.25 + i * 1.7
      const x = W * (0.25 + ((Math.sin(phase) + 1) / 2) * 0.5) + i * 30
      const y = H * (0.62 + i * 0.1)
      const s = 1 + i * 0.15
      g.fillStyle = COAT[coat] ?? '#555'
      g.beginPath()
      g.ellipse(x, y, 22 * s, 48 * s, 0, 0, Math.PI * 2)
      g.fill()
      g.fillStyle = '#1a1c1a'
      g.beginPath()
      g.arc(x, y - 60 * s, 14 * s, 0, Math.PI * 2)
      g.fill()
    })
  }
  // grain + scanlines
  const img = g.getImageData(0, 0, W, H)
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * (f.signal ? 40 : 160)
    const v = f.signal ? 0 : 60
    img.data[i] = Math.max(0, Math.min(255, img.data[i] * 0.8 + v + n))
    img.data[i + 1] = Math.max(0, Math.min(255, img.data[i + 1] * 0.95 + v + n))
    img.data[i + 2] = Math.max(0, Math.min(255, img.data[i + 2] * 0.8 + v + n))
  }
  g.putImageData(img, 0, 0)
  for (let y = 0; y < H; y += 3) {
    g.fillStyle = 'rgba(0,0,0,.18)'
    g.fillRect(0, y, W, 1)
  }
  g.fillStyle = '#d8ffe0'
  g.font = '18px monospace'
  g.fillText(f.camera, 16, 28)
  g.fillText(`${f.time}:${String(Math.floor(t) % 60).padStart(2, '0')}`, W - 110, 28)
  if (!f.signal) {
    g.fillStyle = '#ff5a4a'
    g.font = '32px monospace'
    g.fillText('NO SIGNAL', W / 2 - 85, H / 2)
  } else if (Math.floor(t * 2) % 2) {
    g.fillStyle = '#ff3020'
    g.beginPath(); g.arc(W - 128, 22, 6, 0, Math.PI * 2); g.fill()
  }
}

export default function CCTV({ onClose }: { onClose: () => void }) {
  const g = useGame((s) => s.game)!
  const footage = useGame((s) => s.footage)
  const watch = useGame((s) => s.watch)
  const spend = useGame((s) => s.spend)
  const [data, setData] = useState<Digital | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [cam, setCam] = useState<string>('hub')
  const [slot, setSlot] = useState(1)
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    api.digital(g.game_id).then(setData).catch(() => setError(BACKEND_HINT))
  }, [g.game_id])
  const clip = data?.cctv.find((f) => f.room === cam && f.slot === slot)
  const key = `${cam}@${slot}`
  useEffect(() => {
    if (!clip || footage[key] || useGame.getState().footage[key]) return
    watch(key)
    spend(COST.footage)
    useGame.getState().log(`Watched ${clip.camera} at ${clip.time}: ${clip.signal ? (clip.coats.length ? clip.coats.map((c) => `someone in ${c}`).join(', ') : 'nobody') : 'no signal'}.`)
  }, [clip, key, footage, watch, spend])
  useEffect(() => {
    if (!clip) return
    let raf = 0
    const t0 = performance.now()
    let last = 0
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      if (now - last < 80) return
      last = now
      if (canvas.current) draw(canvas.current, clip, (now - t0) / 1000)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [clip])
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  const cams = [...new Map((data?.cctv ?? []).map((f) => [f.room, f.camera])).entries()]
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-40 flex items-center justify-center bg-black/80 p-6 backdrop-blur-sm" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="grid w-full max-w-5xl gap-4 rounded-md border border-[#3a4a3a] bg-[#0b0e0b] p-5 md:grid-cols-[200px_1fr]">
        <div>
          <div className="font-type text-xs uppercase tracking-[0.25em] text-[#8fd08a]">Recorder · Meridian</div>
          <div className="mt-3 space-y-1">
            {cams.map(([room, label]) => (
              <button key={room} onClick={() => setCam(room)} className={`block w-full rounded-sm px-3 py-2 text-left font-type text-sm ${cam === room ? 'bg-[#1a2a1a] text-[#c8f0c0]' : 'text-[#7a9a7a] hover:text-[#c8f0c0]'}`}>{label}</button>
            ))}
          </div>
          <p className="mt-4 text-xs leading-relaxed text-[#6a8a6a]">The cameras film from high up, in the dark. You can make out coats, not faces. Each new clip takes {COST.footage} minutes to find on the tape.</p>
        </div>
        <div>
          {error && <p className="text-crimson">{error}</p>}
          <canvas ref={canvas} width={800} height={450} className="w-full rounded-sm border border-black" />
          <div className="mt-3 flex items-center gap-2">
            {Object.entries(g.times).map(([s, t]) => (
              <button key={s} onClick={() => setSlot(Number(s))} className={`flex-1 rounded-sm border px-3 py-2 font-type text-sm ${slot === Number(s) ? 'border-[#8fd08a] text-[#c8f0c0]' : 'border-[#2a3a2a] text-[#6a8a6a]'} ${footage[`${cam}@${s}`] ? '' : 'opacity-80'}`}>
                {t}{footage[`${cam}@${s}`] ? ' ✓' : ''}
              </button>
            ))}
          </div>
          <div className="mt-3 min-h-[44px] font-type text-sm text-[#c8f0c0]">
            {clip && (clip.signal ? (clip.coats.length ? `On tape: ${clip.coats.map((c) => `someone in a ${c} coat`).join('; ')}.` : 'On tape: nobody comes or goes.') : 'Nothing. The recorder lost power with the rest of the building at 02:14.')}
          </div>
          <div className="mt-2 text-right"><button className="font-type text-xs uppercase tracking-widest text-[#7a9a7a] hover:text-[#c8f0c0]" onClick={onClose}>Step away · Esc</button></div>
        </div>
      </div>
    </motion.div>
  )
}
