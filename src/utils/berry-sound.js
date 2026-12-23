import { createSeededRandom } from './seeded-random.js'
import * as Samples from './sound-samples.js'
//
// A ripe berry squashed (the forest's apple bug eating), a few takes of it made
// once an audio context and played as recorded ones are (sound-takes.js). It is a
// short soft bite with the mouth shut: the berry's skin gives with a low pup
// (SKIN), its pulp is pressed out — noise through a low smooth band, swelling in
// and sinking as there is less of it left (PULP) —, and a drop or two of juice
// comes out (JUICE). Nothing in it is hard or sharp: no click, no hiss.
//
const VARIANTS = 6
const LONG = 0.08
const SEED = 9181
const SKIN = { at: 0.006, hz: { least: 210, range: 70 }, glide: 0.4, decay: 0.008, loud: 0.13 }
const PULP = { long: { least: 0.036, range: 0.01 }, from: { least: 520, range: 140 }, sink: 0.45, q: 1.3, swell: 0.4, loud: 0.3 }
const JUICE = { count: { least: 1, range: 2 }, from: 0.01, within: 0.018, hz: { least: 420, range: 320 }, glide: 0.4, decay: { least: 0.003, range: 0.002 }, loud: { least: 0.02, range: 0.03 } }
//
// The takes of each audio context.
//
const madeFor = new WeakMap()

/**
 * The squashed berries for an audio context, made the first time they are asked for.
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
  addPulp(data, ctx.sampleRate, rng)
  Samples.addBubble(data, ctx.sampleRate, { at: SKIN.at, hz: Samples.pick(rng, SKIN.hz), glide: SKIN.glide, decay: SKIN.decay, loud: SKIN.loud })
  addJuice(data, ctx.sampleRate, rng)
  return buffer
}
function addJuice(data, rate, rng) {
  const drops = Math.floor(Samples.pick(rng, JUICE.count))
  for (let n = 0; n < drops; n++) {
    Samples.addBubble(data, rate, { at: JUICE.from + rng() * JUICE.within, hz: Samples.pick(rng, JUICE.hz), glide: JUICE.glide, decay: Samples.pick(rng, JUICE.decay), loud: Samples.pick(rng, JUICE.loud) })
  }
}
//
// The pulp pressed out: loudest PULP.swell of the way through, its band sinking
// by PULP.sink of itself.
//
function addPulp(data, rate, rng) {
  const long = Samples.pick(rng, PULP.long)
  const hz = Samples.pick(rng, PULP.from)
  const count = Math.min(data.length, Math.ceil(long * rate))
  const band = Samples.createBand(hz, PULP.q, rate)
  for (let i = 0; i < count; i++) {
    const share = i / rate / long
    const press = share < PULP.swell ? Math.sin(Math.PI / 2 * share / PULP.swell) : Math.cos(Math.PI / 2 * (share - PULP.swell) / (1 - PULP.swell))
    Samples.tuneBand(band, hz * (1 - PULP.sink * share), rate)
    data[i] += Samples.throughBand(band, rng() * 2 - 1) * press * press * PULP.loud
  }
}
