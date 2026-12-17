/* Procedural canvas textures (no image files): wood, wallpaper, marble, carpet, tiles... */
import * as THREE from 'three'

const cache = new Map<string, THREE.Texture>()

function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

function make(key: string, size: number, draw: (g: CanvasRenderingContext2D, s: number) => void, repeat: [number, number] = [1, 1], color = true) {
  const k = `${key}-${repeat.join('x')}`
  const hit = cache.get(k)
  if (hit) return hit
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')!
  draw(g, size)
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(repeat[0], repeat[1])
  t.anisotropy = 8
  if (color) t.colorSpace = THREE.SRGBColorSpace
  cache.set(k, t)
  return t
}

function noise(g: CanvasRenderingContext2D, s: number, amount: number, seed = 1) {
  const r = rng(seed)
  const img = g.getImageData(0, 0, s, s)
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (r() - 0.5) * amount
    img.data[i] += n
    img.data[i + 1] += n
    img.data[i + 2] += n
  }
  g.putImageData(img, 0, 0)
}

export function woodFloor(base = '#4a2c18', repeat: [number, number] = [3, 3]) {
  return make(`wood-${base}`, 512, (g, s) => {
    const r = rng(7)
    const rows = 8
    const h = s / rows
    for (let y = 0; y < rows; y++) {
      let x = -r() * 200
      while (x < s) {
        const w = 160 + r() * 200
        const shade = 0.75 + r() * 0.4
        g.fillStyle = base
        g.fillRect(x, y * h, w, h)
        g.fillStyle = `rgba(${shade > 1 ? 255 : 0},${shade > 1 ? 220 : 0},${shade > 1 ? 160 : 0},${Math.abs(1 - shade) * 0.5})`
        g.fillRect(x, y * h, w, h)
        // grain
        for (let i = 0; i < 14; i++) {
          g.strokeStyle = `rgba(0,0,0,${0.05 + r() * 0.12})`
          g.lineWidth = 1 + r() * 1.5
          g.beginPath()
          const gy = y * h + r() * h
          g.moveTo(x, gy)
          g.bezierCurveTo(x + w * 0.3, gy + (r() - 0.5) * 8, x + w * 0.6, gy + (r() - 0.5) * 8, x + w, gy)
          g.stroke()
        }
        g.fillStyle = 'rgba(0,0,0,0.6)'
        g.fillRect(x, y * h, 2, h)
        x += w
      }
      g.fillStyle = 'rgba(0,0,0,0.65)'
      g.fillRect(0, y * h, s, 2)
    }
    noise(g, s, 18)
  }, repeat)
}

export function wallpaper(base = '#3a1e1c', ink = 'rgba(255,220,170,0.07)', repeat: [number, number] = [4, 2]) {
  return make(`wall-${base}-${ink}`, 256, (g, s) => {
    g.fillStyle = base
    g.fillRect(0, 0, s, s)
    g.fillStyle = ink
    const motif = (cx: number, cy: number, k: number) => {
      g.beginPath()
      g.moveTo(cx, cy - 46 * k)
      g.bezierCurveTo(cx + 30 * k, cy - 20 * k, cx + 30 * k, cy + 20 * k, cx, cy + 46 * k)
      g.bezierCurveTo(cx - 30 * k, cy + 20 * k, cx - 30 * k, cy - 20 * k, cx, cy - 46 * k)
      g.fill()
      g.beginPath()
      g.arc(cx, cy, 8 * k, 0, Math.PI * 2)
      g.fill()
    }
    motif(s / 2, s / 2, 1.3)
    motif(0, 0, 1.3); motif(s, 0, 1.3); motif(0, s, 1.3); motif(s, s, 1.3)
    g.fillStyle = 'rgba(255,255,255,0.025)'
    for (let x = 0; x < s; x += 32) g.fillRect(x, 0, 2, s)
    noise(g, s, 14, 3)
  }, repeat)
}

