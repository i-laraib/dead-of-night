import { create } from 'zustand'
import * as THREE from 'three'

export type Interactable = { id: string; pos: THREE.Vector3; label: string; radius: number; use: () => void; disabled?: boolean }

/** Interactables live in a plain map (mutated every frame); only the "near" one goes through React. */
export const interactables = new Map<string, Interactable>()

type WorldState = {
  near: { id: string; label: string } | null
  setNear: (n: { id: string; label: string } | null) => void
  locked: boolean
  setLocked: (b: boolean) => void
}
export const useWorld = create<WorldState>()((set) => ({
  near: null,
  setNear: (near) => set({ near }),
  locked: false,
  setLocked: (locked) => set({ locked }),
}))

/** Tells the tutorial (and later the audio) what the player just did. */
export type FpEvent = 'lock' | 'look' | 'move' | 'run' | 'use' | 'torch' | 'zoom' | 'step' | 'door' | 'thunder' | 'power'
export function fpEmit(type: FpEvent, detail?: unknown) {
  window.dispatchEvent(new CustomEvent('fp', { detail: { type, detail } }))
}

export const player = { pos: new THREE.Vector3(), moveTo: null as THREE.Vector3 | null, pendingUse: null as string | null }

// dev-only hook for the automated browser checks
if (import.meta.env.DEV) (window as unknown as { __interactables: typeof interactables }).__interactables = interactables
