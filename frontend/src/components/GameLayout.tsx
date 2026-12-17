import { useEffect } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { clockText, DAWN_MIN, useGame } from '../store/game'
import Settings from './Settings'
import Journal from './Journal'

const NAV = [
  { to: '/map', label: 'Floor plan' },
  { to: '/suspects', label: 'Suspects' },
  { to: '/evidence', label: 'Case file' },
  { to: '/corkboard', label: 'Corkboard' },
  { to: '/board', label: 'Deductions' },
  { to: '/timeline', label: 'Timeline' },
  { to: '/escape', label: 'Escape route' },
  { to: '/accuse', label: 'Accuse', danger: true },
]

export default function GameLayout({ children }: { children: React.ReactNode }) {
  const { game, clues, reset, minutes } = useGame()
  const nav = useNavigate()
  const [settings, setSettings] = useState(false)
  const { pathname } = useLocation()
  const verdict = useGame((s) => s.verdict)
  useEffect(() => {
    // dawn: the case goes cold, so the detective must name someone now
    if (game && minutes >= DAWN_MIN && !verdict && !useGame.getState().coldCase && !pathname.startsWith('/accuse') && pathname !== '/chase') nav('/accuse')
  }, [game, minutes, verdict, pathname, nav])
  if (!game) return <>{children}</>
  if (pathname.startsWith('/room/')) return <div className="h-full">{children}<Journal /></div>
  const total = game.rooms.reduce((n, r) => n + r.clue_count, 0)
  const found = Object.keys(clues).length

  return (
    <div className="flex h-full flex-col">
      <header className="relative z-40 flex items-center justify-between gap-4 border-b border-brass/15 bg-black/55 px-6 py-3 backdrop-blur-md">
        <button className="flex items-baseline gap-3 text-left" onClick={() => nav('/briefing')}>
          <span className="title-xl whitespace-nowrap text-xl text-paper">Dead of Night</span>
          <span className="hidden whitespace-nowrap font-display text-lg italic text-brass 2xl:inline">{game.location.name}</span>
        </button>
        <nav className="flex items-center gap-1">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              className={({ isActive }) =>
                `whitespace-nowrap px-2 py-2 text-[10px] font-semibold uppercase tracking-[0.16em] transition-colors 2xl:px-4 2xl:text-[11px] 2xl:tracking-[0.2em] ${
                  isActive
                    ? n.danger ? 'text-crimson' : 'text-paper'
                    : n.danger ? 'text-crimson/60 hover:text-crimson' : 'text-fog hover:text-paper'
                } ${isActive ? 'border-b border-current' : 'border-b border-transparent'}`
              }
            >
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-3 whitespace-nowrap text-[11px] text-fog">
          <span className="hidden 2xl:inline">
            Clues <span className="font-semibold text-brass">{found}</span> / {total}
          </span>
          <span className={`font-type text-sm ${DAWN_MIN - minutes <= 30 ? 'text-crimson' : 'text-paper'}`} title="The case goes cold at dawn (07:00)">
            ◷ {clockText(minutes)}
          </span>
          <span className="hidden 2xl:inline">Case #{game.seed}</span>
          <button className="uppercase tracking-[0.2em] hover:text-paper" onClick={() => window.dispatchEvent(new Event('journal'))} title="Tab">Notebook</button>
          <button className="uppercase tracking-[0.2em] hover:text-paper" onClick={() => setSettings(true)}>Settings</button>
          <button
            className="uppercase tracking-[0.2em] hover:text-paper"
            onClick={() => {
              reset()
              nav('/')
            }}
          >
            New case
          </button>
        </div>
      </header>
      <main className="min-h-0 flex-1 overflow-y-auto">{children}</main>
      <Settings open={settings} onClose={() => setSettings(false)} />
      <Journal />
    </div>
  )
}
