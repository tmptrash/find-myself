//
// Sounds written sample by sample into an audio buffer's data: the pieces
// the loader's sounds (loader-sound.js), the munching (munch-sound.js), the
// squashed berries (berry-sound.js), the thrown rope (rope-sound.js) and the
// lurker's gulps (cave-gulp-sound.js) are put together of. Everything is in Hz and seconds; `rate` is the buffer's
// sample rate, `rng` gives 0 … 1.
//
const TAU = Math.PI * 2
const DECAYS_HEARD = 6
const BUBBLE_RISE = 0.002

/**
 * A resonant band-pass noise is run through (throughBand).
 * @param {number} hz - Its middle
 * @param {number} q - How narrow it is
 * @param {number} rate - Sample rate
 * @returns {Object} Band
 */
export function createBand(hz, q, rate) {
  return { low: 0, mid: 0, step: bandStep(hz, rate), damp: 1 / q }
}

/**
 * Moves a band to another middle.
 * @param {Object} band - Band
 * @param {number} hz - Its middle
 * @param {number} rate - Sample rate
 */
export function tuneBand(band, hz, rate) {
  band.step = bandStep(hz, rate)
}

/**
 * One sample through a band.
 * @param {Object} band - Band
 * @param {number} x - The sample
 * @returns {number} What is left of it
 */
export function throughBand(band, x) {
  band.low += band.step * band.mid
  band.mid += band.step * (x - band.low - band.mid * band.damp)
  return band.mid
}

/**
 * Adds a crunch: a band of noise dying out from its first sample.
 * @param {Float32Array} data - The buffer's data
 * @param {number} rate - Sample rate
 * @param {function(): number} rng - Random source
 * @param {{at: number, hz: number, q: number, decay: number, loud: number}} crunch - When, its band, how fast it goes, how loud
 */
export function addCrunch(data, rate, rng, { at, hz, q, decay, loud }) {
  const from = Math.floor(at * rate)
  const long = lengthOf(data, rate, from, decay)
  const band = createBand(hz, q, rate)
  for (let i = 0; i < long; i++) data[from + i] += throughBand(band, rng() * 2 - 1) * loud * Math.exp(-i / rate / decay)
}

/**
 * Adds a bubble ringing in water: a tone gone in a moment, higher by `glide`
 * of itself within `decay` s, as it closes.
 * @param {Float32Array} data - The buffer's data
 * @param {number} rate - Sample rate
 * @param {{at: number, hz: number, glide: number, decay: number, loud: number}} bubble - When, its tone, how fast it goes, how loud
 */
export function addBubble(data, rate, { at, hz, glide, decay, loud }) {
  const from = Math.floor(at * rate)
  const long = lengthOf(data, rate, from, decay)
  let turn = 0
  for (let i = 0; i < long; i++) {
    const t = i / rate
    turn += TAU * hz * (1 + glide * Math.min(1, t / decay)) / rate
    data[from + i] += Math.sin(turn) * (1 - Math.exp(-t / BUBBLE_RISE)) * Math.exp(-t / decay) * loud
  }
}

/**
 * A random number of a span.
 * @param {function(): number} rng - Random source
 * @param {{least: number, range: number}} span - From `least`, `range` wide
 * @returns {number} One of it
 */
export function pick(rng, { least, range }) {
  return least + rng() * range
}

function bandStep(hz, rate) {
  return 2 * Math.sin(Math.PI * hz / rate)
}
function lengthOf(data, rate, from, decay) {
  return Math.min(data.length - from, Math.ceil(decay * DECAYS_HEARD * rate))
}
