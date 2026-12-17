/* "Under the hood": every AI technique from the lab manual, where it lives in
   the code, where it shows up in the game, and live numbers from the server. */
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, BACKEND_HINT } from '../lib/api'
import type { AIReport } from '../lib/api'

const TOPICS: { lab: string; topic: string; file: string; where: string; clo: string }[] = [
  { lab: 'Lab 3', topic: 'Breadth-first and depth-first search', file: 'engine/network.py · uninformed()', where: 'Escape route screen: two of the five route planners', clo: 'CLO-5' },
  { lab: 'Lab 4', topic: 'Uniform-cost search', file: 'engine/network.py · search(algo="ucs")', where: 'Escape route screen', clo: 'CLO-5' },
  { lab: 'Lab 5', topic: 'Greedy best-first search', file: 'engine/network.py · search(algo="greedy")', where: 'Escape route screen', clo: 'CLO-5' },
  { lab: 'Lab 6', topic: 'A* search', file: 'engine/network.py · search(algo="astar")', where: 'Escape route screen; scores positions in the chase', clo: 'CLO-5' },
  { lab: 'Lab 7', topic: 'Hill climbing and simulated annealing', file: 'engine/local_search.py', where: 'Deductions screen: "Reconstruct the night"', clo: 'CLO-5' },
  { lab: 'Lab 9', topic: 'Genetic algorithm', file: 'engine/genetic.py · evolve()', where: 'Every new case: chooses how much evidence is left (Standard / Scarce)', clo: 'CLO-5' },
  { lab: 'Lab 10', topic: 'Minimax with alpha-beta pruning', file: 'engine/battle.py', where: 'The chase after an arrest: the killer plays against you', clo: 'CLO-5' },
  { lab: 'Lab 11', topic: 'Constraint satisfaction (backtracking, forward checking, MRV, AC-3)', file: 'engine/csp.py · engine/case_generator.py', where: 'Every new case: who was where, and who did it', clo: 'CLO-6' },
  { lab: 'Labs 13–14', topic: 'Regression (time of death)', file: 'engine/ml.py · TimeOfDeathModel', where: 'Case file: pathologist panel', clo: 'CLO-5' },
  { lab: 'Labs 13–14', topic: 'Classification (suspect risk, logistic regression)', file: 'engine/ml.py · SuspectRiskModel', where: 'Deductions screen: analyst model bars', clo: 'CLO-5' },
  { lab: 'Lab 15', topic: 'Knowledge representation and rule-based reasoning', file: 'engine/rules.py · engine/detective_rules.py', where: 'Deductions screen: chain of reasoning; validates every case', clo: 'CLO-5 / CLO-6' },
]

export default function Lab() {
  const nav = useNavigate()
  const [r, setR] = useState<AIReport | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    api.aiReport().then(setR).catch(() => setError(BACKEND_HINT))
  }, [])

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-6xl px-6 py-8">
        <button className="text-xs uppercase tracking-[0.25em] text-fog hover:text-paper" onClick={() => nav('/')}>← Menu</button>
        <div className="eyebrow mt-4">Under the hood</div>
        <h1 className="mt-1 font-display text-4xl text-paper">The AI behind every case</h1>
        <p className="mt-1 max-w-3xl text-sm text-fog">
          Each technique from the lab manual has a job in the game. Together they generate a case, make sure it can be solved, help you reason about it and play against you at the end (CLO-6).
        </p>

        <div className="glass mt-6 overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="text-[10px] uppercase tracking-widest text-fog">
              <tr>
                {['Lab', 'Technique', 'Code', 'In the game', 'CLO'].map((h) => <th key={h} className="px-4 py-3 font-normal">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {TOPICS.map((t) => (
                <tr key={t.topic} className="border-t border-brass/10">
                  <td className="px-4 py-2 text-brass">{t.lab}</td>
                  <td className="px-4 py-2 text-paper">{t.topic}</td>
                  <td className="px-4 py-2 font-type text-[12px] text-fog">{t.file}</td>
                  <td className="px-4 py-2 text-fog">{t.where}</td>
                  <td className="px-4 py-2 text-paper">{t.clo}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {error && <p className="mt-4 font-type text-sm text-crimson">{error}</p>}
        {!r && !error && <p className="mt-6 text-sm text-fog">Running every algorithm on fresh data…</p>}
        {r && (
          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            <div className="glass p-5">
              <div className="eyebrow">Case generator · nodes searched</div>
              {([['plain', 'Plain backtracking'], ['fc', 'Forward checking + MRV'], ['mac', 'AC-3 after every step (MAC)']] as const).map(([k, l]) => (
                <div key={k} className="mt-2 flex justify-between text-sm"><span className="text-fog">{l}</span><span className="font-type text-paper">{r.csp[k]}</span></div>
              ))}
              <p className="mt-3 text-[11px] text-fog">Mean over 10 cases.</p>
            </div>
            <div className="glass p-5">
              <div className="eyebrow">Route planners · 10 maps</div>
              <table className="mt-2 w-full text-sm">
                <thead className="text-[10px] uppercase tracking-widest text-fog"><tr><th className="text-left font-normal">Method</th><th className="text-right font-normal">Checked</th><th className="text-right font-normal">Shortest</th></tr></thead>
                <tbody>
                  {Object.entries(r.search).map(([a, v]) => (
                    <tr key={a}><td className="uppercase text-fog">{a}</td><td className="text-right font-type text-paper">{v.expanded}</td><td className="text-right font-type text-paper">{v.optimal}/{v.of}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="glass p-5">
              <div className="eyebrow">Machine learning · held-out test data</div>
              <div className="mt-2 text-sm text-fog">Time of death (regression)</div>
              <div className="font-type text-paper">R² {r.ml.time_of_death.r2} · error {r.ml.time_of_death.mae_min} min</div>
              <div className="text-[11px] text-fog">raw features: {r.ml.time_of_death.raw_mae_min} min · 0.8 °C/h rule: {r.ml.time_of_death.baseline_mae_min} min</div>
              <div className="mt-3 text-sm text-fog">Suspect risk (classification)</div>
              <div className="font-type text-paper">accuracy {r.ml.suspect_risk.accuracy} · F1 {r.ml.suspect_risk.f1}</div>
              <div className="text-[11px] text-fog">killer ranked first in {Math.round(r.ml.suspect_risk.top1 * 100)}% of test cases (chance: 20%)</div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
