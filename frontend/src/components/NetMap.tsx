import type { LocationId, NetEdge, NetNode } from '../lib/api'

const NAMES: Record<LocationId, string[]> = {
  manor: ['Rose garden', 'Boathouse', 'Orchard', 'Stables', 'Greenhouse', 'Old well', 'Chapel ruins', 'Hedge maze', 'Lake path', 'Gatehouse', 'Ice house', 'Folly', 'Kitchen garden', 'Woodshed', 'Stone bridge', 'Dovecote', 'Yew walk', 'Sundial', 'Bramble wood', 'Carriage drive', 'Mill pond', "Gardener's hut"],
  hotel: ['Linen room', 'Stairwell B', 'Service lift', 'Laundry', 'Boiler room', 'Kitchen pass', 'Loading bay', 'Roof access', 'Staff lockers', 'Ballroom', 'Wine cellar', 'Mezzanine', 'Fire stairs', 'Cold store', 'Back office', 'Valet bay', 'Pool plant', 'Bell desk', 'Ice room', 'Freight lift', 'Laundry chute', 'Conference hall'],
}

export function nodeName(id: string, loc: LocationId, entry: string, target: string, escape: { from: string; to: string }) {
  if (id === entry) return escape.from
  if (id === target) return escape.to
  const n = Number(id.replace('n', ''))
  return NAMES[loc][(n - 1) % NAMES[loc].length]
}

type Props = {
  loc: LocationId
  nodes: NetNode[]
  edges: NetEdge[]
  entry: string
  target: string
  escape: { from: string; to: string }
  visited?: Set<string>
  path?: string[]
  blocked?: Set<string>
  killer?: string
  trail?: string[]
  clickable?: (id: string) => boolean
  onNode?: (id: string) => void
  hint?: string | null
}

const X = (x: number) => 40 + x * 9.2
const Y = (y: number) => 30 + y * 5.4

