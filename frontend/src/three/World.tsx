/* The isometric diorama: room shell, props, searchables, the detective, camera and post FX. */
import { Suspense, useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Bloom, BrightnessContrast, EffectComposer, N8AO, Noise, TiltShift2, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import * as THREE from 'three'
import type { RoomId } from '../lib/api'
import { Ceiling, EYE, FPController, FPDoorLeaf, FPLiftDoor } from './FirstPerson'
import { M, Prop, mat } from './props'
import Searchable from './Searchable'
import * as T from './textures'
import type { Room3D, Spot, Wall } from './types'
import { interactables } from './worldStore'
import { PowerGrid, sky, Storm } from './Power'
import { QUALITY, useSettings } from '../store/settings'

export type SpotState = { searched: boolean; hasClue: boolean; clueTaken: boolean; locked: 'key' | 'code' | null; label: string }

type Props = {
  room: Room3D
  roomKey: string
  doorNames: Record<string, string>
  spotState: Record<string, SpotState>
  onSpot: (s: Spot) => void
  onDoor: (to: RoomId) => void
  onNote?: (n: NonNullable<Room3D['notes']>[number]) => void
  torch: boolean
  paused: boolean
  from?: string
  storm?: boolean
  powerOut?: boolean
}

const WALL_T = 0.16
const CUT = 0.45 // height of the cut-away front walls

/* ------------------------------------------------------------------ shell */
function wallFrame(room: Room3D, wall: Wall) {
  const [w, d] = room.size
  switch (wall) {
    case 'n': return { len: w, pos: new THREE.Vector3(0, 0, -d / 2), rot: 0 }
    case 's': return { len: w, pos: new THREE.Vector3(0, 0, d / 2), rot: Math.PI }
    case 'w': return { len: d, pos: new THREE.Vector3(-w / 2, 0, 0), rot: Math.PI / 2 }
    case 'e': return { len: d, pos: new THREE.Vector3(w / 2, 0, 0), rot: -Math.PI / 2 }
  }
}

type Opening = { x: number; w: number; y0: number; y1: number }

function WallMesh({ room, wall, fp }: { room: Room3D; wall: Wall; fp?: boolean }) {
  const { len, pos, rot } = wallFrame(room, wall)
  const front = (wall === 's' || wall === 'e') && !fp
  const H = front ? CUT : room.size[2]
  const openings: Opening[] = [
    ...(room.windows ?? []).filter((x) => x.wall === wall).map((x) => ({ x: x.x, w: x.w, y0: x.y, y1: x.y + x.h })),
    ...room.doors.filter((x) => x.wall === wall).map((x) => ({ x: x.x, w: 1.1, y0: 0, y1: 2.3 })),
  ].sort((a, b) => a.x - b.x)

  const upper = useMemo(() => {
    const c = room.wall ?? { tex: 'plain', color: '#2a1d1a' }
    const t = (c.tex === 'carved' ? T.carved(c.color) : c.tex === 'damask' ? T.wallpaper(c.color, c.ink) : c.tex === 'stripes' ? T.stripes(c.color) : T.wallpaper(c.color, 'rgba(0,0,0,0)')).clone()
    if (c.tex === 'carved') t.repeat.set(len / 1.7, 1)
    else t.repeat.set(len / 1.4, (H - 1.1) / 1.6)
    t.needsUpdate = true
    return new THREE.MeshStandardMaterial({ map: t, roughness: c.tex === 'carved' ? 0.55 : 0.9 })
  }, [room.wall, len, H])
  const lower = useMemo(() => {
    const t = T.panel(room.wainscot ?? '#24150c').clone()
    t.repeat.set(len / 0.9, 1)
    t.needsUpdate = true
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 })
  }, [room.wainscot, len])

  // split the wall into boxes around the openings
  const boxes: { x0: number; x1: number; y0: number; y1: number }[] = []
  let cur = -len / 2
  for (const o of openings) {
    const a = o.x - o.w / 2, b = o.x + o.w / 2
    if (a > cur) boxes.push({ x0: cur, x1: a, y0: 0, y1: H })
    if (o.y0 > 0) boxes.push({ x0: a, x1: b, y0: 0, y1: Math.min(o.y0, H) })
    if (o.y1 < H) boxes.push({ x0: a, x1: b, y0: o.y1, y1: H })
    cur = b
  }
  if (cur < len / 2) boxes.push({ x0: cur, x1: len / 2, y0: 0, y1: H })

  return (
    <group position={pos} rotation={[0, rot, 0]}>
      {boxes.flatMap((b, i) => {
        const out = []
        const split = Math.min(1.1, b.y1)
        if (b.y0 < split) {
          out.push(
            <mesh key={`l${i}`} position={[(b.x0 + b.x1) / 2, (b.y0 + split) / 2, 0]} material={lower} receiveShadow castShadow={!front}>
              <boxGeometry args={[b.x1 - b.x0, split - b.y0, WALL_T]} />
            </mesh>,
          )
        }
        const y0 = Math.max(b.y0, 1.1)
        if (b.y1 > y0) {
          out.push(
            <mesh key={`u${i}`} position={[(b.x0 + b.x1) / 2, (y0 + b.y1) / 2, 0]} material={upper} receiveShadow castShadow={!front}>
              <boxGeometry args={[b.x1 - b.x0, b.y1 - y0, WALL_T]} />
            </mesh>,
          )
        }
        return out
      })}
      {/* dado rail, crown and skirting */}
      {!front && (
        <>
          <mesh position={[0, 1.1, 0.1]} material={M.darkWood()}><boxGeometry args={[len, 0.06, 0.05]} /></mesh>
          <mesh position={[0, H - 0.08, 0.1]} material={M.darkWood()}><boxGeometry args={[len, 0.16, 0.08]} /></mesh>
        </>
      )}
      <mesh position={[0, H + 0.001, 0]} material={M.darkWood()}><boxGeometry args={[len + WALL_T, 0.02, WALL_T + 0.02]} /></mesh>
    </group>
  )
}

