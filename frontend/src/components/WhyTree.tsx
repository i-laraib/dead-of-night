import type { GameInfo, Why } from '../lib/api'
import { factText } from '../lib/explain'

export default function WhyTree({ why, game, depth = 0 }: { why: Why; game: GameInfo; depth?: number }) {
  const given = why.rule === 'given'
  return (
    <div className={depth ? 'ml-5 border-l border-brass/20 pl-4' : ''}>
      <div className="py-1">
        <span className={given ? 'text-paper/80' : depth === 0 ? 'font-semibold text-crimson' : 'text-brass'}>{factText(why.fact, game)}</span>
        <span className="ml-2 text-[10px] uppercase tracking-widest text-fog/60">{given ? 'evidence' : why.rule.replace(/_/g, ' ')}</span>
      </div>
      {why.because.map((b, i) => (
        <WhyTree key={i} why={b} game={game} depth={depth + 1} />
      ))}
    </div>
  )
}
