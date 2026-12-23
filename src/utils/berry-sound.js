import { createSeededRandom } from './seeded-random.js'
import * as Samples from './sound-samples.js'
//
// Ripe berries squashed (the forest's apple bug eating), a few takes of it
// made once an audio context and played as recorded ones are
// (sound-takes.js). A berry's skin holds, then gives with a soft low pup
// (SKIN); its pulp is pressed out: noise through a smooth band, swelling in
// and sinking as there is less of it left (PULP); and juice comes out in tiny
// drops, thick at first and then fewer (JUICE). It is a short bite: one berry,
// or two right after one another, the second weaker (BERRIES). Nothing in it is
// hard or sharp: no click, no hiss.
//
const VARIANTS = 6
const LONG = 0.13
const SEED = 9181
const BERRIES = { count: { least: 1, range: 2 }, gap: { least: 0.016, range: 0.012 }, fade: 0.68 }
const SKIN = { hz: { least: 290, range: 130 }, glide: 0.7, decay: 0.011, loud: 0.3 }
const PULP = { long: { least: 0.05, range: 0.018 }, from: { least: 950, range: 250 }, sink: 0.5, q: 1.9, swell: 0.18, loud: 0.34 }
const JUICE = { count: { least: 5, range: 3 }, within: 0.045, hz: { least: 650, range: 1150 }, glide: 0.6, decay: { least: 0.0025, range: 0.003 }, loud: { least: 0.05, range: 0.13 } }
//
// The takes of each audio context.
//
const madeFor = new WeakMap()

/**
 * The squashed mouthfuls for an audio context, made the first time they are asked for.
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
  const count = Math.floor(Samples.pick(rng, BERRIES.count))
  let at = 0
  for (let n = 0; n < count; n++) {
    addBerry(data, ctx.sampleRate, rng, at, BERRIES.fade ** n)
    at += Samples.pick(rng, BERRIES.gap)
  }
  return buffer
}
function addBerry(data, rate, rng, at, loud) {
  addPulp(data, rate, rng, at, loud)
  Samples.addBubble(data, rate, { at, hz: Samples.pick(rng, SKIN.hz), glide: SKIN.glide, decay: SKIN.decay, loud: SKIN.loud * loud })
  const drops = Math.floor(Samples.pick(rng, JUICE.count))
  for (let n = 0; n < drops; n++) {
    Samples.addBubble(data, rate, { at: at + rng() ** 2 * JUICE.within, hz: Samples.pick(rng, JUICE.hz), glide: JUICE.glide, decay: Samples.pick(rng, JUICE.decay), loud: Samples.pick(rng, JUICE.loud) * loud })
  }
}
//
// The pulp pressed out: loudest PULP.swell of the way through, its band sinking
// by PULP.sink of itself.
//
function addPulp(data, rate, rng, at, loud) {
  const long = Samples.pick(rng, PULP.long)
  const hz = Samples.pick(rng, PULP.from)
  const from = Math.floor(at * rate)
  const count = Math.min(data.length - from, Math.ceil(long * rate))
  const band = Samples.createBand(hz, PULP.q, rate)
  for (let i = 0; i < count; i++) {
    const share = i / rate / long
    const press = share < PULP.swell ? Math.sin(Math.PI / 2 * share / PULP.swell) : Math.cos(Math.PI / 2 * (share - PULP.swell) / (1 - PULP.swell))
    Samples.tuneBand(band, hz * (1 - PULP.sink * share), rate)
    data[from + i] += Samples.throughBand(band, rng() * 2 - 1) * press * press * PULP.loud * loud
  }
}
