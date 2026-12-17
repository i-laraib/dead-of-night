/* Deluxe set dressing for the "high class" pass: banker's lamps, pendant beams, evidence board, archives... */
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Box, M, mat } from './props'
import * as T from './textures'

type O = { o?: Record<string, unknown> }
type V3 = [number, number, number]
const num = (o: Record<string, unknown> | undefined, k: string, d: number) => (o?.[k] as number) ?? d

function srand(seed: number) {
  let s = (seed * 2654435761) >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

const greenGlass = () =>
  mat('greenGlass', () => new THREE.MeshStandardMaterial({ color: '#0f5a2e', emissive: '#1a7a3c', emissiveIntensity: 0.9, roughness: 0.15, metalness: 0.2, side: THREE.DoubleSide }))
const amberGlass = () =>
  mat('amberGlass', () => new THREE.MeshStandardMaterial({ color: '#b5651d', emissive: '#e08a2c', emissiveIntensity: 1.2, roughness: 0.2, side: THREE.DoubleSide }))
const cardboard = () => mat('cardboard', () => new THREE.MeshStandardMaterial({ color: '#8a6a44', roughness: 0.95 }))
const cork = () =>
  mat('cork', () => {
    const t = T.carpet('#7a5a36', '#5a3e22').clone()
    t.repeat.set(3, 2)
    t.needsUpdate = true
    return new THREE.MeshStandardMaterial({ map: t, color: '#b08a5a', roughness: 1 })
  })
const additive = (key: string, color: string, opacity: number, map?: THREE.Texture) =>
  mat(`add-${key}`, () => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, map }))

/* A pool of warm light painted onto a surface (cheap fake bounce). */
export function LightPool({ r = 1, color = '#ffb46a', opacity = 0.35, y = 0.012 }: { r?: number; color?: string; opacity?: number; y?: number }) {
  return (
    <mesh position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]} material={additive(`pool-${color}-${opacity}`, color, opacity, T.radial())}>
      <planeGeometry args={[r * 2, r * 2]} />
    </mesh>
  )
}

/* ----------------------------------------------------------- banker's lamp */
function BankerLamp({ o }: O) {
  const amber = (o?.amber as boolean) ?? false
  const ref = useRef<THREE.PointLight>(null)
  useFrame(({ clock }) => {
    if (ref.current) ref.current.intensity = 3.2 + Math.sin(clock.elapsedTime * 2.3) * 0.08
  })
  return (
    <group>
      <mesh position={[0, 0.015, 0]} material={M.brass()} castShadow><boxGeometry args={[0.28, 0.03, 0.16]} /></mesh>
      <mesh position={[0, 0.04, 0]} material={M.brass()}><cylinderGeometry args={[0.05, 0.07, 0.03, 16]} /></mesh>
      <mesh position={[0, 0.17, 0]} material={M.brass()}><cylinderGeometry args={[0.012, 0.012, 0.26, 8]} /></mesh>
      <mesh position={[0, 0.3, 0]} rotation={[0, 0, Math.PI / 2]} material={M.brass()}><cylinderGeometry args={[0.008, 0.008, 0.36, 6]} /></mesh>
      {/* shade: a half cylinder of cased glass */}
      <mesh position={[0, 0.34, 0]} rotation={[0, 0, Math.PI / 2]} castShadow material={amber ? amberGlass() : greenGlass()}>
        <cylinderGeometry args={[0.085, 0.085, 0.42, 20, 1, true, 0, Math.PI]} />
      </mesh>
      {[-0.21, 0.21].map((x) => (
        <mesh key={x} position={[x, 0.34, 0]} rotation={[0, Math.PI / 2, 0]} material={M.brass()}><circleGeometry args={[0.085, 16, 0, Math.PI]} /></mesh>
      ))}
      {/* the glowing underside */}
      <mesh position={[0, 0.31, 0]} rotation={[Math.PI / 2, 0, 0]} material={M.glow('#ffd59a', 4)}><planeGeometry args={[0.36, 0.1]} /></mesh>
      <mesh position={[0.08, 0.22, 0.03]} material={M.brass()}><cylinderGeometry args={[0.003, 0.003, 0.12, 4]} /></mesh>
      <mesh position={[0.08, 0.16, 0.03]} material={M.brass()}><sphereGeometry args={[0.012, 8, 8]} /></mesh>
      <pointLight ref={ref} position={[0, 0.25, 0.04]} color="#ffbf78" intensity={3.2} distance={5} decay={1.6} castShadow shadow-mapSize={[512, 512]} shadow-bias={-0.002} />
      <LightPool r={0.55} opacity={0.45} y={-0.0} />
    </group>
  )
}