export function stripes(base = '#2a2622', repeat: [number, number] = [6, 1]) {
  return make(`stripes-${base}`, 256, (g, s) => {
    g.fillStyle = base
    g.fillRect(0, 0, s, s)
    g.fillStyle = 'rgba(255,240,210,0.05)'
    g.fillRect(0, 0, s / 2, s)
    g.fillStyle = 'rgba(0,0,0,0.25)'
    g.fillRect(s / 2 - 2, 0, 4, s)
    noise(g, s, 10, 5)
  }, repeat)
}

export function marble(base = '#3e3a35', repeat: [number, number] = [4, 4]) {
  return make(`marble-${base}`, 512, (g, s) => {
    g.fillStyle = base
    g.fillRect(0, 0, s, s)
    const r = rng(11)
    for (let i = 0; i < 40; i++) {
      g.strokeStyle = `rgba(255,250,240,${0.03 + r() * 0.08})`
      g.lineWidth = 0.5 + r() * 2.5
      g.beginPath()
      let x = r() * s, y = r() * s
      g.moveTo(x, y)
      for (let k = 0; k < 8; k++) {
        x += (r() - 0.3) * 90
        y += (r() - 0.5) * 90
        g.lineTo(x, y)
      }
      g.stroke()
    }
    g.strokeStyle = 'rgba(0,0,0,0.45)'
    g.lineWidth = 3
    g.strokeRect(0, 0, s, s)
    g.beginPath(); g.moveTo(s / 2, 0); g.lineTo(s / 2, s); g.moveTo(0, s / 2); g.lineTo(s, s / 2); g.stroke()
    noise(g, s, 10, 9)
  }, repeat)
}

export function carpet(base = '#4a0f16', trim = '#c9a45c', repeat: [number, number] = [3, 3]) {
  return make(`carpet-${base}`, 256, (g, s) => {
    g.fillStyle = base
    g.fillRect(0, 0, s, s)
    g.strokeStyle = trim
    g.globalAlpha = 0.18
    g.lineWidth = 3
    for (let i = 0; i < 4; i++) {
      g.beginPath()
      g.moveTo(s / 2, i * s / 4)
      g.lineTo(s / 2 + s / 8, i * s / 4 + s / 8)
      g.lineTo(s / 2, i * s / 4 + s / 4)
      g.lineTo(s / 2 - s / 8, i * s / 4 + s / 8)
      g.closePath()
      g.stroke()
    }
    g.globalAlpha = 1
    noise(g, s, 30, 4)
  }, repeat)
}

export function tiles(a = '#2c2e30', b = '#1c1d1f', repeat: [number, number] = [6, 6]) {
  return make(`tiles-${a}`, 256, (g, s) => {
    for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) {
      g.fillStyle = (x + y) % 2 ? a : b
      g.fillRect(x * s / 2, y * s / 2, s / 2, s / 2)
    }
    g.strokeStyle = 'rgba(0,0,0,0.5)'
    g.lineWidth = 3
    g.strokeRect(0, 0, s / 2, s / 2); g.strokeRect(s / 2, s / 2, s / 2, s / 2)
    noise(g, s, 12, 6)
  }, repeat)
}

export function panel(base = '#24150c', repeat: [number, number] = [6, 1]) {
  return make(`panel-${base}`, 256, (g, s) => {
    g.fillStyle = base
    g.fillRect(0, 0, s, s)
    g.strokeStyle = 'rgba(0,0,0,0.5)'
    g.lineWidth = 6
    g.strokeRect(24, 24, s - 48, s - 48)
    g.strokeStyle = 'rgba(255,220,160,0.08)'
    g.lineWidth = 2
    g.strokeRect(30, 30, s - 60, s - 60)
    noise(g, s, 14, 2)
  }, repeat)
}

