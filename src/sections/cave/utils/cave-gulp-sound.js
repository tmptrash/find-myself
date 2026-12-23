import { createSeededRandom } from '../../../utils/seeded-random.js'
import * as Samples from '../../../utils/sound-samples.js'
//
// The lurker's slimy throat drawing the hero in, a few takes of a gulp made
// once an audio context and played as recorded ones are (sound-takes.js).
// Nothing in it knocks or rasps: no tone falls (a drum's does), no noise is
// broken up fast. It is short and muffled, heard through the thick of its neck:
// a few low round bubbles running into each other (GLUGS), each swelling in
// softly and sliding up a little as it closes, the chain itself climbing and
// sinking back by `arch`; a faint small one or two among them (FROTH); and under
// them a low smooth band of noise, the wet skin sucking at him (SUCK), swaying
// slowly. The last gulp is longer and lower, and one slow bubble comes up after it.
//
const SEED = 6151
const VARIANTS = 5
const LAST_VARIANTS = 2
const TAIL = 0.06
const GULP = { long: 0.13, pitch: 1, glugs: 3, froth: 1, after: 0 }
const LAST = { long: 0.22, pitch: 0.82, glugs: 4, froth: 2, after: 1 }
const GLUGS = { hz: { least: 215, range: 50 }, arch: 0.4, glide: { least: 0.3, range: 0.25 }, long: { least: 0.065, range: 0.02 }, off: 0.008, loud: { least: 0.26, range: 0.08 }, over: 0.08 }
const FROTH = { hz: { least: 480, range: 260 }, glide: { least: 0.3, range: 0.3 }, long: { least: 0.028, range: 0.016 }, loud: { least: 0.03, range: 0.03 } }
const SUCK = { low: 300, up: 260, q: 3, sway: { least: 9, range: 5 }, swayBy: 0.35, loud: 0.13 }
const AFTER = { gap: { least: 0.03, range: 0.03 }, hz: { least: 260, range: 80 }, glide: { least: 0.4, range: 0.3 }, long: { least: 0.05, range: 0.03 }, loud: { least: 0.1, range: 0.06 } }
const TAU = Math.PI * 2
//
// The takes of each audio context.
//
const madeFor = new WeakMap()

/**
 * The gulps for an audio context, made the first time they are asked for.
 * @param {AudioContext} ctx - The shared audio context
 * @returns {{gulp: Object, last: Object}} Takes to play with Takes.play: a gulp's, the last one's
 */
export function create(ctx) {
  const made = madeFor.get(ctx)
  if (made) return made
  const rng = createSeededRandom(SEED)
  const inst = { gulp: makeTakes(ctx, rng, GULP, VARIANTS), last: makeTakes(ctx, rng, LAST, LAST_VARIANTS) }
  madeFor.set(ctx, inst)
  return inst
}

function makeTakes(ctx, rng, kind, count) {
  return { buffers: Array.from({ length: count }, makeTake.bind(null, ctx, rng, kind)), last: -1 }
}
function makeTake(ctx, rng, kind) {
  const rate = ctx.sampleRate
  const afterLong = kind.after * (AFTER.gap.least + AFTER.gap.range) + (kind.after && AFTER.long.least + AFTER.long.range)
  const buffer = ctx.createBuffer(1, Math.ceil((kind.long + TAIL + afterLong) * rate), rate)
  const data = buffer.getChannelData(0)
  addSuck(data, rate, rng, kind)
  addGlugs(data, rate, rng, kind)
  addFroth(data, rate, rng, kind)
  addAfter(data, rate, rng, kind)
  return buffer
}
function addGlugs(data, rate, rng, { long, pitch, glugs }) {
  const base = Samples.pick(rng, GLUGS.hz) * pitch
  for (let n = 0; n < glugs; n++) {
    const share = n / (glugs - 1)
    const press = Math.sin(Math.PI * share)
    const hz = base * (1 + GLUGS.arch * press)
    const glug = { at: share * (long - GLUGS.long.least) + rng() * GLUGS.off, hz, glide: Samples.pick(rng, GLUGS.glide), long: Samples.pick(rng, GLUGS.long) / pitch, loud: Samples.pick(rng, GLUGS.loud) }
    addRound(data, rate, glug)
    addRound(data, rate, { ...glug, hz: hz * 2, loud: glug.loud * GLUGS.over })
  }
}
function addFroth(data, rate, rng, { long, pitch, froth }) {
  for (let n = 0; n < froth; n++) {
    addRound(data, rate, { at: rng() * long, hz: Samples.pick(rng, FROTH.hz) * pitch, glide: Samples.pick(rng, FROTH.glide), long: Samples.pick(rng, FROTH.long), loud: Samples.pick(rng, FROTH.loud) })
  }
}
function addSuck(data, rate, rng, { long, pitch }) {
  const band = Samples.createBand(SUCK.low * pitch, SUCK.q, rate)
  const sway = Samples.pick(rng, SUCK.sway)
  const from = rng() * TAU
  for (let i = 0; i < long * rate; i++) {
    const at = i / rate
    const press = Math.sin(Math.PI * at / long) ** 2
    Samples.tuneBand(band, (SUCK.low + SUCK.up * press) * pitch, rate)
    data[i] += Samples.throughBand(band, rng() * 2 - 1) * press * (1 - SUCK.swayBy * (1 + Math.sin(from + at * sway * TAU)) / 2) * SUCK.loud
  }
}
function addAfter(data, rate, rng, { long, pitch, after }) {
  let at = long
  for (let n = 0; n < after; n++) {
    at += Samples.pick(rng, AFTER.gap)
    addRound(data, rate, { at, hz: Samples.pick(rng, AFTER.hz) * pitch, glide: Samples.pick(rng, AFTER.glide), long: Samples.pick(rng, AFTER.long), loud: Samples.pick(rng, AFTER.loud) })
  }
}
//
// A round bubble: a tone swelling in and out with no edge at either end,
// higher by `glide` of itself when it closes.
//
function addRound(data, rate, { at, hz, glide, long, loud }) {
  const from = Math.floor(at * rate)
  const count = Math.min(data.length - from, Math.ceil(long * rate))
  let turn = 0
  for (let i = 0; i < count; i++) {
    const share = i / rate / long
    turn += TAU * hz * (1 + glide * share * share) / rate
    data[from + i] += Math.sin(turn) * Math.sin(Math.PI * share) ** 2 * loud
  }
}
