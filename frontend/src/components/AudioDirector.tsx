import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { sound } from '../lib/audio'
import { useSettings } from '../store/settings'
import { useGame } from '../store/game'
import { ROOMS3D } from '../three/rooms'
import type { RoomId } from '../lib/api'

/** Wires the synthesized sound to the game: volume sliders, rooms, and the 'fp' / 'lightning' events. */
export default function AudioDirector() {
  const { pathname } = useLocation()
  const game = useGame((s) => s.game)
  const master = useSettings((s) => s.master)
  const music = useSettings((s) => s.music)
  const ambience = useSettings((s) => s.ambience)
  const sfx = useSettings((s) => s.sfx)
  const muted = useSettings((s) => s.muted)

  useEffect(() => sound.setLevels({ master, music, ambience, sfx, muted }), [master, music, ambience, sfx, muted])

  useEffect(() => {
    const go = () => sound.unlock()
    window.addEventListener('pointerdown', go)
    window.addEventListener('keydown', go)
    return () => {
      window.removeEventListener('pointerdown', go)
      window.removeEventListener('keydown', go)
    }
  }, [])

  useEffect(() => {
    const onFp = (e: Event) => {
      const { type, detail } = (e as CustomEvent<{ type: string; detail?: unknown }>).detail
      if (type === 'step') {
        const d = detail as { run: boolean; floor: string }
        sound.step(d.floor, d.run)
      } else if (type === 'door') sound.door(detail === 'lift')
      else if (type === 'thunder') sound.thunder(Math.min(1, Number(detail ?? 1500) / 2800))
      else if (type === 'power') sound.powerDown()
      else if (type === 'torch') sound.torch()
    }
    const onFind = () => sound.discovery()
    window.addEventListener('fp', onFp)
    window.addEventListener('discovery', onFind)
    return () => {
      window.removeEventListener('fp', onFp)
      window.removeEventListener('discovery', onFind)
    }
  }, [])

  // the soundscape follows where you are
  useEffect(() => {
    const t = window.setTimeout(() => {
      const inRoom = pathname.startsWith('/room/')
      const id = pathname.split('/')[2] as RoomId
      const room = inRoom && game ? ROOMS3D[game.location.id][id] : undefined
      const tense = pathname.startsWith('/accuse') || pathname === '/chase'
      sound.scene({
        rain: game || pathname === '/' ? 1 : 0.6,
        outdoor: !!room?.outdoor,
        pad: inRoom ? 0.5 : 0.35,
        clock: !!game && game.location.id === 'manor' && inRoom && !room?.outdoor,
        music: tense ? 'tense' : pathname === '/' || pathname === '/briefing' || pathname === '/lab' ? 'menu' : 'investigate',
      })
    }, 50)
    return () => window.clearTimeout(t)
  }, [pathname, game])

  return null
}