export function books(seed = 1) {
  return make(`books-${seed}`, 512, (g, s) => {
    const r = rng(seed)
    g.fillStyle = '#0d0805'
    g.fillRect(0, 0, s, s)
    const cols = ['#5b1a1a', '#1f3326', '#2a2238', '#4a3a1e', '#1c2836', '#6b4a22', '#3b1414', '#2f2f2a', '#5a4a3a']
    const rows = 4
    const rh = s / rows
    for (let row = 0; row < rows; row++) {
      let x = 4
      while (x < s - 10) {
        const w = 10 + r() * 18
        const h = rh * (0.6 + r() * 0.32)
        const c = cols[Math.floor(r() * cols.length)]
        g.fillStyle = c
        g.fillRect(x, row * rh + rh - h - 6, w, h)
        g.fillStyle = 'rgba(255,255,255,0.06)'
        g.fillRect(x + 1, row * rh + rh - h - 6, 2, h)
        if (r() < 0.5) {
          g.fillStyle = 'rgba(201,164,92,0.55)'
          g.fillRect(x + 2, row * rh + rh - h + 6, w - 4, 2)
          g.fillRect(x + 2, row * rh + rh - 20, w - 4, 2)
        }
        x += w + 1 + (r() < 0.06 ? 20 : 0)
      }
      g.fillStyle = '#2a170b'
      g.fillRect(0, row * rh + rh - 6, s, 6)
    }
    noise(g, s, 16, seed)
  })
}

export function portraitCanvas(kind: 'man' | 'woman' | 'ship' | 'landscape' = 'man') {
  return make(`paint-${kind}`, 256, (g, s) => {
    const grd = g.createRadialGradient(s * 0.4, s * 0.3, 10, s / 2, s / 2, s)
    grd.addColorStop(0, '#3a2e22')
    grd.addColorStop(1, '#0b0806')
    g.fillStyle = grd
    g.fillRect(0, 0, s, s)
    if (kind === 'man' || kind === 'woman') {
      g.fillStyle = '#1b1f27'
      g.beginPath(); g.ellipse(s / 2, s * 1.05, s * 0.38, s * 0.42, 0, 0, Math.PI * 2); g.fill()
      g.fillStyle = '#7a5a42'
      g.beginPath(); g.ellipse(s / 2, s * 0.42, s * 0.15, s * 0.19, 0, 0, Math.PI * 2); g.fill()
      g.fillStyle = kind === 'woman' ? '#140c08' : '#5d5d5d'
      g.beginPath(); g.ellipse(s / 2, s * 0.3, s * 0.17, s * 0.1, 0, Math.PI, 0); g.fill()
    } else if (kind === 'ship') {
      g.fillStyle = '#1b2a36'; g.fillRect(0, s * 0.65, s, s * 0.35)
      g.fillStyle = '#c8bfa8'; g.beginPath(); g.moveTo(s * 0.5, s * 0.2); g.lineTo(s * 0.5, s * 0.66); g.lineTo(s * 0.72, s * 0.6); g.fill()
      g.fillStyle = '#3a2a1a'; g.fillRect(s * 0.3, s * 0.66, s * 0.4, s * 0.08)
    } else {
      g.fillStyle = '#26301f'; g.beginPath(); g.moveTo(0, s * 0.7); g.quadraticCurveTo(s * 0.4, s * 0.4, s, s * 0.66); g.lineTo(s, s); g.lineTo(0, s); g.fill()
    }
    noise(g, s, 30, 8)
  })
}

export function sky() {
  return make('sky', 512, (g, s) => {
    const grd = g.createLinearGradient(0, 0, 0, s)
    grd.addColorStop(0, '#05080f')
    grd.addColorStop(0.6, '#121a2a')
    grd.addColorStop(1, '#1c2436')
    g.fillStyle = grd
    g.fillRect(0, 0, s, s)
    const r = rng(2)
    for (let i = 0; i < 18; i++) {
      g.fillStyle = `rgba(30,40,60,${0.3 + r() * 0.4})`
      g.beginPath()
      g.ellipse(r() * s, r() * s * 0.6, 60 + r() * 120, 14 + r() * 30, 0, 0, Math.PI * 2)
      g.fill()
    }
  })
}

export function cityNight(seed = 3) {
  return make(`city-${seed}`, 512, (g, s) => {
    const grd = g.createLinearGradient(0, 0, 0, s)
    grd.addColorStop(0, '#060912')
    grd.addColorStop(1, '#1d2232')
    g.fillStyle = grd
    g.fillRect(0, 0, s, s)
    const r = rng(seed)
    let x = 0
    while (x < s) {
      const w = 20 + r() * 50, h = s * (0.2 + r() * 0.55)
      g.fillStyle = '#05070c'
      g.fillRect(x, s - h, w, h)
      for (let wy = s - h + 8; wy < s - 6; wy += 10) for (let wx = x + 4; wx < x + w - 4; wx += 8)
        if (r() < 0.05) { g.fillStyle = 'rgba(255,207,134,0.6)'; g.fillRect(wx, wy, 3, 4) }
      x += w + 2
    }
  })
}

