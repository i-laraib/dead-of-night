/* Furniture and set dressing built from primitives + procedural textures. */
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import * as T from './textures'
import { DELUXE } from './props2'
import { HOTEL_PROPS } from './props3'

type V3 = [number, number, number]
export type PropSpec = { t: string; p: V3; r?: number; s?: number; o?: Record<string, unknown> }

const mats = new Map<string, THREE.Material>()
export function mat(key: string, make: () => THREE.Material) {
  let m = mats.get(key)
  if (!m) {
    m = make()
    mats.set(key, m)
  }
  return m
}
export const M = {
  wood: () => mat('wood', () => new THREE.MeshStandardMaterial({ color: '#4a2c18', roughness: 0.55, map: T.woodFloor('#6a4428', [1, 1]) })),
  darkWood: () => mat('dwood', () => new THREE.MeshStandardMaterial({ color: '#2a170b', roughness: 0.5, map: T.woodFloor('#3a2010', [1, 1]) })),
  brass: () => mat('brass', () => new THREE.MeshStandardMaterial({ color: '#c9a45c', metalness: 0.9, roughness: 0.3 })),
  iron: () => mat('iron', () => new THREE.MeshStandardMaterial({ color: '#1a1b1e', metalness: 0.7, roughness: 0.5 })),
  stone: () => mat('stone', () => new THREE.MeshStandardMaterial({ color: '#4a4744', roughness: 0.9, map: T.marble('#5a5650', [1, 1]) })),
  linen: () => mat('linen', () => new THREE.MeshStandardMaterial({ color: '#d8d0bf', roughness: 0.95 })),
  velvet: (c: string) => mat(`velvet-${c}`, () => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 })),
  leather: (c: string) => mat(`leather-${c}`, () => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45 })),
  paint: (c: string, r = 0.8) => mat(`paint-${c}-${r}`, () => new THREE.MeshStandardMaterial({ color: c, roughness: r })),
  glow: (c: string, i = 3) => mat(`glow-${c}-${i}`, () => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i })),
  paper: () => mat('paper', () => new THREE.MeshStandardMaterial({ color: '#e4dac0', roughness: 0.9, map: T.paperTex() })),
}

export function Box({ a, p, m, cast = true }: { a: V3; p: V3; m: THREE.Material; cast?: boolean }) {
  return (
    <mesh position={p} material={m} castShadow={cast} receiveShadow>
      <boxGeometry args={a} />
    </mesh>
  )
}

/* ----------------------------- furniture ----------------------------- */
function Bookshelf({ o }: { o?: Record<string, unknown> }) {
  const w = (o?.w as number) ?? 2, h = (o?.h as number) ?? 2.6, seed = (o?.seed as number) ?? 1
  const tex = useMemo(() => {
    const t = T.books(seed).clone()
    t.repeat.set(w / 1.2, h / 1.6)
    t.needsUpdate = true
    return t
  }, [seed, w, h])
  return (
    <group>
      <Box a={[w, h, 0.42]} p={[0, h / 2, 0]} m={M.darkWood()} />
      <mesh position={[0, h / 2, 0.215]} receiveShadow>
        <planeGeometry args={[w - 0.12, h - 0.16]} />
        <meshStandardMaterial map={tex} roughness={0.8} />
      </mesh>
      <Box a={[w + 0.1, 0.08, 0.48]} p={[0, h + 0.04, 0]} m={M.darkWood()} />
    </group>
  )
}

function Desk({ o }: { o?: Record<string, unknown> }) {
  const w = (o?.w as number) ?? 1.8
  return (
    <group>
      <Box a={[w, 0.06, 0.9]} p={[0, 0.78, 0]} m={M.wood()} />
      <Box a={[0.5, 0.74, 0.84]} p={[-w / 2 + 0.27, 0.37, 0]} m={M.darkWood()} />
      <Box a={[0.5, 0.74, 0.84]} p={[w / 2 - 0.27, 0.37, 0]} m={M.darkWood()} />
      <Box a={[w - 1.1, 0.12, 0.8]} p={[0, 0.69, 0]} m={M.darkWood()} />
      <mesh position={[0.2, 0.812, 0.05]} rotation={[-Math.PI / 2, 0, 0.2]} material={M.paper()}>
        <planeGeometry args={[0.22, 0.3]} />
      </mesh>
      <mesh position={[-0.5, 0.82, -0.2]} material={M.leather('#3a1414')} castShadow>
        <boxGeometry args={[0.5, 0.02, 0.36]} />
      </mesh>
    </group>
  )
}

function Chair({ o }: { o?: Record<string, unknown> }) {
  const c = (o?.c as string) ?? '#3b1414'
  return (
    <group>
      <Box a={[0.55, 0.1, 0.55]} p={[0, 0.48, 0]} m={M.leather(c)} />
      <Box a={[0.55, 0.75, 0.1]} p={[0, 0.9, -0.25]} m={M.leather(c)} />
      {[[-0.24, -0.24], [0.24, -0.24], [-0.24, 0.24], [0.24, 0.24]].map(([x, z], i) => (
        <Box key={i} a={[0.05, 0.45, 0.05]} p={[x, 0.22, z]} m={M.darkWood()} />
      ))}
    </group>
  )
}

