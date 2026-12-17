/* Browsers keep sound off until the first click or key press. This tells the
   player so, then becomes a one-click mute button. */
import { useLocation } from 'react-router-dom'
import { useEffect, useRef, useState } from 'react'
import { sound } from '../lib/audio'
import { useSettings } from '../store/settings'

export default function SoundToggle() {
  const [ready, setReady] = useState(false)
  const since = useRef(0)
  const muted = useSettings((s) => s.muted)
  const set = useSettings((s) => s.set)
  useEffect(() => {
    const go = () => {
      since.current = performance.now()
      setReady(true)
    }
    window.addEventListener('pointerdown', go, { once: true })
    window.addEventListener('keydown', go, { once: true })
    return () => {
      window.removeEventListener('pointerdown', go)
      window.removeEventListener('keydown', go)
    }
  }, [])
  const { pathname } = useLocation()
  if (pathname.startsWith('/room/')) return null
  return (
    <button
      onClick={() => {
        sound.unlock()
        // the click that turned sound on should not also mute it
        if (performance.now() - since.current > 400) set({ muted: !muted })
      }}
      className="fixed bottom-3 left-3 z-[60] border border-brass/30 bg-black/60 px-3 py-1.5 text-[10px] uppercase tracking-[0.2em] text-fog backdrop-blur-md transition hover:border-brass hover:text-paper"
    >
      {!ready ? '♪ Click anywhere to turn on sound' : muted ? '♪ Sound off' : '♪ Sound on'}
    </button>
  )
}
