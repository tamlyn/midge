// Synthesised instruments and the mix they play into. Everything starts now,
// since the score reacts to the game as it happens.

const ctx = new AudioContext()

const master = ctx.createGain()
const compressor = ctx.createDynamicsCompressor()
master.connect(compressor).connect(ctx.destination)

const reverb = ctx.createConvolver()
reverb.buffer = impulse(3.5)
const wet = ctx.createGain()
wet.gain.value = 0.35
reverb.connect(wet).connect(master)

// A slowly modulated delay, so the whole mix can warp like stretched tape.
const bus = ctx.createDelay(0.1)
bus.delayTime.value = 0.02
bus.connect(master)
bus.connect(reverb)
const wobble = ctx.createOscillator()
const wobbleDepth = ctx.createGain()
wobble.connect(wobbleDepth).connect(bus.delayTime)
wobble.start()
setWarp(false)

const padFilter = ctx.createBiquadFilter()
padFilter.frequency.value = 900
padFilter.Q.value = 0.5
padFilter.connect(bus)

export const audio = {
  get running() {
    return ctx.state === 'running'
  },
  // Browsers only start audio from a user gesture.
  resume() {
    if (ctx.state === 'suspended') void ctx.resume()
  },
  set volume(v: number) {
    if (master.gain.value !== v) master.gain.value = v
  },
}

export function setWarp(on: boolean) {
  approach(wobbleDepth.gain, on ? 0.005 : 0.0008, 0.3)
  approach(wobble.frequency, on ? 3.5 : 0.6, 0.3)
}

const mtof = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

function approach(param: AudioParam, value: number, seconds: number) {
  param.setTargetAtTime(value, ctx.currentTime, seconds / 3)
}

function impulse(seconds: number): AudioBuffer {
  const n = ctx.sampleRate * seconds
  const b = ctx.createBuffer(2, n, ctx.sampleRate)
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c)
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3
  }
  return b
}

// Karplus–Strong, rendered up front rather than as a feedback loop because
// Web Audio loops can't be shorter than a render quantum, which would put
// high notes out of tune. `bright` (0–1) sets how hard the string is struck.
const plucks = new Map<string, AudioBuffer>()
function pluckBuffer(midi: number, bright: number): AudioBuffer {
  const key = `${midi}:${bright}`
  const cached = plucks.get(key)
  if (cached) return cached
  const sr = ctx.sampleRate
  const b = ctx.createBuffer(1, sr * 3, sr)
  const d = b.getChannelData(0)
  // The averaging filter adds half a sample of delay.
  const period = sr / mtof(midi) - 0.5
  const excitation = Math.ceil(period) + 2
  let y = 0
  let peak = 0
  for (let i = 0; i < excitation; i++) {
    y += bright * (Math.random() * 2 - 1 - y)
    d[i] = y
    peak = Math.max(peak, Math.abs(y))
  }
  for (let i = 0; i < excitation; i++) d[i] /= peak
  const at = (x: number) => {
    const j = Math.floor(x)
    const f = x - j
    return d[j] * (1 - f) + d[j + 1] * f
  }
  for (let i = excitation; i < d.length; i++) {
    const x = i - period
    d[i] = 0.4985 * (at(x) + at(x - 1))
  }
  plucks.set(key, b)
  return b
}

export function pluck(midi: number, velocity: number, bright: number, delay = 0) {
  const source = ctx.createBufferSource()
  source.buffer = pluckBuffer(midi, bright)
  const gain = ctx.createGain()
  gain.gain.value = velocity
  const pan = ctx.createStereoPanner()
  pan.pan.value = (Math.random() - 0.5) * 0.6
  source.connect(gain).connect(pan).connect(bus)
  source.start(ctx.currentTime + delay)
}

// A low bed that never stops once started, so the music doesn't fall silent
// between steps. Its notes glide to wherever they're asked to go.
let droneVoices: OscillatorNode[] | null = null
export function drone(root: number, fifth: number) {
  const notes = [root, root, fifth]
  if (droneVoices) {
    droneVoices.forEach((o, i) => o.frequency.setTargetAtTime(mtof(notes[i]), ctx.currentTime, 0.6))
    return
  }
  const t = ctx.currentTime
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0, t)
  gain.gain.linearRampToValueAtTime(0.06, t + 6)
  const filter = ctx.createBiquadFilter()
  filter.frequency.value = 260
  filter.Q.value = 2
  // A slow sweep keeps it breathing.
  const sweep = ctx.createOscillator()
  sweep.frequency.value = 0.07
  const sweepDepth = ctx.createGain()
  sweepDepth.gain.value = 110
  sweep.connect(sweepDepth).connect(filter.frequency)
  sweep.start(t)
  filter.connect(gain).connect(bus)
  droneVoices = notes.map((m, i) => {
    const o = ctx.createOscillator()
    o.type = 'sawtooth'
    o.frequency.value = mtof(m)
    o.detune.value = [-5, 5, 0][i]
    o.connect(filter)
    o.start(t)
    return o
  })
}

// Detuned saws swelling in and fading out over `duration` seconds.
export function pad(midis: number[], duration: number, velocity: number) {
  const t = ctx.currentTime
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0, t)
  gain.gain.linearRampToValueAtTime(velocity, t + duration * 0.4)
  gain.gain.setTargetAtTime(0, t + duration, 0.8)
  gain.connect(padFilter)
  for (const midi of midis) {
    for (const detune of [-7, 7]) {
      const o = ctx.createOscillator()
      o.type = 'sawtooth'
      o.frequency.value = mtof(midi)
      o.detune.value = detune
      o.connect(gain)
      o.start(t)
      o.stop(t + duration + 4)
    }
  }
}