function Armchair({ o }: { o?: Record<string, unknown> }) {
  const c = (o?.c as string) ?? '#4a1418'
  const m = M.velvet(c)
  return (
    <group>
      <Box a={[0.9, 0.42, 0.85]} p={[0, 0.25, 0]} m={m} />
      <Box a={[0.9, 0.85, 0.2]} p={[0, 0.75, -0.35]} m={m} />
      <Box a={[0.16, 0.35, 0.8]} p={[-0.45, 0.6, 0]} m={m} />
      <Box a={[0.16, 0.35, 0.8]} p={[0.45, 0.6, 0]} m={m} />
      <Box a={[0.66, 0.12, 0.62]} p={[0, 0.52, 0.05]} m={m} />
    </group>
  )
}

function Fire() {
  const light = useRef<THREE.PointLight>(null)
  const f1 = useRef<THREE.Mesh>(null)
  const f2 = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const k = 1 + Math.sin(t * 13) * 0.08 + Math.sin(t * 7.3) * 0.12 + Math.sin(t * 23) * 0.05
    if (light.current) light.current.intensity = 6 * k
    if (f1.current) f1.current.scale.set(1, k, 1)
    if (f2.current) f2.current.scale.set(1, 2 - k, 1)
  })
  return (
    <group>
      <mesh ref={f1} position={[0, 0.25, 0]} material={M.glow('#ff8a2a', 4)}>
        <coneGeometry args={[0.22, 0.5, 6]} />
      </mesh>
      <mesh ref={f2} position={[0.12, 0.18, 0.05]} material={M.glow('#ffd27a', 5)}>
        <coneGeometry args={[0.12, 0.34, 6]} />
      </mesh>
      <mesh position={[-0.12, 0.16, -0.02]} material={M.glow('#ff6a10', 4)}>
        <coneGeometry args={[0.13, 0.3, 6]} />
      </mesh>
      <pointLight ref={light} position={[0, 0.5, 0.5]} color="#ff9a4a" intensity={6} distance={7} decay={1.6} castShadow shadow-mapSize={[512, 512]} />
    </group>
  )
}

function Fireplace() {
  return (
    <group>
      <Box a={[1.8, 1.3, 0.5]} p={[0, 0.65, 0]} m={M.stone()} />
      <Box a={[2.0, 0.1, 0.6]} p={[0, 1.35, 0.04]} m={M.stone()} />
      <mesh position={[0, 0.45, 0.251]}>
        <planeGeometry args={[0.95, 0.85]} />
        <meshStandardMaterial color="#050303" roughness={1} />
      </mesh>
      <group position={[0, 0.05, 0.25]}><Fire /></group>
      <Box a={[0.7, 0.06, 0.12]} p={[0, 0.06, 0.32]} m={M.paint('#1a0e06')} />
      <Box a={[2.0, 0.04, 0.5]} p={[0, 0.02, 0.5]} m={M.stone()} />
    </group>
  )
}

function Chandelier({ o }: { o?: Record<string, unknown> }) {
  const lit = (o?.lit as boolean) ?? false
  const g = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (g.current) g.current.rotation.z = Math.sin(clock.elapsedTime * 0.6) * 0.02
  })
  return (
    <group ref={g}>
      <mesh position={[0, -0.5, 0]} material={M.iron()}>
        <cylinderGeometry args={[0.01, 0.01, 1, 4]} />
      </mesh>
      <mesh position={[0, -1, 0]} rotation={[Math.PI / 2, 0, 0]} material={M.brass()}>
        <torusGeometry args={[0.6, 0.025, 8, 32]} />
      </mesh>
      <mesh position={[0, -1.15, 0]} rotation={[Math.PI / 2, 0, 0]} material={M.brass()}>
        <torusGeometry args={[0.3, 0.02, 8, 24]} />
      </mesh>
      {Array.from({ length: 8 }).map((_, i) => {
        const a = (i / 8) * Math.PI * 2
        return (
          <group key={i} position={[Math.cos(a) * 0.6, -0.94, Math.sin(a) * 0.6]}>
            <mesh material={M.linen()}><cylinderGeometry args={[0.02, 0.02, 0.12, 6]} /></mesh>
            {lit && <mesh position={[0, 0.09, 0]} material={M.glow('#ffcf86', 6)}><sphereGeometry args={[0.02, 6, 6]} /></mesh>}
            <mesh position={[0, -0.15, 0]} material={mat('crystal', () => new THREE.MeshStandardMaterial({ color: '#cfd8e6', metalness: 0.2, roughness: 0.05, transparent: true, opacity: 0.5 }))}>
              <octahedronGeometry args={[0.035]} />
            </mesh>
          </group>
        )
      })}
      {lit && <pointLight position={[0, -1.1, 0]} color="#ffcf86" intensity={3} distance={8} decay={1.5} />}
    </group>
  )
}

function Lamp({ o }: { o?: Record<string, unknown> }) {
  const on = (o?.on as boolean) ?? true
  const shade = (o?.shade as string) ?? '#1f4a2c'
  const ref = useRef<THREE.PointLight>(null)
  useFrame(({ clock }) => {
    if (ref.current && o?.flicker) ref.current.intensity = Math.random() < 0.03 ? 0.2 : 4 + Math.sin(clock.elapsedTime * 30) * 0.1
  })
  return (
    <group>
      <mesh position={[0, 0.02, 0]} material={M.brass()}><cylinderGeometry args={[0.1, 0.12, 0.04, 16]} /></mesh>
      <mesh position={[0, 0.22, 0]} material={M.brass()}><cylinderGeometry args={[0.015, 0.015, 0.4, 8]} /></mesh>
      <mesh position={[0, 0.48, 0]} castShadow material={mat(`shade-${shade}`, () => new THREE.MeshStandardMaterial({ color: shade, emissive: shade, emissiveIntensity: on ? 0.6 : 0, side: THREE.DoubleSide, roughness: 0.8 }))}>
        <cylinderGeometry args={[0.12, 0.22, 0.24, 16, 1, true]} />
      </mesh>
      {on && <mesh position={[0, 0.4, 0]} material={M.glow('#ffe2a8', 5)}><sphereGeometry args={[0.04, 8, 8]} /></mesh>}
      {on && <pointLight ref={ref} position={[0, 0.42, 0]} color="#ffc98a" intensity={4} distance={6} decay={1.5} castShadow shadow-mapSize={[512, 512]} shadow-bias={-0.002} />}
    </group>
  )
}

