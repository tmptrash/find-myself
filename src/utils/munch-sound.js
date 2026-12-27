import { createSeededRandom } from './seeded-random.js'
import * as Samples from './sound-samples.js'
//
// Meat chewed in a mouth full of water (the cave's newts), a few takes of it
// made once an audio context and played as recorded ones are
// (sound-takes.js), the recorded squelch over them (cave-sound.js playMunch).
// The jaws press the soft meat (SQUASH): low noise through two bands, as a
// mouth has, gliding up as it is squeezed and down again, torn by the water
// (GARGLE: its loudness jumps so many times a second, nearly to nothing).
// All along the water runs round the mouth in bubbles, low and full (WATER),
// and fine spit bursts among them (SPIT). Then the lips part (PART.at s on)
// with a smack: a deep pop of sucked-in air and a short wet hiss after it.
//
const VARIANTS = 8
const LONG = 0.17
const SEED = 4013
const SQUASH = { long: { least: 0.07, range: 0.025 }, low: { least: 190, range: 90 }, up: 330, over: 2.9, q: 2.2, highQ: 3.4, high: 0.4, loud: 0.6 }
const GARGLE = { hz: { least: 60, range: 60 }, least: 0.04, ease: 0.003 }
const PART = { at: { least: 0.08, range: 0.02 }, pop: { least: 250, range: 130 }, glide: 2.2, decay: 0.012, loud: 0.6, hiss: { least: 1100, range: 500 }, hissQ: 1.8, hissDecay: 0.014, hissLoud: 0.34 }
const WATER = { count: { least: 3, range: 3 }, from: 0.01, within: 0.09, hz: { least: 230, range: 520 }, glide: 1.1, decay: { least: 0.008, range: 0.008 }, loud: { least: 0.14, range: 0.24 } }
const SPIT = { count: { least: 3, range: 4 }, from: 0.015, within: 0.11, hz: { least: 800, range: 1500 }, glide: 0.7, decay: { least: 0.004, range: 0.006 }, loud: { least: 0.05, range: 0.12 } }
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
  addBubbles(data, ctx.sampleRate, rng, WATER)
  addBubbles(data, ctx.sampleRate, rng, SPIT)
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
function addBubbles(data, rate, rng, bubbles) {
  const count = Math.floor(Samples.pick(rng, bubbles.count))
  for (let n = 0; n < count; n++) {
    Samples.addBubble(data, rate, { at: bubbles.from + rng() * bubbles.within, hz: Samples.pick(rng, bubbles.hz), glide: bubbles.glide, decay: Samples.pick(rng, bubbles.decay), loud: Samples.pick(rng, bubbles.loud) })
  }
}
