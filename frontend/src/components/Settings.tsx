import { AnimatePresence, motion } from 'framer-motion'
import { useSettings } from '../store/settings'
import type { Quality } from '../store/settings'

const Q: { id: Quality; label: string; note: string }[] = [
  { id: 'low', label: 'Low', note: 'No shadows or ambient occlusion. For older laptops.' },
  { id: 'medium', label: 'Medium', note: 'Soft shadows, glow and depth of field.' },
  { id: 'high', label: 'High', note: 'Everything on, sharper image. Needs a decent GPU.' },
]

function Slider({ label, value, onChange, disabled }: { label: string; value: number; onChange: (v: number) => void; disabled?: boolean }) {
  return (
    <label className={`grid grid-cols-[110px_1fr_40px] items-center gap-4 text-sm ${disabled ? 'opacity-40' : ''}`}>
      <span className="text-fog">{label}</span>
      <input type="range" min={0} max={1} step={0.05} value={value} disabled={disabled} onChange={(e) => onChange(Number(e.target.value))} className="accent-[#c9a45c]" />
      <span className="text-right font-type text-xs text-paper">{Math.round(value * 100)}</span>
    </label>
  )
}

export default function Settings({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = useSettings()
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-6 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div
            role="dialog"
            aria-label="Settings"
            className="glass w-full max-w-xl p-8"
            initial={{ y: 20, scale: 0.98 }}
            animate={{ y: 0, scale: 1 }}
            exit={{ y: 20, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-3xl text-paper">Settings</h2>
              <button className="text-xs uppercase tracking-[0.25em] text-fog hover:text-paper" onClick={onClose}>Close ✕</button>
            </div>

            <div className="eyebrow mt-8">Graphics quality</div>
            <div className="mt-3 grid grid-cols-3 gap-3">
              {Q.map((q) => (
                <button key={q.id} onClick={() => s.set({ quality: q.id })} className={`border p-3 text-left transition ${s.quality === q.id ? 'border-brass bg-brass/10' : 'border-brass/15 hover:border-brass/40'}`}>
                  <div className="font-display text-xl text-paper">{q.label}</div>
                  <div className="mt-1 text-[11px] leading-snug text-fog">{q.note}</div>
                </button>
              ))}
            </div>

            <div className="eyebrow mt-8 flex items-center justify-between">
              <span>Sound</span>
              <label className="flex items-center gap-2 normal-case tracking-normal text-fog">
                <input type="checkbox" checked={s.muted} onChange={(e) => s.set({ muted: e.target.checked })} className="accent-[#c9a45c]" /> Mute all
              </label>
            </div>
            <div className="mt-4 space-y-3">
              <Slider label="Master" value={s.master} onChange={(v) => s.set({ master: v })} disabled={s.muted} />
              <Slider label="Music" value={s.music} onChange={(v) => s.set({ music: v })} disabled={s.muted} />
              <Slider label="Ambience" value={s.ambience} onChange={(v) => s.set({ ambience: v })} disabled={s.muted} />
              <Slider label="Effects" value={s.sfx} onChange={(v) => s.set({ sfx: v })} disabled={s.muted} />
            </div>

            <div className="eyebrow mt-8">Interface</div>
            <label className="mt-3 flex items-center gap-3 text-sm text-fog">
              <input type="checkbox" checked={s.hud} onChange={(e) => s.set({ hud: e.target.checked })} className="accent-[#c9a45c]" /> Show the HUD while exploring (H toggles it in game)
            </label>
            <button className="mt-3 text-xs uppercase tracking-[0.2em] text-brass hover:text-paper" onClick={() => s.set({ tutorialSeen: false, introSeen: {} })}>
              Replay the tutorial and case intros
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