function Painting({ o }: { o?: Record<string, unknown> }) {
  const w = (o?.w as number) ?? 0.9, h = (o?.h as number) ?? 1.15
  const kind = (o?.kind as 'man') ?? 'man'
  return (
    <group>
      <Box a={[w + 0.14, h + 0.14, 0.06]} p={[0, 0, 0]} m={M.brass()} />
      <mesh position={[0, 0, 0.032]}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial map={T.portraitCanvas(kind)} roughness={0.6} />
      </mesh>
    </group>
  )
}

function Rug({ o }: { o?: Record<string, unknown> }) {
  const w = (o?.w as number) ?? 3, d = (o?.d as number) ?? 2
  const c = (o?.c as string) ?? '#6e1418'
  const b = (o?.b as string) ?? '#1d2a4a'
  const seed = (o?.seed as number) ?? 1
  const plain = (o?.plain as boolean) ?? false
  const tex = useMemo(() => {
    if (plain) {
      const t = T.carpet(c).clone()
      t.repeat.set(w / 1.2, d / 1.2)
      t.needsUpdate = true
      return t
    }
    return T.persian(seed, c, b)
  }, [c, b, w, d, seed, plain])
  const fr = useMemo(() => {
    const t = T.fringe().clone()
    t.repeat.set(1, d * 14)
    t.needsUpdate = true
    return t
  }, [d])
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} receiveShadow>
        <boxGeometry args={[w, d, 0.016]} />
        <meshStandardMaterial map={tex} roughness={0.97} />
      </mesh>
      {!plain && [-1, 1].map((sx) => (
        <mesh key={sx} rotation={[-Math.PI / 2, 0, 0]} position={[(sx * (w + 0.12)) / 2, 0.006, 0]} receiveShadow scale={[sx, 1, 1]}>
          <planeGeometry args={[0.12, d * 0.96]} />
          <meshStandardMaterial color="#d9cba8" roughness={1} alphaMap={fr} alphaTest={0.5} />
        </mesh>
      ))}
    </group>
  )
}

function Clock() {
  const pend = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (pend.current) pend.current.rotation.z = Math.sin(clock.elapsedTime * 2.2) * 0.18
  })
  return (
    <group>
      <Box a={[0.55, 2.1, 0.35]} p={[0, 1.05, 0]} m={M.darkWood()} />
      <Box a={[0.65, 0.12, 0.42]} p={[0, 2.16, 0]} m={M.darkWood()} />
      <mesh position={[0, 1.75, 0.18]}><circleGeometry args={[0.2, 32]} /><meshStandardMaterial color="#d9cfb6" roughness={0.6} /></mesh>
      <Box a={[0.012, 0.15, 0.01]} p={[0, 1.81, 0.19]} m={M.iron()} cast={false} />
      <Box a={[0.1, 0.012, 0.01]} p={[0.04, 1.75, 0.19]} m={M.iron()} cast={false} />
      <mesh position={[0, 0.95, 0.176]}><planeGeometry args={[0.32, 1.1]} /><meshStandardMaterial color="#0b0704" /></mesh>
      <group ref={pend} position={[0, 1.45, 0.19]}>
        <Box a={[0.012, 0.7, 0.01]} p={[0, -0.35, 0]} m={M.brass()} cast={false} />
        <mesh position={[0, -0.72, 0]} rotation={[Math.PI / 2, 0, 0]} material={M.brass()}><cylinderGeometry args={[0.08, 0.08, 0.02, 20]} /></mesh>
      </group>
    </group>
  )
}

function Bed({ o }: { o?: Record<string, unknown> }) {
  const c = (o?.c as string) ?? '#3c1218'
  return (
    <group>
      <Box a={[1.9, 0.4, 2.2]} p={[0, 0.25, 0]} m={M.darkWood()} />
      <Box a={[1.85, 0.25, 2.1]} p={[0, 0.55, 0.02]} m={M.linen()} />
      <Box a={[1.95, 0.08, 1.4]} p={[0, 0.7, 0.42]} m={M.velvet(c)} />
      <Box a={[0.6, 0.16, 0.38]} p={[-0.45, 0.76, -0.8]} m={M.linen()} />
      <Box a={[0.6, 0.16, 0.38]} p={[0.45, 0.76, -0.8]} m={M.linen()} />
      <Box a={[2.0, 1.3, 0.1]} p={[0, 0.95, -1.12]} m={M.darkWood()} />
      {[[-0.95, -1.1], [0.95, -1.1], [-0.95, 1.1], [0.95, 1.1]].map(([x, z], i) => (
        <Box key={i} a={[0.08, 2.3, 0.08]} p={[x, 1.15, z]} m={M.darkWood()} />
      ))}
      <Box a={[2.0, 0.3, 2.3]} p={[0, 2.35, 0]} m={M.velvet(c)} />
    </group>
  )
}

