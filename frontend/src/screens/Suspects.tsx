import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import Portrait from '../components/Portrait'
import { hasFact, useGame } from '../store/game'

export default function Suspects() {
  const { game, clues, asked, confronted } = useGame()
  const nav = useNavigate()
  return (
    <div className="mx-auto max-w-7xl px-6 py-8">
      <div className="eyebrow">Interrogation</div>
      <h1 className="mt-1 font-display text-4xl text-paper">Who do you want to talk to?</h1>
      <p className="mt-1 text-sm text-fog">Ask each of them where they were. Then catch them out with what you've found.</p>
      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
        {game!.suspects.map((s, i) => {
          const motive = hasFact(clues, (f) => f[0] === 'has_motive' && f[1] === s.name)
          const key = hasFact(clues, (f) => f[0] === 'has_access' && f[1] === s.name)
          const lies = confronted[s.name]?.length ?? 0
          const q = asked[s.name]?.length ?? 0
          return (
            <motion.button
              key={s.name}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              onClick={() => nav(`/suspects/${s.name}`)}
              className="glass group overflow-hidden text-left transition-all hover:-translate-y-1 hover:border-brass/50"
            >
              <div className="relative overflow-hidden">
                <Portrait name={s.name} className="w-full transition-transform duration-700 group-hover:scale-105" mood={lies ? 'red' : 'neutral'} />
                {lies > 0 && <span className="stamp absolute bottom-4 right-3 bg-black/30 text-sm !text-[#ff6b5e]">Lied ×{lies}</span>}
              </div>
              <div className="p-4">
                <div className="font-display text-xl text-paper">{s.full}</div>
                <div className="eyebrow mt-1 !tracking-[0.2em]">{s.role}</div>
                <div className="mt-3 flex flex-wrap gap-1.5 text-[10px] uppercase tracking-wider">
                  <span className={`border px-2 py-0.5 ${q ? 'border-paper/30 text-paper/80' : 'border-fog/20 text-fog/60'}`}>{q ? `${q}/4 times asked` : 'Not questioned'}</span>
                  {motive && <span className="border border-crimson/50 px-2 py-0.5 text-crimson">Motive</span>}
                  {key && <span className="border border-brass/50 px-2 py-0.5 text-brass">{game!.location.keyword}</span>}
                </div>
              </div>
            </motion.button>
          )
        })}
      </div>
    </div>
  )
}
