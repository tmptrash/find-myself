import { createSeededRandom } from './seeded-random.js'
import * as Samples from './sound-samples.js'
//
// A soft rope thrown out and pulled up short (the forest's apple bug shooting its
// tongue), a few takes of it made once an audio context and played as recorded
// ones are (sound-takes.js). It swishes low through the air (SWISH): noise
// through a band that climbs a little as it speeds up, beating as the twist of
// its strands turns (TWIST: its beats quicken). At TAUT.at s it runs out: a
// muffled tug, and its strands rub a moment against one another (CREAK): a few
// dull grains, slowing as they settle.
//
const VARIANTS = 6
const LONG = 0.13
const SEED = 5227
const SWISH = { least: 260, climb: 280, q: 1.6, spread: 0.12, end: 0.03, loud: 0.55 }
const TWIST = { from: 34, to: 70, deep: 0.45 }
const TAUT = { at: 0.05, hz: { least: 130, range: 30 }, glide: -0.3, decay: 0.01, loud: 0.09 }
const CREAK = { from: 0.008, count: { least: 3, range: 2 }, gap: 0.009, slower: 1.15, uneven: 0.3, hz: { least: 430, range: 200 }, q: 3, decay: 0.004, loud: 0.3, fade: 0.7 }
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