export default function NetMap(p: Props) {
  const pos = Object.fromEntries(p.nodes.map((n) => [n.id, n]))
  const onPath = new Set<string>()
  for (let i = 1; i < (p.path?.length ?? 0); i++) onPath.add([p.path![i - 1], p.path![i]].sort().join('-'))
  const onTrail = new Set<string>()
  for (let i = 1; i < (p.trail?.length ?? 0); i++) onTrail.add([p.trail![i - 1], p.trail![i]].sort().join('-'))
  const manor = p.loc === 'manor'
  const k = p.killer ? pos[p.killer] : null

  return (
    <svg viewBox="0 0 1000 600" className="w-full">
      <defs>
        <radialGradient id="ground" cx="50%" cy="40%" r="75%">
          <stop offset="0" stopColor={manor ? '#14201a' : '#17181f'} />
          <stop offset="1" stopColor="#07090a" />
        </radialGradient>
        <radialGradient id="lantern">
          <stop offset="0" stopColor="#ffcf86" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffcf86" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="danger">
          <stop offset="0" stopColor="#ff4b3a" stopOpacity="0.6" />
          <stop offset="1" stopColor="#ff4b3a" stopOpacity="0" />
        </radialGradient>
        <filter id="rough"><feTurbulence baseFrequency="0.02" numOctaves="2" /><feDisplacementMap in="SourceGraphic" scale="6" /></filter>
      </defs>
      <rect width="1000" height="600" fill="url(#ground)" />
      {manor &&
        Array.from({ length: 70 }).map((_, i) => (
          <circle key={i} cx={(i * 137) % 1000} cy={(i * 89) % 600} r={8 + (i % 5) * 4} fill="#0a120d" opacity="0.7" />
        ))}
      {!manor &&
        Array.from({ length: 12 }).map((_, i) => (
          <line key={i} x1="0" y1={i * 50} x2="1000" y2={i * 50} stroke="#fff" strokeOpacity="0.025" />
        ))}

      {p.edges.map((e) => {
        const a = pos[e.a], b = pos[e.b]
        const key = [e.a, e.b].sort().join('-')
        const hot = onPath.has(key)
        const tr = onTrail.has(key)
        return (
          <g key={key}>
            <line x1={X(a.x)} y1={Y(a.y)} x2={X(b.x)} y2={Y(b.y)} stroke={manor ? '#3a352b' : '#2c2f38'} strokeWidth={manor ? 7 : 5} strokeLinecap="round" />
            <line x1={X(a.x)} y1={Y(a.y)} x2={X(b.x)} y2={Y(b.y)} stroke={manor ? '#5a5242' : '#444956'} strokeWidth="1.5" strokeDasharray={manor ? '2 6' : '0'} opacity="0.8" />
            {hot && <line x1={X(a.x)} y1={Y(a.y)} x2={X(b.x)} y2={Y(b.y)} stroke="#c9a45c" strokeWidth="4" strokeLinecap="round" />}
            {tr && <line x1={X(a.x)} y1={Y(a.y)} x2={X(b.x)} y2={Y(b.y)} stroke="#c2312a" strokeWidth="4" strokeLinecap="round" strokeDasharray="8 6" />}
          </g>
        )
      })}

      {p.nodes.map((n) => {
        const x = X(n.x), y = Y(n.y)
        const blocked = p.blocked?.has(n.id) ?? n.blocked
        const end = n.id === p.entry || n.id === p.target
        const vis = p.visited?.has(n.id)
        const can = p.clickable?.(n.id) ?? false
        const isHint = p.hint === n.id
        return (
          <g key={n.id} className={can ? 'cursor-pointer' : ''} onClick={() => can && p.onNode?.(n.id)}>
            {vis && <circle cx={x} cy={y} r="34" fill="url(#lantern)" />}
            {isHint && <circle cx={x} cy={y} r="18" fill="none" stroke="#c9a45c" strokeWidth="2" className="pulse-ring" />}
            {can && <circle cx={x} cy={y} r="20" fill="transparent" stroke="#c9a45c" strokeOpacity="0.0" className="hover:[stroke-opacity:.6]" strokeWidth="2" />}
            {end ? (
              <g>
                <circle cx={x} cy={y} r="13" fill={n.id === p.target ? '#c9a45c' : '#8f1d1d'} />
                <circle cx={x} cy={y} r="19" fill="none" stroke={n.id === p.target ? '#c9a45c' : '#c2312a'} strokeWidth="1.5" opacity="0.6" />
              </g>
            ) : blocked ? (
              <g>
                <rect x={x - 9} y={y - 9} width="18" height="18" fill="#2a0c0c" stroke="#c2312a" strokeWidth="2" />
                <path d={`M${x - 5} ${y - 5} L${x + 5} ${y + 5} M${x + 5} ${y - 5} L${x - 5} ${y + 5}`} stroke="#c2312a" strokeWidth="2" />
              </g>
            ) : (
              <circle cx={x} cy={y} r="7" fill={vis ? '#ffcf86' : '#1b1d22'} stroke={vis ? '#ffcf86' : '#6b6f78'} strokeWidth="2" />
            )}
            <text x={x} y={y + (end ? 36 : 24)} textAnchor="middle" fontFamily="Inter" fontSize={end ? 13 : 10.5} fill={end ? '#e9e0c9' : blocked ? '#c2312a' : '#8a93a3'} letterSpacing="0.5">
              {nodeName(n.id, p.loc, p.entry, p.target, p.escape)}
            </text>
          </g>
        )
      })}

      {k && (
        <g style={{ transition: 'transform .6s ease' }} transform={`translate(${X(k.x)} ${Y(k.y)})`}>
          <circle r="40" fill="url(#danger)" />
          <circle r="11" fill="#0a0a0a" stroke="#ff4b3a" strokeWidth="3" />
          <circle r="4" fill="#ff4b3a" />
        </g>
      )}
    </svg>
  )
}