export function fingerprint() {
  return make('fingerprint', 256, (g, s) => {
    g.clearRect(0, 0, s, s)
    g.strokeStyle = 'rgba(190,140,255,0.9)'
    g.lineWidth = 2.5
    for (let i = 1; i < 16; i++) {
      g.beginPath()
      g.ellipse(s / 2, s / 2, i * 7, i * 9.5, 0.2, Math.PI * (0.05 + (i % 3) * 0.05), Math.PI * (1.9 - (i % 2) * 0.1))
      g.stroke()
    }
  }, [1, 1])
}

export function paperTex(lines = 9) {
  return make(`paper-${lines}`, 256, (g, s) => {
    g.fillStyle = '#e4dac0'
    g.fillRect(0, 0, s, s)
    g.fillStyle = 'rgba(40,30,20,0.55)'
    const r = rng(lines)
    for (let i = 0; i < lines; i++) g.fillRect(24, 30 + i * 22, 140 + r() * 70, 3)
    noise(g, s, 20, lines)
  })
}

/* ---------------------------------------------------------------- deluxe pass */

/** An ornate Persian rug: border bands, a central medallion, corner spandrels, a field of guls. */
export function persian(seed = 1, field = '#6e1418', border = '#1d2a4a', gold = '#c9a45c') {
  return make(`persian-${seed}-${field}-${border}`, 1024, (g, s) => {
    const r = rng(seed * 13 + 5)
    const cream = '#cdb98e'
    g.fillStyle = border
    g.fillRect(0, 0, s, s)
    // border bands
    const band = (inset: number, w: number, col: string) => {
      g.strokeStyle = col
      g.lineWidth = w
      g.strokeRect(inset, inset, s - inset * 2, s - inset * 2)
    }
    band(14, 10, cream)
    band(60, 6, gold)
    // repeating motif in the main border
    g.fillStyle = field
    for (let i = 0; i < 20; i++) {
      const t = (i + 0.5) / 20
      for (const [x, y] of [[t * s, 38], [t * s, s - 38], [38, t * s], [s - 38, t * s]]) {
        g.beginPath()
        g.moveTo(x, y - 12); g.lineTo(x + 12, y); g.lineTo(x, y + 12); g.lineTo(x - 12, y)
        g.fill()
      }
    }
    g.fillStyle = gold
    for (let i = 0; i < 40; i++) {
      const t = (i + 0.5) / 40
      for (const [x, y] of [[t * s, 38], [t * s, s - 38], [38, t * s], [s - 38, t * s]]) g.fillRect(x - 2, y - 2, 4, 4)
    }
    // field
    const f0 = 74
    g.fillStyle = field
    g.fillRect(f0, f0, s - f0 * 2, s - f0 * 2)
    // lattice of small guls
    for (let y = f0 + 40; y < s - f0; y += 64) {
      for (let x = f0 + 40; x < s - f0; x += 64) {
        g.save()
        g.translate(x + ((y / 64) % 2 ? 32 : 0), y)
        g.fillStyle = 'rgba(20,14,30,0.35)'
        g.beginPath()
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2, rr = k % 2 ? 9 : 18
          g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr)
        }
        g.fill()
        g.fillStyle = 'rgba(227,211,174,0.18)'
        g.fillRect(-2, -2, 4, 4)
        g.restore()
      }
    }
    // central medallion
    const cx = s / 2, cy = s / 2
    const petals = (rad: number, n: number, col: string, inner: number) => {
      g.fillStyle = col
      g.beginPath()
      for (let k = 0; k < n; k++) {
        const a0 = (k / n) * Math.PI * 2, a1 = ((k + 0.5) / n) * Math.PI * 2, a2 = ((k + 1) / n) * Math.PI * 2
        const p0 = [cx + Math.cos(a0) * rad * inner, cy + Math.sin(a0) * rad * inner * 1.25]
        const p1 = [cx + Math.cos(a1) * rad * 1.08, cy + Math.sin(a1) * rad * 1.08 * 1.25]
        const p2 = [cx + Math.cos(a2) * rad * inner, cy + Math.sin(a2) * rad * inner * 1.25]
        if (k === 0) g.moveTo(p0[0], p0[1])
        g.quadraticCurveTo(p1[0], p1[1], p2[0], p2[1])
      }
      g.fill()
    }
    petals(250, 14, border, 0.84)
    petals(236, 14, '#8a6a3a', 0.84)
    petals(224, 14, '#3a0c10', 0.84)
    // floral tendrils inside the medallion
    g.strokeStyle = 'rgba(201,164,92,0.45)'
    g.lineWidth = 3
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 2
      g.beginPath()
      g.moveTo(cx + Math.cos(a) * 60, cy + Math.sin(a) * 75)
      g.quadraticCurveTo(cx + Math.cos(a + 0.3) * 150, cy + Math.sin(a + 0.3) * 190, cx + Math.cos(a) * 200, cy + Math.sin(a) * 250)
      g.stroke()
    }
    petals(140, 10, '#a89068', 0.8)
    petals(126, 10, border, 0.8)
    petals(70, 8, '#9a7a44', 0.7)
    petals(46, 8, field, 0.7)
    // corner spandrels
    for (const [x, y] of [[f0, f0], [s - f0, f0], [f0, s - f0], [s - f0, s - f0]]) {
      g.fillStyle = border
      g.beginPath(); g.arc(x, y, 150, 0, Math.PI * 2); g.fill()
      g.strokeStyle = gold; g.lineWidth = 4
      g.beginPath(); g.arc(x, y, 138, 0, Math.PI * 2); g.stroke()
      g.fillStyle = 'rgba(227,211,174,0.3)'
      for (let k = 0; k < 7; k++) { g.beginPath(); g.arc(x, y, 30 + k * 16, 0, Math.PI * 2); g.globalAlpha = 0.12; g.fill(); g.globalAlpha = 1 }
    }
    // re-cover outside field so spandrels stay inside
    g.strokeStyle = border
    g.lineWidth = 30
    g.strokeRect(f0 - 15, f0 - 15, s - (f0 - 15) * 2, s - (f0 - 15) * 2)
    band(60, 6, gold)
    // wear: lighter patches and knot noise
    for (let i = 0; i < 18; i++) {
      g.fillStyle = `rgba(255,240,210,${0.02 + r() * 0.04})`
      g.beginPath(); g.ellipse(r() * s, r() * s, 40 + r() * 120, 20 + r() * 60, r() * 3, 0, Math.PI * 2); g.fill()
    }
    noise(g, s, 34, seed)
  })
}

