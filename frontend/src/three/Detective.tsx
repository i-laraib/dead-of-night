/* The player: a stylised noir detective (trench coat, fedora, torch). */
import { forwardRef, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { M, mat } from './props'

const coat = () => mat('coat', () => new THREE.MeshStandardMaterial({ color: '#9a774a', roughness: 0.72, side: THREE.DoubleSide }))
const coatDark = () => mat('coatDark', () => new THREE.MeshStandardMaterial({ color: '#6a5132', roughness: 0.78, side: THREE.DoubleSide }))
const hat = () => mat('hat', () => new THREE.MeshStandardMaterial({ color: '#2b2722', roughness: 0.65, side: THREE.DoubleSide }))
const trousers = () => mat('trousers', () => new THREE.MeshStandardMaterial({ color: '#23252b', roughness: 0.8 }))
const shoes = () => mat('shoes', () => new THREE.MeshStandardMaterial({ color: '#140e0a', roughness: 0.25, metalness: 0.1 }))
const skin = () => mat('skin', () => new THREE.MeshStandardMaterial({ color: '#b98262', roughness: 0.6 }))
const glove = () => mat('glove', () => new THREE.MeshStandardMaterial({ color: '#2a1c14', roughness: 0.5 }))
const hair = () => mat('hair', () => new THREE.MeshStandardMaterial({ color: '#1c1510', roughness: 0.9 }))

function lathe(key: string, pts: [number, number][], seg = 24) {
  return geoCache(key, () => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg))
}
const geos = new Map<string, THREE.BufferGeometry>()
function geoCache(k: string, make: () => THREE.BufferGeometry) {
  let g = geos.get(k)
  if (!g) {
    g = make()
    geos.set(k, g)
  }
  return g
}
const torsoGeo = () => lathe('torso', [[0.205, 0.98], [0.215, 1.1], [0.235, 1.28], [0.25, 1.4], [0.215, 1.48], [0.13, 1.53], [0.07, 1.55]])
const skirtGeo = () => lathe('skirt', [[0.31, -0.56], [0.285, -0.4], [0.25, -0.2], [0.215, -0.04], [0.205, 0.02]])
const brimGeo = () => lathe('brim', [[0.0, 0.0], [0.17, 0.0], [0.25, 0.008], [0.29, 0.03], [0.295, 0.04]], 32)
const crownGeo = () => lathe('crown', [[0.15, 0.0], [0.152, 0.08], [0.14, 0.14], [0.1, 0.165], [0.04, 0.15], [0.0, 0.145]], 28)

type Props = { speed: React.MutableRefObject<number>; torch: boolean }

