import { useState } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import type { RoomId } from '../lib/api'
import { useGame } from '../store/game'

const LAYOUT: Partial<Record<RoomId, [number, number, number, number]>> = {
  outside: [20, 20, 240, 580],
  scene: [280, 20, 330, 150],
  passage: [280, 180, 330, 140],
  hub: [280, 330, 330, 270],
  private: [630, 20, 350, 300],
  service: [630, 330, 350, 270],
  security: [280, 620, 330, 160],
  kitchen: [630, 620, 350, 160],
}

function doorBetween(a: RoomId, b: RoomId): [number, number, boolean] | null {
  const la = LAYOUT[a], lb = LAYOUT[b]
  if (!la || !lb) return null
  const [ax, ay, aw, ah] = la
  const [bx, by, bw, bh] = lb
  if (Math.abs(ax + aw - bx) <= 22 || Math.abs(bx + bw - ax) <= 22) {
    const x = ax + aw < bx + 1 ? (ax + aw + bx) / 2 : (bx + bw + ax) / 2
    const y = (Math.max(ay, by) + Math.min(ay + ah, by + bh)) / 2
    return [x, y, true]
  }
  if (Math.abs(ay + ah - by) <= 22 || Math.abs(by + bh - ay) <= 22) {
    const y = ay + ah < by + 1 ? (ay + ah + by) / 2 : (by + bh + ay) / 2
    const x = (Math.max(ax, bx) + Math.min(ax + aw, bx + bw)) / 2
    return [x, y, false]
  }
  return null
}

export default function FloorPlan() {
  const game = useGame((s) => s.game)!
  const clues = useGame((s) => s.clues)
  const nav = useNavigate()
  const [hover, setHover] = useState<RoomId | null>(null)
  const foundIn = (r: RoomId) => Object.values(clues).filter((c) => c.room === r).length
  const info = game.rooms.find((r) => r.id === (hover ?? game.crime_room))!
  const H = game.rooms.some((r) => r.extra) ? 800 : 620

  return (
    <div className="mx-auto grid max-w-7xl gap-8 px-6 py-8 lg:grid-cols-[1fr_320px]">
      <div>
        <div className="eyebrow">Floor plan</div>
        <h1 className="mt-1 font-display text-4xl text-paper">{game.location.name}</h1>
        <p className="mt-1 text-sm text-fog">Pick a room to search it. Doors show how people could move between rooms.</p>

        <motion.svg
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          viewBox={`0 0 1000 ${H}`}
          className="mt-6 w-full"
          style={{ filter: 'drop-shadow(0 30px 60px rgba(0,0,0,.6))' }}
        >
          <defs>
            <pattern id="bp" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M20 0 L0 0 0 20" fill="none" stroke="#c9a45c" strokeOpacity="0.06" />
            </pattern>
            <pattern id="hatch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <line x1="0" y1="0" x2="0" y2="10" stroke="#c2312a" strokeOpacity="0.25" strokeWidth="3" />
            </pattern>
            <radialGradient id="roomlight">
              <stop offset="0" stopColor="#ffd9a0" stopOpacity="0.22" />
              <stop offset="1" stopColor="#ffd9a0" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="1000" height={H} fill="#0b0d12" />
          <rect width="1000" height={H} fill="url(#bp)" />
          {game.rooms.map((r) => {
            const lay = LAYOUT[r.id]
            if (!lay) return null
            const [x, y, w, h] = lay
            const crime = r.id === game.crime_room
            const f = foundIn(r.id)
            const on = hover === r.id
            return (
              <g
                key={r.id}
                className="cursor-pointer"
                onMouseEnter={() => setHover(r.id)}
                onMouseLeave={() => setHover(null)}
                onClick={() => nav(`/room/${r.id}`)}
              >
                <rect x={x} y={y} width={w} height={h} fill={on ? '#171a22' : '#11141a'} stroke={crime ? '#c2312a' : '#c9a45c'} strokeOpacity={on ? 0.9 : 0.45} strokeWidth={on ? 3 : 2} style={{ transition: 'all .3s' }} />
                {crime && <rect x={x} y={y} width={w} height={h} fill="url(#hatch)" />}
                {on && <ellipse cx={x + w / 2} cy={y + h / 2} rx={w * 0.7} ry={h * 0.7} fill="url(#roomlight)" />}
                <text x={x + 18} y={y + 34} fontFamily="Cormorant Garamond" fontSize="26" fill={crime ? '#e06a5f' : '#e9e0c9'}>{r.name}</text>
                <text x={x + 18} y={y + 56} fontFamily="Inter" fontSize="11" letterSpacing="2.5" fill="#8a93a3">
                  {r.extra ? 'STAFF ONLY' : `${f} / ${r.clue_count} CLUES FOUND`}
                </text>
                {crime && (
                  <g transform={`translate(${x + w - 40} ${y + h - 40})`}>
                    <path d="M-12 -12 L12 12 M12 -12 L-12 12" stroke="#c2312a" strokeWidth="4" />
                  </g>
                )}
                {f === r.clue_count && r.clue_count > 0 && (
                  <text x={x + w - 18} y={y + 34} textAnchor="end" fontFamily="Special Elite" fontSize="13" fill="#c9a45c">SEARCHED</text>
                )}
              </g>
            )
          })}
          {game.edges.map(([a, b]) => {
            const d = doorBetween(a, b)
            if (!d) return null
            const [x, y, vertical] = d
            return vertical ? (
              <g key={a + b}><rect x={x - 12} y={y - 22} width="24" height="44" fill="#0b0d12" /><path d={`M${x - 10} ${y - 20} A40 40 0 0 1 ${x + 10} ${y + 20}`} fill="none" stroke="#c9a45c" strokeOpacity="0.6" strokeWidth="1.5" /></g>
            ) : (
              <g key={a + b}><rect x={x - 22} y={y - 12} width="44" height="24" fill="#0b0d12" /><path d={`M${x - 20} ${y - 10} A40 40 0 0 0 ${x + 20} ${y + 10}`} fill="none" stroke="#c9a45c" strokeOpacity="0.6" strokeWidth="1.5" /></g>
            )
          })}
          <text x="980" y={H - 14} textAnchor="end" fontFamily="Special Elite" fontSize="12" fill="#8a93a3" opacity="0.6">
            PLAN — NOT TO SCALE — CASE #{game.seed}
          </text>
        </motion.svg>
      </div>

      <aside className="glass self-start p-6 lg:mt-24">
        <div className="eyebrow">{info.id === game.crime_room ? 'Scene of the crime' : 'Room'}</div>
        <h2 className="mt-1 font-display text-3xl text-paper">{info.name}</h2>
        <p className="mt-2 font-display text-lg italic leading-snug text-fog">{info.blurb}</p>
        <div className="mt-5 h-px bg-brass/15" />
        <div className="mt-4 flex justify-between text-sm text-fog">
          <span>Clues found</span>
          <span className="text-paper">{info.extra ? 'Staff only' : `${foundIn(info.id)} / ${info.clue_count}`}</span>
        </div>
        <button className="btn mt-6 w-full" onClick={() => nav(`/room/${info.id}`)}>Search this room</button>
        <div className="mt-8 text-xs leading-relaxed text-fog/80">
          <div className="eyebrow mb-2 !text-fog">Time of death</div>
          <span className="font-display text-2xl text-crimson">{game.crime_time}</span>
          <p className="mt-2">Statements and evidence cover {Object.values(game.times).join(', ')}.</p>
        </div>
      </aside>
    </div>
  )
}