/* ------------------------------------------------- pendant with a light cone */
function Pendant({ o }: O) {
  const drop = num(o, 'drop', 1.2)
  const coneH = num(o, 'cone', 2.4)
  const color = (o?.color as string) ?? '#ffc078'
  const shade = (o?.shade as string) ?? 'brass'
  const motes = useRef<THREE.Points>(null)
  const geo = useMemo(() => {
    const r = srand(Math.round(drop * 100 + coneH * 10))
    const n = 90
    const arr = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      const y = -r() * coneH
      const rad = (0.2 + (-y / coneH) * 0.9) * Math.sqrt(r())
      const a = r() * Math.PI * 2
      arr.set([Math.cos(a) * rad, y, Math.sin(a) * rad], i * 3)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(arr, 3))
    return g
  }, [drop, coneH])
  useFrame(({ clock }) => {
    if (motes.current) {
      motes.current.rotation.y = clock.elapsedTime * 0.04
      motes.current.position.y = -drop - 0.15 + Math.sin(clock.elapsedTime * 0.3) * 0.05
    }
  })
  const spot = useMemo(() => {
    const s = new THREE.SpotLight(color, num(o, 'i', 10), coneH + 2.5, 0.62, 0.55, 1.3)
    s.castShadow = true
    s.shadow.mapSize.set(1024, 1024)
    s.shadow.bias = -0.0015
    return s
  }, [color, coneH, o])
  return (
    <group>
      <mesh position={[0, -drop / 2, 0]} material={M.iron()}><cylinderGeometry args={[0.006, 0.006, drop, 4]} /></mesh>
      <mesh position={[0, 0, 0]} material={M.brass()}><cylinderGeometry args={[0.08, 0.08, 0.03, 12]} /></mesh>
      <group position={[0, -drop, 0]}>
        <mesh material={shade === 'green' ? greenGlass() : M.brass()} castShadow>
          <cylinderGeometry args={[0.06, 0.32, 0.26, 24, 1, true]} />
        </mesh>
        <mesh position={[0, -0.1, 0]} material={M.glow('#fff1d0', 6)}><sphereGeometry args={[0.07, 12, 12]} /></mesh>
        {/* volumetric cone */}
        <mesh position={[0, -0.13 - coneH / 2, 0]} material={additive(`cone-${color}`, color, 0.17, T.glowGrad())}>
          <cylinderGeometry args={[0.3, 1.25, coneH, 32, 1, true]} />
        </mesh>
        <mesh position={[0, -0.13 - coneH * 0.35, 0]} material={additive(`cone2-${color}`, color, 0.07, T.glowGrad())}>
          <cylinderGeometry args={[0.2, 0.8, coneH * 0.7, 24, 1, true]} />
        </mesh>
        <primitive object={spot} position={[0, -0.1, 0]} />
        <primitive object={spot.target} position={[0, -5, 0]} />
        <pointLight position={[0, -0.15, 0]} color={color} intensity={1.6} distance={4} decay={1.6} />
      </group>
      <points ref={motes} geometry={geo}>
        <pointsMaterial map={T.radial()} color="#ffe0b0" size={0.04} transparent opacity={0.6} blending={THREE.AdditiveBlending} depthWrite={false} sizeAttenuation />
      </points>
    </group>
  )
}

