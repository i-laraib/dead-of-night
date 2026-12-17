import type { RoomId } from '../lib/api'
import type { PropSpec } from './props'

export type Wall = 'n' | 'w' | 's' | 'e'
export type SpotKind = 'drawer' | 'cabinet' | 'rug' | 'painting' | 'cushion' | 'books' | 'box' | 'ash' | 'bin' | 'coat' | 'vase' | 'floor' | 'body' | 'pillow' | 'safe' | 'lockbox' | 'plant'

export type Spot = { id: string; kind: SpotKind; p: [number, number, number]; r?: number; label: string }

export type Room3D = {
  size: [number, number, number]                 // width (x), depth (z), height
  outdoor?: 'garden' | 'roof'
  wall?: { tex: 'damask' | 'stripes' | 'plain' | 'carved'; color: string; ink?: string }
  wainscot?: string
  floor: { tex: 'wood' | 'marble' | 'carpet' | 'tiles' | 'grass' | 'deck'; color: string; color2?: string }
  ambient?: string
  windows?: { wall: Wall; x: number; w: number; h: number; y: number; view: 'moors' | 'city'; blinds?: boolean }[]
  doors: { wall: Wall; x: number; to: RoomId; lift?: boolean }[]
  props: (PropSpec & { c?: [number, number] })[]   // c = collider footprint (w, d)
  spots: Spot[]
  notes?: { id: string; p: [number, number, number]; label: string; title: string; text: string }[]   // things to read; {guests} = suspects
  spawn?: [number, number]
  fill?: number                                   // multiplier for the ceiling fill lights
  motes?: boolean
}
