/* Reusable SVG building blocks for the room scenes. Every scene is drawn in a
   1600 x 900 box with one-point perspective: the back wall spans
   x 300..1300, y 140..620 and the floor runs out to the bottom corners. */
import type { ReactNode } from 'react'

export const W = 1600
export const H = 900
export const BW = { x1: 300, y1: 140, x2: 1300, y2: 620 }

export function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

/** Shared gradients and patterns. Render once per scene. */
export function Defs({ lit }: { lit: boolean }) {
  return (
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={lit ? '#5d6f92' : '#0b1220'} />
        <stop offset="1" stopColor={lit ? '#2b3550' : '#141c2c'} />
      </linearGradient>
      <radialGradient id="moonGlow">
        <stop offset="0" stopColor="#dfe8f5" stopOpacity="0.9" />
        <stop offset="0.25" stopColor="#9fb3d1" stopOpacity="0.35" />
        <stop offset="1" stopColor="#9fb3d1" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="warm">
        <stop offset="0" stopColor="#ffcf86" stopOpacity="0.95" />
        <stop offset="0.3" stopColor="#ff9b40" stopOpacity="0.4" />
        <stop offset="1" stopColor="#ff7a20" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="cool">
        <stop offset="0" stopColor="#bcd3ff" stopOpacity="0.6" />
        <stop offset="1" stopColor="#7d9be0" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="redGlow">
        <stop offset="0" stopColor="#ff4b3a" stopOpacity="0.7" />
        <stop offset="1" stopColor="#ff2a1a" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="floorShade" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#000" stopOpacity="0.55" />
        <stop offset="1" stopColor="#000" stopOpacity="0" />
      </linearGradient>
      <linearGradient id="wallShade" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#000" stopOpacity="0.5" />
        <stop offset="0.5" stopColor="#000" stopOpacity="0" />
        <stop offset="1" stopColor="#000" stopOpacity="0.35" />
      </linearGradient>
      <linearGradient id="brass" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#e3c27a" />
        <stop offset="0.5" stopColor="#8a6a32" />
        <stop offset="1" stopColor="#d4b066" />
      </linearGradient>
      <linearGradient id="wood" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#4a2d1a" />
        <stop offset="1" stopColor="#24150c" />
      </linearGradient>
      <linearGradient id="water" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#1f4a5e" />
        <stop offset="1" stopColor="#0b1c26" />
      </linearGradient>
      <pattern id="damask" width="60" height="80" patternUnits="userSpaceOnUse">
        <path d="M30 6 C40 20 40 30 30 40 C20 30 20 20 30 6Z M30 46 C38 56 38 66 30 74 C22 66 22 56 30 46Z" fill="#fff" opacity="0.05" />
        <circle cx="0" cy="40" r="4" fill="#fff" opacity="0.04" />
        <circle cx="60" cy="40" r="4" fill="#fff" opacity="0.04" />
      </pattern>
      <pattern id="stripes" width="44" height="10" patternUnits="userSpaceOnUse">
        <rect width="22" height="10" fill="#fff" opacity="0.035" />
      </pattern>
      <pattern id="tiles" width="80" height="80" patternUnits="userSpaceOnUse">
        <rect width="40" height="40" fill="#fff" opacity="0.06" />
        <rect x="40" y="40" width="40" height="40" fill="#fff" opacity="0.06" />
      </pattern>
      <filter id="blur6"><feGaussianBlur stdDeviation="6" /></filter>
      <filter id="blur2"><feGaussianBlur stdDeviation="2" /></filter>
    </defs>
  )
}

type ShellProps = {
  wall: string
  floor: string
  ceiling?: string
  pattern?: 'damask' | 'stripes' | 'none'
  floorType?: 'boards' | 'marble' | 'carpet' | 'tiles'
  wainscot?: string
}