function Dresser() {
  return (
    <group>
      <Box a={[1.3, 0.9, 0.5]} p={[0, 0.45, 0]} m={M.darkWood()} />
      <mesh position={[0, 1.55, -0.2]} scale={[1, 1.3, 1]}><circleGeometry args={[0.42, 40]} /><meshStandardMaterial color="#9fb0c8" metalness={1} roughness={0.08} /></mesh>
      <mesh position={[0, 1.55, -0.21]} scale={[1, 1.3, 1]} material={M.brass()}><circleGeometry args={[0.47, 40]} /></mesh>
      <mesh position={[0.4, 0.97, 0]} material={mat('perfume', () => new THREE.MeshStandardMaterial({ color: '#d79a9a', transparent: true, opacity: 0.6, roughness: 0.05 }))}><cylinderGeometry args={[0.04, 0.05, 0.14, 12]} /></mesh>
    </group>
  )
}

function Counter({ o }: { o?: Record<string, unknown> }) {
  const w = (o?.w as number) ?? 3
  return (
    <group>
      <Box a={[w, 0.88, 0.65]} p={[0, 0.44, 0]} m={M.paint('#2a2c2e', 0.6)} />
      <Box a={[w + 0.06, 0.05, 0.7]} p={[0, 0.9, 0]} m={M.stone()} />
    </group>
  )
}

function Stove() {
  return (
    <group>
      <Box a={[1.2, 0.9, 0.7]} p={[0, 0.45, 0]} m={M.iron()} />
      <Box a={[1.25, 0.05, 0.75]} p={[0, 0.92, 0]} m={M.paint('#0e0e0f', 0.3)} />
      <Box a={[0.9, 1.4, 0.5]} p={[0, 2.1, -0.1]} m={M.paint('#1c1d1f')} />
      {[-0.3, 0.3].map((x) => (
        <mesh key={x} position={[x, 0.96, 0.05]} material={M.iron()}><cylinderGeometry args={[0.15, 0.15, 0.04, 20]} /></mesh>
      ))}
      <mesh position={[-0.3, 1.05, 0.05]} material={M.paint('#8a4b2a', 0.35)}><cylinderGeometry args={[0.13, 0.11, 0.16, 20]} /></mesh>
    </group>
  )
}

function Pans() {
  return (
    <group>
      <Box a={[2, 0.04, 0.04]} p={[0, 0, 0]} m={M.iron()} />
      {[-0.8, -0.4, 0, 0.4, 0.8].map((x, i) => (
        <group key={x} position={[x, -0.3 - i * 0.02, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} material={M.paint('#8a4b2a', 0.3)}><cylinderGeometry args={[0.13 + i * 0.015, 0.11 + i * 0.015, 0.05, 20]} /></mesh>
        </group>
      ))}
    </group>
  )
}

function Table({ o }: { o?: Record<string, unknown> }) {
  const w = (o?.w as number) ?? 1.6, d = (o?.d as number) ?? 0.9
  const cloth = o?.cloth as string | undefined
  return (
    <group>
      <Box a={[w, 0.05, d]} p={[0, 0.76, 0]} m={cloth ? M.paint(cloth, 0.95) : M.wood()} />
      {cloth && <Box a={[w + 0.02, 0.3, d + 0.02]} p={[0, 0.62, 0]} m={M.paint(cloth, 0.95)} />}
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z], i) => (
        <Box key={i} a={[0.06, 0.74, 0.06]} p={[x * (w / 2 - 0.08), 0.37, z * (d / 2 - 0.08)]} m={M.darkWood()} />
      ))}
    </group>
  )
}

function Sofa({ o }: { o?: Record<string, unknown> }) {
  const c = (o?.c as string) ?? '#232a38', w = (o?.w as number) ?? 2.2
  const m = M.velvet(c)
  return (
    <group>
      <Box a={[w, 0.42, 0.9]} p={[0, 0.25, 0]} m={m} />
      <Box a={[w, 0.6, 0.22]} p={[0, 0.7, -0.36]} m={m} />
      <Box a={[0.2, 0.32, 0.9]} p={[-w / 2, 0.55, 0]} m={m} />
      <Box a={[0.2, 0.32, 0.9]} p={[w / 2, 0.55, 0]} m={m} />
    </group>
  )
}

function Plant({ o }: { o?: Record<string, unknown> }) {
  const s = (o?.s as number) ?? 1
  const leaves = useMemo(() => Array.from({ length: 9 }).map((_, i) => ({ a: (i / 9) * Math.PI * 2, t: 0.5 + (i % 3) * 0.2 })), [])
  return (
    <group scale={s}>
      <mesh position={[0, 0.25, 0]} material={M.paint('#3a2a1c')} castShadow><cylinderGeometry args={[0.22, 0.17, 0.5, 16]} /></mesh>
      {leaves.map((l, i) => (
        <mesh key={i} position={[Math.cos(l.a) * 0.18, 0.75, Math.sin(l.a) * 0.18]} rotation={[Math.sin(l.a) * l.t, 0, -Math.cos(l.a) * l.t]} material={M.paint('#1c2b1a', 0.7)} castShadow>
          <coneGeometry args={[0.06, 0.8, 4]} />
        </mesh>
      ))}
    </group>
  )
}

