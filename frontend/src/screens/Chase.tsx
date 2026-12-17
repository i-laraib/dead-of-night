import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import NetMap, { nodeName } from '../components/NetMap'
import Portrait from '../components/Portrait'
import { api, BACKEND_HINT } from '../lib/api'
import type { Battle, NetworkData } from '../lib/api'
import { useGame } from '../store/game'

export default function Chase() {
  const { game, verdict, reset } = useGame()
  const g = game!
  const nav = useNavigate()
  const [net, setNet] = useState<NetworkData | null>(null)
  const [b, setB] = useState<Battle | null>(null)
  const [busy, setBusy] = useState(false)
  const [hint, setHint] = useState<string | null>(null)
  const [log, setLog] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const esc = g.location.escape
  const killer = verdict?.culprit ?? g.suspects[0].name
  const killerFull = g.suspects.find((s) => s.name === killer)?.full ?? 'The killer'

  const start = () => {
    setLog([])
    setHint(null)
    Promise.all([api.network(g.seed, 'astar'), api.battleStart(g.seed)])
      .then(([n, bt]) => {
        setNet(n)
        setB(bt)
      })
      .catch(() => setError(BACKEND_HINT))
  }
  useEffect(start, [g.seed])

  const name = (id: string) => (net ? nodeName(id, g.location.id, net.entry, net.target, esc) : id)

  async function act(action: 'block' | 'pass', node?: string) {
    if (!b || busy || b.status !== 'ongoing') return
    setBusy(true)
    setHint(null)
    try {
      const nb = await api.battleDefend(b.battle_id, action, node)
      setB(nb)
      setLog((l) => [
        ...(nb.ai ? [`${killerFull.split(' ')[0]} runs to the ${name(nb.ai.move)} (thought through ${nb.ai.nodes} possibilities, ${nb.ai.cutoffs} cut short).`] : []),
        action === 'block' ? `You send an officer to the ${name(node!)}.` : 'You hold your officers back.',
        ...l,
      ])
    } catch (e) {
      setLog((l) => [String(e).includes('cut off') ? 'You can’t seal that one: it would leave no way out at all.' : 'That spot can’t be blocked.', ...l])
    } finally {
      setBusy(false)
    }
  }

  async function advise() {
    if (!b) return
    const h = await api.battleHint(b.battle_id)
    setHint(h.node)
    setLog((l) => [h.action === 'block' && h.node ? `Your sergeant suggests blocking the ${name(h.node)}.` : 'Your sergeant suggests waiting.', ...l])
  }

  const blocked = new Set(b?.blocked ?? [])
  const canBlock = (id: string) => !!b && b.status === 'ongoing' && b.firewalls_left > 0 && id !== b.hacker && id !== b.target && !blocked.has(id)
  const pct = b ? Math.min(100, (b.spent / b.time_limit) * 100) : 0

  return (
    <div className="mx-auto max-w-[1400px] px-6 py-8">
      <div className="eyebrow !text-crimson">The chase</div>
      <h1 className="mt-1 font-display text-4xl text-paper">{killerFull} is running for the {esc.noun}.</h1>
      <p className="mt-1 max-w-3xl text-sm text-fog">
        Click a spot on the map to send an officer there (you have three), or wait. The killer thinks several moves ahead using minimax search. Hold them off until the police cordon closes.
      </p>
      {error && <p className="mt-4 font-type text-sm text-crimson">{error}</p>}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="glass relative overflow-hidden p-2">
          {net && b && (
            <NetMap loc={g.location.id} nodes={net.nodes} edges={net.edges} entry={net.entry} target={net.target} escape={esc}
              blocked={blocked} killer={b.hacker} trail={b.trail} clickable={canBlock} onNode={(id) => act('block', id)} hint={hint} />
          )}
          {b && b.status !== 'ongoing' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 flex flex-col items-center justify-center bg-black/75 text-center backdrop-blur-sm">
              <div className="eyebrow">{b.status === 'player_wins' ? 'Apprehended' : 'Escaped'}</div>
              <h2 className={`mt-2 font-display text-6xl ${b.status === 'player_wins' ? 'text-paper' : 'text-crimson'}`}>
                {b.status === 'player_wins' ? 'Cuffs on.' : 'Gone into the night.'}
              </h2>
              <p className="mt-3 max-w-md font-display text-lg italic text-fog">
                {b.status === 'player_wins'
                  ? `The cordon closes. ${killerFull} is led away in the rain.`
                  : `${killerFull} reached the ${esc.to.toLowerCase()} before the cordon closed. You'll find them. Eventually.`}
              </p>
              <div className="mt-6 flex gap-3">
                <button className="btn" onClick={start}>Try again</button>
                <button className="btn btn-solid" onClick={() => { reset(); nav('/') }}>New case</button>
              </div>
            </motion.div>
          )}
        </div>
        <aside className="space-y-4">
          <div className="glass flex items-center gap-4 p-4">
            <Portrait name={killer} className="h-20 w-16 shrink-0" mood="red" />
            <div>
              <div className="font-display text-xl text-paper">{killerFull}</div>
              <div className="text-xs text-fog">Now at: <span className="text-crimson">{b ? name(b.hacker) : '…'}</span></div>
            </div>
          </div>
          <div className="glass p-4">
            <div className="flex justify-between text-xs text-fog"><span>Police cordon</span><span>{b ? `${b.spent.toFixed(0)} / ${b.time_limit.toFixed(0)}` : ''}</span></div>
            <div className="mt-2 h-2 bg-ash"><div className="h-2 bg-brass transition-all duration-700" style={{ width: `${pct}%` }} /></div>
            <p className="mt-2 text-[11px] text-fog/70">Every step the killer takes uses time. When the bar fills, the cordon closes.</p>
            <div className="mt-4 flex items-center justify-between">
              <span className="text-xs text-fog">Officers left</span>
              <span className="flex gap-1.5">{[0, 1, 2].map((i) => <span key={i} className={`h-3 w-3 rounded-full ${i < (b?.firewalls_left ?? 0) ? 'bg-brass' : 'bg-ash'}`} />)}</span>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button className="btn !py-2" disabled={busy || b?.status !== 'ongoing'} onClick={() => act('pass')}>Wait</button>
              <button className="btn !py-2" disabled={busy || b?.status !== 'ongoing'} onClick={advise}>Advice</button>
            </div>
          </div>
          <div className="glass max-h-72 overflow-y-auto p-4 font-type text-[13px] leading-relaxed">
            {log.length === 0 && <p className="text-fog/70">The killer is at the {esc.from.toLowerCase()}. Your move.</p>}
            {log.map((l, i) => <p key={i} className={`mb-2 ${i === 0 ? 'text-paper' : 'text-fog'}`}>{l}</p>)}
          </div>
        </aside>
      </div>
    </div>
  )
}