/* ------------------------------------------------ evidence board + red string */
function String3({ a, b }: { a: V3; b: V3 }) {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b)
  const mid = va.clone().add(vb).multiplyScalar(0.5)
  const len = va.distanceTo(vb)
  const ang = Math.atan2(vb.y - va.y, vb.x - va.x)
  return (
    <mesh position={mid} rotation={[0, 0, ang]} material={mat('redstring', () => new THREE.MeshStandardMaterial({ color: '#c01818', emissive: '#600', roughness: 0.6 }))}>
      <boxGeometry args={[len, 0.008, 0.006]} />
    </mesh>
  )
}
function EvidenceBoard({ o }: O) {
  const w = num(o, 'w', 2.2), h = num(o, 'h', 1.3), seed = num(o, 'seed', 3)
  const items = useMemo(() => {
    const r = srand(seed)
    const out: { x: number; y: number; rot: number; kind: 'photo' | 'paper' | 'news' | 'map' | 'card'; s: number; tex: number }[] = []
    const cols = Math.round(w / 0.36), rows = Math.round(h / 0.36)
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      if (r() < 0.18) continue
      const k = r()
      out.push({
        x: -w / 2 + (i + 0.5) * (w / cols) + (r() - 0.5) * 0.08,
        y: -h / 2 + (j + 0.5) * (h / rows) + (r() - 0.5) * 0.08,
        rot: (r() - 0.5) * 0.25,
        kind: k < 0.38 ? 'photo' : k < 0.66 ? 'paper' : k < 0.82 ? 'news' : k < 0.9 ? 'map' : 'card',
        s: 0.75 + r() * 0.4,
        tex: Math.floor(r() * 9) + 1,
      })
    }
    return out
  }, [w, h, seed])
  const pins = items.filter((_, i) => i % 2 === 0).map((it) => [it.x, it.y + 0.1 * it.s, 0.05] as V3)
  const links: [V3, V3][] = []
  for (let i = 1; i < pins.length; i++) if (i % 3 !== 2) links.push([pins[i - 1], pins[i]])
  if (pins.length > 4) links.push([pins[0], pins[Math.floor(pins.length / 2)]])
  return (
    <group>
      <Box a={[w + 0.12, h + 0.12, 0.05]} p={[0, 0, 0]} m={M.darkWood()} />
      <mesh position={[0, 0, 0.027]} material={cork()}><planeGeometry args={[w, h]} /></mesh>
      {items.map((it, i) => {
        const [pw, ph, map] =
          it.kind === 'photo' ? [0.16, 0.19, T.photo(it.tex)] :
          it.kind === 'news' ? [0.26, 0.3, T.newspaper(it.tex)] :
          it.kind === 'map' ? [0.34, 0.26, T.mapTex()] :
          it.kind === 'card' ? [0.18, 0.11, T.paperTex(3)] : [0.2, 0.26, T.paperTex(5 + (it.tex % 5))]
        return (
          <mesh key={i} position={[it.x, it.y, 0.03 + i * 0.0006]} rotation={[0, 0, it.rot]}>
            <planeGeometry args={[pw * it.s, ph * it.s]} />
            <meshStandardMaterial map={map} roughness={0.85} />
          </mesh>
        )
      })}
      {pins.map((p, i) => (
        <mesh key={`p${i}`} position={p} material={M.paint(i % 4 ? '#b01c1c' : '#d8c070', 0.4)}><sphereGeometry args={[0.014, 8, 8]} /></mesh>
      ))}
      {links.map(([a, b], i) => <String3 key={`s${i}`} a={a} b={b} />)}
    </group>
  )
}

/* ------------------------------------------------------------ archive boxes */
function Archive({ o }: O) {
  const n = num(o, 'n', 5), seed = num(o, 'seed', 1)
  const boxes = useMemo(() => {
    const r = srand(seed)
    const out: { p: V3; r: number; s: V3 }[] = []
    let x = 0
    for (let i = 0; i < n; i++) {
      const tall = 1 + Math.floor(r() * 3)
      for (let k = 0; k < tall; k++) out.push({ p: [x + (r() - 0.5) * 0.04, 0.16 + k * 0.31, (r() - 0.5) * 0.05], r: (r() - 0.5) * 0.12, s: [0.42, 0.3, 0.34] })
      x += 0.45
    }
    return out.map((b) => ({ ...b, p: [b.p[0] - (x - 0.45) / 2, b.p[1], b.p[2]] as V3 }))
  }, [n, seed])
  return (
    <group>
      {boxes.map((b, i) => (
        <group key={i} position={b.p} rotation={[0, b.r, 0]}>
          <mesh material={cardboard()} castShadow receiveShadow><boxGeometry args={b.s} /></mesh>
          <mesh position={[0, 0.13, 0]} material={mat('cardlid', () => new THREE.MeshStandardMaterial({ color: '#7a5c38', roughness: 0.95 }))}><boxGeometry args={[b.s[0] + 0.02, 0.05, b.s[2] + 0.02]} /></mesh>
          <mesh position={[0, 0, b.s[2] / 2 + 0.001]} material={M.paper()}><planeGeometry args={[0.16, 0.08]} /></mesh>
          <mesh position={[0, -0.06, b.s[2] / 2 + 0.002]}><circleGeometry args={[0.03, 12]} /><meshStandardMaterial color="#2a1a0c" /></mesh>
        </group>
      ))}
    </group>
  )
}