function Floor({ room }: { room: Room3D }) {
  const [w, d] = room.size
  const m = useMemo(() => {
    const f = room.floor
    let t: THREE.Texture
    if (f.tex === 'wood') t = T.woodFloor(f.color)
    else if (f.tex === 'marble') t = T.marble(f.color)
    else if (f.tex === 'carpet') t = T.carpet(f.color)
    else if (f.tex === 'tiles') t = T.tiles(f.color, f.color2)
    else if (f.tex === 'deck') t = T.woodFloor(f.color)
    else t = T.wallpaper(f.color, 'rgba(60,90,50,0.15)')
    t = t.clone()
    t.repeat.set(w / (f.tex === 'wood' || f.tex === 'deck' ? 2.4 : 1.6), d / (f.tex === 'wood' || f.tex === 'deck' ? 2.4 : 1.6))
    t.needsUpdate = true
    return new THREE.MeshStandardMaterial({ map: t, roughness: f.tex === 'marble' ? 0.25 : f.tex === 'wood' ? 0.55 : 0.9, metalness: f.tex === 'marble' ? 0.1 : 0 })
  }, [room.floor, w, d])
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={m} userData={{ floor: true }}>
        <planeGeometry args={[w, d]} />
      </mesh>
      {/* plinth under the diorama */}
      <mesh position={[0, -0.25, 0]} material={mat('plinth', () => new THREE.MeshStandardMaterial({ color: '#0d0e12', roughness: 0.8 }))}>
        <boxGeometry args={[w + 0.5, 0.5, d + 0.5]} />
      </mesh>
    </group>
  )
}

let rainTex: THREE.Texture | null = null
function rainTexture() {
  if (rainTex) return rainTex
  const c = document.createElement('canvas')
  c.width = 128; c.height = 256
  const g = c.getContext('2d')!
  for (let i = 0; i < 70; i++) {
    const x = Math.random() * 128, y = Math.random() * 256, l = 6 + Math.random() * 18
    g.strokeStyle = `rgba(200,215,240,${0.15 + Math.random() * 0.35})`
    g.lineWidth = 1
    g.beginPath(); g.moveTo(x, y); g.lineTo(x - 1, y + l); g.stroke()
  }
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  rainTex = t
  return t
}

