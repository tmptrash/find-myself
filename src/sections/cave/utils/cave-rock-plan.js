import { fbm2, perlin2 } from '../../../utils/gradient-noise.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
//
// The shapes of the rocks behind the cave (cfg `rocks`): what stands in each
// layer, worked out of the seed alone, in design px (0 … on across, 0 the
// middle of the cave's height). The painter (cave-rock-paint.js) reads them.
//
// A layer has a ceiling line, hills (`ridges`) and columns from one to the
// other. The columns stand one in each `pitch` of the way, well off its
// middle (JITTER), some left out (the layer's `share`), some with a thinner one close by they
// share their rock with (TWIN: grown together, or standing clear of it — TWIN_OFF): never at even steps.
//
// A column's two sides are lines of their own, kept as tables down its height
// (STEP px a row): the middle line a Bézier curve with a lean, on it to each
// side its half width — thinnest at the waist, spreading up and down by
// powers of its own (FLARE) —, a slow noise of each side's own, and its
// shelves: rock that swells out slowly on the way down and ends at once
// (SHELF: over `up` px, under it `down` px). `tilt` lays the shelves aslant,
// so they run round the column as folds do.
//
const JITTER = 1.3
const TWIN = 0.4
const TWIN_WIDTH = [0.34, 0.6]
const TWIN_OFF = [[0.7, 1.05], [2.1, 3.2]]
const STEP = 2
const REACH = 1100
const ROWS = REACH / STEP * 2 + 1
const WAIST = [0.34, 0.66]
const FLARE = { up: [0.7, 3.4], down: [0.8, 3.6], power: 2.2 }
const FLARE_MOST = 6
const BEND = 1.7
const LEAN = 4.6
const TILT = 0.62
const SLOPE = [0.9, 2.4]
const SWELL = { slow: 230, fast: 80, slowAmp: 0.4, fastAmp: 0.13 }
const SHELVES = [1, 3]
const SHELF = { amp: [0.1, 0.36], up: [60, 190], down: [44, 130] }
const THINNEST = 0.24
const COLUMN_SEED = 7919
const LAYER_SEED = 1013
const SPIRE = { pitch: 260, high: [40, 130], wide: [9, 26], base: 5 }
const LINE_OCTAVES = 5
const HALF = 0.5

/**
 * The plan of every layer.
 * @param {Object} cfg - cfg `rocks`
 * @param {{layers: Array<number[]>, mist: number[], lit: number[], deep: number[]}} inks - Its colours as [r, g, b] (parsed by the page: the painter may run where no page is)
 * @returns {Object} Plan inst: { cfg, inks, columns: a map a layer, by the columns' place }
 */
export function create(cfg, inks) {
  return { cfg, inks, columns: cfg.layers.map(() => new Map()) }
}

/**
 * The columns of a layer that may show in a stretch of it.
 * @param {Object} inst - Plan inst
 * @param {number} n - Layer
 * @param {number} x1 - From (design px)
 * @param {number} x2 - To
 * @returns {Array<Object>} Each { left, right (tables), from, to, tilt, x, seed }
 */
export function columnsIn(inst, n, x1, x2) {
  const pitch = pitchOf(inst, n)
  const out = []
  for (let i = Math.floor(x1 / pitch) - 2; i <= Math.floor(x2 / pitch) + 2; i++) {
    inst.columns[n].has(i) || inst.columns[n].set(i, columnsAt(inst, n, i, pitch))
    inst.columns[n].get(i).forEach(column => column.to > x1 && column.from < x2 && out.push(column))
  }
  return out
}

/**
 * A column's side at a height, between its table's rows.
 * @param {Float32Array} side - Its left or right table
 * @param {number} y - Height (design px)
 * @returns {number} Design X
 */
export function sideAt(side, y) {
  const v = Math.max(0, Math.min(ROWS - 2, (y + REACH) / STEP))
  const i = Math.floor(v)
  return side[i] + (side[i + 1] - side[i]) * (v - i)
}

/**
 * Where a layer's ceiling ends at an X.
 * @param {Object} inst - Plan inst
 * @param {number} n - Layer
 * @param {number} x - Design X
 * @returns {number} Design Y
 */
export function ceilingAt(inst, n, x) {
  const { y, amp, long } = inst.cfg.layers[n].ceiling
  return y + fbm2(x / long, HALF, seedOf(inst, n) + 3, LINE_OCTAVES) * amp
}

/**
 * The top of one of a layer's hills at an X: a wavy line, sharp spires on it.
 * @param {Object} inst - Plan inst
 * @param {number} n - Layer
 * @param {number} r - Which of its hills, the farthest first
 * @param {number} x - Design X
 * @returns {number} Design Y
 */