/* ------------------------------------------------------------ wall telephone */
function WallPhone() {
  return (
    <group>
      <Box a={[0.26, 0.42, 0.12]} p={[0, 0, 0.06]} m={M.wood()} />
      <Box a={[0.3, 0.06, 0.14]} p={[0, 0.24, 0.07]} m={M.darkWood()} />
      {[-0.06, 0.06].map((x) => (
        <mesh key={x} position={[x, 0.12, 0.14]} rotation={[Math.PI / 2, 0, 0]} material={M.brass()}><sphereGeometry args={[0.045, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
      ))}
      <mesh position={[0, -0.02, 0.2]} rotation={[Math.PI / 2.5, 0, 0]} material={M.iron()}><cylinderGeometry args={[0.035, 0.02, 0.12, 12]} /></mesh>
      <mesh position={[0.17, -0.02, 0.1]} material={M.iron()}><cylinderGeometry args={[0.022, 0.03, 0.22, 10]} /></mesh>
      <mesh position={[0.17, 0.12, 0.1]} material={M.iron()}><cylinderGeometry args={[0.035, 0.022, 0.05, 10]} /></mesh>
      <mesh position={[-0.15, 0.05, 0.1]} rotation={[0, 0, 0.3]} material={M.iron()}><boxGeometry args={[0.06, 0.02, 0.02]} /></mesh>
    </group>
  )
}

/* ---------------------------------------------------------- framed certificates */
function Certificates({ o }: O) {
  const n = num(o, 'n', 3)
  return (
    <group>
      {Array.from({ length: n }).map((_, i) => {
        const x = (i - (n - 1) / 2) * 0.46
        const y = i % 2 ? 0.08 : -0.04
        return (
          <group key={i} position={[x, y, 0]}>
            <Box a={[0.38, 0.3, 0.03]} p={[0, 0, 0.015]} m={i % 2 ? M.brass() : M.darkWood()} cast={false} />
            <mesh position={[0, 0, 0.032]}><planeGeometry args={[0.32, 0.24]} /><meshStandardMaterial map={T.certificate(i + n)} roughness={0.7} /></mesh>
          </group>
        )
      })}
    </group>
  )
}

/* -------------------------------------------------------- tufted chesterfield */
function Chesterfield({ o }: O) {
  const c = (o?.c as string) ?? '#4a1e12'
  const wide = num(o, 'w', 0.95)
  const leather = M.leather(c)
  const tufts = useMemo(() => {
    const out: V3[] = []
    for (let j = 0; j < 3; j++) for (let i = 0; i < Math.round(wide / 0.16); i++) out.push([-wide / 2 + 0.1 + i * 0.16 + (j % 2) * 0.08, 0.6 + j * 0.13, -0.27])
    return out.filter((p) => p[0] < wide / 2 - 0.06)
  }, [wide])
  return (
    <group>
      <Box a={[wide, 0.24, 0.7]} p={[0, 0.2, 0.03]} m={leather} />
      <Box a={[wide - 0.16, 0.12, 0.6]} p={[0, 0.38, 0.06]} m={leather} />
      <Box a={[wide, 0.56, 0.18]} p={[0, 0.6, -0.3]} m={leather} />
      {[-wide / 2, wide / 2].map((x) => (
        <group key={x}>
          <Box a={[0.16, 0.42, 0.74]} p={[x, 0.33, 0.02]} m={leather} />
          <mesh position={[x, 0.56, 0.02]} rotation={[Math.PI / 2, 0, 0]} material={leather} castShadow><cylinderGeometry args={[0.11, 0.11, 0.74, 16]} /></mesh>
        </group>
      ))}
      <mesh position={[0, 0.88, -0.3]} rotation={[0, 0, Math.PI / 2]} material={leather} castShadow><cylinderGeometry args={[0.1, 0.1, wide, 16]} /></mesh>
      {tufts.map((p, i) => (
        <mesh key={i} position={[p[0], p[1], p[2] + 0.092]} material={mat(`tuft-${c}`, () => new THREE.MeshStandardMaterial({ color: new THREE.Color(c).multiplyScalar(0.45), roughness: 0.4 }))}>
          <sphereGeometry args={[0.014, 6, 6]} />
        </mesh>
      ))}
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], i) => (
        <mesh key={i} position={[sx * (wide / 2 - 0.02), 0.04, sz * 0.32]} material={M.darkWood()}><cylinderGeometry args={[0.03, 0.02, 0.08, 8]} /></mesh>
      ))}
    </group>
  )
}

/* ------------------------------------------------------------ scattered papers */
function Papers({ o }: O) {
  const n = num(o, 'n', 6), spread = num(o, 'spread', 0.6), seed = num(o, 'seed', 2)
  const list = useMemo(() => {
    const r = srand(seed)
    return Array.from({ length: n }).map((_, i) => ({ x: (r() - 0.5) * spread * 2, z: (r() - 0.5) * spread * 2, rot: r() * Math.PI, tex: i % 3, y: 0.003 + i * 0.0015 }))
  }, [n, spread, seed])
  return (
    <group>
      {list.map((p, i) => (
        <mesh key={i} position={[p.x, p.y, p.z]} rotation={[-Math.PI / 2, 0, p.rot]} receiveShadow>
          <planeGeometry args={[0.21, 0.29]} />
          <meshStandardMaterial map={p.tex === 0 ? T.newspaper(seed + i) : T.paperTex(6 + i)} roughness={0.9} />
        </mesh>
      ))}
    </group>
  )
}

