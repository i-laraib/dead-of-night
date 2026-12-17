import { useId } from 'react'

/** Procedural noir portraits: side-lit busts drawn in SVG. */
type Look = {
  skin: string
  hair: string
  style: 'long' | 'bob' | 'bun' | 'swept' | 'short' | 'bald' | 'cap' | 'hat'
  beard?: 'stubble' | 'full' | 'mustache'
  glasses?: boolean
  outfit: 'dress' | 'tails' | 'blazer' | 'suit' | 'tweed' | 'blouse' | 'workcoat' | 'turtleneck'
  cloth: string
  accent?: string
  extra?: 'pearls' | 'bowtie' | 'tie' | 'earrings' | 'lipstick' | 'scarf'
  female?: boolean
  age?: number
}

export const LOOKS: Record<string, Look> = {
  Ayesha: { skin: '#c99271', hair: '#120c0a', style: 'long', outfit: 'dress', cloth: '#4a1520', extra: 'pearls', female: true },
  Bilal: { skin: '#a8724f', hair: '#9a9a9a', style: 'bald', beard: 'mustache', outfit: 'tails', cloth: '#111216', extra: 'bowtie', age: 58 },
  Hamza: { skin: '#c48a64', hair: '#1a120d', style: 'swept', beard: 'stubble', outfit: 'blazer', cloth: '#2b3140', accent: '#d9d4c8' },
  Sana: { skin: '#d3a17e', hair: '#1c1410', style: 'bob', glasses: true, outfit: 'suit', cloth: '#1d2230', extra: 'earrings', female: true },
  Omar: { skin: '#b37b57', hair: '#bdbab3', style: 'short', beard: 'full', glasses: true, outfit: 'tweed', cloth: '#4a3e30', extra: 'tie', age: 52 },
  Zara: { skin: '#c78d69', hair: '#2a1a12', style: 'bun', outfit: 'blouse', cloth: '#d8d0c0', extra: 'earrings', female: true },
  Kamran: { skin: '#9c6747', hair: '#15100c', style: 'cap', beard: 'full', outfit: 'workcoat', cloth: '#3a3f2e' },
  Nadia: { skin: '#cf9a76', hair: '#0e0a09', style: 'hat', outfit: 'turtleneck', cloth: '#141414', extra: 'lipstick', female: true },
  Haroon: { skin: '#b98262', hair: '#d6d3cc', style: 'short', beard: 'mustache', outfit: 'suit', cloth: '#16181e', extra: 'tie', age: 64 },
}

