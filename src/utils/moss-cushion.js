import { createSeededRandom } from './seeded-random.js'
//
// A cushion of moss lying on a ground line, painted pixel by pixel in five
// tones: small domes of uneven size shoulder to shoulder, each lit from the
// upper left and dark in the crease by its neighbour, a fuzz of single
// sprigs over their tops, and tongues of it creeping down over the edge of
// the soil, darker the lower. Both ends run out into the ground. For bakes
// only.
//
const DOME_STEP = [3, 8]
const DOME_HALF = [3.5, 9]
const DOME_LOW = 0.4
const END_POWER = 0.6
const TONGUE_LOW = 0.2
const TONGUE_STEP = 5
const BASE_LIGHT = 0.3
const UP_LIGHT = 0.52
const SIDE_LIGHT = 0.16
const CREASE_DARK = 0.3
const DOWN_DARK = 0.34
const CLUMP_NOISE = 0.24
const SPRIG_NOISE = 0.3
const CLUMP_PX = 2
const FUZZ = 0.42
const FUZZ_LIGHT = 0.16
const TAIL = 0.3
const HASH = { x: 12.9898, y: 78.233, k: 37.719, scale: 43758.5453 }

/**
 * Paints a cushion of moss.
 * @param {CanvasRenderingContext2D} ctx
 * @param {Object} opts
 * @param {number} opts.x1 - Left end
 * @param {number} opts.x2 - Right end
 * @param {number|function(number): number} opts.y - The ground line it lies on (an uneven one: its Y at an X)
 * @param {number} opts.rise - How high its tallest dome stands (px)
 * @param {number} opts.hang - How far its longest tongue reaches down (px)
 * @param {string[]} opts.tones - Its tones, dark to lit
 * @param {number} opts.seed - Seed of its shape
 */
export function paint(ctx, { x1, x2, y, rise, hang, tones, seed }) {
  const rng = createSeededRandom(seed)
  const domes = growDomes(rng, x1, x2, rise)
  const tongues = Array.from({ length: Math.ceil((x2 - x1) / TONGUE_STEP) + 2 }, () => TONGUE_LOW + rng() * (1 - TONGUE_LOW))
  const lineAt = typeof y === 'function' ? y : () => y
  for (let x = Math.round(x1); x < x2; x++) {
    const line = Math.round(lineAt(x))
    const dome = tallestAt(domes, x)
    const top = Math.round(dome.up)
    const deep = Math.round(hang * endShare(x, x1, x2) * tongueAt(tongues, (x - x1) / TONGUE_STEP))
    const fuzz = noise(x, seed, 1) < FUZZ && top > 1 ? 1 : 0
    const tail = noise(x, seed, 2) < TAIL && deep > 1 ? 1 : 0
    for (let dy = -top - fuzz; dy < deep + tail; dy++) {
      const light = lightAt(dome, x, dy, deep) + grainAt(x, line + dy) + (dy < -top ? FUZZ_LIGHT : 0)
      ctx.fillStyle = tones[Math.max(0, Math.min(tones.length - 1, Math.floor(light * tones.length)))]
      ctx.fillRect(x, line + dy, 1, 1)
    }
  }
}
//
// The domes from end to end, lower toward both ends.
//
function growDomes(rng, x1, x2, rise) {
  const domes = []
  for (let c = x1 + rng() * DOME_STEP[0]; c < x2; c += between(rng, DOME_STEP)) {
    const half = Math.min(between(rng, DOME_HALF), Math.max(1, c - x1 + 1), Math.max(1, x2 - c + 1))
    domes.push({ c, half, tall: rise * (DOME_LOW + rng() * (1 - DOME_LOW)) * endShare(c, x1, x2) })
  }
  return domes
}
//
// The dome seen at an X (the one that stands highest there): how high it
// is there, how tall it is, how far off its middle the X lies (-1 … 1).
//
function tallestAt(domes, x) {
  const best = { up: 0, tall: 1, off: 0 }
  for (const dome of domes) {
    const off = (x - dome.c) / dome.half
    if (Math.abs(off) >= 1) continue
    const up = dome.tall * Math.sqrt(1 - off * off)
    if (up <= best.up) continue
    best.up = up
    best.tall = Math.max(1, dome.tall)
    best.off = off
  }
  return best
}
function lightAt(dome, x, dy, deep) {
  if (dy >= 0) return BASE_LIGHT - DOWN_DARK * dy / Math.max(1, deep)
  const crease = dome.off * dome.off
  return BASE_LIGHT + UP_LIGHT * Math.min(1, -dy / dome.tall) - SIDE_LIGHT * dome.off - CREASE_DARK * crease * crease
}
//
// Clumps a couple of pixels wide and single sprigs, lighter and darker.
//
function grainAt(x, y) {
  const clump = noise(Math.floor(x / CLUMP_PX), Math.floor(y / CLUMP_PX), 3) - 0.5
  return clump * CLUMP_NOISE + (noise(x, y, 4) - 0.5) * SPRIG_NOISE
}
function tongueAt(tongues, at) {
  const i = Math.floor(at)
  const f = at - i
  return tongues[i] + (tongues[i + 1] - tongues[i]) * f * f * (3 - 2 * f)
}
function endShare(x, x1, x2) {
  const u = Math.max(0, Math.min(1, (x - x1) / Math.max(1, x2 - x1)))
  return Math.pow(Math.sin(Math.PI * u), END_POWER)
}
function between(rng, [min, max]) {
  return min + rng() * (max - min)
}
function noise(x, y, key) {
  const v = Math.sin(x * HASH.x + y * HASH.y + key * HASH.k) * HASH.scale
  return v - Math.floor(v)
}