/** Full-height carved wood panelling: raised fields with bevel light from above-left. */
export function carved(base = '#3a2212') {
  return make(`carved-${base}`, 512, (g, s) => {
    g.fillStyle = base
    g.fillRect(0, 0, s, s)
    const r = rng(11)
    // grain
    for (let i = 0; i < 120; i++) {
      g.strokeStyle = `rgba(0,0,0,${0.04 + r() * 0.08})`
      g.lineWidth = 1 + r() * 2
      const x = r() * s
      g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 10, s * 0.3, x - 10, s * 0.7, x + 4, s); g.stroke()
    }
    const panelBox = (x: number, y: number, w: number, h: number) => {
      // recess shadow
      g.fillStyle = 'rgba(0,0,0,0.45)'
      g.fillRect(x, y, w, h)
      // bevels
      const b = 14
      g.fillStyle = 'rgba(255,215,160,0.16)'
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w - b, y + b); g.lineTo(x + b, y + b); g.lineTo(x + b, y + h - b); g.lineTo(x, y + h); g.fill()
      g.fillStyle = 'rgba(0,0,0,0.35)'
      g.beginPath(); g.moveTo(x + w, y); g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.lineTo(x + b, y + h - b); g.lineTo(x + w - b, y + h - b); g.lineTo(x + w - b, y + b); g.fill()
      // raised field
      g.fillStyle = base
      g.fillRect(x + b, y + b, w - b * 2, h - b * 2)
      g.fillStyle = 'rgba(255,220,170,0.05)'
      g.fillRect(x + b, y + b, w - b * 2, (h - b * 2) * 0.4)
      // carved inner line
      g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 3
      g.strokeRect(x + b + 14, y + b + 14, w - b * 2 - 28, h - b * 2 - 28)
      g.strokeStyle = 'rgba(255,220,170,0.1)'; g.lineWidth = 1.5
      g.strokeRect(x + b + 17, y + b + 17, w - b * 2 - 28, h - b * 2 - 28)
    }
    // two tall panels over one short panel (repeats horizontally)
    panelBox(28, 28, s / 2 - 56, s * 0.62)
    panelBox(s / 2 + 28, 28, s / 2 - 56, s * 0.62)
    panelBox(28, s * 0.62 + 70, s - 56, s * 0.38 - 98)
    // stiles
    g.fillStyle = 'rgba(255,220,170,0.05)'
    g.fillRect(0, 0, 6, s)
    noise(g, s, 16, 12)
  })
}

