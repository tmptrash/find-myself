import { createSeededRandom } from './seeded-random.js'
import * as Samples from './sound-samples.js'
//
// Little hard jaws clapping shut (the forest's apple bug eating), a few takes
// of it made once an audio context and played as recorded ones are
// (sound-takes.js). The edges meet: a tick of the touch (TOUCH) and the jaws
// ringing for a few milliseconds, as horn does (RING: its tones over the
// lowest, how long and how loud each), with the small hollow of the mouth
// closing under them (HOLLOW). They never meet all along at once: the other
// side comes down a moment later, higher and weaker (SECOND). Then the piece
// between them gives, a few faint crumbs of a crunch (CRUMB).
//
const VARIANTS = 6
const LONG = 0.11
const SEED = 7307
const TOUCH = { hz: 3100, q: 1.1, decay: 0.003, loud: 0.5 }
const RING = { hz: { least: 1080, range: 300 }, tones: [{ over: 1, decay: 0.0085, loud: 0.5 }, { over: 1.63, decay: 0.006, loud: 0.4 }, { over: 2.52, decay: 0.004, loud: 0.3 }] }
const HOLLOW = { hz: { least: 560, range: 130 }, glide: -0.12, decay: 0.01, loud: 0.26 }
const SECOND = { after: { least: 0.018, range: 0.01 }, over: 1.14, loud: 0.5 }
const CRUMB = { count: { least: 2, range: 3 }, from: 0.036, within: 0.045, hz: { least: 1500, range: 1500 }, q: 2.4, decay: 0.0045, loud: { least: 0.05, range: 0.09 } }
//
// The takes of each audio context.
//
const madeFor = new WeakMap()

/**
 * The claps for an audio context, made the first time they are asked for.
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
  const hz = Samples.pick(rng, RING.hz)
  addMeeting(data, ctx.sampleRate, rng, { at: 0, hz, loud: 1 })
  addMeeting(data, ctx.sampleRate, rng, { at: Samples.pick(rng, SECOND.after), hz: hz * SECOND.over, loud: SECOND.loud })
  Samples.addBubble(data, ctx.sampleRate, { at: 0, hz: Samples.pick(rng, HOLLOW.hz), glide: HOLLOW.glide, decay: HOLLOW.decay, loud: HOLLOW.loud })
  addCrumbs(data, ctx.sampleRate, rng)
  return buffer
}
//
// The jaws' edges meeting on one side.
//
function addMeeting(data, rate, rng, { at, hz, loud }) {
  Samples.addCrunch(data, rate, rng, { ...TOUCH, at, loud: TOUCH.loud * loud })
  RING.tones.forEach(tone => Samples.addBubble(data, rate, { at, hz: hz * tone.over, glide: 0, decay: tone.decay, loud: tone.loud * loud }))
}
function addCrumbs(data, rate, rng) {
  const count = Math.floor(Samples.pick(rng, CRUMB.count))
  for (let n = 0; n < count; n++) {
    Samples.addCrunch(data, rate, rng, { at: CRUMB.from + rng() * CRUMB.within, hz: Samples.pick(rng, CRUMB.hz), q: CRUMB.q, decay: CRUMB.decay, loud: Samples.pick(rng, CRUMB.loud) })
  }
}
