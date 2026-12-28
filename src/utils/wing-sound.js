import { createSeededRandom } from './seeded-random.js'
import * as Samples from './sound-samples.js'
//
// One beat of a small bird's wings, a few takes of it made once an audio context.
// The stroke down is a soft low thud of air pushed off the wing (THUD), the air
// rushing round it (RUSH) and the rustle of its feathers, dry grains of it
// scattered over the stroke (FEATHERS). The stroke up, UP_AT s later, half a beat
// of the wings, is only a light swish: UP of the rush, higher, and fewer feathers,
// no thud. Beat after beat that is the quick flutter of a sparrow, two strokes to
// a beat, not one breath a beat.
//
const VARIANTS = 6
const LONG = 0.1
const SEED = 9173
const UP_AT = 0.051
const THUD = { hz: { least: 210, range: 90 }, q: 1.1, rise: 0.006, decay: 0.012, loud: 1.5 }
const RUSH = { hz: { least: 900, range: 350 }, falls: 0.55, q: 0.7, rise: 0.005, decay: 0.011, loud: 0.75 }
const UP = { hz: { least: 1700, range: 600 }, falls: 0.8, q: 0.8, rise: 0.007, decay: 0.007, loud: 0.26 }
const FEATHERS = { hz: { least: 2300, range: 3200 }, q: 1.1, decay: { least: 0.0012, range: 0.0026 }, loud: { least: 0.1, range: 0.3 } }
const DOWN_FEATHERS = { count: 9, from: 0.001, over: 0.026, share: 1 }
const UP_FEATHERS = { count: 4, from: UP_AT, over: 0.016, share: 0.5 }
const PEAK = 0.9
const DECAYS_HEARD = 6
const madeFor = new WeakMap()

/**
 * The takes for an audio context, made the first time they are asked for.
 * @param {AudioContext} ctx - The page's audio context
 * @returns {Array<AudioBuffer>} One beat each
 */
export function create(ctx) {
  const made = madeFor.get(ctx)
  if (made) return made
  const rng = createSeededRandom(SEED)
  const takes = Array.from({ length: VARIANTS }, makeTake.bind(null, ctx, rng))
  madeFor.set(ctx, takes)
  return takes
}

function makeTake(ctx, rng) {
  const rate = ctx.sampleRate
  const buffer = ctx.createBuffer(1, Math.ceil(LONG * rate), rate)
  const data = buffer.getChannelData(0)
  addStroke(data, rate, rng, 0, THUD)
  addStroke(data, rate, rng, 0, RUSH)
  addStroke(data, rate, rng, UP_AT, UP)
  addFeathers(data, rate, rng, DOWN_FEATHERS)
  addFeathers(data, rate, rng, UP_FEATHERS)
  const most = data.reduce((peak, one) => Math.max(peak, Math.abs(one)), 0)
  for (let i = 0; i < data.length; i++) data[i] *= PEAK / most
  return buffer
}
//
// Air pushed by the wing: a band of noise swelling and dying out, sinking to `falls` of its pitch as the wing slows down.
//
function addStroke(data, rate, rng, at, { hz, falls = 1, q, rise, decay, loud }) {
  const from = Math.floor(at * rate)
  const middle = Samples.pick(rng, hz)
  const band = Samples.createBand(middle, q, rate)
  const long = Math.min(data.length - from, Math.ceil((rise + decay * DECAYS_HEARD) * rate))
  for (let i = 0; i < long; i++) {
    const t = i / rate
    const share = t < rise ? Math.sin(t / rise * Math.PI / 2) : Math.exp((rise - t) / decay)
    Samples.tuneBand(band, middle * (falls + (1 - falls) * Math.exp(-t / decay)), rate)
    data[from + i] += Samples.throughBand(band, rng() * 2 - 1) * share * loud
  }
}
//
// Dry grains, the most and the loudest at the stroke's start.
//
function addFeathers(data, rate, rng, { count, from, over, share }) {
  for (let i = 0; i < count; i++) {
    const late = rng() * rng()
    Samples.addCrunch(data, rate, rng, {
      at: from + late * over,
      hz: Samples.pick(rng, FEATHERS.hz),
      q: FEATHERS.q,
      decay: Samples.pick(rng, FEATHERS.decay),
      loud: Samples.pick(rng, FEATHERS.loud) * share * (1 - late)
    })
  }
}
