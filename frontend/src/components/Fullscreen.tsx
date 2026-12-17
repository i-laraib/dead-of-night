/* Full-screen toggle. The browser itself leaves full screen when Esc is pressed. */
import { useLocation } from 'react-router-dom'
import { useEffect, useState } from 'react'

type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }

export default function Fullscreen() {
  const [on, setOn] = useState(() => !!document.fullscreenElement)
  const [install, setInstall] = useState<InstallPrompt | null>(null)
  useEffect(() => {
    // Chrome and Edge offer "install this site as an app"; show our own button for it
    const offer = (e: Event) => {
      e.preventDefault()
      setInstall(e as InstallPrompt)
    }
    const done = () => setInstall(null)
    window.addEventListener('beforeinstallprompt', offer)
    window.addEventListener('appinstalled', done)
    return () => {
      window.removeEventListener('beforeinstallprompt', offer)
      window.removeEventListener('appinstalled', done)
    }
  }, [])
  useEffect(() => {
    const f = () => setOn(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', f)
    return () => document.removeEventListener('fullscreenchange', f)
  }, [])
  const { pathname } = useLocation()
  // the 3D rooms have their own HUD in the corners
  if (!document.fullscreenEnabled || pathname.startsWith('/room/')) return null
  return (
    <>
    {install && (
      <button
        onClick={() => {
          void install.prompt()
          install.userChoice.finally(() => setInstall(null))
        }}
        className="fixed bottom-3 right-44 z-[60] border border-brass/60 bg-black/60 px-3 py-1.5 text-[10px] uppercase tracking-[0.2em] text-brass backdrop-blur-md transition hover:text-paper"
        title="Install Dead of Night as an app on this computer"
      >
        ⤓ Install app
      </button>
    )}
    <button
      onClick={() => (on ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {})}
      className="fixed bottom-3 right-3 z-[60] border border-brass/30 bg-black/60 px-3 py-1.5 text-[10px] uppercase tracking-[0.2em] text-fog backdrop-blur-md transition hover:border-brass hover:text-paper"
      title={on ? 'Press Esc to leave full screen' : 'Play in full screen'}
    >
      {on ? '⤡ Esc to exit full screen' : '⤢ Full screen'}
    </button>
    </>
  )
}