/** Room box: ceiling, walls, floor with perspective lines. */
export function Shell({ wall, floor, ceiling = '#0b0a0a', pattern = 'damask', floorType = 'boards', wainscot }: ShellProps) {
  const { x1, y1, x2, y2 } = BW
  const lines: ReactNode[] = []
  if (floorType === 'boards' || floorType === 'marble') {
    for (let i = 0; i <= 16; i++) {
      const bx = x1 + ((x2 - x1) * i) / 16
      const fx = -200 + (2000 * i) / 16
      lines.push(<line key={`v${i}`} x1={bx} y1={y2} x2={fx} y2={H} stroke="#000" strokeOpacity={floorType === 'boards' ? 0.35 : 0.15} strokeWidth="2" />)
    }
  }
  if (floorType === 'marble' || floorType === 'tiles') {
    for (let i = 1; i < 8; i++) {
      const t = Math.pow(i / 8, 1.8)
      const y = y2 + (H - y2) * t
      lines.push(<line key={`h${i}`} x1={0} y1={y} x2={W} y2={y} stroke="#000" strokeOpacity="0.2" strokeWidth="2" />)
    }
  }
  return (
    <g>
      <polygon points={`0,0 ${W},0 ${x2},${y1} ${x1},${y1}`} fill={ceiling} />
      <rect x={x1} y={y1} width={x2 - x1} height={y2 - y1} fill={wall} />
      {pattern !== 'none' && <rect x={x1} y={y1} width={x2 - x1} height={y2 - y1} fill={`url(#${pattern})`} />}
      <polygon points={`0,0 ${x1},${y1} ${x1},${y2} 0,${H}`} fill={wall} />
      <polygon points={`0,0 ${x1},${y1} ${x1},${y2} 0,${H}`} fill="#000" opacity="0.35" />
      <polygon points={`${W},0 ${x2},${y1} ${x2},${y2} ${W},${H}`} fill={wall} />
      <polygon points={`${W},0 ${x2},${y1} ${x2},${y2} ${W},${H}`} fill="#000" opacity="0.45" />
      {wainscot && (
        <>
          <rect x={x1} y={y2 - 130} width={x2 - x1} height={130} fill={wainscot} />
          {Array.from({ length: 8 }).map((_, i) => (
            <rect key={i} x={x1 + 18 + i * 123} y={y2 - 112} width={100} height={94} fill="none" stroke="#000" strokeOpacity="0.35" strokeWidth="3" />
          ))}
          <rect x={x1} y={y2 - 136} width={x2 - x1} height={8} fill="#000" opacity="0.4" />
          <polygon points={`0,${H - 0} ${x1},${y2} ${x1},${y2 - 130} 0,${H - 360}`} fill={wainscot} opacity="0.7" />
          <polygon points={`${W},${H} ${x2},${y2} ${x2},${y2 - 130} ${W},${H - 360}`} fill={wainscot} opacity="0.55" />
        </>
      )}
      <rect x={x1} y={y1} width={x2 - x1} height={y2 - y1} fill="url(#wallShade)" />
      <polygon points={`${x1},${y2} ${x2},${y2} ${W},${H} 0,${H}`} fill={floor} />
      {floorType === 'tiles' && <polygon points={`${x1},${y2} ${x2},${y2} ${W},${H} 0,${H}`} fill="url(#tiles)" opacity="0.6" />}
      {floorType === 'carpet' && <polygon points={`${x1},${y2} ${x2},${y2} ${W},${H} 0,${H}`} fill="url(#damask)" opacity="0.6" />}
      {lines}
      <polygon points={`${x1},${y2} ${x2},${y2} ${W},${H} 0,${H}`} fill="url(#floorShade)" />
      <line x1={x1} y1={y2} x2={x2} y2={y2} stroke="#000" strokeOpacity="0.6" strokeWidth="4" />
    </g>
  )
}

export function Window({ x, y, w, h, lit, curtains = '#4b0f14', city = false }: { x: number; y: number; w: number; h: number; lit: boolean; curtains?: string | null; city?: boolean }) {
  const r = rng(x * 7 + y)
  return (
    <g>
      <rect x={x - 10} y={y - 10} width={w + 20} height={h + 20} fill="#1a120c" />
      <rect x={x} y={y} width={w} height={h} fill="url(#sky)" />
      <circle cx={x + w * 0.7} cy={y + h * 0.28} r={w * 0.5} fill="url(#moonGlow)" opacity={lit ? 1 : 0.55} />
      <circle cx={x + w * 0.7} cy={y + h * 0.28} r={w * 0.07} fill="#e9eef5" opacity="0.85" />
      {city
        ? Array.from({ length: 14 }).map((_, i) => {
            const bw = w / 10
            const bh = h * (0.15 + r() * 0.45)
            return <rect key={i} x={x + (i * w) / 13 - 6} y={y + h - bh} width={bw} height={bh} fill="#06080d" />
          })
        : <path d={`M${x} ${y + h * 0.78} Q${x + w * 0.3} ${y + h * 0.62} ${x + w * 0.55} ${y + h * 0.74} T${x + w} ${y + h * 0.7} L${x + w} ${y + h} L${x} ${y + h}Z`} fill="#05070b" />}
      {Array.from({ length: 22 }).map((_, i) => {
        const rx = x + r() * w, ry = y + r() * (h - 20)
        return <line key={i} x1={rx} y1={ry} x2={rx - 3} y2={ry + 12 + r() * 10} stroke="#c6d4ea" strokeOpacity="0.3" strokeWidth="1.5" />
      })}
      <line x1={x + w / 2} y1={y} x2={x + w / 2} y2={y + h} stroke="#1a120c" strokeWidth="8" />
      <line x1={x} y1={y + h * 0.45} x2={x + w} y2={y + h * 0.45} stroke="#1a120c" strokeWidth="8" />
      {curtains && (
        <>
          <path d={`M${x - 40} ${y - 30} L${x + w * 0.18} ${y - 30} C${x + w * 0.1} ${y + h * 0.4} ${x + w * 0.2} ${y + h * 0.8} ${x + w * 0.1} ${y + h + 40} L${x - 40} ${y + h + 40}Z`} fill={curtains} />
          <path d={`M${x + w + 40} ${y - 30} L${x + w * 0.82} ${y - 30} C${x + w * 0.9} ${y + h * 0.4} ${x + w * 0.8} ${y + h * 0.8} ${x + w * 0.9} ${y + h + 40} L${x + w + 40} ${y + h + 40}Z`} fill={curtains} />
          {[0.25, 0.55, 0.8].map((t) => (
            <g key={t} stroke="#000" strokeOpacity="0.35" strokeWidth="5">
              <line x1={x - 40 + (w * 0.2 + 40) * t} y1={y - 30} x2={x - 40 + (w * 0.15 + 40) * t} y2={y + h + 40} />
              <line x1={x + w + 40 - (w * 0.2 + 40) * t} y1={y - 30} x2={x + w + 40 - (w * 0.15 + 40) * t} y2={y + h + 40} />
            </g>
          ))}
          <rect x={x - 60} y={y - 44} width={w + 120} height={16} rx="6" fill="url(#brass)" opacity="0.7" />
        </>
      )}
    </g>
  )
}

