import { useLightning } from '../components/Atmosphere'
import { rng } from '../scenes/parts'

export function ManorArt() {
  const lit = useLightning()
  return (
    <svg viewBox="0 0 600 340" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="ms" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={lit ? '#6b7da3' : '#0d1424'} />
          <stop offset="1" stopColor={lit ? '#2b3550' : '#1b2436'} />
        </linearGradient>
        <radialGradient id="mm"><stop offset="0" stopColor="#dfe8f5" stopOpacity="0.8" /><stop offset="1" stopColor="#9fb3d1" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="600" height="340" fill="url(#ms)" />
      <circle cx="470" cy="70" r="120" fill="url(#mm)" />
      <circle cx="470" cy="70" r="22" fill="#e7edf6" />
      {lit && <path d="M120 0 L100 60 L125 64 L95 150" stroke="#e9f0ff" strokeWidth="3" fill="none" />}
      <path d="M0 260 Q150 200 300 230 T600 220 L600 340 L0 340Z" fill="#070a0f" />
      <g fill="#04060a">
        <rect x="190" y="150" width="230" height="100" />
        <polygon points="180,150 305,90 430,150" />
        <rect x="210" y="110" width="18" height="50" />
        <rect x="380" y="100" width="18" height="60" />
        <rect x="290" y="60" width="30" height="60" />
        <polygon points="285,60 305,30 325,60" />
      </g>
      {[[220, 175], [260, 175], [345, 175], [385, 175], [220, 210], [385, 210]].map(([x, y], i) => (
        <rect key={i} x={x} y={y} width="14" height="20" fill={i === 3 ? '#ffcf86' : '#0b0f17'} opacity={i === 3 ? 0.8 : 1} />
      ))}
      <path d="M300 340 L305 250 L312 250 L330 340Z" fill="#141210" />
      {[40, 90, 520, 570].map((x, i) => (
        <g key={x} fill="#020305"><rect x={x - 3} y={200 + i * 5} width="6" height="60" /><ellipse cx={x} cy={190 + i * 5} rx="26" ry="50" /></g>
      ))}
    </svg>
  )
}

export function HotelArt() {
  const lit = useLightning()
  const r = rng(4)
  return (
    <svg viewBox="0 0 600 340" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="hs" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={lit ? '#5d6f92' : '#0a0e18'} />
          <stop offset="1" stopColor={lit ? '#2b3550' : '#22202a'} />
        </linearGradient>
      </defs>
      <rect width="600" height="340" fill="url(#hs)" />
      {Array.from({ length: 16 }).map((_, i) => {
        const h = 60 + r() * 120
        return <rect key={i} x={i * 40 - 10} y={340 - h} width={36} height={h} fill="#06070b" />
      })}
      <g>
        <rect x="230" y="40" width="140" height="300" fill="#0b0c12" />
        <polygon points="230,40 300,10 370,40" fill="#0b0c12" />
        <rect x="296" y="0" width="8" height="14" fill="#0b0c12" />
        {Array.from({ length: 12 }).map((_, row) =>
          Array.from({ length: 5 }).map((_, col) => {
            const on = row === 4 && col === 3
            return <rect key={`${row}-${col}`} x={242 + col * 25} y={56 + row * 22} width="14" height="12" fill={on ? '#ffcf86' : '#151824'} opacity={on ? 0.9 : 1} />
          }),
        )}
        <text x="300" y="330" textAnchor="middle" fontFamily="Cormorant Garamond" fontSize="18" letterSpacing="6" fill="#c2312a" opacity="0.7">MERIDIAN</text>
      </g>
      <rect y="320" width="600" height="20" fill="#05060a" />
    </svg>
  )
}