/* ------------------------------------------------------------ filing cabinet */
function Filing({ o }: O) {
  const steel = (o?.steel as boolean) ?? false
  const body = steel ? M.paint('#3a4038', 0.5) : M.wood()
  return (
    <group>
      <Box a={[0.5, 1.32, 0.6]} p={[0, 0.66, 0]} m={body} />
      {[0, 1, 2, 3].map((i) => (
        <group key={i} position={[0, 0.2 + i * 0.31, 0.301]}>
          <mesh material={steel ? M.paint('#323830', 0.45) : M.darkWood()}><boxGeometry args={[0.44, 0.27, 0.01]} /></mesh>
          <mesh position={[0, 0.06, 0.012]} material={M.brass()}><boxGeometry args={[0.12, 0.025, 0.015]} /></mesh>
          <mesh position={[0, 0.0, 0.006]} material={M.paper()}><planeGeometry args={[0.08, 0.04]} /></mesh>
        </group>
      ))}
    </group>
  )
}

/* ---------------------------------------------------------------- globe */
function Globe() {
  const ref = useRef<THREE.Mesh>(null)
  useFrame((_, dt) => ref.current && (ref.current.rotation.y += dt * 0.05))
  return (
    <group>
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2
        return <mesh key={i} position={[Math.cos(a) * 0.16, 0.3, Math.sin(a) * 0.16]} rotation={[Math.sin(a) * 0.2, 0, -Math.cos(a) * 0.2]} material={M.darkWood()} castShadow><cylinderGeometry args={[0.02, 0.025, 0.62, 6]} /></mesh>
      })}
      <mesh position={[0, 0.62, 0]} rotation={[Math.PI / 2, 0, 0]} material={M.darkWood()}><torusGeometry args={[0.27, 0.02, 6, 24]} /></mesh>
      <mesh ref={ref} position={[0, 0.66, 0]} rotation={[0, 0, 0.4]} castShadow>
        <sphereGeometry args={[0.24, 24, 16]} />
        <meshStandardMaterial map={T.mapTex()} roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.66, 0]} rotation={[0, 0, 0.4]} material={M.brass()}><torusGeometry args={[0.26, 0.008, 6, 32]} /></mesh>
    </group>
  )
}

