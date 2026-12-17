import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'

const LINES = [
  'Dusting for prints…',
  'Reading the guest register…',
  'Lighting the lamps…',
  'Waiting for the storm to pass…',
]

/** Full-screen loader for lazily loaded screens and 3D assets. */
export default function Loading({ label }: { label?: string }) {
  const [n, setN] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setN((x) => x + 1), 2500)
    return () => clearInterval(t)
  }, [])
  const line = LINES[n % LINES.length]
  return (
    <div className="flex h-full min-h-[50vh] flex-col items-center justify-center gap-6 bg-ink">
      <motion.div
        className="title-xl text-3xl text-paper"
        animate={{ opacity: [0.35, 1, 0.35] }}
        transition={{ duration: 2.4, repeat: Infinity }}
      >
        Dead of Night
      </motion.div>
      <div className="h-px w-64 overflow-hidden bg-brass/15">
        <motion.div className="h-full bg-brass" animate={{ width: ['10%', '90%', '10%'] }} transition={{ duration: 2.6, repeat: Infinity }} />
      </div>
      <div className="font-type text-xs text-fog">{label ?? line}</div>
    </div>
  )
}
