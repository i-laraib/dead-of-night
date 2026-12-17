/* Hotel extras: CCTV monitor wall, fridge, key-card rack, revolving door, card reader. */
import { useEffect, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Box, M, mat } from './props'
import { useSettings } from '../store/settings'

type O = { o?: Record<string, unknown> }
const num = (o: Record<string, unknown> | undefined, k: string, d: number) => (o?.[k] as number) ?? d

const CAMS = ['LOBBY', 'BAR', 'ROOF', '7F EAST', '7F WEST', 'SERVICE', 'LIFT A', 'KITCHEN', 'ALLEY']

/** Canvas that paints nine screens of hiss; kept outside React so the frame loop can mutate it. */
function makeScreens() {
  const canvas = document.createElement('canvas')
  canvas.width = 768
  canvas.height = 480
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  let last = -1
  const update = (t: number, every = 0.12) => {
    if (t - last < every) return
    last = t
    const g = canvas.getContext('2d')!
    const cw = canvas.width / 3, ch = canvas.height / 3
    const img = g.createImageData(cw - 8, ch - 8)
    for (let i = 0; i < 9; i++) {
      const x = (i % 3) * cw, y = Math.floor(i / 3) * ch
      const base = i === 4 ? 26 : 40
      for (let q = 0; q < img.data.length; q += 4) {
        const v = base + Math.random() * 90 * (i === 4 ? 0.6 : 1)
        img.data[q] = v * 0.85; img.data[q + 1] = v; img.data[q + 2] = v * 0.9; img.data[q + 3] = 255
      }
      g.putImageData(img, x + 4, y + 4)
      const bar = (t * 40 + i * 37) % ch
      g.fillStyle = 'rgba(255,255,255,0.07)'
      g.fillRect(x + 4, y + bar, cw - 8, 10)
      g.fillStyle = '#d8ffe0'
      g.font = '14px monospace'
      g.fillText(`CAM ${String(i + 1).padStart(2, '0')} ${CAMS[i]}`, x + 12, y + 22)
      g.fillStyle = '#ff5a4a'
      g.fillText('NO SIGNAL 02:14', x + 12, y + ch - 14)
    }
    tex.needsUpdate = true
  }
  return { tex, update, dispose: () => tex.dispose() }
}

/** A 3x3 wall of CCTV screens: grey hiss and a clock, redrawn a few times a second. */
function Monitors({ o }: O) {
  const w = num(o, 'w', 3.0)
  const h = w * 0.62
  const [screens] = useState(makeScreens)
  useEffect(() => () => screens.dispose(), [screens])
  const low = useSettings((s) => s.quality === 'low')
  useFrame(({ clock }) => screens.update(clock.elapsedTime, low ? 0.35 : 0.12))
  const tex = screens.tex
  return (
    <group>
      <Box a={[w + 0.2, h + 0.2, 0.3]} p={[0, 0, -0.1]} m={M.paint('#1c1e20', 0.5)} />
      <mesh position={[0, 0, 0.055]}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
      {[1, 2].map((i) => (
        <group key={i}>
          <mesh position={[-w / 2 + (i * w) / 3, 0, 0.06]} material={M.iron()}><boxGeometry args={[0.04, h, 0.02]} /></mesh>
          <mesh position={[0, -h / 2 + (i * h) / 3, 0.06]} material={M.iron()}><boxGeometry args={[w, 0.04, 0.02]} /></mesh>
        </group>
      ))}
      <pointLight position={[0, -0.2, 0.9]} color="#9fe0c0" intensity={2.4} distance={5} decay={1.6} />
    </group>
  )
}

function Fridge() {
  const steel = mat('steel', () => new THREE.MeshStandardMaterial({ color: '#9aa0a4', metalness: 0.7, roughness: 0.35 }))
  return (
    <group>
      <Box a={[0.9, 2.0, 0.7]} p={[0, 1.0, 0]} m={steel} />
      <mesh position={[0, 1.25, 0.352]} material={M.iron()}><boxGeometry args={[0.86, 0.01, 0.01]} /></mesh>
      {[1.6, 0.8].map((y) => <mesh key={y} position={[0.36, y, 0.38]} material={M.iron()}><boxGeometry args={[0.03, 0.4, 0.04]} /></mesh>)}
    </group>
  )
}

