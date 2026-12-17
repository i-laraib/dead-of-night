/* Things the detective can search: drawers, rugs, paintings, cushions... Each animates open. */
import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { M, mat } from './props'
import type { Spot } from './types'
import { interactables } from './worldStore'

type Props = {
  spot: Spot
  searched: boolean
  hasClue: boolean
  clueTaken: boolean
  locked?: 'key' | 'code' | null
  label: string
  onUse: () => void
}

const glint = () => mat('glint', () => new THREE.MeshStandardMaterial({ color: '#fff1c8', emissive: '#ffe2a8', emissiveIntensity: 4 }))

function ClueItem({ y = 0.05 }: { y?: number }) {
  const ref = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (ref.current) {
      ref.current.position.y = y + Math.sin(clock.elapsedTime * 3) * 0.02
      ref.current.rotation.y = clock.elapsedTime
    }
  })
  return (
    <group ref={ref} position={[0, y, 0]}>
      <mesh material={M.paper()} rotation={[-Math.PI / 2.4, 0, 0]}><planeGeometry args={[0.16, 0.2]} /></mesh>
      <mesh position={[0, 0.12, 0]} material={glint()}><octahedronGeometry args={[0.025]} /></mesh>
      <pointLight color="#ffe2a8" intensity={0.6} distance={1.2} />
    </group>
  )
}

