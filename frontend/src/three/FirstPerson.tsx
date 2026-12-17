/* First-person exploration: pointer-lock mouse look, WASD, collisions, head bob, torch, zoom,
   centre-of-view interaction, and doors that swing open before you walk through. */
import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { RoomId } from '../lib/api'
import { M, mat } from './props'
import * as T from './textures'
import type { Room3D } from './types'
import { fpEmit, interactables, player, useWorld } from './worldStore'

export const EYE = 1.62
const WALK = 2.2
const RUN = 3.9
const RADIUS = 0.3
const REACH = 2.4

type Collider = { x: number; z: number; hw: number; hd: number }

export function collidersOf(room: Room3D): Collider[] {
  return room.props.filter((p) => p.c).map((p) => {
    const rot = Math.round((p.r ?? 0) / (Math.PI / 2)) % 2 !== 0
    const [cw, cd] = p.c!
    return { x: p.p[0], z: p.p[2], hw: (rot ? cd : cw) / 2, hd: (rot ? cw : cd) / 2 }
  })
}

export function FPController({ room, torch, paused, from }: { room: Room3D; torch: boolean; paused: boolean; from?: string }) {
  const { camera, gl } = useThree()
  const [w, d] = room.size
  const yaw = useRef(0)
  const pitch = useRef(-0.05)
  const keys = useRef<Record<string, boolean>>({})
  const zoom = useRef(false)
  const bob = useRef(0)
  const lastStep = useRef(0)
  const speed = useRef(0)
  const focus = useRef<string | null>(null)
  const pausedRef = useRef(paused)
  const setNear = useWorld((s) => s.setNear)
  const setLocked = useWorld((s) => s.setLocked)
  const colliders = useMemo(() => collidersOf(room), [room])
  const torchRef = useRef<THREE.SpotLight>(null)
  const targetRef = useRef<THREE.Object3D>(null)
  useEffect(() => {
    if (torchRef.current && targetRef.current) torchRef.current.target = targetRef.current
  }, [])

  useEffect(() => {
    pausedRef.current = paused
    if (paused && document.pointerLockElement) document.exitPointerLock()
  }, [paused])

  // spawn facing into the room
  useEffect(() => {
    let [sx, sz] = room.spawn ?? [0, d / 2 - 1.2]
    const door = room.doors.find((x) => x.to === from)
    if (door) {
      // step in through the door we came from
      const inset = 1.0
      if (door.wall === 'n') [sx, sz] = [door.x, -d / 2 + inset]
      if (door.wall === 's') [sx, sz] = [-door.x, d / 2 - inset]
      if (door.wall === 'w') [sx, sz] = [-w / 2 + inset, -door.x]
      if (door.wall === 'e') [sx, sz] = [w / 2 - inset, door.x]
      for (const c of collidersOf(room)) {
        if (Math.abs(sx - c.x) < c.hw + RADIUS && Math.abs(sz - c.z) < c.hd + RADIUS) {
          sx += Math.sign(sx - c.x || 1) * 0.4
        }
      }
    }
    player.pos.set(sx, 0, sz)
    yaw.current = Math.atan2(sx, sz) // look toward the centre
    pitch.current = -0.08
    camera.position.set(sx, EYE, sz)
  }, [room, d, w, camera, from])

  useEffect(() => {
    const el = gl.domElement
    const activate = () => {
      const id = focus.current
      if (id && !pausedRef.current) {
        fpEmit('use')
        interactables.get(id)?.use()
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'INPUT') return
      if (pausedRef.current) return
      const k = e.key.toLowerCase()
      keys.current[k] = true
      if (k === 'e' || k === ' ') {
        e.preventDefault()
        activate()
      }
    }
    const onKeyUp = (e: KeyboardEvent) => (keys.current[e.key.toLowerCase()] = false)
    const look = (dx: number, dy: number) => {
      yaw.current -= dx * 0.0022 * (zoom.current ? 0.45 : 1)
      pitch.current = THREE.MathUtils.clamp(pitch.current - dy * 0.0022 * (zoom.current ? 0.45 : 1), -1.35, 1.35)
      fpEmit('look')
    }
    let dragging = false
    const onMove = (e: MouseEvent) => {
      if (pausedRef.current) return
      if (document.pointerLockElement === el) look(e.movementX, e.movementY)
      else if (dragging) look(e.movementX * 1.3, e.movementY * 1.3)
    }
    const onDown = (e: MouseEvent) => {
      if (pausedRef.current) return
      if (e.button === 2) {
        zoom.current = true
        fpEmit('zoom')
        return
      }
      if (document.pointerLockElement === el) activate()
      else {
        dragging = true
        el.requestPointerLock?.()?.catch?.(() => {})
      }
    }
    const onUp = (e: MouseEvent) => {
      if (e.button === 2) zoom.current = false
      dragging = false
    }
    const onLock = () => {
      const on = document.pointerLockElement === el
      setLocked(on)
      if (on) fpEmit('lock')
    }
    const noMenu = (e: Event) => e.preventDefault()
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('mousemove', onMove)
    el.addEventListener('mousedown', onDown)
    window.addEventListener('mouseup', onUp)
    el.addEventListener('contextmenu', noMenu)
    document.addEventListener('pointerlockchange', onLock)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('mousemove', onMove)
      el.removeEventListener('mousedown', onDown)
      window.removeEventListener('mouseup', onUp)
      el.removeEventListener('contextmenu', noMenu)
      document.removeEventListener('pointerlockchange', onLock)
      if (document.pointerLockElement === el) document.exitPointerLock()
      setLocked(false)
      setNear(null)
    }
  }, [gl, setLocked, setNear])

  useFrame((state, rawDt) => {
    const cam = state.camera as THREE.PerspectiveCamera
    const torchLight = torchRef.current
    const target = targetRef.current
    const dt = Math.min(rawDt, 0.05)
    const k = pausedRef.current ? {} : keys.current
    const fwd = new THREE.Vector3(-Math.sin(yaw.current), 0, -Math.cos(yaw.current))
    const right = new THREE.Vector3(-fwd.z, 0, fwd.x)
    const dir = new THREE.Vector3()
    if (k.w || k.arrowup) dir.add(fwd)
    if (k.s || k.arrowdown) dir.sub(fwd)
    if (k.d || k.arrowright) dir.add(right)
    if (k.a || k.arrowleft) dir.sub(right)
    const moving = dir.lengthSq() > 0
    const run = !!k.shift
    speed.current += ((moving ? (run ? RUN : WALK) : 0) - speed.current) * Math.min(1, dt * 9)
    if (moving) {
      fpEmit(run ? 'run' : 'move')
      dir.normalize()
      const next = player.pos.clone().addScaledVector(dir, speed.current * dt)
      next.x = THREE.MathUtils.clamp(next.x, -w / 2 + RADIUS + 0.08, w / 2 - RADIUS - 0.08)
      next.z = THREE.MathUtils.clamp(next.z, -d / 2 + RADIUS + 0.08, d / 2 - RADIUS - 0.08)
      for (const c of colliders) {
        const dx = next.x - c.x, dz = next.z - c.z
        const px = c.hw + RADIUS - Math.abs(dx), pz = c.hd + RADIUS - Math.abs(dz)
        if (px > 0 && pz > 0) {
          if (px < pz) next.x += Math.sign(dx || 1) * px
          else next.z += Math.sign(dz || 1) * pz
        }
      }
      player.pos.copy(next)
    }
    // gravity: the floor is flat, so the eye settles back to standing height; head bob while walking
    if (speed.current > 0.2) bob.current += dt * speed.current * 3.4
    const bobY = Math.sin(bob.current * 2) * 0.035 * Math.min(1, speed.current / WALK)
    const bobX = Math.cos(bob.current) * 0.02 * Math.min(1, speed.current / WALK)
    if (Math.floor(bob.current / Math.PI) !== lastStep.current) {
      lastStep.current = Math.floor(bob.current / Math.PI)
      fpEmit('step', { run, floor: room.floor.tex })
    }
    cam.position.set(player.pos.x + right.x * bobX, EYE + bobY, player.pos.z + right.z * bobX)
    cam.rotation.order = 'YXZ'
    cam.rotation.set(pitch.current, yaw.current, Math.sin(bob.current) * 0.004)
    const fov = zoom.current ? 30 : 70
    if (Math.abs(cam.fov - fov) > 0.1) {
      cam.fov += (fov - cam.fov) * Math.min(1, dt * 10)
      cam.updateProjectionMatrix()
    }

    // torch follows the view
    const look = new THREE.Vector3()
    cam.getWorldDirection(look)
    if (torchLight && target) {
      torchLight.visible = torch
      torchLight.position.copy(cam.position).addScaledVector(right, 0.18).add(new THREE.Vector3(0, -0.2, 0))
      target.position.copy(cam.position).addScaledVector(look, 6)
      target.updateMatrixWorld()
    }

    // what is under the crosshair?
    let best: string | null = null
    let bestScore = 0
    for (const it of interactables.values()) {
      const v = it.pos.clone().sub(cam.position)
      const dist = v.length()
      const flat = Math.hypot(it.pos.x - player.pos.x, it.pos.z - player.pos.z)
      if (flat > REACH + (it.id.startsWith('door-') ? 0.6 : it.radius > 1.3 ? 0.4 : 0)) continue
      const cos = v.normalize().dot(look)
      const need = dist < 1.3 ? 0.62 : dist < 2 ? 0.86 : 0.93
      if (cos < need) continue
      const score = cos - flat * 0.02
      if (score > bestScore) {
        bestScore = score
        best = it.id
      }
    }
    if (best !== focus.current) {
      focus.current = best
      const it = best ? interactables.get(best) : null
      setNear(it ? { id: it.id, label: it.label } : null)
    }
    void state
  })

  return (
    <>
      <spotLight ref={torchRef} userData={{ keepLight: true }} color="#fff1d0" intensity={22} distance={12} angle={0.42} penumbra={0.6} decay={1.5} castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0015} />
      <object3D ref={targetRef} />
    </>
  )
}

