/* Phase 10: every sound in the game is synthesized with the Web Audio API.
   No audio files, nothing to download, no paid services. */
type Bus = 'music' | 'ambience' | 'sfx'
export type Mood = 'menu' | 'investigate' | 'tense' | 'off'

// A minor noir progression: Am, Fmaj7, Dm7, E7 (MIDI notes), two bars each
const CHORDS = [[57, 60, 64, 67], [53, 57, 60, 64], [50, 53, 57, 60], [52, 56, 59, 62]]
const BASS = [45, 41, 38, 40]
const SCALE = [69, 72, 74, 76, 79, 81, 84] // A minor pentatonic, A4 up
const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12)

class Sound {
  ctx: AudioContext | null = null
  master!: GainNode
  bus = {} as Record<Bus, GainNode>
  noise!: AudioBuffer
  brown!: AudioBuffer
  rain: { src: AudioBufferSourceNode; gain: GainNode; filter: BiquadFilterNode } | null = null
  pad: { gain: GainNode; oscs: OscillatorNode[] } | null = null
  tick: number | null = null
  levels = { master: 0.8, music: 0.5, ambience: 0.7, sfx: 0.8, muted: false }
  want = { rain: 0, outdoor: false, pad: 0, clock: false, music: 'menu' as Mood }
  musicState: { timer: number; next: number; step: number; mood: Mood; gain: GainNode; verb: ConvolverNode; echo: DelayNode } | null = null

  /** Describe the soundscape; it starts as soon as audio is unlocked. */
  scene(w: Sound['want']) {
    this.want = w
    if (!this.ctx) return
    this.setRain(w.rain, w.outdoor)
    this.setPad(w.pad)
    this.setClock(w.clock)
    this.setMusic(w.music)
  }