export default function Searchable({ spot, searched, hasClue, clueTaken, locked, label, onUse }: Props) {
  const prog = useRef(searched ? 1 : 0)
  const part = useRef<THREE.Group>(null)
  const ring = useRef<THREE.Mesh>(null)
  const pos = useRef(new THREE.Vector3(...spot.p))

  useEffect(() => {
    interactables.set(spot.id, { id: spot.id, pos: pos.current, label, radius: spot.kind === 'body' ? 1.5 : 1.15, use: onUse })
    return () => {
      interactables.delete(spot.id)
    }
  }, [spot, label, onUse])

  useFrame((_, dt) => {
    const goal = searched ? 1 : 0
    prog.current += (goal - prog.current) * Math.min(1, dt * 5)
    const p = prog.current
    const g = part.current
    if (g) {
      switch (spot.kind) {
        case 'drawer': case 'lockbox': g.position.z = p * 0.35; break
        case 'cabinet': case 'safe': g.rotation.y = -p * 1.6; break
        case 'painting': g.rotation.y = p * 0.9; break
        case 'rug': g.rotation.x = -p * 1.1; break
        case 'cushion': case 'pillow': g.position.y = p * 0.25; g.rotation.z = p * 0.5; break
        case 'books': g.position.z = p * 0.16; break
        case 'box': g.rotation.x = -p * 1.9; break
        case 'bin': g.rotation.z = p * 1.2; break
        case 'coat': g.rotation.z = Math.sin(performance.now() / 200) * 0.06 * (1 - p) + p * 0.2; break
        case 'vase': case 'plant': g.position.x = p * 0.3; break
        case 'ash': g.scale.y = 1 - p * 0.7; break
      }
    }
    if (ring.current) {
      const m = ring.current.material as THREE.MeshBasicMaterial
      m.opacity = searched ? 0 : 0.05 + Math.sin(performance.now() / 500) * 0.03
    }
  })

  const showClue = searched && hasClue && !clueTaken
  const k = spot.kind

  return (
    <group position={spot.p} rotation={[0, spot.r ?? 0, 0]}>
      {/* faint floor ring so the player learns where things can be searched */}
      {k !== 'body' && k !== 'floor' && (
        <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} position={[0, -spot.p[1] + 0.015, 0.35]}>
          <ringGeometry args={[0.18, 0.22, 24]} />
          <meshBasicMaterial color="#ffe2a8" transparent opacity={0.1} depthWrite={false} />
        </mesh>
      )}

      {(k === 'drawer' || k === 'lockbox') && (
        <group ref={part}>
          <mesh position={[0, 0, -0.2]} material={M.darkWood()} castShadow><boxGeometry args={[0.44, 0.16, 0.42]} /></mesh>
          <mesh position={[0, 0, 0.012]} material={M.wood()}><boxGeometry args={[0.46, 0.18, 0.02]} /></mesh>
          <mesh position={[0, 0, 0.03]} material={M.brass()}><boxGeometry args={[0.1, 0.02, 0.02]} /></mesh>
          {k === 'lockbox' && <mesh position={[0, 0.05, 0.03]} material={M.brass()}><cylinderGeometry args={[0.018, 0.018, 0.02, 10]} /></mesh>}
          {showClue && <group position={[0, 0.02, -0.15]}><ClueItem /></group>}
        </group>
      )}

      {(k === 'cabinet' || k === 'safe') && (
        <group>
          <mesh position={[0, 0, -0.2]} material={k === 'safe' ? M.iron() : M.darkWood()} castShadow><boxGeometry args={[0.5, 0.5, 0.4]} /></mesh>
          <group ref={part} position={[-0.25, 0, 0.01]}>
            <mesh position={[0.25, 0, 0]} material={k === 'safe' ? mat('safe', () => new THREE.MeshStandardMaterial({ color: '#2b2e33', metalness: 0.8, roughness: 0.35 })) : M.wood()} castShadow><boxGeometry args={[0.5, 0.5, 0.03]} /></mesh>
            {k === 'safe' ? (
              <mesh position={[0.25, 0, 0.03]} rotation={[Math.PI / 2, 0, 0]} material={M.brass()}><cylinderGeometry args={[0.07, 0.07, 0.03, 20]} /></mesh>
            ) : (
              <mesh position={[0.42, 0, 0.03]} material={M.brass()}><sphereGeometry args={[0.02, 8, 8]} /></mesh>
            )}
          </group>
          {showClue && <group position={[0, -0.15, -0.15]}><ClueItem /></group>}
        </group>
      )}

      {k === 'painting' && (
        <group>
          <group ref={part} position={[-0.4, 0, 0]}>
            <group position={[0.4, 0, 0.04]}>
              <mesh material={M.brass()} castShadow><boxGeometry args={[0.9, 0.7, 0.05]} /></mesh>
              <mesh position={[0, 0, 0.03]}><planeGeometry args={[0.78, 0.58]} /><meshStandardMaterial color="#26301f" roughness={0.7} /></mesh>
            </group>
          </group>
          <mesh position={[0, 0, 0.005]}><planeGeometry args={[0.4, 0.3]} /><meshStandardMaterial color="#0c0c0c" /></mesh>
          {showClue && <group position={[0, -0.1, 0.1]}><ClueItem y={0} /></group>}
        </group>
      )}

      {k === 'rug' && (
        <group>
          <group ref={part} position={[0, 0.012, 0.45]}>
            <mesh position={[0, 0, -0.45]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[0.9, 0.9]} /><meshStandardMaterial color="#5a1a1e" roughness={0.95} side={THREE.DoubleSide} /></mesh>
          </group>
          {showClue && <ClueItem y={0.03} />}
        </group>
      )}

      {(k === 'cushion' || k === 'pillow') && (
        <group>
          <group ref={part}>
            <mesh material={k === 'pillow' ? M.linen() : M.velvet('#6a2a2a')} castShadow scale={[1, 0.4, 1]}><sphereGeometry args={[0.22, 14, 10]} /></mesh>
          </group>
          {showClue && <ClueItem y={-0.05} />}
        </group>
      )}

      {k === 'books' && (
        <group>
          <group ref={part}>
            <mesh material={M.leather('#6b4a22')} castShadow><boxGeometry args={[0.07, 0.3, 0.22]} /></mesh>
          </group>
          {showClue && <group position={[0.15, 0, 0.15]}><ClueItem y={0} /></group>}
        </group>
      )}

      {k === 'box' && (
        <group>
          <mesh position={[0, 0.12, 0]} material={M.leather('#4a2e16')} castShadow><boxGeometry args={[0.55, 0.24, 0.38]} /></mesh>
          <group ref={part} position={[0, 0.24, -0.19]}>
            <mesh position={[0, 0.015, 0.19]} material={M.leather('#3a2412')} castShadow><boxGeometry args={[0.57, 0.03, 0.4]} /></mesh>
          </group>
          {showClue && <ClueItem y={0.3} />}
        </group>
      )}

      {k === 'bin' && (
        <group>
          <group ref={part}>
            <mesh position={[0, 0.17, 0]} material={M.iron()} castShadow><cylinderGeometry args={[0.15, 0.12, 0.34, 14, 1, true]} /></mesh>
          </group>
          {showClue && <group position={[0.3, 0, 0]}><ClueItem y={0.05} /></group>}
        </group>
      )}

      {k === 'coat' && (
        <group>
          <group ref={part} position={[0, 0.3, 0]}>
            <mesh position={[0, -0.4, 0]} material={M.velvet('#3a3328')} castShadow><cylinderGeometry args={[0.12, 0.24, 0.85, 10]} /></mesh>
          </group>
          {showClue && <group position={[0.25, -0.6, 0.2]}><ClueItem y={0} /></group>}
        </group>
      )}

      {(k === 'vase' || k === 'plant') && (
        <group>
          <group ref={part}>
            <mesh position={[0, 0.18, 0]} material={k === 'vase' ? M.paint('#c9b48a', 0.4) : M.paint('#3a2a1c')} castShadow><cylinderGeometry args={[0.12, 0.16, 0.36, 14]} /></mesh>
            {k === 'plant' && <mesh position={[0, 0.55, 0]} material={M.paint('#1c2b1a', 0.8)} castShadow><sphereGeometry args={[0.3, 8, 6]} /></mesh>}
          </group>
          {showClue && <ClueItem y={0.05} />}
        </group>
      )}

      {k === 'ash' && (
        <group>
          <group ref={part}>
            <mesh material={M.paint('#2a2522', 1)} scale={[1, 0.35, 1]}><sphereGeometry args={[0.22, 10, 8]} /></mesh>
          </group>
          {showClue && <ClueItem y={0.08} />}
        </group>
      )}

      {k === 'floor' && hasClue && !clueTaken && (
        <group>
          <mesh rotation={[-Math.PI / 2, 0, 0.4]} position={[0, 0.01, 0]} material={M.paper()}><planeGeometry args={[0.14, 0.18]} /></mesh>
          <mesh position={[0, 0.05, 0]} material={glint()}><octahedronGeometry args={[0.018]} /></mesh>
        </group>
      )}

      {k === 'body' && (
        <group>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-0.25, 0.008, 0.1]} scale={[1.3, 0.8, 1]}>
            <circleGeometry args={[0.55, 32]} />
            <meshStandardMaterial color="#2a0303" roughness={0.1} metalness={0.3} transparent opacity={0.9} />
          </mesh>
          <group rotation={[0, 0.35, 0]}>
            <mesh geometry={drapedSheet()} material={sheetMat()} castShadow receiveShadow />
            {/* a hand and a shoe escape the sheet */}
            <mesh position={[-0.32, 0.025, 0.52]} material={skin()} castShadow scale={[1.4, 0.45, 0.9]}><sphereGeometry args={[0.05, 10, 8]} /></mesh>
            <mesh position={[-0.42, 0.03, 0.5]} rotation={[0, 0.2, Math.PI / 2]} material={M.paint('#1a1d28', 0.7)}><capsuleGeometry args={[0.035, 0.12, 4, 8]} /></mesh>
            <mesh position={[0.98, 0.045, 0.14]} material={M.leather('#0c0a08')} castShadow scale={[1.6, 0.7, 0.8]}><sphereGeometry args={[0.06, 10, 8]} /></mesh>
            <mesh position={[0.98, 0.045, -0.1]} material={M.leather('#0c0a08')} castShadow scale={[1.6, 0.7, 0.8]}><sphereGeometry args={[0.06, 10, 8]} /></mesh>
            <mesh position={[-0.05, 0.004, 0.66]} rotation={[-Math.PI / 2, 0, 0.6]} material={M.brass()}><planeGeometry args={[0.03, 0.22]} /></mesh>
          </group>
          {/* evidence markers */}
          {[[-0.6, 0.75, '1'], [0.6, 0.6, '2'], [-0.9, -0.55, '3']].map(([x, z, n]) => (
            <group key={n as string} position={[x as number, 0, z as number]} rotation={[0, 0.5, 0]}>
              <mesh position={[0, 0.06, 0]} material={M.paint('#e0b419', 0.5)} castShadow><coneGeometry args={[0.07, 0.12, 3]} /></mesh>
            </group>
          ))}
        </group>
      )}

      {locked && !searched && (
        <mesh position={[0, 0.35, 0.1]} material={glint()}><torusGeometry args={[0.04, 0.012, 8, 16, Math.PI]} /></mesh>
      )}
    </group>
  )
}