function WindowPane({ room, win }: { room: Room3D; win: NonNullable<Room3D['windows']>[number] }) {
  const { pos, rot } = wallFrame(room, win.wall)
  const rain = rainTexture()
  const flashMat = useRef<THREE.MeshBasicMaterial>(null)
  useFrame((_, dt) => {
    rainTexture().offset.y += dt * 0.6
    const f = sky.flash
    if (flashMat.current) flashMat.current.opacity = f > 0.85 || (f > 0.45 && f < 0.6) ? f : f * 0.25
  })
  const view = win.view === 'city' ? T.cityNight(win.x * 10 + 3) : T.sky()
  return (
    <group position={pos} rotation={[0, rot, 0]}>
      <group position={[win.x, win.y + win.h / 2, 0]}>
        {/* outside view */}
        <mesh position={[0, 0, -1.2]}>
          <planeGeometry args={[win.w * 3, win.h * 2.4]} />
          <meshBasicMaterial map={view} />
        </mesh>
        {win.view === 'moors' && (
          <mesh position={[win.w * 0.4, win.h * 0.45, -1.1]}>
            <circleGeometry args={[0.12, 24]} />
            <meshBasicMaterial color="#e9eef5" />
          </mesh>
        )}
        <mesh position={[0, 0, 0]}>
          <planeGeometry args={[win.w, win.h]} />
          <meshStandardMaterial color="#9fb6d8" transparent opacity={0.12} roughness={0.05} metalness={0.5} />
        </mesh>
        <mesh position={[0, 0, 0.01]}>
          <planeGeometry args={[win.w, win.h]} />
          <meshBasicMaterial map={rain} transparent opacity={0.7} depthWrite={false} />
        </mesh>
        {/* lightning: the whole sky behind the glass goes white */}
        <mesh position={[0, 0, -0.6]}>
          <planeGeometry args={[win.w * 2.4, win.h * 2]} />
          <meshBasicMaterial ref={flashMat} color="#dfe8ff" transparent opacity={0} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
        {/* frame */}
        {[[0, win.h / 2, win.w + 0.12, 0.08], [0, -win.h / 2, win.w + 0.2, 0.1], [0, 0, win.w, 0.05]].map(([x, y, ww, hh], i) => (
          <mesh key={i} position={[x, y, 0.05]} material={M.darkWood()}><boxGeometry args={[ww, hh, 0.12]} /></mesh>
        ))}
        {[-win.w / 2, 0, win.w / 2].map((x, i) => (
          <mesh key={`v${i}`} position={[x, 0, 0.05]} material={M.darkWood()}><boxGeometry args={[i === 1 ? 0.05 : 0.08, win.h, 0.12]} /></mesh>
        ))}
        {win.blinds && Array.from({ length: Math.round(win.h / 0.09) }).map((_, i) => (
          <mesh key={`b${i}`} position={[0, win.h / 2 - 0.05 - i * 0.09, 0.1]} rotation={[0.9, 0, 0]} material={M.paint('#b9ab8a', 0.6)}>
            <boxGeometry args={[win.w - 0.04, 0.07, 0.004]} />
          </mesh>
        ))}
        {!win.blinds && <Prop spec={{ t: 'curtains', p: [0, 0.1, 0.1], o: { w: win.w, h: win.h + 0.5 } }} />}
      </group>
      {/* moonlight falling through the window onto the floor */}
      <mesh position={[win.x + 0.8, 0.018, 1.4 + win.h * 0.45]} rotation={[-Math.PI / 2, 0, 0.12]} material={mat(`moonpool-${win.blinds ? 'b' : 'p'}`, () => new THREE.MeshBasicMaterial({ color: '#8fa6d8', map: win.blinds ? T.blindsLight() : T.moonPool(), transparent: true, opacity: win.blinds ? 0.3 : 0.14, blending: THREE.AdditiveBlending, depthWrite: false }))}>
        <planeGeometry args={[win.w * 1.15, 1.6 + win.h * 0.9]} />
      </mesh>
    </group>
  )
}