/* ------------------------------------------------- ashtray with rising smoke */
function Ashtray() {
  const ref = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    const g = ref.current
    if (!g) return
    g.children.forEach((c, i) => {
      const t = (clock.elapsedTime * 0.25 + i / g.children.length) % 1
      c.position.set(Math.sin(t * 7 + i) * 0.03 * t, 0.04 + t * 0.6, Math.cos(t * 5 + i) * 0.02 * t)
      c.scale.setScalar(0.04 + t * 0.18)
      const m = (c as THREE.Mesh).material as THREE.MeshBasicMaterial
      m.opacity = 0.22 * (1 - t) * Math.min(1, t * 6)
    })
  })
  return (
    <group>
      <mesh position={[0, 0.015, 0]} material={mat('ashtray', () => new THREE.MeshStandardMaterial({ color: '#4a5560', metalness: 0.4, roughness: 0.15, transparent: true, opacity: 0.85 }))}>
        <cylinderGeometry args={[0.07, 0.06, 0.03, 16]} />
      </mesh>
      <mesh position={[0.03, 0.035, 0]} rotation={[0, 0, 0.15]} material={M.paper()}><cylinderGeometry args={[0.006, 0.006, 0.08, 6]} /></mesh>
      <mesh position={[0.07, 0.04, 0]} material={M.glow('#ff6a20', 4)}><sphereGeometry args={[0.008, 6, 6]} /></mesh>
      <group ref={ref} position={[0.07, 0, 0]}>
        {Array.from({ length: 7 }).map((_, i) => (
          <mesh key={i} rotation={[-0.5, 0, 0]}>
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial map={T.radial()} color="#c8c4bc" transparent opacity={0.15} depthWrite={false} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

/* -------------------------------------------------------- decanter + glasses */
function Decanter() {
  const glass = mat('glass', () => new THREE.MeshPhysicalMaterial({ color: '#d8e4ea', roughness: 0.05, metalness: 0, transparent: true, opacity: 0.35 }))
  const whisky = mat('whisky', () => new THREE.MeshStandardMaterial({ color: '#a0521a', emissive: '#3a1a05', roughness: 0.2, transparent: true, opacity: 0.85 }))
  return (
    <group>
      <Box a={[0.5, 0.015, 0.3]} p={[0, 0.008, 0]} m={M.brass()} cast={false} />
      <mesh position={[-0.1, 0.1, 0]} material={whisky}><cylinderGeometry args={[0.065, 0.075, 0.12, 12]} /></mesh>
      <mesh position={[-0.1, 0.12, 0]} material={glass}><cylinderGeometry args={[0.08, 0.08, 0.2, 12]} /></mesh>
      <mesh position={[-0.1, 0.25, 0]} material={glass}><sphereGeometry args={[0.035, 10, 10]} /></mesh>
      {[0.08, 0.18].map((x, i) => (
        <group key={x} position={[x, 0.015, i ? 0.06 : -0.05]}>
          <mesh position={[0, 0.025, 0]} material={whisky}><cylinderGeometry args={[0.03, 0.03, 0.03, 10]} /></mesh>
          <mesh position={[0, 0.04, 0]} material={glass}><cylinderGeometry args={[0.035, 0.032, 0.08, 10, 1, true]} /></mesh>
        </group>
      ))}
    </group>
  )
}

/* ------------------------------------------------------------ cast iron radiator */
function Radiator({ o }: O) {
  const w = num(o, 'w', 1)
  const n = Math.round(w / 0.07)
  return (
    <group>
      {Array.from({ length: n }).map((_, i) => (
        <mesh key={i} position={[-w / 2 + i * 0.07 + 0.035, 0.35, 0]} material={M.paint('#2e2a26', 0.5)} castShadow><boxGeometry args={[0.05, 0.56, 0.14]} /></mesh>
      ))}
      <mesh position={[0, 0.66, 0]} material={M.paint('#2e2a26', 0.5)}><boxGeometry args={[w, 0.03, 0.12]} /></mesh>
    </group>
  )
}

/* ---------------------------------------------------------------- grand piano */
function Piano() {
  const lacquer = mat('lacquer', () => new THREE.MeshStandardMaterial({ color: '#0b0b0d', roughness: 0.12, metalness: 0.3 }))
  const shape = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(-0.75, 0.75); s.lineTo(0.75, 0.75); s.lineTo(0.75, -0.2)
    s.bezierCurveTo(0.75, -0.9, 0.1, -0.6, -0.1, -1.1)
    s.bezierCurveTo(-0.3, -1.5, -0.75, -1.2, -0.75, -0.8)
    s.closePath()
    return s
  }, [])
  return (
    <group>
      <mesh position={[0, 0.72, 0]} rotation={[-Math.PI / 2, 0, 0]} material={lacquer} castShadow>
        <extrudeGeometry args={[shape, { depth: 0.28, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }]} />
      </mesh>
      {/* open lid */}
      <mesh position={[0.25, 1.32, 0.15]} rotation={[-Math.PI / 2 + 0.0, -0.75, 0]} material={lacquer}>
        <boxGeometry args={[1.2, 0.02, 0.02]} />
      </mesh>
      <mesh position={[0, 1.0, -0.2]} rotation={[0.0, 0, -0.55]} material={lacquer} castShadow><boxGeometry args={[0.02, 1.2, 1.6]} /></mesh>
      {/* keys */}
      <Box a={[1.5, 0.04, 0.16]} p={[0, 0.74, 0.86]} m={M.linen()} />
      {Array.from({ length: 21 }).map((_, i) => ([1, 2, 4, 5, 6].includes(i % 7) ? <Box key={i} a={[0.035, 0.03, 0.09]} p={[-0.72 + i * 0.07, 0.77, 0.82]} m={lacquer} cast={false} /> : null))}
      {[[-0.6, 0.6], [0.6, 0.6], [-0.2, -1.0]].map(([x, z], i) => <Box key={i} a={[0.08, 0.72, 0.08]} p={[x, 0.36, z]} m={lacquer} />)}
      <Box a={[0.6, 0.06, 0.32]} p={[0, 0.46, 1.25]} m={M.leather('#1a0e0a')} />
      <Box a={[0.56, 0.42, 0.28]} p={[0, 0.22, 1.25]} m={lacquer} />
    </group>
  )
}

/* ---------------------------------------------------------- marble column */
function Column({ o }: O) {
  const h = num(o, 'h', 3.4)
  return (
    <group>
      <Box a={[0.6, 0.2, 0.6]} p={[0, 0.1, 0]} m={M.stone()} />
      <mesh position={[0, h / 2, 0]} material={mat('colmarble', () => new THREE.MeshStandardMaterial({ map: T.marble('#d8d0c0', [1, 3]), roughness: 0.2, metalness: 0.05 }))} castShadow>
        <cylinderGeometry args={[0.2, 0.22, h - 0.4, 20]} />
      </mesh>
      <mesh position={[0, h - 0.15, 0]} material={M.brass()}><cylinderGeometry args={[0.32, 0.22, 0.2, 20]} /></mesh>
      <Box a={[0.66, 0.08, 0.66]} p={[0, h - 0.02, 0]} m={M.brass()} />
    </group>
  )
}

/* ------------------------------------------------------- luggage trolley */
function BellCart() {
  return (
    <group>
      <Box a={[1.0, 0.04, 0.55]} p={[0, 0.2, 0]} m={M.leather('#5a0e14')} />
      {[-0.48, 0.48].map((x) => (
        <group key={x}>
          <mesh position={[x, 0.95, 0]} material={M.brass()}><cylinderGeometry args={[0.02, 0.02, 1.5, 8]} /></mesh>
          {[-0.25, 0.25].map((z) => <mesh key={z} position={[x, 0.08, z]} rotation={[0, 0, Math.PI / 2]} material={M.iron()}><cylinderGeometry args={[0.07, 0.07, 0.04, 12]} /></mesh>)}
        </group>
      ))}
      <mesh position={[0, 1.7, 0]} rotation={[0, 0, Math.PI / 2]} material={M.brass()}><torusGeometry args={[0.48, 0.02, 6, 24, Math.PI]} /></mesh>
      <Box a={[0.7, 0.4, 0.4]} p={[-0.1, 0.42, 0]} m={M.leather('#6a4a2a')} />
      <Box a={[0.5, 0.3, 0.32]} p={[0.05, 0.77, 0]} m={M.leather('#2a3a4a')} />
      <Box a={[0.3, 0.22, 0.2]} p={[0.25, 0.42 - 0.07, 0.08]} m={M.leather('#3a1c10')} />
    </group>
  )
}

/* ------------------------------------------------------- neon sign */
function neonTex(text: string, color: string) {
  const c = document.createElement('canvas')
  c.width = 512; c.height = 128
  const g = c.getContext('2d')!
  g.font = 'italic 700 78px Georgia, serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.shadowColor = color
  g.shadowBlur = 18
  g.fillStyle = color
  g.fillText(text, 256, 64)
  g.shadowBlur = 0
  g.fillStyle = '#fff6ee'
  g.globalAlpha = 0.7
  g.fillText(text, 256, 64)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}
function Neon({ o }: O) {
  const text = (o?.text as string) ?? 'Meridian'
  const color = (o?.color as string) ?? '#ff3a4a'
  const w = num(o, 'w', 2)
  const map = useMemo(() => neonTex(text, color), [text, color])
  const ref = useRef<THREE.MeshBasicMaterial>(null)
  const l = useRef<THREE.PointLight>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const on = !(Math.sin(t * 13) > 0.97 && Math.sin(t * 0.7) > 0.6)
    if (ref.current) ref.current.opacity = on ? 1 : 0.25
    if (l.current) l.current.intensity = on ? 3 : 0.6
  })
  return (
    <group>
      <mesh>
        <planeGeometry args={[w, w / 4]} />
        <meshBasicMaterial ref={ref} map={map} transparent toneMapped={false} color={new THREE.Color(2, 2, 2)} />
      </mesh>
      <pointLight ref={l} position={[0, 0, 0.5]} color={color} intensity={3} distance={6} decay={1.5} />
    </group>
  )
}