/** A framed diploma or commendation. */
export function certificate(seed = 1) {
  return make(`cert-${seed}`, 256, (g, s) => {
    const r = rng(seed * 3 + 1)
    g.fillStyle = '#e8ddc2'
    g.fillRect(0, 0, s, s)
    g.strokeStyle = '#7a5a2a'; g.lineWidth = 6
    g.strokeRect(12, 12, s - 24, s - 24)
    g.lineWidth = 1.5
    g.strokeRect(22, 22, s - 44, s - 44)
    g.fillStyle = '#2a2016'
    g.font = 'bold 22px serif'
    g.textAlign = 'center'
    g.fillText(['CERTIFICATE', 'COMMENDATION', 'DIPLOMA', 'IN MEMORIAM'][seed % 4], s / 2, 64)
    g.fillStyle = 'rgba(40,30,20,0.6)'
    for (let i = 0; i < 6; i++) g.fillRect(50 + r() * 10, 96 + i * 16, s - 110 - r() * 30, 3)
    g.fillStyle = '#8f1d1d'
    g.beginPath(); g.arc(s * 0.72, s * 0.8, 20, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#c9a45c'
    g.beginPath(); g.arc(s * 0.72, s * 0.8, 12, 0, Math.PI * 2); g.fill()
    noise(g, s, 18, seed)
  })
}

/** A small black-and-white photograph for the evidence board. */
export function photo(seed = 1) {
  return make(`photo-${seed}`, 128, (g, s) => {
    const r = rng(seed * 7 + 2)
    g.fillStyle = '#efe9dc'
    g.fillRect(0, 0, s, s)
    const grd = g.createLinearGradient(0, 8, 0, s - 22)
    grd.addColorStop(0, '#9a958c'); grd.addColorStop(1, '#3a3834')
    g.fillStyle = grd
    g.fillRect(8, 8, s - 16, s - 30)
    g.fillStyle = 'rgba(20,20,20,0.85)'
    // a head and shoulders silhouette, or a building
    if (seed % 3) {
      const cx = s / 2 + (r() - 0.5) * 20
      g.beginPath(); g.arc(cx, 46, 16, 0, Math.PI * 2); g.fill()
      g.beginPath(); g.ellipse(cx, 98, 34, 30, 0, Math.PI, 0); g.fill()
    } else {
      for (let i = 0; i < 4; i++) g.fillRect(14 + i * 26, 40 + r() * 30, 22, 80)
    }
    noise(g, s, 40, seed)
  })
}

/** Newspaper / typed page with a headline block. */
export function newspaper(seed = 1) {
  return make(`news-${seed}`, 256, (g, s) => {
    const r = rng(seed * 5)
    g.fillStyle = '#ddd4bd'
    g.fillRect(0, 0, s, s)
    g.fillStyle = '#1c1a16'
    g.fillRect(16, 16, s - 32, 26)
    g.fillStyle = 'rgba(30,25,20,0.55)'
    for (let c = 0; c < 3; c++) for (let i = 0; i < 18; i++) g.fillRect(16 + c * 76, 54 + i * 10, 64 - r() * 12, 3)
    g.fillStyle = 'rgba(30,25,20,0.7)'
    g.fillRect(92, 60, 72, 56)
    noise(g, s, 22, seed + 9)
  })
}

/** Soft radial gradient used for light pools and volumetric cones. */
export function glowGrad() {
  return make('glowgrad', 128, (g, s) => {
    const grd = g.createLinearGradient(0, 0, 0, s)
    grd.addColorStop(0, 'rgba(255,255,255,0.9)')
    grd.addColorStop(0.5, 'rgba(255,255,255,0.25)')
    grd.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = grd
    g.fillRect(0, 0, s, s)
  }, [1, 1], false)
}

export function radial() {
  return make('radial', 128, (g, s) => {
    const grd = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2)
    grd.addColorStop(0, 'rgba(255,255,255,1)')
    grd.addColorStop(0.4, 'rgba(255,255,255,0.35)')
    grd.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = grd
    g.fillRect(0, 0, s, s)
  }, [1, 1], false)
}

