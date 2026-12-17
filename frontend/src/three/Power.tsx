/* Phase 4: the manor's storm and its failing power.
   - Storm: lightning every so often, flashes the windows, dips the house lights, then thunder.
   - PowerGrid: scales every electric light in the room (not candles, the fire or the torch). */
import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { fpEmit } from './worldStore'

/** Shared flash level, 0..1, read by the window panes. */
export const sky = { flash: 0 }

/** Props whose lights are not on the mains. */
const KEEP = new Set(['candle', 'fireplace', 'lamppost', 'monitors'])
/** Props that are electric lamps: their glow meshes go dark with the power. */
const LAMPS = new Set(['pendant', 'banker', 'lamp', 'chandelier', 'sconce', 'neon', 'tv'])

export function Storm({ on }: { on: boolean }) {
  const next = useRef(-1)
  useEffect(() => {
    const flash = () => (sky.flash = 1)
    window.addEventListener('lightning', flash)
    return () => window.removeEventListener('lightning', flash)
  }, [])
  useFrame(({ clock }, dt) => {
    sky.flash = Math.max(0, sky.flash - dt * 1.6)
    if (!on) return
    if (next.current < 0) next.current = clock.elapsedTime + 4 + Math.random() * 6
    if (clock.elapsedTime > next.current) {
      next.current = clock.elapsedTime + 9 + Math.random() * 14
      window.dispatchEvent(new Event('lightning'))
      // a second, weaker stroke now and then
      if (Math.random() < 0.4) window.setTimeout(() => window.dispatchEvent(new Event('lightning')), 180)
      const delay = 600 + Math.random() * 2200
      window.setTimeout(() => fpEmit('thunder', delay), delay)
    }
  })
  return null
}

type LightRec = { l: THREE.Light; base: number; last: number }
type MatRec = { m: THREE.Mesh; mat: THREE.Material & { emissiveIntensity?: number; color?: THREE.Color; opacity?: number }; e: number; c: THREE.Color | null; o: number }

function applyPower(lights: LightRec[], mats: MatRec[], k: number) {
  for (const r of lights) {
    if (Math.abs(r.l.intensity - r.last) > 1e-4) r.base = r.l.intensity // an animated light set its own value this frame
    r.l.intensity = r.base * k
    r.last = r.l.intensity
  }
  for (const r of mats) {
    if (r.mat.emissiveIntensity !== undefined) r.mat.emissiveIntensity = r.e * k
    if (r.c && r.mat.color) r.mat.color.copy(r.c).multiplyScalar(Math.max(0.05, k))
    if (r.mat.transparent) r.mat.opacity = r.o * k
  }
}

function propOf(o: THREE.Object3D): string | null {
  for (let p: THREE.Object3D | null = o; p; p = p.parent) if (p.userData.prop) return p.userData.prop as string
  return null
}

export function PowerGrid({ out }: { out: boolean }) {
  const scene = useThree((s) => s.scene)
  const lights = useRef<LightRec[]>([])
  const mats = useRef<MatRec[]>([])
  const level = useRef(out ? 0.06 : 1)
  const dip = useRef(0)
  useEffect(() => {
    const flash = () => (dip.current = 0.25)
    window.addEventListener('lightning', flash)
    return () => window.removeEventListener('lightning', flash)
  }, [])
  useEffect(() => {
    // collect once the room has mounted
    const t = window.setTimeout(() => {
      const ls: LightRec[] = []
      const ms: MatRec[] = []
      scene.traverse((o) => {
        if (o.userData.keepLight) return
        const prop = propOf(o)
        if (o.userData.mains || (o as THREE.PointLight).isPointLight || (o as THREE.SpotLight).isSpotLight || (o as THREE.RectAreaLight).isRectAreaLight) {
          if (prop && KEEP.has(prop)) return
          const l = o as THREE.Light
          ls.push({ l, base: l.intensity, last: l.intensity })
        } else if ((o as THREE.Mesh).isMesh && prop && LAMPS.has(prop)) {
          const m = o as THREE.Mesh
          const src = m.material as MatRec['mat']
          if (Array.isArray(src)) return
          const glows = (src as THREE.MeshStandardMaterial).emissiveIntensity > 0 && !(src as THREE.MeshStandardMaterial).emissive?.equals(new THREE.Color(0))
          const basic = (src as THREE.MeshBasicMaterial).isMeshBasicMaterial
          if (!glows && !basic) return
          const mat = src.clone() as MatRec['mat']
          m.material = mat
          ms.push({ m, mat, e: mat.emissiveIntensity ?? 0, c: basic && mat.color ? mat.color.clone() : null, o: mat.opacity ?? 1 })
        }
      })
      lights.current = ls
      mats.current = ms
    }, 250)
    return () => window.clearTimeout(t)
  }, [scene])
  useFrame((_, dt) => {
    const target = out ? 0.06 : 1
    level.current += (target - level.current) * Math.min(1, dt * (out ? 1.5 : 3))
    dip.current = Math.max(0, dip.current - dt)
    // a brownout flicker while the lightning strikes
    const flick = dip.current > 0 ? (Math.random() < 0.5 ? 0.25 : 0.8) : 1
    const k = level.current * flick
    applyPower(lights.current, mats.current, k)
  })
  return null
}