function Bar({ o }: { o?: Record<string, unknown> }) {
  const w = (o?.w as number) ?? 4
  return (
    <group>
      <Box a={[w, 1.05, 0.6]} p={[0, 0.52, 0]} m={M.darkWood()} />
      <Box a={[w + 0.1, 0.06, 0.75]} p={[0, 1.08, 0]} m={M.brass()} />
    </group>
  )
}

function BarShelf({ o }: { o?: Record<string, unknown> }) {
  const w = (o?.w as number) ?? 4
  const bottles = useMemo(() => {
    const out: { x: number; y: number; h: number; c: string }[] = []
    const cols = ['#7a3b12', '#1e4d2b', '#4b5a6a', '#8c6a2a', '#5e1520', '#c9b48a']
    let s = 3
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647)
    for (let row = 0; row < 3; row++) for (let x = -w / 2 + 0.15; x < w / 2 - 0.1; x += 0.13 + r() * 0.05)
      out.push({ x, y: 0.5 + row * 0.55, h: 0.22 + r() * 0.12, c: cols[Math.floor(r() * cols.length)] })
    return out
  }, [w])
  return (
    <group>
      <Box a={[w, 2, 0.3]} p={[0, 1.2, -0.05]} m={M.paint('#120a08')} />
      <mesh position={[0, 1.2, 0.11]}><planeGeometry args={[w, 2]} /><meshStandardMaterial color="#ff5a3a" emissive="#ff3a1a" emissiveIntensity={0.25} transparent opacity={0.15} /></mesh>
      {[0, 1, 2].map((i) => <Box key={i} a={[w, 0.03, 0.3]} p={[0, 0.38 + i * 0.55, 0.05]} m={M.brass()} />)}
      {bottles.map((b, i) => (
        <mesh key={i} position={[b.x, b.y + b.h / 2 - 0.1, 0.08]} material={mat(`bottle-${b.c}`, () => new THREE.MeshStandardMaterial({ color: b.c, roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.85, emissive: b.c, emissiveIntensity: 0.15 }))}>
          <cylinderGeometry args={[0.035, 0.04, b.h, 10]} />
        </mesh>
      ))}
      <pointLight position={[0, 1.5, 0.6]} color="#ff5a3a" intensity={2} distance={5} decay={1.6} />
    </group>
  )
}

function Stool() {
  return (
    <group>
      <mesh position={[0, 0.78, 0]} material={M.leather('#5c1418')} castShadow><cylinderGeometry args={[0.2, 0.2, 0.08, 20]} /></mesh>
      <mesh position={[0, 0.4, 0]} material={M.brass()}><cylinderGeometry args={[0.025, 0.025, 0.76, 8]} /></mesh>
      <mesh position={[0, 0.02, 0]} material={M.brass()}><cylinderGeometry args={[0.18, 0.2, 0.03, 20]} /></mesh>
    </group>
  )
}

function Lift() {
  return (
    <group>
      <Box a={[1.5, 2.7, 0.12]} p={[0, 1.35, 0]} m={M.brass()} />
      <Box a={[0.6, 2.2, 0.05]} p={[-0.31, 1.1, 0.08]} m={M.paint('#6a5634', 0.35)} />
      <Box a={[0.6, 2.2, 0.05]} p={[0.31, 1.1, 0.08]} m={M.paint('#5e4c2e', 0.35)} />
      <mesh position={[0.9, 1.2, 0.07]} material={M.glow('#c2312a', 2)}><circleGeometry args={[0.035, 16]} /></mesh>
    </group>
  )
}

