/* Forensic close-up: turn the exhibit in your hands, switch on the UV lamp and find the mark
   that tells you what it really is (shoe size, scent, fibre, handwriting). */
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { Clue, TraitCat } from '../lib/api'

const LABEL: Record<TraitCat, string> = { shoe: 'SHOE SIZE', scent: 'RESIDUE', fabric: 'FIBRE', hand: 'HAND', initials: 'ENGRAVED' }

function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

function markTexture(cat: TraitCat, value: string) {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 256
  const g = c.getContext('2d')!
  g.fillStyle = 'rgba(0,0,0,0)'
  g.fillRect(0, 0, 512, 256)
  g.fillStyle = '#e8d8ff'
  g.textAlign = 'center'
  g.font = '600 40px "Special Elite", monospace'
  g.fillText(LABEL[cat], 256, 92)
  g.font = '700 54px "Special Elite", monospace'
  const v = cat === 'shoe' ? value : value.toUpperCase()
  g.fillText(v.length > 16 ? v.slice(0, 16) + '…' : v, 256, 170)
  g.strokeStyle = '#e8d8ff'
  g.lineWidth = 4
  g.strokeRect(24, 24, 464, 208)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

/** Where the hidden mark sits, per object: position + rotation of a small decal. */
type Face = { p: [number, number, number]; r: [number, number, number]; s: number }
const FACES: Record<TraitCat, Face[]> = {
  shoe: [
    { p: [0, -0.071, 0], r: [Math.PI / 2, 0, 0], s: 0.5 },
    { p: [0, 0, 0.226], r: [0, 0, 0], s: 0.5 },
    { p: [0, 0, -0.226], r: [0, Math.PI, 0], s: 0.5 },
  ],
  scent: [
    { p: [0, 0.15, 0.322], r: [0, 0, 0], s: 0.42 },
    { p: [0, 0.15, -0.322], r: [0, Math.PI, 0], s: 0.42 },
    { p: [0, -0.331, 0], r: [Math.PI / 2, 0, 0], s: 0.42 },
  ],
  fabric: [
    { p: [0, 0, -0.016], r: [0, Math.PI, 0], s: 0.6 },
    { p: [0, -0.33, 0.016], r: [0, 0, 0], s: 0.5 },
  ],
  hand: [
    { p: [0, 0, -0.004], r: [0, Math.PI, 0], s: 0.6 },
    { p: [0, -0.32, 0.004], r: [0, 0, 0], s: 0.45 },
  ],
  initials: [{ p: [0, 0, 0.06], r: [0, 0, 0], s: 0.4 }],
}

function Exhibit({ cat }: { cat: TraitCat }) {
  if (cat === 'shoe') {
    // plaster cast of a sole print
    const sole = new THREE.Shape()
    sole.moveTo(-0.34, -0.06)
    sole.bezierCurveTo(-0.38, 0.1, -0.2, 0.13, -0.05, 0.1)
    sole.bezierCurveTo(0.1, 0.07, 0.2, 0.12, 0.34, 0.08)
    sole.bezierCurveTo(0.4, 0.0, 0.36, -0.12, 0.2, -0.1)
    sole.bezierCurveTo(0.05, -0.09, -0.1, -0.14, -0.34, -0.06)
    return (
      <group>
        <mesh castShadow receiveShadow><boxGeometry args={[0.95, 0.14, 0.45]} /><meshStandardMaterial color="#d8d2c4" roughness={0.95} /></mesh>
        <mesh position={[0, 0.072, 0]} rotation={[-Math.PI / 2, 0, 0]}><shapeGeometry args={[sole]} /><meshStandardMaterial color="#8a8070" roughness={1} /></mesh>
        {[-0.25, -0.15, -0.05, 0.05, 0.15, 0.25].map((x) => (
          <mesh key={x} position={[x, 0.073, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.02, 0.16]} /><meshStandardMaterial color="#6a6254" /></mesh>
        ))}
      </group>
    )
  }
  if (cat === 'scent') {
    const pts = [[0.0, -0.33], [0.26, -0.33], [0.3, -0.3], [0.32, 0.3], [0.31, 0.32]].map(([x, y]) => new THREE.Vector2(x, y))
    return (
      <group>
        <mesh castShadow><latheGeometry args={[pts, 48]} /><meshPhysicalMaterial color="#cfe0e8" roughness={0.05} transmission={0.6} transparent opacity={0.55} side={THREE.DoubleSide} /></mesh>
        <mesh position={[0, -0.22, 0]}><cylinderGeometry args={[0.28, 0.27, 0.2, 40]} /><meshStandardMaterial color="#7a3a10" transparent opacity={0.55} /></mesh>
        <mesh position={[0.2, 0.31, 0.23]} rotation={[0, 0.7, 0]}><torusGeometry args={[0.03, 0.012, 8, 20, Math.PI]} /><meshStandardMaterial color="#8a1a1a" /></mesh>
      </group>
    )
  }
  if (cat === 'fabric') {
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.25, -0.1, 0.02), new THREE.Vector3(-0.1, 0.08, 0.025), new THREE.Vector3(0.05, -0.05, 0.02), new THREE.Vector3(0.22, 0.12, 0.025)])
    return (
      <group>
        <mesh castShadow><boxGeometry args={[0.7, 0.9, 0.03]} /><meshPhysicalMaterial color="#e8eef2" roughness={0.3} transparent opacity={0.35} /></mesh>
        <mesh position={[0, 0.38, 0.017]}><planeGeometry args={[0.7, 0.12]} /><meshStandardMaterial color="#8f1d1d" /></mesh>
        <mesh><tubeGeometry args={[curve, 40, 0.006, 6]} /><meshStandardMaterial color="#5a5a62" /></mesh>
      </group>
    )
  }
  // handwriting (and anything else): a sheet of notepaper
  return (
    <group>
      <mesh castShadow><boxGeometry args={[0.62, 0.85, 0.006]} /><meshStandardMaterial color="#e9e0c9" roughness={0.9} /></mesh>
      {Array.from({ length: 9 }).map((_, i) => (
        <mesh key={i} position={[-0.03 + (i % 3) * 0.02, 0.3 - i * 0.07, 0.0035]}><planeGeometry args={[0.42 - (i % 4) * 0.05, 0.008]} /><meshBasicMaterial color="#2a2a40" /></mesh>
      ))}
    </group>
  )
}