export function WindowGlow({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return (
    <g style={{ mixBlendMode: 'screen' }}>
      <polygon points={`${x},${y + h} ${x + w},${y + h} ${x + w + 260},${900} ${x - 160},${900}`} fill="#9fb6d8" opacity="0.07" />
      <rect x={x} y={y} width={w} height={h} fill="#7f97c0" opacity="0.18" filter="url(#blur6)" />
    </g>
  )
}

export function Door({ x, y, w, h, color = '#2b1a10', open = false }: { x: number; y: number; w: number; h: number; color?: string; open?: boolean }) {
  return (
    <g>
      <rect x={x - 12} y={y - 12} width={w + 24} height={h + 12} fill="#120b06" />
      {open ? (
        <>
          <rect x={x} y={y} width={w} height={h} fill="#030304" />
          <polygon points={`${x},${y} ${x + w * 0.28},${y + 20} ${x + w * 0.28},${y + h - 6} ${x},${y + h}`} fill={color} />
        </>
      ) : (
        <>
          <rect x={x} y={y} width={w} height={h} fill={color} />
          <rect x={x + w * 0.12} y={y + h * 0.08} width={w * 0.76} height={h * 0.36} fill="none" stroke="#000" strokeOpacity="0.4" strokeWidth="4" />
          <rect x={x + w * 0.12} y={y + h * 0.52} width={w * 0.76} height={h * 0.4} fill="none" stroke="#000" strokeOpacity="0.4" strokeWidth="4" />
          <circle cx={x + w * 0.84} cy={y + h * 0.5} r="6" fill="url(#brass)" />
        </>
      )}
    </g>
  )
}

export function Bookshelf({ x, y, w, h, seed = 1 }: { x: number; y: number; w: number; h: number; seed?: number }) {
  const r = rng(seed)
  const shelves = Math.max(3, Math.round(h / 90))
  const sh = h / shelves
  const books: ReactNode[] = []
  const colors = ['#5b1a1a', '#1f3326', '#2a2238', '#4a3a1e', '#1c2836', '#6b4a22', '#3b1414', '#2f2f2a']
  for (let s = 0; s < shelves; s++) {
    let bx = x + 10
    while (bx < x + w - 24) {
      const bw = 9 + r() * 14
      const bh = sh * (0.55 + r() * 0.35)
      const lean = r() < 0.06
      books.push(
        <rect key={`${s}-${bx}`} x={bx} y={y + s * sh + sh - bh - 8} width={bw} height={bh}
          fill={colors[Math.floor(r() * colors.length)]} transform={lean ? `rotate(8 ${bx} ${y + s * sh + sh - 8})` : undefined} />,
      )
      if (r() < 0.3) books.push(<rect key={`g${s}-${bx}`} x={bx + 2} y={y + s * sh + sh - bh} width={bw - 4} height="3" fill="#c9a45c" opacity="0.6" />)
      bx += bw + 1.5 + (r() < 0.08 ? 26 : 0)
    }
  }
  return (
    <g>
      <rect x={x - 12} y={y - 18} width={w + 24} height={h + 24} fill="url(#wood)" />
      <rect x={x} y={y} width={w} height={h} fill="#0f0905" />
      {books}
      {Array.from({ length: shelves }).map((_, s) => (
        <rect key={s} x={x - 4} y={y + (s + 1) * sh - 9} width={w + 8} height="9" fill="#3a2414" />
      ))}
      <rect x={x} y={y} width={w} height={h} fill="url(#wallShade)" opacity="0.7" />
    </g>
  )
}

export function Fireplace({ x, y, w = 280, h = 240 }: { x: number; y: number; w?: number; h?: number }) {
  return (
    <g>
      <rect x={x - 30} y={y - 30} width={w + 60} height="30" fill="#3a3430" />
      <rect x={x - 16} y={y} width={w + 32} height={h} fill="#2b2622" />
      <rect x={x + 36} y={y + 50} width={w - 72} height={h - 50} fill="#050303" />
      <g className="fire">
        <path d={`M${x + w / 2 - 50} ${y + h - 10} C${x + w / 2 - 50} ${y + h - 60} ${x + w / 2 - 20} ${y + h - 70} ${x + w / 2 - 10} ${y + h - 110} C${x + w / 2 + 10} ${y + h - 70} ${x + w / 2 + 50} ${y + h - 60} ${x + w / 2 + 46} ${y + h - 10}Z`} fill="#ff8a2a" opacity="0.85" />
        <path d={`M${x + w / 2 - 26} ${y + h - 10} C${x + w / 2 - 26} ${y + h - 40} ${x + w / 2} ${y + h - 50} ${x + w / 2 + 4} ${y + h - 78} C${x + w / 2 + 14} ${y + h - 46} ${x + w / 2 + 28} ${y + h - 40} ${x + w / 2 + 24} ${y + h - 10}Z`} fill="#ffd27a" />
      </g>
      <rect x={x + 50} y={y + h - 16} width={w - 100} height="10" rx="5" fill="#1c0f08" />
      <rect x={x - 40} y={y + h} width={w + 80} height="14" fill="#1a1715" />
    </g>
  )
}

export function FireGlow({ x, y, w = 280, h = 240 }: { x: number; y: number; w?: number; h?: number }) {
  return (
    <g style={{ mixBlendMode: 'screen' }}>
      <ellipse className="fire" cx={x + w / 2} cy={y + h - 40} rx={w * 1.2} ry={h * 1.1} fill="url(#warm)" opacity="0.55" />
    </g>
  )
}

export function Chandelier({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}><g className="sway">
      <line x1="0" y1="-200" x2="0" y2="0" stroke="#3a2e1c" strokeWidth="3" />
      <ellipse cx="0" cy="10" rx="110" ry="18" fill="none" stroke="url(#brass)" strokeWidth="5" />
      <ellipse cx="0" cy="-20" rx="60" ry="10" fill="none" stroke="url(#brass)" strokeWidth="4" />
      {[-100, -60, -20, 20, 60, 100].map((cx) => (
        <g key={cx}>
          <rect x={cx - 3} y="-8" width="6" height="18" fill="#e9e1cf" opacity="0.6" />
          <path d={`M${cx} 18 l-4 20 l4 8 l4 -8z`} fill="#cfd8e6" opacity="0.4" />
        </g>
      ))}
      <path d="M-30 20 Q0 70 30 20" fill="none" stroke="url(#brass)" strokeWidth="4" />
    </g></g>
  )
}

