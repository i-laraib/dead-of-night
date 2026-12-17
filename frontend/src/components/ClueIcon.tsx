import type { ClueKind } from '../lib/api'

/** Small objects drawn in the scene where a clue lies (centred on 0,0). */
export function ClueObject({ kind, found }: { kind: ClueKind; found: boolean }) {
  const o = found ? 0.55 : 1
  switch (kind) {
    case 'trace':
      return (
        <g opacity={o}>
          <ellipse cx="-10" cy="4" rx="9" ry="16" fill="#3a2414" transform="rotate(-12)" />
          <ellipse cx="12" cy="-10" rx="9" ry="16" fill="#3a2414" transform="rotate(10)" />
          <circle cx="0" cy="0" r="3" fill="#e9e0c9" opacity="0.6" />
        </g>
      )
    case 'witness':
      return (
        <g opacity={o} transform="rotate(-8)">
          <rect x="-20" y="-14" width="40" height="28" fill="#e9e0c9" />
          {[-6, 0, 6].map((y) => <line key={y} x1="-14" y1={y} x2="14" y2={y} stroke="#555" strokeWidth="1.5" />)}
        </g>
      )
    case 'motive':
      return (
        <g opacity={o} transform="rotate(10)">
          <rect x="-24" y="-15" width="48" height="30" fill="#d8ccad" />
          <path d="M-24 -15 L0 4 L24 -15" fill="none" stroke="#8a7a5a" strokeWidth="2" />
          <circle cx="0" cy="4" r="5" fill="#8f1d1d" />
        </g>
      )
    case 'access':
      return (
        <g opacity={o}>
          <rect x="-22" y="-16" width="44" height="32" rx="3" fill="#4a1418" />
          <circle cx="-6" cy="0" r="6" fill="none" stroke="#c9a45c" strokeWidth="3" />
          <path d="M0 0 L16 0 M12 0 L12 6 M16 0 L16 6" stroke="#c9a45c" strokeWidth="3" />
        </g>
      )
    case 'crime':
      return null
    default:
      return (
        <g opacity={o}>
          <path d="M-14 8 L-4 -10 L6 4 L14 -6" fill="none" stroke="#9a9a9a" strokeWidth="3" />
        </g>
      )
  }
}

export function BodyOutline({ found }: { found: boolean }) {
  return (
    <g opacity={found ? 0.7 : 1}>
      <path
        d="M-150 -10 C-150 -40 -110 -44 -100 -20 L-40 -30 L20 -60 L40 -40 L0 -14 L80 -16 L150 -40 L160 -20 L90 10 L30 14 L60 50 L40 64 L-10 20 L-90 20 C-110 40 -150 24 -150 -10Z"
        fill="#000" fillOpacity="0.25" stroke="#e9e0c9" strokeWidth="4" strokeDasharray="10 6" />
      <ellipse cx="-20" cy="34" rx="60" ry="14" fill="#5a0d0d" opacity="0.8" />
    </g>
  )
}

export const KIND_LABEL: Record<ClueKind, string> = {
  crime: 'Crime scene',
  access: 'Access record',
  motive: 'Motive',
  trace: 'Physical evidence',
  witness: 'Witness statement',
  herring: 'Dead end',
  note: 'Note',
}