function DoorMesh({ room, door, name, onDoor, fp }: { room: Room3D; door: Room3D['doors'][number]; name: string; onDoor: (to: RoomId) => void; fp?: boolean }) {
  const { pos, rot } = wallFrame(room, door.wall)
  const front = door.wall === 's' || door.wall === 'e'
  const id = `door-${door.to}`
  const world = useMemo(() => {
    const v = new THREE.Vector3(door.x, 0, 0.6).applyAxisAngle(new THREE.Vector3(0, 1, 0), rot).add(pos)
    if (fp) v.set(door.x, 1.3, 0.05).applyAxisAngle(new THREE.Vector3(0, 1, 0), rot).add(pos)
    return v
  }, [door.x, pos, rot, fp])
  useEffect(() => {
    if (fp) return
    interactables.set(id, { id, pos: world, label: `Go to the ${name}`, radius: 1.2, use: () => onDoor(door.to) })
    return () => {
      interactables.delete(id)
    }
  }, [id, world, name, onDoor, door.to, fp])
  return (
    <group position={pos} rotation={[0, rot, 0]}>
      <group position={[door.x, 0, 0]}>
        {fp && door.lift ? (
          <FPLiftDoor onOpen={onDoor} label={`Take the lift to the ${name}`} to={door.to} world={world} />
        ) : fp ? (
          <FPDoorLeaf onOpen={onDoor} label={`Open the door to the ${name}`} to={door.to} world={world} />
        ) : !front ? (
          <>
            <mesh position={[-0.6, 1.2, 0.02]} material={M.darkWood()} castShadow><boxGeometry args={[0.12, 2.4, 0.25]} /></mesh>
            <mesh position={[0.6, 1.2, 0.02]} material={M.darkWood()} castShadow><boxGeometry args={[0.12, 2.4, 0.25]} /></mesh>
            <mesh position={[0, 2.38, 0.02]} material={M.darkWood()}><boxGeometry args={[1.32, 0.16, 0.25]} /></mesh>
            {/* door ajar into darkness */}
            <mesh position={[0, 1.15, -0.05]}><planeGeometry args={[1.1, 2.3]} /><meshBasicMaterial color="#020203" /></mesh>
            <mesh position={[-0.35, 1.15, 0.25]} rotation={[0, -1.0, 0]} material={M.wood()} castShadow><boxGeometry args={[1.05, 2.25, 0.05]} /></mesh>
          </>
        ) : (
          <mesh position={[0, 0.01, 0.1]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.1, 0.5]} />
            <meshStandardMaterial color="#c9a45c" emissive="#c9a45c" emissiveIntensity={0.25} transparent opacity={0.35} />
          </mesh>
        )}
      </group>
    </group>
  )
}

/* ------------------------------------------------------------------ outdoor */
function Rain({ area }: { area: [number, number] }) {
  const count = 800
  const ref = useRef<THREE.InstancedMesh>(null)
  const drops = useMemo(() => {
    let s = 12345
    const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296)
    return Array.from({ length: count }).map(() => ({ x: (r() - 0.5) * area[0] * 1.4, y: r() * 9, z: (r() - 0.5) * area[1] * 1.4, v: 9 + r() * 5 }))
  }, [area])
  const dummy = useMemo(() => new THREE.Object3D(), [])
  useFrame((_, dt) => {
    const m = ref.current
    if (!m) return
    drops.forEach((d, i) => {
      d.y -= d.v * dt
      if (d.y < 0) d.y = 9
      dummy.position.set(d.x, d.y, d.z)
      dummy.rotation.set(0, 0, 0.12)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    })
    m.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]}>
      <boxGeometry args={[0.008, 0.35, 0.008]} />
      <meshBasicMaterial color="#9fb3d1" transparent opacity={0.16} />
    </instancedMesh>
  )
}

/* ------------------------------------------------------------------ dust in the air */
function DustMotes({ room }: { room: Room3D }) {
  const [w, d, h] = room.size
  const ref = useRef<THREE.Points>(null)
  const geo = useMemo(() => {
    let s = 777
    const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296)
    const n = 120
    const arr = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) arr.set([(r() - 0.5) * w, r() * h, (r() - 0.5) * d], i * 3)
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(arr, 3))
    return g
  }, [w, d, h])
  useFrame(({ clock }) => {
    const p = ref.current
    if (!p) return
    p.position.y = Math.sin(clock.elapsedTime * 0.15) * 0.15
    p.position.x = Math.sin(clock.elapsedTime * 0.08) * 0.2
  })
  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial map={T.radial()} color="#ffd9a8" size={0.03} transparent opacity={0.35} blending={THREE.AdditiveBlending} depthWrite={false} />
    </points>
  )
}

