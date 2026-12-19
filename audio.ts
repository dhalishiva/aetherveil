import { game } from './battle'
import { options } from './quest'
import { min, abs, ground } from './land'
import type { Vector3 } from 'three/webgpu'

export function score() {
  let ctx: AudioContext,
    master: GainNode,
    noise: AudioBuffer,
    wind: GainNode,
    river: GainNode,
    rain: GainNode
  let beat = 0,
    next = 0,
    foot = 0,
    chirp = 0
  function tone(
    hz: number,
    volume: number,
    length: number,
    shape: OscillatorType = 'sine',
    end = hz,
    delay = 0,
  ) {
    const o = ctx.createOscillator(),
      g = ctx.createGain(),
      a = ctx.currentTime + delay
    o.type = shape
    o.frequency.setValueAtTime(hz, a)
    o.frequency.exponentialRampToValueAtTime(end, a + length)
    g.gain.setValueAtTime(0.0001, a)
    g.gain.exponentialRampToValueAtTime(volume, a + min(0.08, length * 0.13))
    g.gain.exponentialRampToValueAtTime(0.0001, a + length)
    o.connect(g).connect(master)
    o.start(a)
    o.stop(a + length + 0.03)
  }
  function air(f: number, vol = 0, life = 0) {
    const src = ctx.createBufferSource(),
      lp = ctx.createBiquadFilter(),
      g = ctx.createGain()
    src.buffer = noise
    src.loop = !life
    lp.type = 'lowpass'
    lp.frequency.value = f
    g.gain.value = vol
    src.connect(lp).connect(g).connect(master)
    src.start()
    if (life) {
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + life)
      src.stop(ctx.currentTime + life)
    }
    return g
  }
  function wake() {
    if (!ctx) {
      ctx = new AudioContext()
      master = ctx.createGain()
      master.gain.value = options.volume
      master.connect(ctx.destination)
      noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
      const data = noise.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      wind = air(225)
      river = air(1150)
      rain = air(5400)
    }
    if (ctx.state === 'suspended') void ctx.resume()
  }
  window.addEventListener('pointerdown', wake)
  window.addEventListener('keydown', wake)
  window.addEventListener('sound', (e) => {
    if (!ctx) return
    switch ((e as CustomEvent).detail) {
      case 'start':
      case 'chime':
        ;[440, 659.26, 880, 987.77].forEach((n, i) =>
          tone(n, 0.14, 1.7, 'sine', n, i * 0.14),
        )
        break
      case 'impact':
        air(1900, 0.62, 0.24)
        tone(164, 0.6, 0.29, 'triangle', 35)
        break
      case 'cut':
        air(3200, 0.41, 0.26)
        tone(640, 0.1, 0.2, 'sine', 94)
        break
      case 'cast':
        air([900, 2200, 5900][game.element], 0.38, 0.65)
        tone(154, 0.21, 0.61, 'triangle', 490 + 300 * game.element)
        break
      case 'thunder':
        air(290, 1.05, 3.2)
        tone(80, 0.42, 2.5, 'triangle', 27)
        break
    }
  })
  return (
    p: Vector3,
    moving: boolean,
    mode: string,
    wet: boolean,
    day: number,
  ) => {
    if (!ctx) return
    const t = ctx.currentTime
    master.gain.setTargetAtTime(
      options.volume * (game.paused ? 0.35 : 1),
      t,
      0.12,
    )
    wind.gain.setTargetAtTime(
      mode === 'glide' ? 0.4 : 0.11 + p.y * 0.0007,
      t,
      0.28,
    )
    river.gain.setTargetAtTime(0.27 / (1 + ground(p.x, p.z) * 0.26), t, 0.32)
    rain.gain.setTargetAtTime(wet ? 0.15 : 0, t, 0.35)
    if (t > next) {
      const fight = game.battle,
        seq = fight
          ? [0, 3, 7, 10, 7, 3, 5, 7]
          : [12, 19, 17, 15, 10, 12, 7, 3, 5, 12, 14, 19, 17, 10, 7, 5]
      const hz = 146.832 * 2 ** (seq[beat % seq.length] / 12)
      tone(hz, fight ? 0.1 : 0.074, fight ? 0.43 : 2.82, 'triangle')
      if (beat % 4 === 0) {
        tone(73.416 * (beat % 16 === 8 ? 0.75 : 1), 0.12, 3.6)
        tone(hz / 2, 0.048, 3.9)
      }
      if (fight && beat % 2 === 0) {
        tone(126, 0.29, 0.22, 'triangle', 46)
        air(590, 0.19, 0.13)
      }
      next = t + (fight ? 0.255 : 0.78)
      beat++
    }
    if (!game.started || game.paused) return
    if (moving && t > foot && mode !== 'glide' && mode !== 'jump') {
      const stone = p.y > 70 || mode === 'climb',
        swimming = mode === 'swim'
      air(swimming ? 2300 : stone ? 840 : 1800, 0.27, swimming ? 0.43 : 0.155)
      tone(stone ? 165 : 96, 0.13, 0.104, 'triangle', 49)
      foot = t + (swimming ? 0.56 : 0.32)
    }
    if (t > chirp) {
      if (day > 0.45 && !wet) tone(1590, 0.026, 0.33, 'sine', 2450)
      else if (!wet) tone(3700, 0.009, 0.19, 'sine', 3310)
      chirp = t + (p.x < -120 ? 1.8 : 4.7) + Math.random() * 2
    }
  }
}