/* ------------------------------------------------------------------ ceiling */
export function Ceiling({ room }: { room: Room3D }) {
  const [w, d, h] = room.size
  const m = useMemo(() => {
    const t = T.wallpaper('#2b2520', 'rgba(255,230,200,0.035)').clone()
    t.repeat.set(w / 2.2, d / 2.2)
    t.needsUpdate = true
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, side: THREE.DoubleSide })
  }, [w, d])
  const beams = Math.floor(w / 2.2)
  return (
    <group position={[0, h, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} material={m} receiveShadow>
        <planeGeometry args={[w, d]} />
      </mesh>
      {/* coffered beams */}
      {Array.from({ length: beams }).map((_, i) => (
        <mesh key={i} position={[-w / 2 + ((i + 1) * w) / (beams + 1), -0.08, 0]} material={M.darkWood()}>
          <boxGeometry args={[0.16, 0.16, d]} />
        </mesh>
      ))}
    </group>
  )
}

/* ------------------------------------------------------------------ door that swings open */
export function FPDoorLeaf({ onOpen, label, to, world }: { onOpen: (to: RoomId) => void; label: string; to: RoomId; world: THREE.Vector3 }) {
  const pivot = useRef<THREE.Group>(null)
  const opening = useRef(false)
  const t = useRef(0)
  const id = `door-${to}`
  useEffect(() => {
    interactables.set(id, {
      id,
      pos: world,
      label,
      radius: 1.2,
      use: () => {
        if (opening.current) return
        opening.current = true
        fpEmit('door')
        window.setTimeout(() => onOpen(to), 650)
      },
    })
    return () => {
      interactables.delete(id)
    }
  }, [id, world, label, onOpen, to])
  useFrame((_, dt) => {
    if (!pivot.current) return
    if (opening.current) t.current = Math.min(1, t.current + dt * 2)
    const e = 1 - (1 - t.current) ** 3
    pivot.current.rotation.y = -0.12 - e * 1.35
  })
  const brassKnob = M.brass()
  return (
    <group>
      {/* frame */}
      <mesh position={[-0.6, 1.2, 0.02]} material={M.darkWood()} castShadow><boxGeometry args={[0.12, 2.4, 0.25]} /></mesh>
      <mesh position={[0.6, 1.2, 0.02]} material={M.darkWood()} castShadow><boxGeometry args={[0.12, 2.4, 0.25]} /></mesh>
      <mesh position={[0, 2.38, 0.02]} material={M.darkWood()}><boxGeometry args={[1.32, 0.16, 0.25]} /></mesh>
      {/* the dark beyond, with a sliver of warm light from the next room */}
      <mesh position={[0, 1.15, -0.06]}><planeGeometry args={[1.1, 2.3]} /><meshBasicMaterial color="#020203" /></mesh>
      <mesh position={[0, 0.02, -0.04]} rotation={[-Math.PI / 2, 0, 0]} material={mat('doorglow', () => new THREE.MeshBasicMaterial({ color: '#ffb060', transparent: true, opacity: 0.25 }))}>
        <planeGeometry args={[1.0, 0.06]} />
      </mesh>
      {/* the leaf, hinged on the left */}
      <group ref={pivot} position={[-0.54, 0, 0.02]}>
        <group position={[0.53, 1.13, 0]}>
          <mesh material={M.wood()} castShadow receiveShadow><boxGeometry args={[1.05, 2.25, 0.05]} /></mesh>
          {[0.45, -0.45].map((y) => (
            <mesh key={y} position={[0, y, 0.03]} material={M.darkWood()}><boxGeometry args={[0.78, 0.82, 0.012]} /></mesh>
          ))}
          <mesh position={[0.4, -0.1, 0.05]} material={brassKnob}><sphereGeometry args={[0.035, 10, 10]} /></mesh>
          <mesh position={[0.4, -0.1, -0.05]} material={brassKnob}><sphereGeometry args={[0.035, 10, 10]} /></mesh>
        </group>
      </group>
    </group>
  )
}

