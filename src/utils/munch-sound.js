import { createSeededRandom } from './seeded-random.js'
import * as Samples from './sound-samples.js'
//
// Wet munching with the mouth open (the forest's apple bug, the cave's newts), a few takes of it made once an audio
// context and played as recorded ones are (sound-takes.js). The jaws come
// shut on something juicy (SQUASH): noise through two bands, as a mouth has,
// gliding up as it is squeezed and down again, broken up by the juice (GARGLE:
// its loudness jumps so many times a second). Then the lips part (PART.at s
// on) with a smack: a pop of sucked-in air and a short hiss after it. All
// along, bubbles of spit burst (SPIT).
//
const VARIANTS = 6
const LONG = 0.3
const SEED = 4013
const SQUASH = { long: { least: 0.11, range: 0.04 }, low: { least: 340, range: 120 }, up: 520, over: 2.7, q: 3.2, highQ: 4.5, high: 0.55, loud: 0.62 }
const GARGLE = { hz: { least: 70, range: 60 }, least: 0.15, ease: 0.0025 }
const PART = { at: { least: 0.135, range: 0.03 }, pop: { least: 380, range: 170 }, glide: 1.5, decay: 0.012, loud: 0.62, hiss: { least: 1500, range: 700 }, hissQ: 2.2, hissDecay: 0.014, hissLoud: 0.5 }
const SPIT = { count: { least: 5, range: 5 }, from: 0.02, within: 0.21, hz: { least: 520, range: 1300 }, glide: 0.8, decay: { least: 0.004, range: 0.007 }, loud: { least: 0.08, range: 0.22 } }
//
// The takes of each audio context.
//
const madeFor = new WeakMap()

/**
 * The munches for an audio context, made the first time they are asked for.
 * @param {AudioContext} ctx - The shared audio context
 * @returns {{buffers: Array<AudioBuffer>, last: number}} Takes to play with Takes.play
 */
export function create(ctx) {
  const made = madeFor.get(ctx)
  if (made) return made
  const rng = createSeededRandom(SEED)
  const inst = { buffers: Array.from({ length: VARIANTS }, makeTake.bind(null, ctx, rng)), last: -1 }
  madeFor.set(ctx, inst)
  return inst
}

function makeTake(ctx, rng) {
  const buffer = ctx.createBuffer(1, Math.ceil(LONG * ctx.sampleRate), ctx.sampleRate)
  const data = buffer.getChannelData(0)
  addSquash(data, ctx.sampleRate, rng)
  addSmack(data, ctx.sampleRate, rng)
  addSpit(data, ctx.sampleRate, rng)
  return buffer
}
function addSquash(data, rate, rng) {
  const long = Samples.pick(rng, SQUASH.long)
  const low = Samples.pick(rng, SQUASH.low)
  const throat = Samples.createBand(low, SQUASH.q, rate)
  const lips = Samples.createBand(low * SQUASH.over, SQUASH.highQ, rate)
  const ease = 1 - Math.exp(-1 / (GARGLE.ease * rate))
  let wet = 0
  let goal = 1
  let next = 0
  for (let i = 0; i < long * rate; i++) {
    const at = i / rate
    if (at >= next) {
      goal = GARGLE.least + (1 - GARGLE.least) * rng()
      next = at + 1 / Samples.pick(rng, GARGLE.hz)
    }
    wet += (goal - wet) * ease
    const press = Math.sin(Math.PI * at / long)
    const hz = low + SQUASH.up * press
    Samples.tuneBand(throat, hz, rate)
    Samples.tuneBand(lips, hz * SQUASH.over, rate)
    const noise = rng() * 2 - 1
    data[i] += (Samples.throughBand(throat, noise) + Samples.throughBand(lips, noise) * SQUASH.high) * wet * press * SQUASH.loud
  }
}
function addSmack(data, rate, rng) {
  const at = Samples.pick(rng, PART.at)
  Samples.addBubble(data, rate, { at, hz: Samples.pick(rng, PART.pop), glide: PART.glide, decay: PART.decay, loud: PART.loud })
  Samples.addCrunch(data, rate, rng, { at, hz: Samples.pick(rng, PART.hiss), q: PART.hissQ, decay: PART.hissDecay, loud: PART.hissLoud })
}
function addSpit(data, rate, rng) {
  const count = Math.floor(Samples.pick(rng, SPIT.count))
  for (let n = 0; n < count; n++) {
    Samples.addBubble(data, rate, { at: SPIT.from + rng() * SPIT.within, hz: Samples.pick(rng, SPIT.hz), glide: SPIT.glide, decay: Samples.pick(rng, SPIT.decay), loud: Samples.pick(rng, SPIT.loud) })
  }
}
