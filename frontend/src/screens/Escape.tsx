import { useEffect, useRef, useState } from 'react'
import NetMap from '../components/NetMap'
import { api, BACKEND_HINT } from '../lib/api'
import type { Algo, NetworkData, Trace } from '../lib/api'
import { useGame } from '../store/game'

const ALGOS: { id: Algo; label: string; note: string }[] = [
  { id: 'bfs', label: 'Breadth-first', note: 'Spreads out one corridor at a time. Fewest turns, but ignores distance.' },
  { id: 'dfs', label: 'Depth-first', note: 'Follows one corridor as deep as it goes, then backs up. Finds a way out, rarely the best one.' },
  { id: 'ucs', label: 'Uniform cost', note: 'Checks every route in order of distance. Always right, but slow.' },
  { id: 'greedy', label: 'Greedy best-first', note: 'Heads straight for the exit. Fast, but can pick a longer route.' },
  { id: 'astar', label: 'A* search', note: 'Distance so far plus distance to go. Fast and always right.' },
]

export default function Escape() {
  const g = useGame((s) => s.game)!
  const [data, setData] = useState<NetworkData | null>(null)
  const [traces, setTraces] = useState<Partial<Record<Algo, Trace>>>({})
  const [algo, setAlgo] = useState<Algo>('astar')
  const [visited, setVisited] = useState<Set<string>>(new Set())
  const [path, setPath] = useState<string[]>([])
  const [running, setRunning] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const timers = useRef<number[]>([])

  useEffect(() => {
    Promise.all(ALGOS.map((a) => api.network(g.seed, a.id)))
      .then((all) => {
        setData(all[ALGOS.length - 1])
        setTraces(Object.fromEntries(ALGOS.map((a, i) => [a.id, all[i].trace])))
      })
      .catch(() => setError(BACKEND_HINT))
    return () => timers.current.forEach(clearTimeout)
  }, [g.seed])

  function run() {
    const t = traces[algo]
    if (!t) return
    timers.current.forEach(clearTimeout)
    timers.current = []
    setVisited(new Set())
    setPath([])
    setRunning(true)
    t.expanded.forEach((id, i) => timers.current.push(window.setTimeout(() => setVisited((v) => new Set(v).add(id)), i * 140)))
    const start = t.expanded.length * 140 + 200
    t.path.forEach((_, i) => timers.current.push(window.setTimeout(() => {
      setPath(t.path.slice(0, i + 1))
      if (i === t.path.length - 1) setRunning(false)
    }, start + i * 200)))
  }

  const best = Math.min(...Object.values(traces).map((t) => t!.cost))
  const esc = g.location.escape

  return (
    <div className="mx-auto max-w-[1400px] px-6 py-8">
      <div className="eyebrow">Forensics · Escape route</div>
      <h1 className="mt-1 font-display text-4xl text-paper">If the killer runs, which way do they go?</h1>
      <p className="mt-1 max-w-3xl text-sm text-fog">
        Map the fastest way from the {esc.from.toLowerCase()} to the {esc.to.toLowerCase()} so you know where to post officers.
        Red squares are already blocked. Compare how five search methods find the route.
      </p>
      {error && <p className="mt-4 font-type text-sm text-crimson">{error}</p>}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="glass overflow-hidden p-2">
          {data && (
            <NetMap loc={g.location.id} nodes={data.nodes} edges={data.edges} entry={data.entry} target={data.target} escape={esc} visited={visited} path={path} />
          )}
        </div>
        <aside className="glass space-y-4 p-5">
          {ALGOS.map((a) => (
            <button key={a.id} onClick={() => setAlgo(a.id)} className={`w-full border p-3 text-left transition-all ${algo === a.id ? 'border-brass bg-brass/10' : 'border-brass/15 hover:border-brass/40'}`}>
              <div className="font-display text-xl text-paper">{a.label}</div>
              <div className="text-xs text-fog">{a.note}</div>
            </button>
          ))}
          <button className="btn btn-solid w-full" onClick={run} disabled={running || !data}>{running ? 'Searching…' : 'Trace the route'}</button>
          <table className="w-full text-sm">
            <thead className="text-[10px] uppercase tracking-widest text-fog">
              <tr><th className="py-1 text-left font-normal">Method</th><th className="text-right font-normal">Places checked</th><th className="text-right font-normal">Route length</th></tr>
            </thead>
            <tbody>
              {ALGOS.map((a) => {
                const t = traces[a.id]
                if (!t) return null
                const ok = Math.abs(t.cost - best) < 1e-6
                return (
                  <tr key={a.id} className={algo === a.id ? 'text-paper' : 'text-fog'}>
                    <td className="py-1">{a.label}</td>
                    <td className="text-right">{t.n_expanded}</td>
                    <td className="text-right">{t.cost.toFixed(1)} <span className={ok ? 'text-[#9fc29a]' : 'text-crimson'}>{ok ? '✓' : '✗'}</span></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          <p className="border-t border-brass/15 pt-3 text-xs leading-relaxed text-fog">
            Glowing lanterns are the places a method checked. A ✓ means it found the shortest route. Breadth-first and depth-first ignore distance (Lab 3). A* uses the straight-line distance to the exit as a guide, so it checks fewer places than uniform cost and never gets the answer wrong.
          </p>
        </aside>
      </div>
    </div>
  )
}