/** Light through venetian blinds, projected on the floor. */
export function blindsLight() {
  return make('blindslight', 256, (g, s) => {
    g.clearRect(0, 0, s, s)
    for (let i = 0; i < 12; i++) {
      const grd = g.createLinearGradient(0, 0, s, 0)
      grd.addColorStop(0, 'rgba(255,255,255,0)')
      grd.addColorStop(0.15, 'rgba(255,255,255,0.9)')
      grd.addColorStop(0.85, 'rgba(255,255,255,0.9)')
      grd.addColorStop(1, 'rgba(255,255,255,0)')
      g.fillStyle = grd
      g.fillRect(0, i * (s / 12) + 3, s, s / 12 - 9)
    }
    // fade toward the far end
    g.globalCompositeOperation = 'destination-in'
    const f = g.createLinearGradient(0, 0, 0, s)
    f.addColorStop(0, 'rgba(0,0,0,1)'); f.addColorStop(1, 'rgba(0,0,0,0.15)')
    g.fillStyle = f
    g.fillRect(0, 0, s, s)
    g.globalCompositeOperation = 'source-over'
  }, [1, 1], false)
}

/** A map pinned on the wall. */
export function mapTex() {
  return make('map', 256, (g, s) => {
    const r = rng(21)
    g.fillStyle = '#d6c9a4'
    g.fillRect(0, 0, s, s)
    g.strokeStyle = 'rgba(60,80,110,0.5)'
    g.lineWidth = 2
    for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(0, r() * s); g.bezierCurveTo(s * 0.3, r() * s, s * 0.6, r() * s, s, r() * s); g.stroke() }
    g.strokeStyle = 'rgba(60,40,20,0.35)'
    g.lineWidth = 1
    for (let x = 0; x < s; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, s); g.stroke(); g.beginPath(); g.moveTo(0, x); g.lineTo(s, x); g.stroke() }
    g.fillStyle = '#8f1d1d'
    for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(r() * s, r() * s, 5, 0, Math.PI * 2); g.fill() }
    noise(g, s, 18, 21)
  })
}

/** Rug fringe threads (alpha): thin lines running across u, repeated along v. */
export function fringe() {
  return make('fringe', 64, (g, s) => {
    g.fillStyle = '#000'
    g.fillRect(0, 0, s, s)
    g.fillStyle = '#fff'
    for (let i = 0; i < 8; i++) g.fillRect(0, i * 8 + 2, s - (i % 3) * 6, 3)
  }, [1, 1], false)
}

/** Moonlight pool through a plain window: fades away from the wall, soft at the sides. */
export function moonPool() {
  return make('moonpool', 128, (g, s) => {
    const img = g.createImageData(s, s)
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
      const u = x / (s - 1), v = y / (s - 1)
      const side = Math.min(1, Math.min(u, 1 - u) * 5)
      const a = side * (1 - v) ** 1.6
      const i = (y * s + x) * 4
      img.data[i] = img.data[i + 1] = img.data[i + 2] = 255
      img.data[i + 3] = a * 255
    }
    g.putImageData(img, 0, 0)
  }, [1, 1], false)
}