function KeyRack({ o }: O) {
  const n = num(o, 'n', 12)
  return (
    <group>
      <Box a={[0.9, 0.6, 0.04]} p={[0, 0, 0.02]} m={M.darkWood()} cast={false} />
      {Array.from({ length: n }).map((_, i) => {
        const x = -0.36 + (i % 6) * 0.145, y = i < 6 ? 0.12 : -0.14
        const missing = i === 7
        return (
          <group key={i} position={[x, y, 0.05]}>
            <mesh material={M.brass()}><cylinderGeometry args={[0.008, 0.008, 0.04, 6]} /></mesh>
            {!missing && <mesh position={[0, -0.07, 0.01]} material={M.paint(i % 3 ? '#e9e0c9' : '#8f1d1d', 0.5)}><boxGeometry args={[0.07, 0.1, 0.005]} /></mesh>}
          </group>
        )
      })}
    </group>
  )
}

/** Revolving front door (decorative): four glass wings turning slowly. */
function Revolving() {
  const ref = useRef<THREE.Group>(null)
  useFrame((_, dt) => ref.current && (ref.current.rotation.y += dt * 0.15))
  const glass = mat('glassDoor', () => new THREE.MeshPhysicalMaterial({ color: '#b8c8d0', roughness: 0.05, transparent: true, opacity: 0.18 }))
  return (
    <group>
      <mesh position={[0, 2.45, 0]} material={M.brass()}><cylinderGeometry args={[1.05, 1.05, 0.12, 32]} /></mesh>
      <mesh position={[0, 0.02, 0]} material={M.brass()}><cylinderGeometry args={[1.05, 1.05, 0.04, 32]} /></mesh>
      <mesh position={[0, 1.2, 0]} material={glass}><cylinderGeometry args={[1.02, 1.02, 2.4, 32, 1, true, Math.PI * 0.15, Math.PI * 0.7]} /></mesh>
      <mesh position={[0, 1.2, 0]} material={glass}><cylinderGeometry args={[1.02, 1.02, 2.4, 32, 1, true, Math.PI * 1.15, Math.PI * 0.7]} /></mesh>
      <group ref={ref}>
        {[0, 1, 2, 3].map((i) => (
          <group key={i} rotation={[0, (i * Math.PI) / 2, 0]}>
            <mesh position={[0.5, 1.2, 0]} material={glass}><boxGeometry args={[0.95, 2.3, 0.02]} /></mesh>
            <mesh position={[0.97, 1.2, 0]} material={M.brass()}><boxGeometry args={[0.03, 2.3, 0.04]} /></mesh>
          </group>
        ))}
        <mesh position={[0, 1.2, 0]} material={M.brass()}><cylinderGeometry args={[0.05, 0.05, 2.4, 10]} /></mesh>
      </group>
    </group>
  )
}

function CardReader() {
  const led = useRef<THREE.MeshStandardMaterial>(null)
  useFrame(({ clock }) => led.current && (led.current.emissiveIntensity = Math.sin(clock.elapsedTime * 4) > 0 ? 4 : 0.5))
  return (
    <group>
      <Box a={[0.09, 0.16, 0.03]} p={[0, 0, 0.015]} m={M.paint('#1a1a1c', 0.4)} cast={false} />
      <mesh position={[0, 0.05, 0.032]}><circleGeometry args={[0.008, 8]} /><meshStandardMaterial ref={led} color="#ff3020" emissive="#ff3020" emissiveIntensity={3} /></mesh>
      <mesh position={[0, -0.02, 0.031]} material={M.iron()}><planeGeometry args={[0.05, 0.004]} /></mesh>
    </group>
  )
}

export const HOTEL_PROPS: Record<string, (p: O) => React.ReactElement> = {
  monitors: Monitors, fridge: Fridge, keyrack: KeyRack, revolving: Revolving, cardreader: CardReader,
}
