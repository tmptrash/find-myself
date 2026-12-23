import { CFG } from '../cfg.js'
import * as BootLoader from './boot-loader.js'
import { createSeededRandom } from './seeded-random.js'
import * as Sound from './sound.js'
import gateUrl from './loader-gate.js?worker&url'
//
// What is heard under the loader, by whose eye is on it: the forest's, dry
// bark rubbed and crunching, the cave's, a heavy stone dragged over the soil —
// only while the loader's stalk grows, the louder the faster, silent while it
// stands. The page
// is busy for seconds while a level is baked, so nothing is timed by it: all
// the sounds of AHEAD_SEC are handed to the audio clock at once as the loader
// comes up, and what is left of them is faded out as it goes; the stalk's
// growth opens and shuts a gate on them in the audio thread (loader-gate.js),
// told of it by whoever draws the loader. A page with no audio worklet (not
// served safely) shuts them itself, a frame at a time (HOLD_SEC, EASE_SEC as
// the gate's).
//
// Each is made ahead as a few short takes (VARIANTS a section, once an audio
// context), played `gap` s apart, `rate` of their own speed. With a `tone`,
// all of them go through a low-pass whose edge wanders between those Hz, on
// to another every `every` s: the rubbing turns duller and brighter.
//
const AHEAD_SEC = 60
const VARIANTS = 6
const FIRST_AT = 0.1
const LOUD = { least: 0.5, range: 0.5 }
const FADE_OUT_SEC = 0.25
const GATE = 'loader-gate'
const GATE_GONE_MS = 400
const HOLD_SEC = 0.15
const EASE_SEC = 0.045
const SEED = 7919
const TAU = Math.PI * 2
const LEVELS = {
  forest: { make: makeRub, volume: CFG.audio.sfx.loaderBark, long: 0.9, gap: { least: 0.3, range: 0.3 }, rate: { least: 0.7, range: 0.6 }, tone: { least: 1600, range: 5200, every: { least: 0.7, range: 1.6 } } },
  cave: { make: makeScrape, volume: CFG.audio.sfx.loaderScrape, long: 1.7, gap: { least: 0.8, range: 0.4 }, rate: { least: 0.88, range: 0.24 } }
}
//
// The bark: something dry rubbed along it. It goes from ridge to ridge, one
// every RIDGE s or so — the faster the stroke goes, the closer —, each a
// crunch of noise (its own band, HZ, sharp to CRISP) gone in a few ms, most
// faint and a few loud (LOUD_POW); between them rasps a thin hiss (RASP), and
// here and there a flake of bark breaks off (FLAKE: lower, louder, longer). A
// stroke swells and dies away, some in two pulls (HEAVES).
//
const RIDGE = { least: 0.005, range: 0.017 }
const SLOWEST = 0.3
const HZ = { least: 1100, range: 3200 }
const CRISP = 1.6
const DECAY = { least: 0.0012, range: 0.0042 }
const RIDGE_LOUD = 1.5
const LOUD_POW = 2.2
const DECAYS_HEARD = 6
const RASP = { hz: 3400, q: 0.7, loud: 0.07 }
const FLAKE = { odds: 0.05, hz: 620, vary: { least: 0.7, range: 0.9 }, decay: 0.009, loud: 1.3 }
//
// The stone: a low grinding rumble (brown noise under RUMBLE.hz, brighter by
// RUMBLE.rise the faster it goes) under a band of gritty noise whose loudness
// jumps about every GRIT.hold s — sand and small stones crunching under its
// edge. It is dragged in HEAVES pulls, each swelling and dying away.
//
const RUMBLE = { hz: 220, rise: 160, loud: 0.9 }
const GRIT = { hz: 1500, q: 0.9, loud: 0.3, vary: 0.7, hold: 0.016 }
const HEAVES = { least: 1, range: 3 }
const HEAVE_DIP = 0.55
const BROWN_STEP = 0.02
const BROWN_GAIN = 3.5
//
// The takes of each audio context, a section.
//
const madeFor = new WeakMap()
//
// Each audio context's gate code, as it is brought in (true), or could not be.
//
const gateIn = new WeakMap()