  /** Must be called from a user gesture (browsers keep audio locked until then). */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume()
      return
    }
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AC) return
    const ctx = new AC()
    this.ctx = ctx
    this.master = ctx.createGain()
    const comp = ctx.createDynamicsCompressor()
    this.master.connect(comp).connect(ctx.destination)
    for (const b of ['music', 'ambience', 'sfx'] as Bus[]) {
      this.bus[b] = ctx.createGain()
      this.bus[b].connect(this.master)
    }
    this.noise = this.makeNoise(false)
    this.brown = this.makeNoise(true)
    this.apply()
    this.scene(this.want)
  }

  private makeNoise(brown: boolean) {
    const ctx = this.ctx!
    const len = ctx.sampleRate * 3
    const buf = ctx.createBuffer(1, len, ctx.sampleRate)
    const d = buf.getChannelData(0)
    let last = 0
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1
      if (brown) {
        last = (last + 0.02 * w) / 1.02
        d[i] = last * 3.5
      } else d[i] = w
    }
    return buf
  }

  setLevels(l: Partial<Sound['levels']>) {
    Object.assign(this.levels, l)
    this.apply()
  }

  private apply() {
    if (!this.ctx) return
    const t = this.ctx.currentTime
    const L = this.levels
    this.master.gain.setTargetAtTime(L.muted ? 0 : L.master, t, 0.05)
    this.bus.music.gain.setTargetAtTime(L.music, t, 0.05)
    this.bus.ambience.gain.setTargetAtTime(L.ambience, t, 0.05)
    this.bus.sfx.gain.setTargetAtTime(L.sfx, t, 0.05)
  }

  /** Rain on the windows (indoors: muffled) or all around you (outdoors). */
  setRain(level: number, outdoor: boolean) {
    if (!this.ctx) return
    const ctx = this.ctx
    if (!this.rain) {
      const src = ctx.createBufferSource()
      src.buffer = this.noise
      src.loop = true
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      const hp = ctx.createBiquadFilter()
      hp.type = 'highpass'
      hp.frequency.value = 300
      const gain = ctx.createGain()
      gain.gain.value = 0
      src.connect(hp).connect(filter).connect(gain).connect(this.bus.ambience)
      src.start()
      this.rain = { src, gain, filter }
    }
    const t = ctx.currentTime
    this.rain.filter.frequency.setTargetAtTime(outdoor ? 6000 : 1400, t, 0.4)
    this.rain.gain.gain.setTargetAtTime(level * (outdoor ? 0.4 : 0.26), t, 0.8)
  }

  /** A slow, dark drone under everything. */
  setPad(level: number) {
    if (!this.ctx) return
    const ctx = this.ctx
    if (!this.pad) {
      const gain = ctx.createGain()
      gain.gain.value = 0
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = 520
      const oscs = [110, 110.6, 164.8, 220.5].map((f, i) => {
        const o = ctx.createOscillator()
        o.type = i % 2 ? 'sawtooth' : 'triangle'
        o.frequency.value = f
        const g = ctx.createGain()
        g.gain.value = i < 2 ? 0.18 : 0.06
        o.connect(g).connect(lp)
        o.start()
        return o
      })
      const lfo = ctx.createOscillator()
      lfo.frequency.value = 0.05
      const lfoGain = ctx.createGain()
      lfoGain.gain.value = 220
      lfo.connect(lfoGain).connect(lp.frequency)
      lfo.start()
      lp.connect(gain).connect(this.bus.music)
      this.pad = { gain, oscs }
    }
    this.pad.gain.gain.setTargetAtTime(level * 0.35, ctx.currentTime, 1.5)
  }

  /** A grandfather clock somewhere in the house. */
  setClock(on: boolean) {
    if (on && this.tick === null) this.tick = window.setInterval(() => this.click(1900, 0.025, 'ambience'), 1000)
    if (!on && this.tick !== null) {
      window.clearInterval(this.tick)
      this.tick = null
    }
  }

  private click(freq: number, vol: number, bus: Bus) {
    if (!this.ctx) return
    const ctx = this.ctx, t = ctx.currentTime
    const src = ctx.createBufferSource()
    src.buffer = this.noise
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = freq
    bp.Q.value = 8
    const g = ctx.createGain()
    g.gain.setValueAtTime(vol, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06)
    src.connect(bp).connect(g).connect(this.bus[bus])
    src.start(t, Math.random() * 2, 0.08)
  }

  step(floor: string, run: boolean) {
    if (!this.ctx) return
    const ctx = this.ctx, t = ctx.currentTime
    const hard = floor === 'marble' || floor === 'tiles' || floor === 'wood' || floor === 'deck'
    const src = ctx.createBufferSource()
    src.buffer = this.brown
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = (hard ? 900 : floor === 'grass' ? 1800 : 380) * (0.85 + Math.random() * 0.3)
    const g = ctx.createGain()
    const v = (hard ? 0.5 : 0.32) * (run ? 1.3 : 1)
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(v, t + 0.008)
    g.gain.exponentialRampToValueAtTime(0.0001, t + (hard ? 0.14 : 0.2))
    src.connect(lp).connect(g).connect(this.bus.sfx)
    src.start(t, Math.random() * 2, 0.25)
    if (hard) this.click(hard && floor === 'marble' ? 2600 : 1500, 0.05 * (run ? 1.3 : 1), 'sfx')
  }

  door(lift: boolean) {
    if (!this.ctx) return
    const ctx = this.ctx, t = ctx.currentTime
    if (lift) {
      // a two-note bell, then the doors rumbling open
      ;[1318, 1046].forEach((f, i) => {
        const o = ctx.createOscillator()
        o.frequency.value = f
        const g = ctx.createGain()
        g.gain.setValueAtTime(0, t + i * 0.28)
        g.gain.linearRampToValueAtTime(0.18, t + i * 0.28 + 0.01)
        g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.28 + 1.2)
        o.connect(g).connect(this.bus.sfx)
        o.start(t + i * 0.28)
        o.stop(t + i * 0.28 + 1.3)
      })
      this.rumble(t + 0.4, 0.8, 0.25)
      return
    }
    // creak: a rough sawtooth bending through a narrow band
    const o = ctx.createOscillator()
    o.type = 'sawtooth'
    o.frequency.setValueAtTime(70, t)
    o.frequency.linearRampToValueAtTime(130, t + 0.25)
    o.frequency.linearRampToValueAtTime(95, t + 0.55)
    const wob = ctx.createOscillator()
    wob.frequency.value = 23
    const wg = ctx.createGain()
    wg.gain.value = 18
    wob.connect(wg).connect(o.frequency)
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = 900
    bp.Q.value = 6
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(0.22, t + 0.05)
    g.gain.linearRampToValueAtTime(0.0001, t + 0.62)
    o.connect(bp).connect(g).connect(this.bus.sfx)
    o.start(t); wob.start(t)
    o.stop(t + 0.7); wob.stop(t + 0.7)
  }

  private rumble(t: number, dur: number, vol: number, cutoff = 200) {
    const ctx = this.ctx!
    const src = ctx.createBufferSource()
    src.buffer = this.brown
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.setValueAtTime(cutoff, t)
    lp.frequency.exponentialRampToValueAtTime(40, t + dur)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(vol, t + 0.05)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    src.connect(lp).connect(g).connect(this.bus.ambience)
    src.start(t, Math.random(), dur + 0.1)
  }

  thunder(distance = 0.5) {
    if (!this.ctx) return
    const t = this.ctx.currentTime
    this.rumble(t, 3.5 + distance * 2, 0.9 - distance * 0.4, 900 - distance * 500)
    this.rumble(t + 0.15, 2.5, 0.5, 300)
  }

  powerDown() {
    if (!this.ctx) return
    const ctx = this.ctx, t = ctx.currentTime
    const o = ctx.createOscillator()
    o.type = 'sawtooth'
    o.frequency.setValueAtTime(120, t)
    o.frequency.exponentialRampToValueAtTime(18, t + 2.2)
    const lp = ctx.createBiquadFilter()
    lp.frequency.value = 400
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.2, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.4)
    o.connect(lp).connect(g).connect(this.bus.sfx)
    o.start(t)
    o.stop(t + 2.5)
  }

  /** A short low chord when you find something real. */
  discovery() {
    if (!this.ctx) return
    const ctx = this.ctx, t = ctx.currentTime
    ;[146.8, 174.6, 220, 293.7].forEach((f, i) => {
      const o = ctx.createOscillator()
      o.type = 'triangle'
      o.frequency.value = f
      const g = ctx.createGain()
      g.gain.setValueAtTime(0, t + i * 0.04)
      g.gain.linearRampToValueAtTime(0.09, t + i * 0.04 + 0.05)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2)
      o.connect(g).connect(this.bus.music)
      o.start(t + i * 0.04)
      o.stop(t + 2.3)
    })
  }

  beep(ok = true) {
    if (!this.ctx) return
    const ctx = this.ctx, t = ctx.currentTime
    const o = ctx.createOscillator()
    o.type = 'square'
    o.frequency.value = ok ? 1200 : 220
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.05, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + (ok ? 0.08 : 0.35))
    o.connect(g).connect(this.bus.sfx)
    o.start(t)
    o.stop(t + 0.4)
  }

  torch() {
    this.click(3200, 0.08, 'sfx')
  }

  /** Generated background music: a slow noir piece in A minor (chords, bass,
      a wandering piano line), scheduled ahead on the audio clock. */
  setMusic(mood: Mood) {
    if (!this.ctx) return
    const ctx = this.ctx
    if (!this.musicState) {
      const gain = ctx.createGain()
      gain.gain.value = 0
      const verb = ctx.createConvolver()
      verb.buffer = this.impulse(2.8)
      const wet = ctx.createGain()
      wet.gain.value = 0.45
      const echo = ctx.createDelay(1)
      echo.delayTime.value = 0.62
      const fb = ctx.createGain()
      fb.gain.value = 0.3
      echo.connect(fb).connect(echo)
      echo.connect(gain)
      verb.connect(wet).connect(gain)
      gain.connect(this.bus.music)
      this.musicState = { timer: 0, next: ctx.currentTime + 0.2, step: 0, mood, gain, verb, echo }
      this.musicState.timer = window.setInterval(() => this.schedule(), 100)
    }
    const m = this.musicState
    m.mood = mood
    const level = mood === 'off' ? 0 : mood === 'menu' ? 1 : mood === 'tense' ? 0.8 : 0.6
    m.gain.gain.setTargetAtTime(level, ctx.currentTime, 1.2)
  }

  private impulse(sec: number) {
    const ctx = this.ctx!
    const len = Math.floor(ctx.sampleRate * sec)
    const buf = ctx.createBuffer(2, len, ctx.sampleRate)
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c)
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3)
    }
    return buf
  }

  private schedule() {
    const m = this.musicState
    if (!this.ctx || !m || m.mood === 'off') return
    const ctx = this.ctx
    const beat = m.mood === 'tense' ? 60 / 92 : 60 / 68
    const eighth = beat / 2
    if (m.next < ctx.currentTime - 0.1) m.next = ctx.currentTime + 0.05   // tab was asleep: don't play a burst
    while (m.next < ctx.currentTime + 0.35) {
      const t = m.next
      const step = m.step                       // eighth notes; 16 per two-bar chord
      const ci = Math.floor(step / 16) % CHORDS.length
      if (step % 16 === 0) for (const n of CHORDS[ci]) this.padNote(hz(n), t, beat * 8)
      if (step % 4 === 0) this.bassNote(hz(BASS[ci] + (step % 8 === 4 ? 7 : 0)), t, beat * 1.8)
      const p = m.mood === 'menu' ? 0.32 : m.mood === 'tense' ? 0.4 : 0.18
      if (step % 2 === 0 ? Math.random() < p : Math.random() < p / 3) {
        const tones = SCALE.filter((x) => CHORDS[ci].some((c) => (x - c) % 12 === 0) || Math.random() < 0.4)
        this.keyNote(hz(tones[Math.floor(Math.random() * tones.length)] ?? 69), t)
      }
      if (m.mood === 'tense' && step % 2 === 1) this.brush(t)
      m.step++
      m.next += eighth
    }
  }

  private voice(type: OscillatorType, f: number, t: number, a: number, d: number, peak: number, toVerb = 0.6) {
    const ctx = this.ctx!, m = this.musicState!
    const o = ctx.createOscillator()
    o.type = type
    o.frequency.value = f
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(peak, t + a)
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d)
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 2200
    o.connect(lp).connect(g)
    g.connect(m.gain)
    if (toVerb) {
      const s = ctx.createGain()
      s.gain.value = toVerb
      g.connect(s).connect(m.verb)
    }
    o.start(t)
    o.stop(t + a + d + 0.1)
    return g
  }

  private padNote(f: number, t: number, len: number) {
    this.voice('triangle', f, t, 1.2, len, 0.05)
    this.voice('sine', f * 1.003, t, 1.4, len, 0.04)
  }

  private bassNote(f: number, t: number, len: number) {
    this.voice('triangle', f, t, 0.02, len, 0.22, 0.2)
    this.voice('sine', f * 2, t, 0.02, len * 0.6, 0.06, 0)
  }

  private keyNote(f: number, t: number) {
    const g = this.voice('sine', f, t, 0.008, 1.8, 0.11, 0.8)
    this.voice('triangle', f * 2, t, 0.005, 0.5, 0.025, 0.5)
    const s = this.ctx!.createGain()
    s.gain.value = 0.35
    g.connect(s).connect(this.musicState!.echo)
  }

  private brush(t: number) {
    const ctx = this.ctx!
    const src = ctx.createBufferSource()
    src.buffer = this.noise
    const hp = ctx.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = 5000
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.025, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12)
    src.connect(hp).connect(g).connect(this.musicState!.gain)
    src.start(t, Math.random() * 2)
    src.stop(t + 0.15)
  }
}

export const sound = new Sound()

// dev-only hook for the automated browser checks
if (import.meta.env.DEV) (window as unknown as { __sound: Sound }).__sound = sound