export function ridgeAt(inst, n, r, x) {
  const layer = inst.cfg.layers[n]
  const { y, amp, long } = layer.ridges[r]
  const seed = seedOf(inst, n) + 11 + r * 7
  const wave = fbm2(x / long, HALF, seed, LINE_OCTAVES)
  const steps = Math.max(0, perlin2(x / long * 2.7, HALF, seed + 1)) ** HALF
  return y - (wave + steps * HALF) * amp - spiresAt(layer.spires, x, seed)
}
function pitchOf(inst, n) {
  return inst.cfg.layers[n].pitch / Math.max(0.05, inst.cfg.density)
}
function seedOf(inst, n) {
  return inst.cfg.seed + n * LAYER_SEED
}
//
// The columns of one place along a layer: none, one, or one and its twin.
//
function columnsAt(inst, n, i, pitch) {
  const rng = createSeededRandom(seedOf(inst, n) + i * COLUMN_SEED)
  const x = (i + HALF + (rng() - HALF) * JITTER) * pitch
  const { width, share } = inst.cfg.layers[n]
  if (rng() >= share) return []
  const min = width[0] * inst.cfg.widthMin
  const max = Math.max(min, width[1] * inst.cfg.widthMax)
  const wide = min + (max - min) * rng() ** 1.7
  const out = [columnOf(inst, n, x, wide, rng)]
  if (rng() >= TWIN) return out
  const side = rng() < HALF ? -1 : 1
  out.push(columnOf(inst, n, x + side * wide * between(TWIN_OFF[rng() < HALF ? 0 : 1], rng), wide * between(TWIN_WIDTH, rng), rng))
  return out
}
function columnOf(inst, n, x, wide, rng) {
  const { curvature, irregularity } = inst.cfg
  const top = inst.cfg.layers[n].ceiling.y
  const foot = inst.cfg.layers[n].ridges[0].y
  const seed = Math.floor(rng() * 100000)
  const waist = between(WAIST, rng)
  const bend = [rng() - HALF, (rng() - HALF) * 2, (rng() - HALF) * 2, rng() - HALF].map(v => v * BEND * wide * curvature)
  const lean = (rng() - HALF) * LEAN * wide * curvature
  const sides = [-1, 1].map(side => ({
    side,
    up: between(FLARE.up, rng),
    down: between(FLARE.down, rng),
    seed: seed + side + 1,
    shelves: shelvesOf(top, foot, rng)
  }))
  const tables = sides.map(() => new Float32Array(ROWS))
  let from = Infinity
  let to = -Infinity
  for (let i = 0; i < ROWS; i++) {
    const y = i * STEP - REACH
    const t = (y - top) / (foot - top)
    const middle = x + bezier(bend, Math.max(0, Math.min(1, t))) + lean * (t - HALF)
    sides.forEach((s, j) => {
      const at = middle + s.side * Math.max(wide * THINNEST, halfWidth(s, y, t, waist, wide, irregularity))
      tables[j][i] = at
      from = Math.min(from, at)
      to = Math.max(to, at)
    })
  }
  const tilt = (rng() - HALF) * 2 * TILT
  return { x, wide, left: tables[0], right: tables[1], from, to, tilt, slope: -Math.sign(tilt) * between(SLOPE, rng), seed }
}
//
// One side's half width at a height (see the header).
//
function halfWidth(s, y, t, waist, wide, irregularity) {
  const away = t < waist ? (waist - t) / waist : (t - waist) / (1 - waist)
  const flare = Math.min(FLARE_MOST, away ** FLARE.power * (t < waist ? s.up : s.down))
  const wear = fbm2(y / SWELL.slow, HALF, s.seed, 2) * SWELL.slowAmp + fbm2(y / SWELL.fast, HALF, s.seed + 5, 2) * SWELL.fastAmp
  const shelf = s.shelves.reduce((most, one) => Math.max(most, shelfAt(one, y)), 0)
  return wide * (HALF + flare * HALF + (wear + shelf) * irregularity)
}
function shelvesOf(top, foot, rng) {
  const count = Math.round(between(SHELVES, rng))
  return Array.from({ length: count }, (_, i) => ({
    y: top + (foot - top) * (i + 0.15 + rng() * 0.8) / count,
    amp: between(SHELF.amp, rng),
    up: between(SHELF.up, rng),
    down: between(SHELF.down, rng)
  }))
}
function shelfAt({ y, amp, up, down }, at) {
  const d = at - y
  if (d <= -up || d >= down) return 0
  return amp * (d < 0 ? smooth(1 + d / up) : 1 - smooth(d / down))
}
//
// Sharp spires on a hill: one in some of the SPIRE.pitch px of it.
//
function spiresAt(share, x, seed) {
  if (share <= 0) return 0
  let high = 0
  const at = Math.floor(x / SPIRE.pitch)
  for (let i = at - 1; i <= at + 1; i++) {
    const rng = createSeededRandom(seed * 31 + i * COLUMN_SEED)
    if (rng() >= share) continue
    const d = Math.abs(x - (i + rng()) * SPIRE.pitch)
    const tall = between(SPIRE.high, rng)
    const wide = between(SPIRE.wide, rng)
    high = Math.max(high, tall * (0.6 * Math.exp(-d / wide) + 0.4 * Math.exp(-((d / wide / 2.4) ** 2))))
  }
  return high
}
function bezier([a, b, c, d], t) {
  const u = 1 - t
  return a * u * u * u + 3 * b * u * u * t + 3 * c * u * t * t + d * t * t * t
}
function between([from, to], rng) {
  return from + (to - from) * rng()
}
function smooth(t) {
  return t * t * (3 - 2 * t)
}