/**
 * Starts watching the levels' loader (once a page).
 * @returns {Object} Loader sound inst
 */
export function create() {
  const inst = { gain: null, gate: null, sources: [], section: null }
  BootLoader.onLevelLoader(section => onLoader(inst, section))
  return inst
}
//
// The loader of a level of `section` came on the screen, or went (null).
//
function onLoader(inst, section) {
  stop(inst)
  inst.section = section
  LEVELS[section] && bringGate(Sound.sharedContext()).then(isIn => {
    inst.section === section && !inst.gain && start(inst, section, isIn)
  })
}
function bringGate(ctx) {
  gateIn.has(ctx) || gateIn.set(ctx, ctx.audioWorklet ? ctx.audioWorklet.addModule(gateUrl).then(() => true, () => false) : Promise.resolve(false))
  return gateIn.get(ctx)
}
function start(inst, section, isGateIn) {
  const ctx = Sound.sharedContext()
  const { volume, gap, tone } = LEVELS[section]
  const takes = takesOf(ctx, section)
  inst.gain = ctx.createGain()
  inst.gain.gain.value = volume
  inst.gate = isGateIn ? new AudioWorkletNode(ctx, GATE) : ctx.createGain()
  inst.gain.connect(inst.gate)
  inst.gate.connect(ctx.destination)
  isGateIn ? followGate(inst.gate) : followGain(inst.gate)
  const out = tone ? wanderingTone(inst.gain, tone) : inst.gain
  for (let at = FIRST_AT; at < AHEAD_SEC; at += pick(Math.random, gap)) {
    inst.sources.push(playTake(out, takes[Math.floor(Math.random() * takes.length)], LEVELS[section].rate, ctx.currentTime + at))
  }
}
function followGate(gate) {
  const { port1, port2 } = new MessageChannel()
  gate.port.postMessage({ port: port1 }, [port1])
  BootLoader.onGrowth(loud => gate.port.postMessage({ loud }), port2)
}
function followGain(gate) {
  const { port1, port2 } = new MessageChannel()
  gate.gain.value = 0
  port1.onmessage = event => openGain(gate, event.data)
  BootLoader.onGrowth(loud => openGain(gate, loud), port2)
}
function openGain({ gain, context }, loud) {
  gain.cancelScheduledValues(context.currentTime)
  gain.setTargetAtTime(loud, context.currentTime, EASE_SEC)
  gain.setTargetAtTime(0, context.currentTime + HOLD_SEC, EASE_SEC)
}
function wanderingTone(gain, { least, range, every }) {
  const ctx = gain.context
  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = pick(Math.random, { least, range })
  for (let at = 0; at < AHEAD_SEC; at += pick(Math.random, every)) filter.frequency.linearRampToValueAtTime(pick(Math.random, { least, range }), ctx.currentTime + at)
  filter.connect(gain)
  return filter
}
function playTake(out, buffer, rate, at) {
  const ctx = out.context
  const source = ctx.createBufferSource()
  const loud = ctx.createGain()
  source.buffer = buffer
  source.playbackRate.value = pick(Math.random, rate)
  loud.gain.value = pick(Math.random, LOUD)
  source.connect(loud)
  loud.connect(out)
  source.start(at)
  return source
}
function stop(inst) {
  const { gain, gate, sources } = inst
  if (!gain) return
  const now = gain.context.currentTime
  gain.gain.setValueAtTime(gain.gain.value, now)
  gain.gain.linearRampToValueAtTime(0, now + FADE_OUT_SEC)
  sources.forEach(source => source.stop(now + FADE_OUT_SEC))
  setTimeout(letGate, GATE_GONE_MS, gate)
  inst.gain = null
  inst.gate = null
  inst.sources = []
}
//
// The gate gone, once all it let through has faded out.
//
function letGate(gate) {
  gate.port?.postMessage({ end: true })
  gate.disconnect()
}
function takesOf(ctx, section) {
  const made = madeFor.get(ctx) ?? {}
  madeFor.set(ctx, made)
  if (made[section]) return made[section]
  const rng = createSeededRandom(SEED)
  const { make, long } = LEVELS[section]
  made[section] = Array.from({ length: VARIANTS }, () => {
    const buffer = ctx.createBuffer(1, Math.ceil(long * ctx.sampleRate), ctx.sampleRate)
    make(buffer.getChannelData(0), ctx.sampleRate, rng)
    return buffer
  })
  return made[section]
}
function makeRub(data, rate, rng) {
  const pulls = Math.floor(pick(rng, HEAVES))
  const rasp = createBand(RASP.hz, RASP.q, rate)
  const long = data.length / rate
  for (let i = 0; i < data.length; i++) data[i] = throughBand(rasp, rng() * 2 - 1) * RASP.loud * heaveAt(i / data.length, pulls)
  for (let at = 0; at < long;) {
    const pace = heaveAt(at / long, pulls)
    const isFlake = rng() < FLAKE.odds
    addCrunch(data, rate, rng, {
      at,
      hz: isFlake ? FLAKE.hz * pick(rng, FLAKE.vary) : pick(rng, HZ),
      decay: isFlake ? FLAKE.decay : pick(rng, DECAY),
      loud: (isFlake ? FLAKE.loud : RIDGE_LOUD * rng() ** LOUD_POW) * pace
    })
    at += pick(rng, RIDGE) / Math.max(SLOWEST, pace)
  }
}
//
// One ridge caught and let go: a band of noise dying out.
//
function addCrunch(data, rate, rng, { at, hz, decay, loud }) {
  const from = Math.floor(at * rate)
  const long = Math.min(data.length - from, Math.ceil(decay * DECAYS_HEARD * rate))
  const band = createBand(hz, CRISP, rate)
  for (let i = 0; i < long; i++) data[from + i] += throughBand(band, rng() * 2 - 1) * loud * Math.exp(-i / rate / decay)
}
function createBand(hz, q, rate) {
  return { low: 0, mid: 0, step: 2 * Math.sin(Math.PI * hz / rate), damp: 1 / q }
}
function throughBand(band, x) {
  band.low += band.step * band.mid
  band.mid += band.step * (x - band.low - band.mid * band.damp)
  return band.mid
}
function makeScrape(data, rate, rng) {
  const heaves = Math.floor(pick(rng, HEAVES))
  const hold = Math.ceil(GRIT.hold * rate)
  const band = createBand(GRIT.hz, GRIT.q, rate)
  let brown = 0
  let rumble = 0
  let grit = 1
  for (let i = 0; i < data.length; i++) {
    const pace = heaveAt(i / data.length, heaves)
    brown = (brown + (rng() * 2 - 1) * BROWN_STEP) / (1 + BROWN_STEP)
    rumble += (brown * BROWN_GAIN - rumble) * (1 - Math.exp(-TAU * (RUMBLE.hz + RUMBLE.rise * pace) / rate))
    i % hold === 0 && (grit = 1 + (rng() * 2 - 1) * GRIT.vary)
    data[i] = (rumble * RUMBLE.loud + throughBand(band, rng() * 2 - 1) * GRIT.loud * grit) * pace
  }
}
//
// How fast the stone, or what is rubbed along the bark, goes at a share of the way (0 … 1): up from rest and
// back to it, sagging between one pull and the next.
//
function heaveAt(u, heaves) {
  return Math.sin(Math.PI * u) * (1 - HEAVE_DIP * (0.5 + 0.5 * Math.cos(TAU * heaves * u)))
}
function pick(rng, { least, range }) {
  return least + rng() * range
}