/* ------------------------------------------------------------------ lightning + moon */
function Moonlight({ room }: { room: Room3D }) {
  const ref = useRef<THREE.DirectionalLight>(null)
  const amb = useRef<THREE.AmbientLight>(null)
  const flash = useRef(0)
  useEffect(() => {
    const on = () => (flash.current = 1)
    window.addEventListener('lightning', on)
    return () => window.removeEventListener('lightning', on)
  }, [])
  useFrame((_, dt) => {
    flash.current = Math.max(0, flash.current - dt * 1.4)
    const f = flash.current
    const flick = f > 0.85 || (f > 0.5 && f < 0.6) ? 1 : f > 0 ? 0.3 : 0
    if (ref.current) ref.current.intensity = (room.outdoor ? 2.4 : 0.6) + flick * 6
    if (amb.current) amb.current.intensity = (room.outdoor ? 1.25 : 0.5) + flick * 0.8
  })
  const [w, d] = room.size
  return (
    <>
      <ambientLight ref={amb} color={room.ambient ?? '#6a5560'} intensity={0.5} />
      <hemisphereLight args={['#7a85a8', '#4a2c18', 0.75]} />
      {/* warm wash from the viewer's side so the back walls (panelling, shelves) read */}
      {!room.outdoor && <directionalLight userData={{ mains: true }} position={[w * 0.9, 5, d * 1.1]} color="#ffb984" intensity={0.75} />}
      <directionalLight
        ref={ref}
        position={[-w * 0.6, 8, -d * 0.9]}
        color="#9fb6e8"
        intensity={0.35}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-w * 1.6}
        shadow-camera-right={w * 1.6}
        shadow-camera-top={d * 1.6}
        shadow-camera-bottom={-d * 1.6}
        shadow-camera-far={60}
        shadow-bias={-0.001}
      />
    </>
  )
}

/* ------------------------------------------------------------------ shared pieces */
type Note = NonNullable<Room3D['notes']>[number]

/** Something to read: registers as an interactable with a faint marker so the eye finds it. */
function NoteSpot({ note, onNote }: { note: Note; onNote: (n: Note) => void }) {
  const pos = useMemo(() => new THREE.Vector3(...note.p), [note.p])
  useEffect(() => {
    const id = `note-${note.id}`
    interactables.set(id, { id, pos, label: note.label, radius: 1.0, use: () => onNote(note) })
    return () => {
      interactables.delete(id)
    }
  }, [note, pos, onNote])
  return null
}

function RoomContents({ room, doorNames, onDoor, onNote, fp }: { room: Room3D; doorNames: Record<string, string>; onDoor: (to: RoomId) => void; onNote?: (n: Note) => void; fp?: boolean }) {
  const [w, d] = room.size
  const quality = useSettings((s) => s.quality)
  return (
    <>
      <Moonlight room={room} />
      {!room.outdoor && (
        <>
          <pointLight position={[-w / 4, room.size[2] - 0.3, -d / 4]} color="#ffb070" intensity={7 * (room.fill ?? 1)} distance={16} decay={1.3} />
          <pointLight position={[w / 4, room.size[2] - 0.3, d / 4]} color="#ffa060" intensity={5 * (room.fill ?? 1)} distance={16} decay={1.3} />
        </>
      )}
      <Floor room={room} />
      {!room.outdoor && (['n', 'w', 's', 'e'] as Wall[]).map((wl) => <WallMesh key={wl} room={room} wall={wl} fp={fp} />)}
      {fp && !room.outdoor && <Ceiling room={room} />}
      {(room.windows ?? []).map((win, i) => <WindowPane key={i} room={room} win={win} />)}
      {room.doors.map((dr) => <DoorMesh key={dr.to} room={room} door={dr} name={doorNames[dr.to] ?? dr.to} onDoor={onDoor} fp={fp} />)}
      {room.props.map((p, i) => <Prop key={i} spec={p} />)}
      {onNote && (room.notes ?? []).map((n) => <NoteSpot key={n.id} note={n} onNote={onNote} />)}
      {room.outdoor && <Rain area={[w, d]} />}
      {!room.outdoor && room.motes !== false && quality !== 'low' && <DustMotes room={room} />}
    </>
  )
}