export function Painting({ x, y, w, h, kind = 'portrait' }: { x: number; y: number; w: number; h: number; kind?: 'portrait' | 'landscape' | 'ship' }) {
  return (
    <g>
      <rect x={x - 14} y={y - 14} width={w + 28} height={h + 28} fill="url(#brass)" />
      <rect x={x} y={y} width={w} height={h} fill="#15120e" />
      {kind === 'portrait' && (
        <>
          <ellipse cx={x + w / 2} cy={y + h * 0.4} rx={w * 0.17} ry={h * 0.16} fill="#5a4030" opacity="0.8" />
          <path d={`M${x + w * 0.2} ${y + h} C${x + w * 0.25} ${y + h * 0.64} ${x + w * 0.75} ${y + h * 0.64} ${x + w * 0.8} ${y + h}Z`} fill="#1d2129" />
        </>
      )}
      {kind === 'landscape' && <path d={`M${x} ${y + h * 0.7} Q${x + w * 0.4} ${y + h * 0.4} ${x + w} ${y + h * 0.66} L${x + w} ${y + h} L${x} ${y + h}Z`} fill="#26301f" />}
      {kind === 'ship' && (
        <>
          <rect x={x} y={y + h * 0.65} width={w} height={h * 0.35} fill="#1b2a36" />
          <path d={`M${x + w * 0.3} ${y + h * 0.66} L${x + w * 0.7} ${y + h * 0.66} L${x + w * 0.64} ${y + h * 0.76} L${x + w * 0.36} ${y + h * 0.76}Z M${x + w * 0.5} ${y + h * 0.2} L${x + w * 0.5} ${y + h * 0.66} L${x + w * 0.68} ${y + h * 0.6}Z`} fill="#c8bfa8" opacity="0.6" />
        </>
      )}
      <rect x={x} y={y} width={w} height={h} fill="url(#wallShade)" />
    </g>
  )
}

export function Rug({ cx, cy, rx, ry, color = '#4a1418' }: { cx: number; cy: number; rx: number; ry: number; color?: string }) {
  return (
    <g>
      <polygon points={`${cx - rx * 0.7},${cy - ry} ${cx + rx * 0.7},${cy - ry} ${cx + rx},${cy + ry} ${cx - rx},${cy + ry}`} fill={color} />
      <polygon points={`${cx - rx * 0.6},${cy - ry * 0.78} ${cx + rx * 0.6},${cy - ry * 0.78} ${cx + rx * 0.85},${cy + ry * 0.8} ${cx - rx * 0.85},${cy + ry * 0.8}`} fill="none" stroke="#c9a45c" strokeOpacity="0.35" strokeWidth="5" />
      <polygon points={`${cx - rx * 0.7},${cy - ry} ${cx + rx * 0.7},${cy - ry} ${cx + rx},${cy + ry} ${cx - rx},${cy + ry}`} fill="url(#floorShade)" opacity="0.5" />
    </g>
  )
}

