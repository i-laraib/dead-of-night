import { useEffect, useRef, useState } from 'react'

/** Rain on a canvas, film grain, vignette and the odd lightning strike.
 *  Lightning dispatches a window 'lightning' event so scenes can light up. */
export default function Atmosphere({ rain = 1 }: { rain?: number }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [flash, setFlash] = useState(0)

  useEffect(() => {
    const c = canvas.current
    if (!c) return
    const ctx = c.getContext('2d')!
    let w = 0, h = 0, raf = 0
    const drops: { x: number; y: number; l: number; v: number; o: number }[] = []
    const resize = () => {
      w = c.width = window.innerWidth
      h = c.height = window.innerHeight
    }
    resize()
    window.addEventListener('resize', resize)
    const n = Math.round(220 * rain)
    for (let i = 0; i < n; i++)
      drops.push({ x: Math.random() * w, y: Math.random() * h, l: 10 + Math.random() * 22, v: 9 + Math.random() * 10, o: 0.05 + Math.random() * 0.16 })
    const tick = () => {
      ctx.clearRect(0, 0, w, h)
      ctx.lineWidth = 1
      for (const d of drops) {
        ctx.strokeStyle = `rgba(185,200,225,${d.o})`
        ctx.beginPath()
        ctx.moveTo(d.x, d.y)
        ctx.lineTo(d.x - d.l * 0.22, d.y + d.l)
        ctx.stroke()
        d.y += d.v
        d.x -= d.v * 0.22
        if (d.y > h) {
          d.y = -20
          d.x = Math.random() * (w + 200)
        }
      }
      raf = requestAnimationFrame(tick)
    }
    tick()
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [rain])

  useEffect(() => {
    let t = 0
    const schedule = () => {
      t = window.setTimeout(() => {
        setFlash((f) => f + 1)
        window.dispatchEvent(new Event('lightning'))
        schedule()
      }, 9000 + Math.random() * 14000)
    }
    t = window.setTimeout(() => {
      setFlash(1)
      window.dispatchEvent(new Event('lightning'))
      schedule()
    }, 2500)
    return () => window.clearTimeout(t)
  }, [])

  return (
    <>
      <canvas ref={canvas} className="pointer-events-none fixed inset-0 z-[5]" style={{ opacity: rain ? 1 : 0 }} />
      <div key={flash} className={`lightning ${flash ? 'flash' : ''}`} />
      <div className="vignette" />
      <div className="grain" />
    </>
  )
}

/** true for ~1s whenever lightning strikes */
export function useLightning() {
  const [lit, setLit] = useState(false)
  useEffect(() => {
    let t = 0
    const on = () => {
      setLit(true)
      window.clearTimeout(t)
      t = window.setTimeout(() => setLit(false), 650)
    }
    window.addEventListener('lightning', on)
    return () => {
      window.removeEventListener('lightning', on)
      window.clearTimeout(t)
    }
  }, [])
  return lit
}