function Effects({ tilt = 0.12 }: { tilt?: number }) {
  const q = QUALITY[useSettings((s) => s.quality)]
  return (
    <EffectComposer multisampling={q.msaa}>
      {q.ao ? <N8AO aoRadius={0.7} intensity={2.2} distanceFalloff={0.8} quality="performance" halfRes color="#120806" /> : <></>}
      <Bloom mipmapBlur intensity={0.9} luminanceThreshold={0.75} luminanceSmoothing={0.2} />
      {q.dof && tilt > 0 ? <TiltShift2 blur={tilt} /> : <></>}
      <Vignette offset={0.28} darkness={0.8} />
      <Noise opacity={0.045} premultiply />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <BrightnessContrast brightness={0.07} contrast={0.1} />
    </EffectComposer>
  )
}

function useCanvasProps(room: Room3D) {
  const q = QUALITY[useSettings((s) => s.quality)]
  const [w, d] = room.size
  return {
    shadows: q.shadows ? ('soft' as const) : false,
    dpr: [1, q.dpr] as [number, number],
    gl: { antialias: q.msaa === 0, powerPreference: 'high-performance' as const },
    camera: { fov: 30, near: 0.1, far: 120, position: [w * 0.7, Math.max(w, d) * 1.1 + 2, d * 0.9] as [number, number, number] },
    onCreated: ({ gl }: { gl: THREE.WebGLRenderer }) => {
      gl.toneMapping = THREE.NoToneMapping
    },
  }
}

/* ------------------------------------------------------------------ the world */
export default function World({ room, roomKey, doorNames, spotState, onSpot, onDoor, onNote, torch, paused, from, storm = false, powerOut = false }: Props) {
  const cp = useCanvasProps(room)
  const quality = useSettings((s) => s.quality)
  return (
    <Canvas key={`${roomKey}-${quality}`} {...cp} camera={{ fov: 70, near: 0.05, far: 80, position: [0, EYE, 0] }}>
      <color attach="background" args={['#07080b']} />
      <fog attach="fog" args={['#07080b', room.outdoor ? 10 : 7, room.outdoor ? 34 : 22]} />
      <Suspense fallback={null}>
        <RoomContents room={room} doorNames={doorNames} onDoor={onDoor} onNote={onNote} fp />
        {room.spots.map((s) => {
          const st = spotState[s.id]
          if (!st) return null
          return <Searchable key={s.id} spot={s} searched={st.searched} hasClue={st.hasClue} clueTaken={st.clueTaken} locked={st.locked} label={st.label} onUse={() => onSpot(s)} />
        })}
        <FPController room={room} torch={torch} paused={paused} from={from} />
        <Storm on={storm} />
        <PowerGrid out={powerOut} />
      </Suspense>
      <Effects tilt={0} />
    </Canvas>
  )
}

/* ------------------------------------------------------------------ showcase (menu backdrop) */
function SlowOrbit({ room }: { room: Room3D }) {
  const { camera } = useThree()
  const [w, d] = room.size
  useFrame(({ clock, pointer }) => {
    const t = clock.elapsedTime
    const span = Math.max(w, d)
    const ang = 0.62 + Math.sin(t * 0.05) * 0.2 + pointer.x * 0.05
    const r = span * 0.95
    const want = new THREE.Vector3(Math.sin(ang) * r, span * 0.38 + 1.3 + pointer.y * 0.2, Math.cos(ang) * r)
    camera.position.lerp(want, 0.03)
    camera.lookAt(-0.6, 1.0, -0.9)
  })
  return null
}

export function Showcase({ room }: { room: Room3D }) {
  const cp = useCanvasProps(room)
  const quality = useSettings((s) => s.quality)
  const noop = useMemo(() => () => {}, [])
  return (
    <Canvas key={quality} {...cp} camera={{ ...cp.camera, fov: 34 }}>
      <color attach="background" args={['#07080b']} />
      <fog attach="fog" args={['#07080b', 14, 30]} />
      <Suspense fallback={null}>
        <RoomContents room={room} doorNames={{}} onDoor={noop} />
        <SlowOrbit room={room} />
      </Suspense>
      <Effects tilt={0.16} />
    </Canvas>
  )
}