export default function Portrait({ name, className = '', mood = 'neutral' }: { name: string; className?: string; mood?: 'neutral' | 'red' | 'dim' }) {
  const L = LOOKS[name] ?? LOOKS.Hamza
  const id = useId().replace(/:/g, '')
  const bgTop = mood === 'red' ? '#3a0c0c' : '#23262e'
  const f = L.female

  return (
    <svg viewBox="0 0 200 240" className={className} role="img" aria-label={name}>
      <defs>
        <radialGradient id={`bg${id}`} cx="30%" cy="25%" r="85%">
          <stop offset="0" stopColor={bgTop} />
          <stop offset="1" stopColor="#060608" />
        </radialGradient>
        <linearGradient id={`shade${id}`} x1="0" x2="1">
          <stop offset="0" stopColor="#fff2d8" stopOpacity="0.18" />
          <stop offset="0.45" stopColor="#000" stopOpacity="0" />
          <stop offset="0.62" stopColor="#000" stopOpacity="0.45" />
          <stop offset="1" stopColor="#000" stopOpacity="0.85" />
        </linearGradient>
        <linearGradient id={`cloth${id}`} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor={L.cloth} />
          <stop offset="1" stopColor="#000" />
        </linearGradient>
        <clipPath id={`frame${id}`}>
          <rect width="200" height="240" />
        </clipPath>
      </defs>
      <g clipPath={`url(#frame${id})`}>
        <rect width="200" height="240" fill={`url(#bg${id})`} />
        {/* back hair */}
        {L.style === 'long' && <path d="M52 92 C48 150 50 190 62 214 L138 214 C150 190 152 150 148 92 C140 50 60 50 52 92Z" fill={L.hair} />}
        {L.style === 'hat' && <path d="M58 96 C54 150 58 196 66 218 L134 218 C142 196 146 150 142 96Z" fill={L.hair} />}

        {/* shoulders / outfit */}
        <path d="M18 240 C22 196 50 178 82 170 L118 170 C150 178 178 196 182 240Z" fill={`url(#cloth${id})`} />
        {L.outfit === 'tails' && (
          <>
            <path d="M84 170 L100 222 L116 170 L110 168 L100 196 L90 168Z" fill="#e9e5dc" />
            <path d="M82 170 L100 230 L70 240 L60 186Z M118 170 L100 230 L130 240 L140 186Z" fill="#08090b" />
          </>
        )}
        {(L.outfit === 'blazer' || L.outfit === 'suit' || L.outfit === 'tweed') && (
          <>
            <path d={f ? 'M86 170 L100 206 L114 170Z' : 'M84 170 L100 214 L116 170Z'} fill={L.accent ?? (f ? '#c9c3b6' : '#e3ded3')} />
            <path d="M82 170 L100 222 L74 240 L58 188Z M118 170 L100 222 L126 240 L142 188Z" fill="#000" opacity="0.35" />
          </>
        )}
        {L.outfit === 'blouse' && <path d="M84 168 C90 180 110 180 116 168 L118 176 C108 190 92 190 82 176Z" fill="#efe9de" />}
        {L.outfit === 'turtleneck' && <path d="M82 150 L118 150 L120 176 C108 182 92 182 80 176Z" fill="#191919" />}
        {L.outfit === 'workcoat' && <path d="M86 168 L100 186 L114 168 L120 172 L100 200 L80 172Z" fill="#5a5f48" />}
        {L.outfit === 'dress' && <path d="M78 172 C88 196 112 196 122 172 L140 186 L140 240 L60 240 L60 186Z" fill="#000" opacity="0.25" />}
        {L.extra === 'tie' && <path d="M97 176 L103 176 L106 214 L100 222 L94 214Z" fill="#6d1b1b" />}
        {L.extra === 'bowtie' && <path d="M88 172 L100 177 L112 172 L112 184 L100 179 L88 184Z" fill="#050505" />}
        {L.extra === 'pearls' && (
          <g fill="#efe8da">
            {Array.from({ length: 11 }).map((_, i) => {
              const a = Math.PI * (0.15 + (0.7 * i) / 10)
              return <circle key={i} cx={100 - Math.cos(a) * 24} cy={170 + Math.sin(a) * 16} r="2.4" />
            })}
          </g>
        )}

        {/* neck */}
        <path d="M86 132 L86 172 C94 180 106 180 114 172 L114 132Z" fill={L.skin} />
        <path d="M86 150 C94 162 106 162 114 150 L114 172 C106 180 94 180 86 172Z" fill="#000" opacity="0.35" />

        {/* head */}
        <ellipse cx="100" cy="104" rx={f ? 30 : 32} ry={f ? 39 : 41} fill={L.skin} />
        {/* ears */}
        {L.style !== 'long' && L.style !== 'hat' && (
          <>
            <ellipse cx="68" cy="108" rx="5" ry="9" fill={L.skin} />
            <ellipse cx="132" cy="108" rx="5" ry="9" fill={L.skin} />
          </>
        )}

        {/* face features */}
        <g opacity="0.9">
          <path d="M80 94 Q88 89 95 93" stroke={L.hair === '#d6d3cc' || L.hair === '#bdbab3' || L.hair === '#9a9a9a' ? '#7a756c' : '#1a120d'} strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <path d="M105 93 Q112 89 120 94" stroke={L.hair === '#d6d3cc' || L.hair === '#bdbab3' || L.hair === '#9a9a9a' ? '#7a756c' : '#1a120d'} strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <path d="M82 102 Q88 98 94 102 Q88 105 82 102Z" fill="#1b120d" />
          <path d="M106 102 Q112 98 118 102 Q112 105 106 102Z" fill="#1b120d" />
          <circle cx="88.5" cy="101.8" r="0.9" fill="#fff" opacity="0.7" />
          <path d="M100 104 L97 120 Q100 123 104 121" stroke="#000" strokeOpacity="0.35" strokeWidth="1.6" fill="none" />
          <path d={f ? 'M91 132 Q100 136 109 132' : 'M90 132 Q100 134 110 132'} stroke={L.extra === 'lipstick' ? '#8c1a1f' : '#5b3326'} strokeWidth={L.extra === 'lipstick' ? 4 : 2.2} fill="none" strokeLinecap="round" />
          {(L.age ?? 30) > 50 && (
            <g stroke="#000" strokeOpacity="0.25" strokeWidth="1" fill="none">
              <path d="M84 110 Q86 113 90 113" />
              <path d="M110 113 Q114 113 116 110" />
              <path d="M92 126 Q90 130 91 133" />
              <path d="M108 126 Q110 130 109 133" />
            </g>
          )}
        </g>
        {L.beard === 'stubble' && <path d="M72 116 C76 138 88 146 100 146 C112 146 124 138 128 116 C122 132 112 138 100 138 C88 138 78 132 72 116Z" fill="#000" opacity="0.22" />}
        {L.beard === 'full' && <path d="M70 108 C70 140 84 150 100 150 C116 150 130 140 130 108 C126 124 118 128 112 126 Q100 122 88 126 C82 128 74 124 70 108Z M90 129 Q100 126 110 129 L110 134 Q100 132 90 134Z" fill={L.hair} />}
        {L.beard === 'mustache' && <path d="M88 128 Q94 123 100 126 Q106 123 112 128 Q106 130 100 128 Q94 130 88 128Z" fill={L.hair} />}

        {L.glasses && (
          <g fill="none" stroke="#c9a45c" strokeWidth="1.6" opacity="0.9">
            <circle cx="88" cy="102" r="9" />
            <circle cx="112" cy="102" r="9" />
            <path d="M97 101 Q100 98 103 101 M79 100 L68 98 M121 100 L132 98" />
          </g>
        )}

        {/* front hair */}
        {L.style === 'long' && <path d="M66 110 C62 70 80 58 100 60 C124 60 140 74 134 112 C130 90 118 78 100 76 C88 84 76 92 66 110Z" fill={L.hair} />}
        {L.style === 'bob' && <path d="M64 122 C56 80 76 58 102 60 C128 60 146 80 136 122 L128 124 C130 96 120 80 96 80 C84 86 78 96 74 124Z" fill={L.hair} />}
        {L.style === 'bun' && (
          <>
            <circle cx="100" cy="58" r="14" fill={L.hair} />
            <path d="M68 102 C66 72 82 62 100 62 C120 62 134 72 132 102 C126 84 114 78 100 78 C86 78 74 84 68 102Z" fill={L.hair} />
          </>
        )}
        {L.style === 'swept' && <path d="M68 98 C64 66 86 54 106 58 C126 60 138 74 132 100 C128 86 120 78 108 78 C96 72 82 80 68 98Z" fill={L.hair} />}
        {L.style === 'short' && <path d="M66 112 C62 72 82 60 100 60 C120 60 138 72 134 112 C131 98 128 86 120 82 C108 74 92 74 80 82 C72 86 69 98 66 112Z" fill={L.hair} />}
        {L.style === 'bald' && <path d="M68 108 C66 96 68 88 72 84 L74 104Z M132 108 C134 96 132 88 128 84 L126 104Z" fill={L.hair} />}
        {L.style === 'cap' && (
          <>
            <path d="M64 92 C64 62 84 54 102 54 C122 54 138 64 138 92Z" fill="#2c2a24" />
            <path d="M60 92 L142 92 L150 98 L62 98Z" fill="#1d1c18" />
          </>
        )}
        {L.style === 'hat' && (
          <>
            <path d="M30 86 C40 76 160 76 170 86 C160 94 40 94 30 86Z" fill="#0d0d0f" />
            <path d="M66 84 C66 56 82 46 100 46 C118 46 134 56 134 84Z" fill="#111114" />
            <rect x="66" y="74" width="68" height="8" fill="#5c1414" />
          </>
        )}
        {L.extra === 'earrings' && (
          <g fill="#d8b46a">
            <circle cx="69" cy="122" r="2.6" />
            <circle cx="131" cy="122" r="2.6" />
          </g>
        )}

        {/* key light / shadow pass over the whole bust */}
        <rect width="200" height="240" fill={`url(#shade${id})`} />
        {mood === 'dim' && <rect width="200" height="240" fill="#000" opacity="0.55" />}
      </g>
    </svg>
  )
}