/* ------------------------------------------------------------------ lift with sliding doors */
export function FPLiftDoor({ onOpen, label, to, world }: { onOpen: (to: RoomId) => void; label: string; to: RoomId; world: THREE.Vector3 }) {
  const left = useRef<THREE.Mesh>(null)
  const right = useRef<THREE.Mesh>(null)
  const lamp = useRef<THREE.MeshBasicMaterial>(null)
  const opening = useRef(false)
  const t = useRef(0)
  const id = `door-${to}`
  useEffect(() => {
    interactables.set(id, {
      id,
      pos: world,
      label,
      radius: 1.2,
      use: () => {
        if (opening.current) return
        opening.current = true
        fpEmit('door', 'lift')
        window.setTimeout(() => onOpen(to), 1100)
      },
    })
    return () => {
      interactables.delete(id)
    }
  }, [id, world, label, onOpen, to])
  useFrame((_, dt) => {
    if (opening.current) t.current = Math.min(1, t.current + dt * 1.4)
    const k = Math.max(0, t.current - 0.25) / 0.75
    const e = 1 - (1 - k) ** 3
    if (left.current) left.current.position.x = -0.31 - e * 0.58
    if (right.current) right.current.position.x = 0.31 + e * 0.58
    if (lamp.current) lamp.current.color.set(opening.current ? '#ffd27a' : '#6a4a2a')
  })
  const steel = mat('liftsteel', () => new THREE.MeshStandardMaterial({ color: '#8a7a5a', metalness: 0.85, roughness: 0.28 }))
  const panel = mat('liftpanel', () => new THREE.MeshStandardMaterial({ color: '#a08a5c', metalness: 0.9, roughness: 0.22 }))
  return (
    <group>
      {/* brass surround */}
      <mesh position={[-0.72, 1.3, 0.04]} material={M.brass()} castShadow><boxGeometry args={[0.18, 2.6, 0.2]} /></mesh>
      <mesh position={[0.72, 1.3, 0.04]} material={M.brass()} castShadow><boxGeometry args={[0.18, 2.6, 0.2]} /></mesh>
      <mesh position={[0, 2.5, 0.04]} material={M.brass()}><boxGeometry args={[1.62, 0.22, 0.2]} /></mesh>
      {/* floor indicator: a brass fan with a needle */}
      <mesh position={[0, 2.85, 0.02]} rotation={[0, 0, 0]} material={M.brass()}><circleGeometry args={[0.28, 24, 0, Math.PI]} /></mesh>
      <mesh position={[0, 2.86, 0.03]} rotation={[0, 0, -0.5]}><boxGeometry args={[0.01, 0.24, 0.005]} /><meshBasicMaterial color="#1a1208" /></mesh>
      {/* car interior, warm */}
      <mesh position={[0, 1.15, -0.2]}><planeGeometry args={[1.24, 2.3]} /><meshBasicMaterial color="#3a2a16" /></mesh>
      {/* the two sliding panels, tucked in behind the surround */}
      <mesh ref={left} position={[-0.31, 1.15, 0.0]} material={panel} castShadow><boxGeometry args={[0.62, 2.3, 0.04]} /></mesh>
      <mesh ref={right} position={[0.31, 1.15, 0.0]} material={steel} castShadow><boxGeometry args={[0.62, 2.3, 0.04]} /></mesh>
      {/* call button */}
      <mesh position={[0.95, 1.2, 0.02]} material={M.brass()}><boxGeometry args={[0.12, 0.22, 0.02]} /></mesh>
      <mesh position={[0.95, 1.2, 0.035]}><circleGeometry args={[0.03, 16]} /><meshBasicMaterial ref={lamp} color="#6a4a2a" toneMapped={false} /></mesh>
    </group>
  )
}
