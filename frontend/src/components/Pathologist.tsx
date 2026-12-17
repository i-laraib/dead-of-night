/* The pathologist's report: body readings plus the regression model's
   time-of-death estimate (backend engine/ml.py, TimeOfDeathModel). */
import { useState } from 'react'
import { api, BACKEND_HINT } from '../lib/api'
import type { Autopsy } from '../lib/api'
import { useGame } from '../store/game'

const CLOTH = ['light', 'normal', 'heavy']
const RIGOR = ['none yet', 'setting in', 'full']

export default function Pathologist({ ready }: { ready: boolean }) {
  const g = useGame((s) => s.game)!
  const [a, setA] = useState<Autopsy | null>(null)
  const [error, setError] = useState<string | null>(null)
  const load = () => api.autopsy(g.game_id).then(setA).catch(() => setError(BACKEND_HINT))

  return (
    <div className="glass p-5">
      <div className="eyebrow">Pathologist · time of death</div>
      {!ready ? (
        <p className="mt-2 text-sm text-fog">The pathologist is waiting for you to examine the body.</p>
      ) : !a ? (
        <>
          <p className="mt-2 text-sm text-fog">Readings were taken from {g.location.victim.name} at 03:00. A regression model turns them into an estimate.</p>
          <button className="btn mt-3 !py-2 !text-[11px]" onClick={load}>Read the report</button>
          {error && <p className="mt-2 font-type text-xs text-crimson">{error}</p>}
        </>
      ) : (
        <div className="mt-2 font-type text-[13px] text-paper">
          <div>Body {a.readings.body_temp}°C · room {a.readings.room_temp}°C</div>
          <div>{a.readings.mass} kg · {CLOTH[a.readings.clothing]} clothing · rigor {RIGOR[a.readings.rigor]}</div>
          <div className="mt-2 font-display text-2xl text-brass">≈ {a.estimate} <span className="text-sm text-fog">± {Math.round(a.error_min)} min</span></div>
          <p className="mt-1 font-sans text-[11px] text-fog">Linear regression on cooling features, R² {a.metrics.r2} on {a.metrics.test} test cases. Compare it with the stopped clock.</p>
        </div>
      )}
    </div>
  )
}