function Scene({ clue, uv, onFound, found }: { clue: Clue; uv: boolean; onFound: () => void; found: boolean }) {
  const cat = clue.trait!.category
  const grp = useRef<THREE.Group>(null)
  const drag = useRef<{ x: number; y: number } | null>(null)
  const rot = useRef({ x: 0.35, y: -0.4 })
  const { gl, camera } = useThree()
  const tex = useMemo(() => markTexture(cat, clue.trait!.value), [cat, clue.trait])
  const face = FACES[cat][hash(clue.id) % FACES[cat].length]
  const markMat = useRef<THREE.MeshBasicMaterial>(null)
  useEffect(() => () => tex.dispose(), [tex])
  useEffect(() => {
    const el = gl.domElement
    const down = (e: PointerEvent) => (drag.current = { x: e.clientX, y: e.clientY })
    const up = () => (drag.current = null)
    const move = (e: PointerEvent) => {
      if (!drag.current) return
      rot.current.y += (e.clientX - drag.current.x) * 0.01
      rot.current.x += (e.clientY - drag.current.y) * 0.01
      drag.current = { x: e.clientX, y: e.clientY }
    }
    const wheel = (e: WheelEvent) => {
      camera.position.z = THREE.MathUtils.clamp(camera.position.z + e.deltaY * 0.002, 0.9, 3.2)
    }
    el.addEventListener('pointerdown', down)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointermove', move)
    el.addEventListener('wheel', wheel, { passive: true })
    return () => {
      el.removeEventListener('pointerdown', down)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointermove', move)
      el.removeEventListener('wheel', wheel)
    }
  }, [gl, camera])
  useFrame((_, dt) => {
    if (grp.current) {
      grp.current.rotation.x += (rot.current.x - grp.current.rotation.x) * Math.min(1, dt * 10)
      grp.current.rotation.y += (rot.current.y - grp.current.rotation.y) * Math.min(1, dt * 10)
    }
    if (markMat.current) markMat.current.opacity += ((uv || found ? 1 : 0) - markMat.current.opacity) * Math.min(1, dt * 6)
  })
  return (
    <>
      <ambientLight intensity={uv ? 0.08 : 0.5} color={uv ? '#6a3aff' : '#ffffff'} />
      <spotLight position={[1.5, 2.5, 2.5]} angle={0.5} penumbra={0.6} intensity={uv ? 0 : 40} color="#fff2dc" castShadow />
      <pointLight position={[-1.5, 0.5, 1.5]} intensity={uv ? 6 : 3} color={uv ? '#7a3aff' : '#9fb6e8'} />
      <group ref={grp}>
        <Exhibit cat={cat} />
        <mesh
          position={face.p}
          rotation={face.r}
          onClick={(e) => {
            e.stopPropagation()
            if (uv && !found) onFound()
          }}
        >
          <planeGeometry args={[face.s, face.s / 2]} />
          <meshBasicMaterial ref={markMat} map={tex} transparent opacity={0} depthWrite={false} toneMapped={false} side={THREE.DoubleSide} polygonOffset polygonOffsetFactor={-2} />
        </mesh>
      </group>
      <mesh position={[0, -0.75, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[8, 8]} /><meshStandardMaterial color="#14110c" roughness={0.9} /></mesh>
    </>
  )
}

export default function Forensics({ clue, done, onFound, onClose }: { clue: Clue; done: boolean; onFound: () => void; onClose: () => void }) {
  const [uv, setUv] = useState(false)
  const [found, setFound] = useState(done)
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'u') setUv((u) => !u)
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose()
      }
    }
    window.addEventListener('keydown', k, true)
    return () => window.removeEventListener('keydown', k, true)
  }, [onClose])
  return (
    <div className="fixed inset-0 z-[80] flex flex-col bg-[#07060a]" onClick={(e) => e.stopPropagation()}>
      <div className="flex items-center justify-between border-b border-brass/15 px-6 py-3">
        <div>
          <div className="eyebrow">Forensic bench · Exhibit {clue.id.replace('c', '#')}</div>
          <div className="font-display text-2xl text-paper">{clue.title}</div>
        </div>
        <button className="btn-ghost" onClick={onClose}>Back to the file · Esc</button>
      </div>
      <div className="relative flex-1">
        <Canvas shadows dpr={[1, 1.5]} camera={{ position: [0, 0.25, 1.9], fov: 40 }}>
          <color attach="background" args={[uv ? '#0a0614' : '#100d09']} />
          <Suspense fallback={null}>
            <Scene clue={clue} uv={uv} found={found} onFound={() => { setFound(true); onFound() }} />
          </Suspense>
        </Canvas>
        <div className="pointer-events-none absolute left-1/2 top-5 -translate-x-1/2 text-center">
          {found ? (
            <div className="rounded-sm bg-black/60 px-5 py-2 font-display text-xl text-brass">Mark found. The detail is now in your case file.</div>
          ) : (
            <div className="rounded-sm bg-black/50 px-5 py-2 text-sm text-fog">Drag to turn it · scroll to bring it closer · switch on the UV lamp and click the mark when you find it</div>
          )}
        </div>
        <div className="absolute bottom-6 left-1/2 flex -translate-x-1/2 gap-3">
          <button
            onClick={() => setUv((u) => !u)}
            className={`rounded-sm border px-5 py-2.5 font-type text-sm uppercase tracking-widest ${uv ? 'border-[#9a6aff] bg-[#2a1450] text-[#d8c8ff] shadow-[0_0_30px_rgba(140,90,255,.5)]' : 'border-brass/40 bg-black/50 text-paper'}`}
          >
            UV lamp {uv ? 'on' : 'off'} · U
          </button>
        </div>
      </div>
    </div>
  )
}