export function Desk({ x, y, w = 420, h = 150 }: { x: number; y: number; w?: number; h?: number }) {
  return (
    <g>
      <polygon points={`${x + 30},${y} ${x + w - 30},${y} ${x + w},${y + 34} ${x},${y + 34}`} fill="#4b2c18" />
      <rect x={x} y={y + 34} width={w} height="16" fill="#2c180c" />
      <rect x={x + 10} y={y + 50} width={w * 0.3} height={h - 50} fill="#2a170b" />
      <rect x={x + w * 0.7 - 10} y={y + 50} width={w * 0.3} height={h - 50} fill="#2a170b" />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x={x + 22} y={y + 62 + i * ((h - 60) / 3)} width={w * 0.3 - 24} height={(h - 60) / 3 - 10} fill="none" stroke="#000" strokeOpacity="0.4" strokeWidth="3" />
          <rect x={x + w * 0.7 + 2} y={y + 62 + i * ((h - 60) / 3)} width={w * 0.3 - 24} height={(h - 60) / 3 - 10} fill="none" stroke="#000" strokeOpacity="0.4" strokeWidth="3" />
        </g>
      ))}
      <ellipse cx={x + w / 2} cy={y + h + 6} rx={w * 0.6} ry="16" fill="#000" opacity="0.5" />
    </g>
  )
}

export function Lamp({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-4" y="-60" width="8" height="60" fill="url(#brass)" />
      <ellipse cx="0" cy="0" rx="22" ry="6" fill="url(#brass)" />
      <path d="M-34 -60 L34 -60 L20 -100 L-20 -100Z" fill="#1f4a2c" />
    </g>
  )
}

export function LampGlow({ x, y, s = 1, color = 'warm' }: { x: number; y: number; s?: number; color?: 'warm' | 'cool' | 'redGlow' }) {
  return (
    <g style={{ mixBlendMode: 'screen' }}>
      <ellipse cx={x} cy={y - 40 * s} rx={220 * s} ry={170 * s} fill={`url(#${color})`} opacity="0.7" />
    </g>
  )
}

export function Armchair({ x, y, s = 1, color = '#4a1418', flip = false }: { x: number; y: number; s?: number; color?: string; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <ellipse cx="0" cy="8" rx="110" ry="16" fill="#000" opacity="0.5" />
      <path d="M-80 0 L-80 -150 C-80 -200 80 -200 80 -150 L80 0Z" fill={color} />
      <path d="M-80 -150 C-80 -200 80 -200 80 -150" fill="none" stroke="#000" strokeOpacity="0.3" strokeWidth="6" />
      <rect x="-100" y="-90" width="40" height="90" rx="16" fill={color} />
      <rect x="60" y="-90" width="40" height="90" rx="16" fill={color} />
      <rect x="-100" y="-90" width="40" height="90" rx="16" fill="#000" opacity="0.25" />
      <rect x="-62" y="-60" width="124" height="40" rx="8" fill={color} />
      <rect x="-62" y="-60" width="124" height="40" rx="8" fill="#fff" opacity="0.05" />
      <rect x="-90" y="0" width="10" height="16" fill="#1a0e06" />
      <rect x="80" y="0" width="10" height="16" fill="#1a0e06" />
    </g>
  )
}

export function Clock({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x} y={y} width="80" height="320" fill="url(#wood)" />
      <path d={`M${x - 6} ${y} L${x + 86} ${y} L${x + 70} ${y - 26} L${x + 10} ${y - 26}Z`} fill="#2a170b" />
      <circle cx={x + 40} cy={y + 50} r="28" fill="#d9cfb6" />
      <line x1={x + 40} y1={y + 50} x2={x + 40} y2={y + 30} stroke="#111" strokeWidth="3" />
      <line x1={x + 40} y1={y + 50} x2={x + 54} y2={y + 56} stroke="#111" strokeWidth="3" />
      <rect x={x + 18} y={y + 100} width="44" height="170" fill="#0b0704" />
      <g className="sway"><line x1={x + 40} y1={y + 100} x2={x + 40} y2={y + 220} stroke="url(#brass)" strokeWidth="3" /><circle cx={x + 40} cy={y + 226} r="12" fill="url(#brass)" /></g>
    </g>
  )
}

