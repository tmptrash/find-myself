import { createSeededRandom } from './seeded-random.js'
//
// Perlin's gradient noise: a random slope at every whole point of a lattice,
// blended in between — smoother and less blocky than value-noise.js, for
// bending and wearing down shapes. The same point and seed give the same
// value everywhere, every time. fbm2 sums octaves of it, each LACUNARITY
// times as fine and GAIN as strong (each at a seed of its own).
//
const TABLE = 256
const MASK = 255
const TABLE_SEED = 90173
const SEED_X = 37
const SEED_Y = 91
const DIRECTIONS = 16
const NORM = 1.5
const LACUNARITY = 2.03
const GAIN = 0.5
const OCTAVE_SEED = 17
const table = shuffled()
const gradX = Float32Array.from({ length: TABLE }, (_, i) => Math.cos(i % DIRECTIONS / DIRECTIONS * Math.PI * 2))
const gradY = Float32Array.from({ length: TABLE }, (_, i) => Math.sin(i % DIRECTIONS / DIRECTIONS * Math.PI * 2))

/**
 * Gradient noise at a point of the plane (one lattice step a unit).
 * @param {number} x - X (lattice units)
 * @param {number} y - Y (lattice units)
 * @param {number} seed - Whole number
 * @returns {number} About -1 … 1
 */
export function perlin2(x, y, seed) {
  const fx = Math.floor(x)
  const fy = Math.floor(y)
  const ix = fx + seed * SEED_X
  const iy = fy + seed * SEED_Y
  const dx = x - fx
  const dy = y - fy
  const left = table[ix & MASK]
  const right = table[(ix + 1) & MASK]
  const a = table[(left + iy) & MASK]
  const b = table[(right + iy) & MASK]
  const c = table[(left + iy + 1) & MASK]
  const d = table[(right + iy + 1) & MASK]
  const u = dx * dx * dx * (dx * (dx * 6 - 15) + 10)
  const v = dy * dy * dy * (dy * (dy * 6 - 15) + 10)
  const top = gradX[a] * dx + gradY[a] * dy
  const topRight = gradX[b] * (dx - 1) + gradY[b] * dy
  const low = gradX[c] * dx + gradY[c] * (dy - 1)
  const lowRight = gradX[d] * (dx - 1) + gradY[d] * (dy - 1)
  const upper = top + (topRight - top) * u
  return (upper + (low + (lowRight - low) * u - upper) * v) * NORM
}

/**
 * Fractal Brownian motion: octaves of the noise summed, scaled back.
 * @param {number} x - X (lattice units of the broadest octave)
 * @param {number} y - Y (lattice units of the broadest octave)
 * @param {number} seed - Whole number
 * @param {number} octaves - How many
 * @returns {number} About -1 … 1
 */
export function fbm2(x, y, seed, octaves) {
  let sum = 0
  let amp = 1
  let total = 0
  let f = 1
  for (let i = 0; i < octaves; i++) {
    sum += perlin2(x * f, y * f, seed + i * OCTAVE_SEED) * amp
    total += amp
    amp *= GAIN
    f *= LACUNARITY
  }
  return sum / total
}
//
// The numbers 0 … TABLE - 1 in a random order, always the same one.
//
function shuffled() {
  const rng = createSeededRandom(TABLE_SEED)
  const out = Uint8Array.from({ length: TABLE }, (_, i) => i)
  for (let i = TABLE - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    const kept = out[i]
    out[i] = out[j]
    out[j] = kept
  }
  return out
}
