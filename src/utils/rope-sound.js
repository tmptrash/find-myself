import { createSeededRandom } from './seeded-random.js'
import * as Samples from './sound-samples.js'
//
// A rope thrown out and pulled up short (the forest's apple bug shooting its
// tongue), a few takes of it made once an audio context and played as recorded
// ones are (sound-takes.js). It swishes through the air (SWISH): noise through a
// band that climbs as it speeds up, beating as the twist of its strands turns
// (TWIST: its beats quicken). At TAUT.at s it runs out and is jerked tight: a
// dull thud with no ring, a slap of fibre on it. Then its strands creak against
// one another (CREAK): a run of dry little grains, slowing as they settle.
//
const VARIANTS = 6
const LONG = 0.34
const SEED = 5227
const SWISH = { least: 380, climb: 1150, q: 1.5, spread: 0.12, end: 0.03, loud: 0.95 }
const TWIST = { from: 34, to: 78, deep: 0.6 }
const TAUT = { at: 0.09, hz: { least: 118, range: 34 }, glide: -0.35, decay: 0.014, loud: 0.17, slap: { least: 620, range: 220 }, slapQ: 1.1, slapDecay: 0.01, slapLoud: 0.75 }
const CREAK = { from: 0.014, count: { least: 8, range: 4 }, gap: 0.0075, slower: 1.13, uneven: 0.35, hz: { least: 760, range: 420 }, q: 5, decay: 0.0035, loud: 1.1, fade: 0.88 }
const TAU = Math.PI * 2
//
// The takes of each audio context.
//
const madeFor = new WeakMap()

/**
 * The rope's throws for an audio context, made the first time they are asked for.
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
  addSwish(data, ctx.sampleRate, rng)
  Samples.addBubble(data, ctx.sampleRate, { at: TAUT.at, hz: Samples.pick(rng, TAUT.hz), glide: TAUT.glide, decay: TAUT.decay, loud: TAUT.loud })
  Samples.addCrunch(data, ctx.sampleRate, rng, { at: TAUT.at, hz: Samples.pick(rng, TAUT.slap), q: TAUT.slapQ, decay: TAUT.slapDecay, loud: TAUT.slapLoud })
  addCreak(data, ctx.sampleRate, rng)
  return buffer
}
//
// The rope in the air: louder and higher till it is taut, then gone within
// SWISH.end s.
//
function addSwish(data, rate, rng) {
  const high = 1 + (rng() * 2 - 1) * SWISH.spread
  const band = Samples.createBand(SWISH.least * high, SWISH.q, rate)
  let turn = rng() * TAU
  for (let i = 0; i < (TAUT.at + SWISH.end) * rate; i++) {
    const at = i / rate
    const out = Math.min(1, at / TAUT.at)
    const left = Math.min(1, 1 - (at - TAUT.at) / SWISH.end)
    turn += TAU * (TWIST.from + (TWIST.to - TWIST.from) * out) / rate
    Samples.tuneBand(band, (SWISH.least + SWISH.climb * out * out) * high, rate)
    const beat = 1 - TWIST.deep * (1 + Math.sin(turn)) / 2
    data[i] += Samples.throughBand(band, rng() * 2 - 1) * Math.sin(Math.PI / 2 * out) ** 2 * left * beat * SWISH.loud
  }
}
//
// The strands creaking: grains of one voice, each a little later than the last
// one was, each weaker.
//
function addCreak(data, rate, rng) {
  const count = Math.floor(Samples.pick(rng, CREAK.count))
  const hz = Samples.pick(rng, CREAK.hz)
  let at = TAUT.at + CREAK.from
  for (let n = 0; n < count; n++) {
    Samples.addCrunch(data, rate, rng, { at, hz, q: CREAK.q, decay: CREAK.decay, loud: CREAK.loud * CREAK.fade ** n })
    at += CREAK.gap * CREAK.slower ** n * (1 + (rng() * 2 - 1) * CREAK.uneven)
  }
}