/* -------------------------------------------------------- closed hotel door */
function HotelDoor({ o }: O) {
  const n = (o?.n as string) ?? '712'
  const map = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 128; c.height = 64
    const g = c.getContext('2d')!
    g.fillStyle = '#c9a45c'; g.fillRect(0, 0, 128, 64)
    g.fillStyle = '#2a1a0a'; g.font = 'bold 40px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'
    g.fillText(n, 64, 34)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [n])
  return (
    <group>
      <Box a={[1.2, 2.45, 0.08]} p={[0, 1.22, 0.02]} m={M.darkWood()} />
      <Box a={[1.0, 2.25, 0.06]} p={[0, 1.13, 0.06]} m={M.wood()} />
      {[0.55, 1.6].map((y) => (
        <mesh key={y} position={[0, y, 0.095]} material={M.darkWood()}><boxGeometry args={[0.76, y > 1 ? 0.9 : 0.7, 0.01]} /></mesh>
      ))}
      <mesh position={[0, 1.95, 0.1]}><planeGeometry args={[0.24, 0.12]} /><meshStandardMaterial map={map} metalness={0.6} roughness={0.3} /></mesh>
      <mesh position={[0.38, 1.05, 0.12]} material={M.brass()}><sphereGeometry args={[0.035, 10, 10]} /></mesh>
      <LightPool r={0.6} opacity={0.12} color="#ffb060" y={-0.0} />
    </group>
  )
}

