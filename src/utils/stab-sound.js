import { createSeededRandom } from './seeded-random.js'
import * as Samples from './sound-samples.js'
//
// A spike run into the ground (the forest's Valera stabbing its tail in), a few
// takes of it made once an audio context and played as recorded ones are
// (sound-takes.js). A short hiss through the air (HISS), higher and louder till
// it hits at HIT s: a dull knock of the earth (THUD), and the soil it parts, grains
// of it one after another, each lower and weaker (SOIL).
//
const VARIANTS = 4
const LONG = 0.34
const SEED = 6151
const HIT = 0.07
const HISS = { least: 700, climb: 1500, q: 1.3, end: 0.012, loud: 0.3 }
const THUD = { hz: { least: 78, range: 22 }, glide: -0.35, decay: 0.035, loud: 0.75 }
const SOIL = { count: 7, gap: 0.013, slower: 1.25, uneven: 0.35, hz: 1100, falls: 0.82, q: 1.1, decay: 0.014, loud: 0.5, fade: 0.76 }
const madeFor = new WeakMap()

/**
 * The stabs for an audio context, made the first time they are asked for.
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
  const rate = ctx.sampleRate
  const buffer = ctx.createBuffer(1, Math.ceil(LONG * rate), rate)
  const data = buffer.getChannelData(0)
  addHiss(data, rate, rng)
  Samples.addBubble(data, rate, { at: HIT, hz: Samples.pick(rng, THUD.hz), glide: THUD.glide, decay: THUD.decay, loud: THUD.loud })
  addSoil(data, rate, rng)
  return buffer
}
//
// Through the air: gone HISS.end s after the hit.
//
function addHiss(data, rate, rng) {
  const band = Samples.createBand(HISS.least, HISS.q, rate)
  for (let i = 0; i < (HIT + HISS.end) * rate; i++) {
    const at = i / rate
    const on = Math.min(1, at / HIT)
    const left = Math.min(1, 1 - (at - HIT) / HISS.end)
    Samples.tuneBand(band, HISS.least + HISS.climb * on * on, rate)
    data[i] += Samples.throughBand(band, rng() * 2 - 1) * on * on * left * HISS.loud
  }
}
function addSoil(data, rate, rng) {
  let at = HIT
  let { gap, hz, loud } = SOIL
  for (let i = 0; i < SOIL.count; i++) {
    const uneven = 1 + (rng() * 2 - 1) * SOIL.uneven
    Samples.addCrunch(data, rate, rng, { at, hz: hz * uneven, q: SOIL.q, decay: SOIL.decay, loud: loud * uneven })
    at += gap * uneven
    gap *= SOIL.slower
    hz *= SOIL.falls
    loud *= SOIL.fade
  }
}
