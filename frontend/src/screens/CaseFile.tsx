import { useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import type { Clue } from '../lib/api'
import { KIND_LABEL } from '../components/ClueIcon'
import EvidenceCard, { needsLab } from '../components/EvidenceCard'
import Phone from '../components/Phone'
import Pathologist from '../components/Pathologist'
import { ownerOf, traitReadable, useGame } from '../store/game'
import { TRAIT_NAME } from './Interrogation'

/** The inventory: every exhibit with its ID, where it was found, what kind it is, and what it tells you. */
export default function CaseFile() {
  const st = useGame()
  const g = st.game!
  const [open, setOpen] = useState<Clue | null>(null)
  const [filter, setFilter] = useState<'all' | 'lab' | 'linked'>('all')
  const [phone, setPhone] = useState(false)
  const hasPhone = !!st.searched[`${g.crime_room}:body`]
  const roomName = (id: string) => g.rooms.find((r) => r.id === id)?.name ?? id
  const list = Object.values(st.clues)
    .sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1)))
    .filter((c) => (filter === 'lab' ? needsLab(c) && !st.inspected[c.id] : filter === 'linked' ? !!(c.trait && ownerOf(c, g, st.observed, st.inspected)) : true))
  const status = (c: Clue) => {
    if (needsLab(c) && !st.inspected[c.id]) return { t: 'Needs the bench', cls: 'text-crimson' }
    if (c.trait) {
      const who = ownerOf(c, g, st.observed, st.inspected)
      return who ? { t: `Points to ${who}`, cls: 'text-brass' } : { t: 'Owner unknown', cls: 'text-fog' }
    }
    return { t: 'Logged', cls: 'text-fog' }
  }
  const analysis = (c: Clue) => {
    if (c.trait) {
      const t = c.trait
      const detail = traitReadable(c, st.inspected) ? `${TRAIT_NAME[t.category]}: ${t.value}` : `${TRAIT_NAME[t.category]}: unread`
      return `${detail} · ${roomName(t.room)} at ${g.times[t.slot]}`
    }
    if (c.kind === 'access') return 'Says who could get into the room'
    if (c.kind === 'motive') return 'A reason to want the victim dead'
    if (c.kind === 'crime') return `Time of death ${g.crime_time}`
    return '—'
  }
  const total = g.rooms.reduce((n, r) => n + r.clue_count, 0)
  const codes = Object.entries(st.codes)

  return (
    <div className="mx-auto max-w-7xl px-6 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="eyebrow">Inventory</div>
          <h1 className="mt-1 font-display text-4xl text-paper">Case file</h1>
          <p className="mt-1 text-sm text-fog">{Object.keys(st.clues).length} of {total} exhibits recovered. Click one to read it or take it to the bench.</p>
        </div>
        <div className="flex gap-1">
          {(['all', 'lab', 'linked'] as const).map((f) => (
            <button key={f} onClick={() => setFilter(f)} className={`px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] ${filter === f ? 'border-b border-brass text-paper' : 'text-fog hover:text-paper'}`}>
              {f === 'all' ? 'Everything' : f === 'lab' ? 'Needs the bench' : 'Linked to someone'}
            </button>
          ))}
        </div>
      </div>

      <div className="glass mt-6 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-[10px] uppercase tracking-[0.2em] text-fog">
            <tr className="border-b border-brass/15">
              <th className="px-4 py-3">ID</th>
              <th className="px-4 py-3">Exhibit</th>
              <th className="px-4 py-3">Found in</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Analysis</th>
            </tr>
          </thead>
          <tbody>
            {list.map((c) => {
              const s = status(c)
              return (
                <tr key={c.id} onClick={() => setOpen(c)} className="cursor-pointer border-b border-brass/5 hover:bg-brass/5">
                  <td className="px-4 py-3 font-type text-brass">{c.id.replace('c', '#')}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className={`h-2 w-2 shrink-0 rotate-45 ${c.kind === 'crime' ? 'bg-crimson' : c.kind === 'herring' ? 'bg-fog/50' : 'bg-brass'}`} />
                      <span className="font-display text-lg text-paper">{c.title}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-fog">{roomName(c.room)}</td>
                  <td className="px-4 py-3 text-fog">{KIND_LABEL[c.kind]}</td>
                  <td className={`px-4 py-3 ${s.cls}`}>{s.t}</td>
                  <td className="px-4 py-3 text-paper/80">{analysis(c)}</td>
                </tr>
              )
            })}
            {list.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-10 text-center font-display text-xl italic text-fog">Nothing here yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
        <div className="glass p-5">
          <div className="eyebrow">Digital · victim's phone</div>
          {hasPhone ? (
            <>
              <p className="mt-2 text-sm text-fog">Taken from {g.location.victim.name}'s pocket when you examined the body.{st.phoneSeen ? ' You have been through it.' : ''}</p>
              <button className="btn mt-3 !py-2 !text-[11px]" onClick={() => setPhone(true)}>Open the phone</button>
            </>
          ) : (
            <p className="mt-2 text-sm text-fog">The victim's belongings are still on the body. Examine it first.</p>
          )}
        </div>
        <Pathologist ready={hasPhone} />
        <div className="glass p-5">
          <div className="eyebrow">Notebook · safe codes</div>
          {codes.length === 0 ? (
            <p className="mt-2 text-sm text-fog">No codes yet. Locked safes keep something back, and somebody always writes the numbers down.</p>
          ) : (
            <ul className="mt-2 space-y-1">
              {codes.map(([room, code]) => (
                <li key={room} className="flex justify-between font-type text-paper">
                  <span>{roomName(room)} safe</span>
                  <span className="text-brass">{code}{Object.keys(st.opened).some((k) => k.startsWith(room + ':')) ? ' · opened' : ''}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="glass p-5">
          <div className="eyebrow">Observed traits</div>
          {Object.keys(st.observed).length === 0 ? (
            <p className="mt-2 text-sm text-fog">Watch the suspects during questioning to learn their shoe size, scent, coat and handwriting.</p>
          ) : (
            <ul className="mt-2 space-y-1 text-sm">
              {Object.entries(st.observed).map(([name, t]) => (
                <li key={name} className="text-paper"><span className="text-brass">{name}</span>: {Object.entries(t).map(([k, v]) => `${TRAIT_NAME[k as keyof typeof TRAIT_NAME]} ${v}`).join(' · ')}</li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <AnimatePresence>{phone && <Phone onClose={() => setPhone(false)} />}</AnimatePresence>
      <AnimatePresence>{open && <EvidenceCard clue={open} roomName={roomName(open.room)} onClose={() => setOpen(null)} />}</AnimatePresence>
    </div>
  )
}
