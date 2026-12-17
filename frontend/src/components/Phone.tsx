import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { api, BACKEND_HINT } from '../lib/api'
import type { Digital } from '../lib/api'
import { useGame } from '../store/game'

/** The victim's phone, recovered from the body. */
export default function Phone({ onClose }: { onClose: () => void }) {
  const g = useGame((s) => s.game)!
  const seePhone = useGame((s) => s.seePhone)
  const [d, setD] = useState<Digital['phone'] | null>(null)
  const [tab, setTab] = useState<'msg' | 'calls'>('msg')
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    api.digital(g.game_id).then((x) => { setD(x.phone); seePhone() }).catch(() => setError(BACKEND_HINT))
  }, [g.game_id, seePhone])
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[70] grid place-items-center bg-black/75 p-6 backdrop-blur-sm" onClick={onClose}>
      <motion.div initial={{ y: 30 }} animate={{ y: 0 }} onClick={(e) => e.stopPropagation()} className="relative h-[620px] w-[310px] rounded-[38px] border-[10px] border-[#1a1a1c] bg-[#0d0f14] shadow-[0_30px_80px_rgba(0,0,0,.8)]">
        <div className="absolute left-1/2 top-2 h-5 w-24 -translate-x-1/2 rounded-full bg-black" />
        <div className="flex items-center justify-between px-5 pt-3 text-[11px] text-fog"><span>{g.crime_time}</span><span className="text-crimson">{d?.battery ?? '–'}%</span></div>
        <div className="mt-4 px-5">
          <div className="text-[10px] uppercase tracking-[0.25em] text-fog">Recovered from the body</div>
          <div className="font-display text-2xl text-paper">{d?.owner ?? '…'}</div>
          <div className="mt-3 flex gap-2 text-xs">
            {(['msg', 'calls'] as const).map((t) => (
              <button key={t} onClick={() => setTab(t)} className={`rounded-full px-3 py-1 ${tab === t ? 'bg-brass/20 text-brass' : 'text-fog'}`}>{t === 'msg' ? 'Messages' : 'Calls'}</button>
            ))}
          </div>
        </div>
        <div className="mt-3 h-[430px] space-y-3 overflow-y-auto px-4 pb-4">
          {error && <p className="text-crimson">{error}</p>}
          {tab === 'msg' && d?.messages.map((m, i) => (
            <div key={i} className="rounded-2xl rounded-tl-sm bg-[#1e2230] p-3">
              <div className="flex justify-between text-[10px] uppercase tracking-widest text-fog"><span>{m.from}</span><span>{m.time}</span></div>
              <div className="mt-1 text-sm text-paper">{m.text}</div>
            </div>
          ))}
          {tab === 'msg' && d && d.messages.length === 0 && <p className="text-sm text-fog">No messages tonight.</p>}
          {tab === 'calls' && d?.calls.map((c, i) => (
            <div key={i} className="flex items-center justify-between border-b border-white/5 py-2 text-sm">
              <span className={c.kind === 'missed' ? 'text-crimson' : 'text-paper'}>{c.kind === 'missed' ? '↙ Missed' : '↗ Outgoing'} · {c.from}</span>
              <span className="font-type text-xs text-fog">{c.time}{c.length ? ` · ${c.length}` : ''}</span>
            </div>
          ))}
          <p className="pt-2 text-[11px] leading-relaxed text-fog/70">Contacts are saved by initials only.</p>
        </div>
      </motion.div>
    </motion.div>
  )
}
