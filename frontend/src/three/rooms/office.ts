import type { Room3D } from '../types'

const R = Math.PI / 2

/** The detective's own office: the backdrop of the main menu. Built from the reference mood boards. */
export const OFFICE: Room3D = {
  size: [7, 6, 3.2],
  wall: { tex: 'carved', color: '#3a2212' },
  wainscot: '#24150c',
  floor: { tex: 'wood', color: '#4a2c18' },
  windows: [{ wall: 'n', x: 1.6, w: 1.6, h: 1.8, y: 0.9, view: 'city', blinds: true }],
  doors: [],
  fill: 0.85,
  props: [
    { t: 'rug', p: [0.6, 0, 0.2], o: { w: 3.8, d: 2.8, seed: 3 } },
    { t: 'desk', p: [0.6, 0, -1.4], o: { w: 1.9 } },
    { t: 'chesterfield', p: [0.6, 0, -2.25], o: { c: '#4a2010', w: 0.85 }, s: 0.95 },
    { t: 'banker', p: [1.25, 0.81, -1.6], r: 0.25 },
    { t: 'typewriter', p: [0.3, 0.81, -1.35], r: 0.12 },
    { t: 'ashtray', p: [-0.2, 0.81, -1.6] },
    { t: 'papers', p: [0.75, 0.81, -1.2], o: { n: 5, spread: 0.35, seed: 4 } },
    { t: 'decanter', p: [1.3, 0.81, -1.15], s: 0.7 },
    { t: 'pendant', p: [0.6, 3.2, -0.2], o: { drop: 0.9, cone: 2.1, i: 9 } },
    { t: 'evidence', p: [-3.42, 1.75, 0.2], r: R, o: { w: 2.6, h: 1.4, seed: 11 } },
    { t: 'archive', p: [-3.0, 0, -2.3], o: { n: 2, seed: 5 } },
    { t: 'filing', p: [-1.6, 0, -2.65], o: {} },
    { t: 'wallphone', p: [-0.55, 1.55, -2.93] },
    { t: 'certs', p: [-1.5, 2.25, -2.93], o: { n: 3 } },
    { t: 'radiator', p: [1.6, 0, -2.88], o: { w: 1.3 } },
    { t: 'coatrack', p: [-2.9, 0, 2.2] },
    { t: 'chair', p: [1.6, 0, 1.4], r: -2.4, o: { c: '#3b1414' } },
    { t: 'globe', p: [2.8, 0, -1.6] },
    { t: 'bookshelf', p: [3.0, 0, -2.75], o: { w: 0.9, h: 2.4, seed: 21 } },
    { t: 'clock', p: [-3.2, 0, -1.0], r: R },
    { t: 'papers', p: [-1.0, 0, 1.0], o: { n: 6, spread: 0.6, seed: 8 } },
    { t: 'plant', p: [2.9, 0, 2.3] },
  ],
  spots: [],
  spawn: [-1.8, 1.8],
}