const Detective = forwardRef<THREE.Group, Props>(function Detective({ speed, torch }, ref) {
  const legL = useRef<THREE.Group>(null)
  const legR = useRef<THREE.Group>(null)
  const armL = useRef<THREE.Group>(null)
  const armR = useRef<THREE.Group>(null)
  const body = useRef<THREE.Group>(null)
  const coatTail = useRef<THREE.Mesh>(null)
  const phase = useRef(0)
  const target = useRef<THREE.Object3D>(new THREE.Object3D())

  useFrame((_, dt) => {
    const v = speed.current
    phase.current += dt * (4 + v * 3.2) * (v > 0.05 ? 1 : 0)
    const swing = Math.min(1, v / 2.2) * 0.65
    const s = Math.sin(phase.current)
    if (legL.current) legL.current.rotation.x = s * swing
    if (legR.current) legR.current.rotation.x = -s * swing
    if (armL.current) armL.current.rotation.x = -s * swing * 0.8
    if (armR.current) armR.current.rotation.x = -0.9 + s * swing * 0.25 // torch arm stays raised
    if (body.current) {
      const t = performance.now() / 1000
      body.current.position.y = v > 0.05 ? Math.abs(Math.cos(phase.current)) * 0.035 : Math.sin(t * 1.6) * 0.008
    }
    if (coatTail.current) coatTail.current.rotation.x = Math.min(0.22, v * 0.08) + Math.sin(phase.current * 2) * 0.03 * swing
  })

  return (
    <group ref={ref}>
      <group ref={body}>
        {/* legs */}
        {[[-0.09, legL], [0.09, legR]].map(([x, r]) => (
          <group key={x as number} ref={r as React.RefObject<THREE.Group>} position={[x as number, 0.8, 0]}>
            <mesh position={[0, -0.38, 0]} material={trousers()} castShadow><cylinderGeometry args={[0.07, 0.058, 0.74, 10]} /></mesh>
            <mesh position={[0, -0.77, 0.05]} material={shoes()} castShadow scale={[1, 0.55, 1.9]}><sphereGeometry args={[0.065, 12, 8]} /></mesh>
          </group>
        ))}
        {/* trench coat: fitted torso, belted waist, flared skirt that sways */}
        <mesh geometry={torsoGeo()} material={coat()} castShadow scale={[1, 1, 0.78]} />
        <group position={[0, 1.0, 0]}>
          <mesh ref={coatTail} geometry={skirtGeo()} material={coat()} castShadow scale={[1, 1, 0.82]} />
        </group>
        {/* front overlap seam and double-breasted buttons */}
        <mesh position={[0.03, 0.75, 0.2]} rotation={[-0.12, 0, 0]} material={coatDark()}><boxGeometry args={[0.012, 0.5, 0.01]} /></mesh>
        {[[-0.07, 1.12], [0.09, 1.12], [-0.07, 1.25], [0.09, 1.25]].map(([x, y], i) => (
          <mesh key={i} position={[x, y, 0.178]} material={glove()}><sphereGeometry args={[0.014, 8, 6]} /></mesh>
        ))}
        {/* belt + buckle + hanging ends */}
        <mesh position={[0, 1.02, 0]} scale={[1, 1, 0.8]} material={coatDark()}><cylinderGeometry args={[0.218, 0.218, 0.06, 20]} /></mesh>
        <mesh position={[0.04, 1.02, 0.176]} material={M.brass()}><torusGeometry args={[0.025, 0.007, 6, 12]} /></mesh>
        <mesh position={[0.1, 0.92, 0.17]} rotation={[0, 0, 0.12]} material={coatDark()}><boxGeometry args={[0.04, 0.2, 0.01]} /></mesh>
        {/* lapels */}
        {[-1, 1].map((sx) => (
          <mesh key={sx} position={[sx * 0.075, 1.36, 0.17]} rotation={[-0.25, sx * 0.18, sx * -0.42]} material={coatDark()} castShadow>
            <boxGeometry args={[0.09, 0.26, 0.015]} />
          </mesh>
        ))}
        {/* epaulettes */}
        {[-1, 1].map((sx) => (
          <mesh key={`e${sx}`} position={[sx * 0.19, 1.47, 0]} rotation={[0, 0, sx * -0.35]} material={coatDark()}><boxGeometry args={[0.13, 0.02, 0.07]} /></mesh>
        ))}
        {/* upturned collar */}
        <mesh position={[0, 1.55, -0.01]} rotation={[0.18, 0, 0]} scale={[1, 1, 0.85]} material={coatDark()} castShadow><cylinderGeometry args={[0.12, 0.15, 0.14, 16, 1, true, -Math.PI * 0.85, Math.PI * 1.7]} /></mesh>
        <mesh position={[0, 1.5, 0.08]} material={mat('shirt', () => new THREE.MeshStandardMaterial({ color: '#d8d0bf' }))}><boxGeometry args={[0.08, 0.07, 0.06]} /></mesh>
        <mesh position={[0, 1.46, 0.11]} material={mat('tie', () => new THREE.MeshStandardMaterial({ color: '#5c1414' }))}><boxGeometry args={[0.03, 0.08, 0.01]} /></mesh>
        {/* arms: sleeve with cuff, gloved hand */}
        <group ref={armL} position={[-0.25, 1.43, 0]}>
          <mesh position={[0, -0.25, 0]} rotation={[0, 0, 0.06]} material={coat()} castShadow><cylinderGeometry args={[0.068, 0.058, 0.5, 10]} /></mesh>
          <mesh position={[0.012, -0.47, 0]} material={coatDark()}><cylinderGeometry args={[0.062, 0.062, 0.05, 10]} /></mesh>
          <mesh position={[0.015, -0.54, 0]} material={glove()} scale={[0.8, 1.1, 0.9]}><sphereGeometry args={[0.048, 10, 8]} /></mesh>
        </group>
        <group ref={armR} position={[0.25, 1.43, 0]}>
          <mesh position={[0, -0.25, 0]} rotation={[0, 0, -0.06]} material={coat()} castShadow><cylinderGeometry args={[0.068, 0.058, 0.5, 10]} /></mesh>
          <mesh position={[-0.012, -0.47, 0]} material={coatDark()}><cylinderGeometry args={[0.062, 0.062, 0.05, 10]} /></mesh>
          <mesh position={[-0.015, -0.54, 0]} material={glove()} scale={[0.8, 1.1, 0.9]}><sphereGeometry args={[0.048, 10, 8]} /></mesh>
          <group position={[-0.015, -0.58, 0.03]} rotation={[Math.PI / 2, 0, 0]}>
            <mesh material={M.iron()}><cylinderGeometry args={[0.022, 0.026, 0.2, 10]} /></mesh>
            <mesh position={[0, 0.11, 0]} material={M.brass()}><cylinderGeometry args={[0.038, 0.028, 0.05, 12]} /></mesh>
            <mesh position={[0, 0.137, 0]} material={torch ? M.glow('#fff1c8', 8) : M.iron()}><cylinderGeometry args={[0.034, 0.034, 0.006, 12]} /></mesh>
          </group>
        </group>
        {/* head: jaw, ears, nose, hair under the hat */}
        <mesh position={[0, 1.66, 0.005]} material={skin()} castShadow scale={[0.9, 1.08, 0.95]}><sphereGeometry args={[0.105, 18, 14]} /></mesh>
        <mesh position={[0, 1.6, 0.035]} material={skin()} scale={[0.85, 0.6, 0.8]}><sphereGeometry args={[0.08, 12, 10]} /></mesh>
        {[-1, 1].map((sx) => <mesh key={`ear${sx}`} position={[sx * 0.095, 1.66, -0.005]} material={skin()} scale={[0.4, 1, 0.7]}><sphereGeometry args={[0.025, 8, 6]} /></mesh>)}
        <mesh position={[0, 1.655, 0.1]} rotation={[0.25, 0, 0]} material={skin()}><coneGeometry args={[0.016, 0.05, 6]} /></mesh>
        <mesh position={[0, 1.7, -0.03]} material={hair()} scale={[0.96, 0.8, 1]}><sphereGeometry args={[0.105, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62]} /></mesh>
        {/* stubble shadow */}
        <mesh position={[0, 1.6, 0.04]} material={mat('stubble', () => new THREE.MeshStandardMaterial({ color: '#3a2a20', transparent: true, opacity: 0.35 }))} scale={[0.87, 0.62, 0.82]}><sphereGeometry args={[0.08, 12, 10, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55]} /></mesh>
        {/* fedora: curled brim, pinched crown, ribbon */}
        <group position={[0, 1.735, 0]} rotation={[-0.08, 0, 0]} scale={[1.05, 1, 1.15]}>
          <mesh geometry={brimGeo()} material={hat()} castShadow />
          <mesh geometry={crownGeo()} material={hat()} castShadow />
          <mesh position={[0, 0.03, 0]} material={mat('band', () => new THREE.MeshStandardMaterial({ color: '#5c1414', roughness: 0.5 }))}><cylinderGeometry args={[0.154, 0.154, 0.04, 24, 1, true]} /></mesh>
          <mesh position={[0, 0.168, 0.05]} rotation={[0.5, 0, 0]} material={hat()} scale={[1.2, 0.3, 0.6]}><sphereGeometry args={[0.04, 8, 6]} /></mesh>
        </group>
      </group>
      {/* torch beam */}
      {torch && (
        <>
          <spotLight
            position={[0.25, 1.0, 0.25]}
            target={target.current}
            angle={0.45}
            penumbra={0.55}
            intensity={28}
            distance={9}
            decay={1.6}
            color="#fff1d0"
            castShadow
            shadow-mapSize={[1024, 1024]}
            shadow-bias={-0.0015}
          />
          <primitive object={target.current} position={[0.1, 0, 3]} />
        </>
      )}
      {/* key light on the detective so they read in the dark */}
      <pointLight position={[0.6, 2.6, 0.8]} color="#ffd9a8" intensity={1.6} distance={3.2} decay={1.5} />
      {/* soft contact shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
        <circleGeometry args={[0.35, 24]} />
        <meshBasicMaterial color="#000" transparent opacity={0.45} depthWrite={false} />
      </mesh>
    </group>
  )
})

export default Detective