export function Staircase({ x, y }: { x: number; y: number }) {
  return (
    <g>
      {Array.from({ length: 10 }).map((_, i) => (
        <g key={i}>
          <rect x={x + i * 22} y={y - i * 34} width={360 - i * 28} height="34" fill={i % 2 ? '#2d1e14' : '#3a271a'} />
          <rect x={x + i * 22} y={y - i * 34} width={360 - i * 28} height="6" fill="#000" opacity="0.4" />
        </g>
      ))}
      <rect x={x + 40} y={y - 290} width={250} height={290} fill="#5c1418" opacity="0.6" />
      <path d={`M${x - 30} ${y - 70} L${x + 190} ${y - 400}`} stroke="#3a2414" strokeWidth="14" />
      {Array.from({ length: 9 }).map((_, i) => (
        <line key={i} x1={x - 20 + i * 24} y1={y - 80 - i * 36} x2={x - 20 + i * 24} y2={y + 26 - i * 34} stroke="#2a180c" strokeWidth="6" />
      ))}
      <rect x={x - 46} y={y - 110} width="32" height="146" fill="#3a2414" />
      <circle cx={x - 30} cy={y - 118} r="16" fill="url(#brass)" />
    </g>
  )
}

export function Bed({ x, y, w = 520, color = '#3c1218' }: { x: number; y: number; w?: number; color?: string }) {
  return (
    <g>
      <rect x={x} y={y - 260} width="24" height="300" fill="url(#wood)" />
      <rect x={x + w - 24} y={y - 260} width="24" height="300" fill="url(#wood)" />
      <path d={`M${x - 20} ${y - 270} L${x + w + 20} ${y - 270} L${x + w + 20} ${y - 240} C${x + w * 0.7} ${y - 200} ${x + w * 0.3} ${y - 200} ${x - 20} ${y - 240}Z`} fill={color} />
      <rect x={x + 24} y={y - 160} width={w - 48} height="120" fill="#2a170b" />
      <rect x={x + 30} y={y - 40} width={w - 60} height="60" rx="10" fill="#d6cfbf" />
      <ellipse cx={x + w * 0.32} cy={y - 40} rx="70" ry="24" fill="#ebe5d8" />
      <ellipse cx={x + w * 0.68} cy={y - 40} rx="70" ry="24" fill="#ebe5d8" />
      <polygon points={`${x + 10},${y} ${x + w - 10},${y} ${x + w + 70},${y + 170} ${x - 70},${y + 170}`} fill={color} />
      <polygon points={`${x + 10},${y} ${x + w - 10},${y} ${x + w + 70},${y + 170} ${x - 70},${y + 170}`} fill="url(#floorShade)" opacity="0.4" />
      <rect x={x - 70} y={y + 170} width={w + 140} height="40" fill="#24070b" />
    </g>
  )
}

export function Dresser({ x, y, w = 240 }: { x: number; y: number; w?: number }) {
  return (
    <g>
      <ellipse cx={x + w / 2} cy={y - 150} rx={w * 0.32} ry="80" fill="url(#brass)" />
      <ellipse cx={x + w / 2} cy={y - 150} rx={w * 0.28} ry="70" fill="#1b2230" />
      <ellipse cx={x + w / 2 - 20} cy={y - 170} rx={w * 0.1} ry="30" fill="#fff" opacity="0.06" />
      <rect x={x} y={y - 60} width={w} height="140" fill="url(#wood)" />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x={x + 14} y={y - 48 + i * 42} width={w - 28} height="34" fill="none" stroke="#000" strokeOpacity="0.4" strokeWidth="3" />
          <circle cx={x + w / 2} cy={y - 31 + i * 42} r="4" fill="url(#brass)" />
        </g>
      ))}
    </g>
  )
}

export function Counter({ x, y, w, top = '#cfc8ba', body = '#2a2c2e' }: { x: number; y: number; w: number; top?: string; body?: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height="150" fill={body} />
      {Array.from({ length: Math.floor(w / 110) }).map((_, i) => (
        <rect key={i} x={x + 12 + i * 110} y={y + 30} width="92" height="108" fill="none" stroke="#000" strokeOpacity="0.4" strokeWidth="3" />
      ))}
      <rect x={x - 10} y={y - 16} width={w + 20} height="18" fill={top} />
      <rect x={x - 10} y={y + 2} width={w + 20} height="6" fill="#000" opacity="0.35" />
    </g>
  )
}

export function Pans({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x} y={y} width="420" height="8" fill="#3a3a3a" />
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i} className="sway">
          <line x1={x + 40 + i * 85} y1={y + 8} x2={x + 40 + i * 85} y2={y + 40} stroke="#555" strokeWidth="3" />
          <circle cx={x + 40 + i * 85} cy={y + 40 + 26 + i * 4} r={24 + i * 4} fill="#8a4b2a" />
          <circle cx={x + 34 + i * 85} cy={y + 34 + 26 + i * 4} r={8} fill="#e0a070" opacity="0.4" />
        </g>
      ))}
    </g>
  )
}