function Reception() {
  return (
    <group>
      <Box a={[3, 1.1, 0.8]} p={[0, 0.55, 0]} m={M.darkWood()} />
      <Box a={[3.1, 0.06, 0.9]} p={[0, 1.13, 0]} m={M.brass()} />
      <mesh position={[0.8, 1.2, 0]} material={M.brass()}><sphereGeometry args={[0.06, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
    </group>
  )
}

function TV() {
  const ref = useRef<THREE.MeshStandardMaterial>(null)
  useFrame(() => {
    if (ref.current) ref.current.emissiveIntensity = 0.5 + Math.random() * 0.5
  })
  return (
    <group>
      <Box a={[1.0, 0.65, 0.08]} p={[0, 0, 0]} m={M.paint('#0a0a0a', 0.3)} />
      <mesh position={[0, 0, 0.041]}>
        <planeGeometry args={[0.92, 0.57]} />
        <meshStandardMaterial ref={ref} color="#9aa0a6" emissive="#b8c4d6" emissiveIntensity={0.8} />
      </mesh>
      <pointLight position={[0, 0, 0.6]} color="#b8c4d6" intensity={1.2} distance={4} decay={1.8} />
    </group>
  )
}

function Hedge({ o }: { o?: Record<string, unknown> }) {
  const w = (o?.w as number) ?? 3, h = (o?.h as number) ?? 1.3
  return (
    <mesh position={[0, h / 2, 0]} castShadow receiveShadow material={M.paint('#15241a', 0.95)}>
      <boxGeometry args={[w, h, 0.9]} />
    </mesh>
  )
}

function Tree({ o }: { o?: Record<string, unknown> }) {
  const h = (o?.h as number) ?? 6
  return (
    <group>
      <mesh position={[0, h * 0.25, 0]} material={M.paint('#1a120c')} castShadow><cylinderGeometry args={[0.15, 0.25, h * 0.5, 8]} /></mesh>
      <mesh position={[0, h * 0.62, 0]} material={M.paint('#0c140e', 1)} castShadow><sphereGeometry args={[h * 0.28, 10, 8]} /></mesh>
      <mesh position={[0.6, h * 0.5, 0.3]} material={M.paint('#0c140e', 1)} castShadow><sphereGeometry args={[h * 0.2, 10, 8]} /></mesh>
    </group>
  )
}

function LampPost() {
  return (
    <group>
      <mesh position={[0, 1.6, 0]} material={M.iron()} castShadow><cylinderGeometry args={[0.05, 0.08, 3.2, 8]} /></mesh>
      <mesh position={[0, 3.35, 0]} material={M.glow('#ffcf86', 3)}><boxGeometry args={[0.25, 0.35, 0.25]} /></mesh>
      <pointLight position={[0, 3.3, 0]} color="#ffbf70" intensity={5} distance={10} decay={1.4} castShadow shadow-mapSize={[512, 512]} />
    </group>
  )
}

function Fountain() {
  const water = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => {
    if (water.current) (water.current.material as THREE.MeshStandardMaterial).normalScale?.set(1, 1)
    if (water.current) water.current.position.y = 0.42 + Math.sin(clock.elapsedTime * 2) * 0.005
  })
  return (
    <group>
      <mesh position={[0, 0.25, 0]} material={M.stone()} castShadow receiveShadow><cylinderGeometry args={[1.6, 1.7, 0.5, 40]} /></mesh>
      <mesh ref={water} position={[0, 0.42, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[1.45, 40]} /><meshStandardMaterial color="#14303e" metalness={0.6} roughness={0.08} /></mesh>
      <mesh position={[0, 1.0, 0]} material={M.stone()} castShadow><cylinderGeometry args={[0.15, 0.25, 1.2, 16]} /></mesh>
      <mesh position={[0, 1.6, 0]} material={M.stone()} castShadow><cylinderGeometry args={[0.6, 0.3, 0.15, 24]} /></mesh>
      <mesh position={[0, 2.0, 0]} material={M.stone()} castShadow><sphereGeometry args={[0.2, 16, 12]} /></mesh>
    </group>
  )
}

function Pool() {
  return (
    <group>
      <mesh position={[0, -0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[4, 7]} /><meshStandardMaterial color="#0f3a4a" metalness={0.7} roughness={0.05} emissive="#0a3040" emissiveIntensity={0.6} /></mesh>
      {[[-2.05, 0, 0.1, 7.2], [2.05, 0, 0.1, 7.2], [0, -3.55, 4.2, 0.1], [0, 3.55, 4.2, 0.1]].map(([x, z, w, d], i) => (
        <Box key={i} a={[w, 0.08, d]} p={[x, 0.04, z]} m={M.stone()} />
      ))}
      <pointLight position={[0, 0.3, 0]} color="#3ab0d0" intensity={2} distance={6} decay={1.5} />
    </group>
  )
}

function Lounger() {
  return (
    <group>
      <Box a={[0.7, 0.08, 1.9]} p={[0, 0.35, 0]} m={M.linen()} />
      <mesh position={[0, 0.6, -0.8]} rotation={[0.9, 0, 0]} material={M.linen()} castShadow><boxGeometry args={[0.7, 0.6, 0.08]} /></mesh>
      {[[-0.3, -0.85], [0.3, -0.85], [-0.3, 0.85], [0.3, 0.85]].map(([x, z], i) => <Box key={i} a={[0.04, 0.32, 0.04]} p={[x, 0.16, z]} m={M.iron()} />)}
    </group>
  )
}

function Umbrella() {
  return (
    <group>
      <mesh position={[0, 1.2, 0]} material={M.iron()}><cylinderGeometry args={[0.03, 0.03, 2.4, 6]} /></mesh>
      <mesh position={[0, 2.3, 0]} material={M.velvet('#4a0f14')} castShadow><coneGeometry args={[1.4, 0.5, 8, 1, true]} /></mesh>
    </group>
  )
}

function Railing({ o }: { o?: Record<string, unknown> }) {
  const w = (o?.w as number) ?? 10
  return (
    <group>
      <Box a={[w, 0.06, 0.08]} p={[0, 1.1, 0]} m={M.iron()} />
      {Array.from({ length: Math.floor(w / 0.25) + 1 }).map((_, i) => <Box key={i} a={[0.03, 1.1, 0.03]} p={[-w / 2 + i * 0.25, 0.55, 0]} m={M.iron()} cast={false} />)}
    </group>
  )
}

function Stairs() {
  return (
    <group>
      {Array.from({ length: 12 }).map((_, i) => (
        <Box key={i} a={[1.6, 0.2, 0.35]} p={[0, 0.1 + i * 0.2, -i * 0.3]} m={i % 2 ? M.darkWood() : M.velvet('#4a0f14')} />
      ))}
      <mesh position={[0.85, 1.6, -1.65]} rotation={[0.58, 0, 0]} material={M.darkWood()}><boxGeometry args={[0.08, 0.08, 4.2]} /></mesh>
      <Box a={[0.14, 1.1, 0.14]} p={[0.85, 0.55, 0.15]} m={M.darkWood()} />
    </group>
  )
}

function Skyline() {
  return (
    <mesh position={[0, 6, 0]}>
      <planeGeometry args={[60, 16]} />
      <meshBasicMaterial map={T.cityNight(9)} />
    </mesh>
  )
}

function Manor() {
  return (
    <group>
      <Box a={[14, 6, 6]} p={[0, 3, 0]} m={M.paint('#0b0d12', 1)} />
      <mesh position={[0, 7.4, 0]} rotation={[0, Math.PI / 4, 0]} material={M.paint('#0a0b10', 1)}><coneGeometry args={[10, 3, 4]} /></mesh>
      {[-4.5, -1.5, 1.5, 4.5].map((x, i) => (
        <mesh key={x} position={[x, 3.4, 3.01]} material={i === 2 ? M.glow('#ffcf86', 1.5) : M.paint('#121620')}><planeGeometry args={[0.8, 1.3]} /></mesh>
      ))}
    </group>
  )
}


/* ----------------------------- small detail props ----------------------------- */
function Typewriter() {
  return (
    <group>
      <Box a={[0.36, 0.1, 0.28]} p={[0, 0.05, 0]} m={M.iron()} />
      <mesh position={[0, 0.12, -0.04]} rotation={[0, 0, Math.PI / 2]} material={M.iron()} castShadow><cylinderGeometry args={[0.035, 0.035, 0.42, 12]} /></mesh>
      <mesh position={[0, 0.2, -0.06]} rotation={[-0.25, 0, 0]} material={M.paper()}><planeGeometry args={[0.22, 0.18]} /></mesh>
      {Array.from({ length: 12 }).map((_, i) => (
        <mesh key={i} position={[-0.13 + (i % 6) * 0.052, 0.105, 0.06 + Math.floor(i / 6) * 0.045]} material={M.linen()}><cylinderGeometry args={[0.015, 0.015, 0.01, 8]} /></mesh>
      ))}
    </group>
  )
}
function Radio() {
  return (
    <group>
      <Box a={[0.36, 0.24, 0.16]} p={[0, 0.12, 0]} m={M.paint('#7a3a1a', 0.4)} />
      <mesh position={[0.05, 0.13, 0.081]}><planeGeometry args={[0.18, 0.12]} /><meshStandardMaterial color="#e0b870" emissive="#ffb050" emissiveIntensity={0.6} /></mesh>
      <mesh position={[-0.12, 0.13, 0.085]} rotation={[Math.PI / 2, 0, 0]} material={M.brass()}><cylinderGeometry args={[0.025, 0.025, 0.02, 12]} /></mesh>
    </group>
  )
}
function Teacup() {
  return (
    <group>
      <mesh position={[0, 0.005, 0]} material={M.linen()}><cylinderGeometry args={[0.07, 0.07, 0.01, 16]} /></mesh>
      <mesh position={[0, 0.04, 0]} material={M.linen()}><cylinderGeometry args={[0.04, 0.03, 0.06, 16]} /></mesh>
    </group>
  )
}
function BookStack({ o }: { o?: Record<string, unknown> }) {
  const n = (o?.n as number) ?? 4
  const cols = ['#5b1a1a', '#1f3326', '#4a3a1e', '#1c2836', '#6b4a22']
  return (
    <group>
      {Array.from({ length: n }).map((_, i) => (
        <mesh key={i} position={[0, 0.03 + i * 0.06, 0]} rotation={[0, (i * 0.37) % 0.6 - 0.3, 0]} material={M.leather(cols[i % cols.length])} castShadow>
          <boxGeometry args={[0.24, 0.055, 0.32]} />
        </mesh>
      ))}
    </group>
  )
}
function Sconce() {
  return (
    <group>
      <Box a={[0.08, 0.2, 0.04]} p={[0, 0, 0]} m={M.brass()} />
      <mesh position={[0, 0.05, 0.12]} material={M.glow('#ffcf86', 4)}><cylinderGeometry args={[0.05, 0.07, 0.16, 12]} /></mesh>
      <pointLight position={[0, 0.05, 0.25]} color="#ffb870" intensity={2.5} distance={5} decay={1.5} />
    </group>
  )
}
function Corkboard() {
  return (
    <group>
      <Box a={[1.3, 0.9, 0.04]} p={[0, 0, 0]} m={M.darkWood()} />
      <mesh position={[0, 0, 0.022]}><planeGeometry args={[1.2, 0.8]} /><meshStandardMaterial color="#2c3a2a" roughness={1} /></mesh>
      {[[-0.4, 0.2, 0.1], [0.05, 0.22, -0.08], [0.4, 0.1, 0.12], [-0.2, -0.18, -0.05], [0.3, -0.2, 0.06]].map(([x, y, r], i) => (
        <mesh key={i} position={[x, y, 0.026]} rotation={[0, 0, r]} material={M.paper()}><planeGeometry args={[0.22, 0.28]} /></mesh>
      ))}
      <mesh position={[0, 0, 0.03]} material={M.paint('#a01c1c', 0.6)}><boxGeometry args={[0.85, 0.006, 0.002]} /></mesh>
    </group>
  )
}
function CoatRack() {
  return (
    <group>
      <mesh position={[0, 0.9, 0]} material={M.darkWood()} castShadow><cylinderGeometry args={[0.03, 0.04, 1.8, 8]} /></mesh>
      <mesh position={[0, 0.03, 0]} material={M.darkWood()}><cylinderGeometry args={[0.25, 0.28, 0.05, 16]} /></mesh>
      <mesh position={[0.08, 1.35, 0.05]} rotation={[0, 0, 0.1]} material={M.velvet('#3a3328')} castShadow><cylinderGeometry args={[0.12, 0.22, 0.85, 10]} /></mesh>
      <mesh position={[-0.05, 1.82, 0]} material={M.velvet('#1a1814')} castShadow><cylinderGeometry args={[0.16, 0.16, 0.02, 16]} /></mesh>
    </group>
  )
}
function Suitcase() {
  return (
    <group>
      <Box a={[0.7, 0.22, 0.45]} p={[0, 0.11, 0]} m={M.leather('#5a3a1e')} />
      <Box a={[0.72, 0.03, 0.47]} p={[0, 0.16, 0]} m={M.leather('#3e2612')} />
      <Box a={[0.14, 0.03, 0.03]} p={[0, 0.24, 0.12]} m={M.brass()} />
    </group>
  )
}
function Gramophone() {
  return (
    <group>
      <Box a={[0.45, 0.16, 0.45]} p={[0, 0.08, 0]} m={M.wood()} />
      <mesh position={[0, 0.17, 0]} material={M.paint('#0a0a0a', 0.2)}><cylinderGeometry args={[0.18, 0.18, 0.01, 24]} /></mesh>
      <mesh position={[0.1, 0.45, -0.1]} rotation={[0.6, 0, -0.5]} material={M.brass()} castShadow><coneGeometry args={[0.22, 0.45, 20, 1, true]} /></mesh>
    </group>
  )
}
function Vase({ o }: { o?: Record<string, unknown> }) {
  const flowers = (o?.flowers as boolean) ?? true
  return (
    <group>
      <mesh position={[0, 0.2, 0]} material={M.paint('#c9b48a', 0.5)} castShadow><sphereGeometry args={[0.16, 16, 12]} /></mesh>
      <mesh position={[0, 0.4, 0]} material={M.paint('#c9b48a', 0.5)}><cylinderGeometry args={[0.06, 0.09, 0.12, 12]} /></mesh>
      {flowers && [0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} position={[Math.cos(i * 1.3) * 0.1, 0.6 + (i % 2) * 0.08, Math.sin(i * 1.3) * 0.1]} material={M.velvet('#6a1a5a')}><sphereGeometry args={[0.06, 8, 6]} /></mesh>
      ))}
    </group>
  )
}
function Curtains({ o }: { o?: Record<string, unknown> }) {
  const w = (o?.w as number) ?? 1.6, h = (o?.h as number) ?? 2.4, c = (o?.c as string) ?? '#3a0f14'
  return (
    <group>
      <mesh position={[0, h / 2 + 0.05, 0.02]} rotation={[0, 0, Math.PI / 2]} material={M.brass()}><cylinderGeometry args={[0.02, 0.02, w + 0.8, 8]} /></mesh>
      {[-1, 1].map((sd) => (
        <group key={sd} position={[sd * (w / 2 + 0.12), 0, 0.06]}>
          {[0, 1, 2, 3].map((i) => (
            <mesh key={i} position={[(i - 1.5) * 0.08, 0, Math.sin(i) * 0.03]} material={M.velvet(c)} castShadow><cylinderGeometry args={[0.06, 0.08, h, 8]} /></mesh>
          ))}
        </group>
      ))}
    </group>
  )
}
function Candle() {
  const l = useRef<THREE.PointLight>(null)
  useFrame(({ clock }) => {
    if (l.current) l.current.intensity = 0.7 + Math.sin(clock.elapsedTime * 17) * 0.08 + Math.random() * 0.1
  })
  return (
    <group>
      <mesh position={[0, 0.06, 0]} material={M.brass()}><cylinderGeometry args={[0.05, 0.06, 0.02, 12]} /></mesh>
      <mesh position={[0, 0.12, 0]} material={M.linen()}><cylinderGeometry args={[0.02, 0.02, 0.12, 8]} /></mesh>
      <mesh position={[0, 0.2, 0]} material={M.glow('#ffcf86', 8)}><sphereGeometry args={[0.012, 6, 6]} /></mesh>
      <pointLight ref={l} position={[0, 0.25, 0]} color="#ffb060" intensity={0.8} distance={2.5} decay={1.8} />
    </group>
  )
}
function Crate() {
  return <Box a={[0.6, 0.5, 0.5]} p={[0, 0.25, 0]} m={M.wood()} />
}

const REGISTRY: Record<string, (p: { o?: Record<string, unknown> }) => React.ReactElement> = {
  bookshelf: Bookshelf, desk: Desk, chair: Chair, armchair: Armchair, fireplace: Fireplace, chandelier: Chandelier,
  lamp: Lamp, painting: Painting, rug: Rug, clock: Clock, bed: Bed, dresser: Dresser, counter: Counter, stove: Stove,
  pans: Pans, table: Table, sofa: Sofa, plant: Plant, bar: Bar, barshelf: BarShelf, stool: Stool, lift: Lift,
  reception: Reception, tv: TV, hedge: Hedge, tree: Tree, lamppost: LampPost, fountain: Fountain, pool: Pool,
  lounger: Lounger, umbrella: Umbrella, railing: Railing, stairs: Stairs, skyline: Skyline, manor: Manor,
  typewriter: Typewriter, radio: Radio, teacup: Teacup, books: BookStack, sconce: Sconce, corkboard: Corkboard,
  coatrack: CoatRack, suitcase: Suitcase, gramophone: Gramophone, vase: Vase, curtains: Curtains, candle: Candle, crate: Crate,
  ...DELUXE,
  ...HOTEL_PROPS,
}

export function Prop({ spec }: { spec: PropSpec }) {
  const C = REGISTRY[spec.t]
  if (!C) return null
  return (
    <group position={spec.p} rotation={[0, spec.r ?? 0, 0]} scale={spec.s ?? 1} userData={{ prop: spec.t }}>
      <C o={spec.o} />
    </group>
  )
}