/* -------------------------------------------------- room service trolley */
function ServiceCart() {
  return (
    <group>
      <Box a={[0.8, 0.03, 0.5]} p={[0, 0.75, 0]} m={M.linen()} />
      <Box a={[0.82, 0.5, 0.01]} p={[0, 0.5, 0.25]} m={M.linen()} cast={false} />
      <Box a={[0.7, 0.03, 0.42]} p={[0, 0.25, 0]} m={M.brass()} />
      <mesh position={[-0.15, 0.85, 0]} material={M.brass()}><sphereGeometry args={[0.15, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
      <mesh position={[0.22, 0.83, 0.05]} material={M.linen()}><cylinderGeometry args={[0.1, 0.1, 0.02, 16]} /></mesh>
      <mesh position={[0.25, 0.9, -0.12]} material={mat('wine', () => new THREE.MeshStandardMaterial({ color: '#1a2a1a', roughness: 0.15 }))}><cylinderGeometry args={[0.035, 0.035, 0.28, 10]} /></mesh>
      {[-0.35, 0.35].map((x) => [-0.2, 0.2].map((z) => <mesh key={`${x}${z}`} position={[x, 0.05, z]} material={M.iron()}><sphereGeometry args={[0.04, 8, 8]} /></mesh>))}
    </group>
  )
}

/* ------------------------------------------------------ rooftop machinery */
function WaterTank() {
  return (
    <group>
      {[[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]].map(([x, z], i) => <Box key={i} a={[0.1, 1.2, 0.1]} p={[x, 0.6, z]} m={M.iron()} />)}
      <mesh position={[0, 1.95, 0]} material={M.wood()} castShadow><cylinderGeometry args={[0.85, 0.85, 1.5, 20]} /></mesh>
      {[1.4, 1.95, 2.5].map((y) => <mesh key={y} position={[0, y, 0]} material={M.iron()}><torusGeometry args={[0.86, 0.02, 4, 32]} /></mesh>)}
      <mesh position={[0, 2.95, 0]} material={M.iron()} castShadow><coneGeometry args={[0.92, 0.5, 20]} /></mesh>
    </group>
  )
}
function Vent() {
  const ref = useRef<THREE.Mesh>(null)
  useFrame((_, dt) => ref.current && (ref.current.rotation.y += dt * 2))
  return (
    <group>
      <Box a={[0.9, 0.6, 0.9]} p={[0, 0.3, 0]} m={M.paint('#4a4e52', 0.5)} />
      <mesh position={[0, 0.62, 0]} material={M.iron()}><cylinderGeometry args={[0.36, 0.36, 0.06, 20]} /></mesh>
      <mesh ref={ref} position={[0, 0.66, 0]} material={M.paint('#2a2c2e', 0.4)}><boxGeometry args={[0.66, 0.02, 0.08]} /></mesh>
    </group>
  )
}

/* -------------------------------------------------------- wall shelf of bottles */
function BottleShelf({ o }: O) {
  const w = num(o, 'w', 1.6), seed = num(o, 'seed', 4)
  const list = useMemo(() => {
    const r = srand(seed)
    const cols = ['#3a1a0a', '#1a2a1a', '#6a3a10', '#2a1a2a', '#8a5a20', '#1a1a2a']
    return [0, 1].flatMap((row) => Array.from({ length: Math.round(w / 0.12) }).map((_, i) => ({ x: -w / 2 + 0.08 + i * 0.12, y: row * 0.42, h: 0.22 + r() * 0.12, c: cols[Math.floor(r() * cols.length)] })))
  }, [w, seed])
  return (
    <group>
      {[0, 0.42].map((y) => <Box key={y} a={[w, 0.03, 0.2]} p={[0, y, 0]} m={M.darkWood()} />)}
      {list.map((b, i) => (
        <mesh key={i} position={[b.x, b.y + b.h / 2 + 0.015, 0]} material={mat(`bottle-${b.c}`, () => new THREE.MeshStandardMaterial({ color: b.c, roughness: 0.1, metalness: 0.2, emissive: b.c, emissiveIntensity: 0.25 }))}>
          <cylinderGeometry args={[0.03, 0.035, b.h, 8]} />
        </mesh>
      ))}
    </group>
  )
}

/* -------------------------------------------- rooftop stair/lift housing */
function Housing({ o }: O) {
  const w = num(o, 'w', 3), h = num(o, 'h', 3), d = num(o, 'd', 2.4)
  return (
    <group>
      <Box a={[w, h, d]} p={[0, h / 2, -d / 2]} m={M.paint('#3a3c40', 0.85)} />
      <Box a={[w + 0.2, 0.15, d + 0.2]} p={[0, h + 0.07, -d / 2]} m={M.paint('#26282c', 0.7)} />
      <mesh position={[0.9, 2.55, 0.01]} material={M.glow('#3aff8a', 2)}><planeGeometry args={[0.36, 0.14]} /></mesh>
      <mesh position={[-0.9, 2.3, 0.05]} material={M.glow('#ffd59a', 3)}><sphereGeometry args={[0.07, 10, 8]} /></mesh>
      <pointLight position={[-0.9, 2.3, 0.4]} color="#ffc070" intensity={3} distance={6} decay={1.5} />
    </group>
  )
}

export const DELUXE: Record<string, (p: O) => React.ReactElement> = {
  banker: BankerLamp, pendant: Pendant, evidence: EvidenceBoard, archive: Archive, wallphone: WallPhone,
  certs: Certificates, chesterfield: Chesterfield, papers: Papers, filing: Filing, globe: Globe, ashtray: Ashtray,
  decanter: Decanter, radiator: Radiator, piano: Piano, column: Column, bellcart: BellCart, neon: Neon,
  hoteldoor: HotelDoor, servicecart: ServiceCart, watertank: WaterTank, vent: Vent, bottles: BottleShelf, housing: Housing,
}