export function Table({ x, y, w = 300, cloth = '#d8d1c0' }: { x: number; y: number; w?: number; cloth?: string }) {
  return (
    <g>
      <ellipse cx={x + w / 2} cy={y + 120} rx={w * 0.6} ry="18" fill="#000" opacity="0.5" />
      <rect x={x + 20} y={y + 20} width="14" height="100" fill="#2a170b" />
      <rect x={x + w - 34} y={y + 20} width="14" height="100" fill="#2a170b" />
      <polygon points={`${x + 20},${y} ${x + w - 20},${y} ${x + w},${y + 26} ${x},${y + 26}`} fill={cloth} />
      <path d={`M${x} ${y + 26} L${x + w} ${y + 26} L${x + w - 6} ${y + 70} Q${x + w / 2} ${y + 80} ${x + 6} ${y + 70}Z`} fill={cloth} opacity="0.85" />
    </g>
  )
}

export function Plant({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-30 0 L30 0 L22 -60 L-22 -60Z" fill="#3a2a1c" />
      {[-60, -30, 0, 30, 60].map((a, i) => (
        <path key={i} d={`M0 -60 Q${a} -140 ${a * 1.6} -${150 + (i % 2) * 40}`} stroke="#1c2b1a" strokeWidth="10" fill="none" strokeLinecap="round" />
      ))}
    </g>
  )
}

export function Trees({ y, seed = 3, color = '#05080a', count = 9 }: { y: number; seed?: number; color?: string; count?: number }) {
  const r = rng(seed)
  return (
    <g fill={color}>
      {Array.from({ length: count }).map((_, i) => {
        const x = (i / (count - 1)) * 1600 + (r() - 0.5) * 80
        const h = 180 + r() * 220
        return (
          <g key={i}>
            <rect x={x - 6} y={y - h * 0.4} width="12" height={h * 0.4} />
            <ellipse cx={x} cy={y - h * 0.6} rx={60 + r() * 50} ry={h * 0.45} />
          </g>
        )
      })}
    </g>
  )
}

export function Sky({ lit, city = false, h = 520 }: { lit: boolean; city?: boolean; h?: number }) {
  const r = rng(11)
  return (
    <g>
      <rect width={W} height={h} fill="url(#sky)" />
      <circle cx="1180" cy="150" r="260" fill="url(#moonGlow)" opacity={lit ? 1 : 0.6} />
      <circle cx="1180" cy="150" r="44" fill="#e7edf6" opacity="0.9" />
      <path d="M0 220 Q300 160 600 230 T1200 210 T1600 240 L1600 300 Q1200 260 800 300 T0 300Z" fill="#0a0f18" opacity="0.7" />
      <path d="M200 120 Q500 70 820 140 T1500 110 L1500 150 Q1100 140 800 170 T200 160Z" fill="#0d1320" opacity="0.6" />
      {city &&
        Array.from({ length: 30 }).map((_, i) => {
          const bw = 40 + r() * 60
          const bh = 80 + r() * 260
          const x = i * 56 - 20
          return (
            <g key={i}>
              <rect x={x} y={h - bh} width={bw} height={bh} fill="#05070c" />
              {r() < 0.25 && <rect x={x + 10} y={h - bh + 20} width="6" height="8" fill="#ffcf86" opacity="0.3" />}
            </g>
          )
        })}
    </g>
  )
}

export function Fountain({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <ellipse cx={x} cy={y} rx="230" ry="60" fill="#3d3f42" />
      <ellipse cx={x} cy={y - 8} rx="205" ry="48" fill="url(#water)" />
      {Array.from({ length: 12 }).map((_, i) => (
        <ellipse key={i} cx={x - 150 + i * 28} cy={y - 8 + ((i * 13) % 20) - 10} rx="10" ry="2" fill="#9fb6d8" opacity="0.3" />
      ))}
      <rect x={x - 18} y={y - 150} width="36" height="140" fill="#4a4c50" />
      <ellipse cx={x} cy={y - 150} rx="80" ry="18" fill="#55575c" />
      <path d={`M${x - 20} ${y - 190} C${x - 20} ${y - 230} ${x + 20} ${y - 230} ${x + 20} ${y - 190} L${x + 14} ${y - 150} L${x - 14} ${y - 150}Z`} fill="#4a4c50" />
      <path d={`M${x} ${y - 230} Q${x - 70} ${y - 210} ${x - 76} ${y - 150} M${x} ${y - 230} Q${x + 70} ${y - 210} ${x + 76} ${y - 150}`} stroke="#9fb6d8" strokeOpacity="0.45" strokeWidth="3" fill="none" />
    </g>
  )
}

export function Hedge({ x, y, w, h = 120 }: { x: number; y: number; w: number; h?: number }) {
  return (
    <g>
      <rect x={x} y={y - h} width={w} height={h} rx="30" fill="#0f1a10" />
      <rect x={x} y={y - h} width={w} height={h * 0.4} rx="30" fill="#18291a" opacity="0.7" />
    </g>
  )
}