function skin() {
  return mat('skin', () => new THREE.MeshStandardMaterial({ color: '#b98262', roughness: 0.6 }))
}

let sheetGeo: THREE.BufferGeometry | null = null
/** A sheet draped over a body: a heightfield of soft bumps (head, torso, legs, arm) with blood seeping through. */
function drapedSheet() {
  if (sheetGeo) return sheetGeo
  const g = new THREE.PlaneGeometry(2.1, 1.1, 70, 36)
  g.rotateX(-Math.PI / 2)
  const pos = g.attributes.position as THREE.BufferAttribute
  const col = new Float32Array(pos.count * 3)
  const bumps: [number, number, number, number, number][] = [
    // x, z, rx, rz, height
    [-0.8, 0, 0.13, 0.12, 0.2],
    [-0.32, 0, 0.3, 0.24, 0.24],
    [-0.05, 0, 0.2, 0.2, 0.2],
    [0.4, 0.11, 0.42, 0.1, 0.15],
    [0.4, -0.11, 0.42, 0.1, 0.15],
    [-0.3, 0.32, 0.24, 0.06, 0.09],
    [-0.55, -0.3, 0.12, 0.08, 0.08],
  ]
  const base = new THREE.Color('#d6cfbf'), blood = new THREE.Color('#5a0606'), dried = new THREE.Color('#8a2a1a')
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i)
    let h = 0
    for (const [bx, bz, rx, rz, bh] of bumps) {
      const q = ((x - bx) / rx) ** 2 + ((z - bz) / rz) ** 2
      h = Math.max(h, bh * Math.exp(-q * 0.9))
    }
    const edge = Math.min(1.05 - Math.abs(x), 0.55 - Math.abs(z))
    h = h * THREE.MathUtils.smoothstep(edge, 0, 0.18) + 0.006
    h += Math.sin(x * 23 + z * 7) * 0.006 * (h > 0.02 ? 1 : 0.3)
    pos.setY(i, h)
    // blood stain through the cloth around the chest
    const bd = Math.hypot((x + 0.3) / 1.1, (z - 0.06) / 0.8)
    const n = Math.sin(x * 31) * Math.cos(z * 27) * 0.03
    const c = base.clone()
    if (bd < 0.2 + n) c.lerp(blood, 0.9)
    else if (bd < 0.27 + n) c.lerp(dried, 0.55)
    col.set([c.r, c.g, c.b], i * 3)
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  g.computeVertexNormals()
  sheetGeo = g
  return g
}
function sheetMat() {
  return mat('sheetV', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: THREE.DoubleSide }))
}