export function LampPost({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x - 5} y={y - 300} width="10" height="300" fill="#121214" />
      <path d={`M${x - 22} ${y - 300} L${x + 22} ${y - 300} L${x + 14} ${y - 350} L${x - 14} ${y - 350}Z`} fill="#ffcf86" opacity="0.7" />
      <path d={`M${x - 26} ${y - 296} L${x + 26} ${y - 296} M${x - 18} ${y - 354} L${x + 18} ${y - 354}`} stroke="#121214" strokeWidth="6" />
    </g>
  )
}

export function Lift({ x, y, w = 200, h = 300 }: { x: number; y: number; w?: number; h?: number }) {
  return (
    <g>
      <rect x={x - 24} y={y - 60} width={w + 48} height={h + 60} fill="url(#brass)" opacity="0.8" />
      <path d={`M${x + 20} ${y - 50} A${w / 2 - 20} 40 0 0 1 ${x + w - 20} ${y - 50}`} fill="#1a1510" />
      <rect x={x} y={y} width={w / 2 - 2} height={h} fill="#6a5634" />
      <rect x={x + w / 2 + 2} y={y} width={w / 2 - 2} height={h} fill="#5e4c2e" />
      <path d={`M${x + 20} ${y + 40} L${x + w / 2 - 20} ${y + 40} M${x + w / 2 + 20} ${y + 40} L${x + w - 20} ${y + 40}`} stroke="#000" strokeOpacity="0.3" strokeWidth="3" />
      <circle cx={x + w + 40} cy={y + h / 2} r="8" fill="#c2312a" />
    </g>
  )
}

export function BarShelves({ x, y, w }: { x: number; y: number; w: number }) {
  const r = rng(77)
  const bottles: ReactNode[] = []
  const cols = ['#7a3b12', '#1e4d2b', '#4b5a6a', '#8c6a2a', '#5e1520', '#c9b48a']
  for (let row = 0; row < 3; row++) {
    for (let bx = x + 20; bx < x + w - 30; bx += 26 + r() * 10) {
      const h = 50 + r() * 30
      const c = cols[Math.floor(r() * cols.length)]
      const by = y + row * 100 + 90
      bottles.push(
        <g key={`${row}-${bx}`}>
          <rect x={bx} y={by - h} width="18" height={h} rx="4" fill={c} opacity="0.9" />
          <rect x={bx + 6} y={by - h - 18} width="6" height="20" fill={c} />
          <rect x={bx + 2} y={by - h + 10} width="4" height={h - 20} fill="#fff" opacity="0.12" />
        </g>,
      )
    }
  }
  return (
    <g>
      <rect x={x} y={y} width={w} height="310" fill="#120a08" />
      <rect x={x} y={y} width={w} height="310" fill="url(#warm)" opacity="0.25" />
      {bottles}
      {[0, 1, 2].map((i) => <rect key={i} x={x} y={y + i * 100 + 90} width={w} height="8" fill="url(#brass)" opacity="0.6" />)}
    </g>
  )
}

export function Stool({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="0" cy="0" rx="42" ry="12" fill="#5c1418" />
      <rect x="-5" y="0" width="10" height="110" fill="url(#brass)" />
      <ellipse cx="0" cy="66" rx="26" ry="6" fill="none" stroke="url(#brass)" strokeWidth="4" />
      <ellipse cx="0" cy="112" rx="34" ry="8" fill="#000" opacity="0.6" />
    </g>
  )
}

export function Sofa({ x, y, w = 460, color = '#232a38' }: { x: number; y: number; w?: number; color?: string }) {
  return (
    <g>
      <ellipse cx={x + w / 2} cy={y + 30} rx={w * 0.6} ry="20" fill="#000" opacity="0.5" />
      <rect x={x} y={y - 160} width={w} height="110" rx="24" fill={color} />
      <rect x={x - 30} y={y - 90} width="60" height="110" rx="20" fill={color} />
      <rect x={x + w - 30} y={y - 90} width="60" height="110" rx="20" fill={color} />
      <rect x={x + 20} y={y - 70} width={w - 40} height="70" rx="12" fill={color} />
      <rect x={x + 20} y={y - 70} width={w - 40} height="70" rx="12" fill="#fff" opacity="0.05" />
      <line x1={x + w / 2} y1={y - 150} x2={x + w / 2} y2={y} stroke="#000" strokeOpacity="0.3" strokeWidth="4" />
    </g>
  )
}

export function Sconce({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x - 4} y={y} width="8" height="30" fill="url(#brass)" />
      <path d={`M${x - 16} ${y} L${x + 16} ${y} L${x + 10} ${y - 30} L${x - 10} ${y - 30}Z`} fill="#e8c98a" opacity="0.8" />
    </g>
  )
}

export function Railing({ y, x1 = 0, x2 = 1600 }: { y: number; x1?: number; x2?: number }) {
  return (
    <g>
      <rect x={x1} y={y - 90} width={x2 - x1} height="8" fill="#2a2d33" />
      {Array.from({ length: Math.floor((x2 - x1) / 40) + 1 }).map((_, i) => (
        <rect key={i} x={x1 + i * 40} y={y - 90} width="5" height="90" fill="#1d2025" />
      ))}
    </g>
  )
}
