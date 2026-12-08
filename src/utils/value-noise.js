//
// Smooth value noise: a random value (from a hash of the lattice point and
// a seed) at every whole point of a lattice, eased in between (smoothstep).
// The same seed and point give the same value everywhere, every time — for
// what is generated once and must come out the same on every load. fbm2
// sums OCTAVES of it, each twice as fine and half as strong (each at a
// seed of its own, OCTAVE_SEED apart).
//
const HASH_X = 374761393
const HASH_Y = 668265263
const HASH_SEED = 144665
const HASH_MIX = 1274126177
const HASH_SHIFT = 13
const HASH_FOLD = 16
const UINT = 4294967296
const OCTAVES = 3
const OCTAVE_SEED = 101
const LACUNARITY = 2
const GAIN = 0.5

/**
 * Value noise at a point of the plane (one lattice step a unit).
 * @param {number} x - X (lattice units)
 * @param {number} y - Y (lattice units)
 * @param {number} seed - Seed
 * @returns {number} 0 … 1
 */
export function noise2(x, y, seed) {
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  const fx = smooth(x - ix)
  const fy = smooth(y - iy)
  const a = hash(ix, iy, seed)
  const b = hash(ix + 1, iy, seed)
  const c = hash(ix, iy + 1, seed)
  const d = hash(ix + 1, iy + 1, seed)
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy
}

/**
 * Value noise along a line (one lattice step a unit).
 * @param {number} x - X (lattice units)
 * @param {number} seed - Seed
 * @returns {number} 0 … 1
 */
export function noise1(x, seed) {
  const ix = Math.floor(x)
  const a = hash(ix, 0, seed)
  return a + (hash(ix + 1, 0, seed) - a) * smooth(x - ix)
}

/**
 * Value noise summed over OCTAVES (see LACUNARITY, GAIN), scaled back to
 * 0 … 1: broad shapes with finer wobbles on them.
 * @param {number} x - X (lattice units of the broadest octave)
 * @param {number} y - Y (lattice units of the broadest octave)
 * @param {number} seed - Seed
 * @returns {number} 0 … 1
 */
export function fbm2(x, y, seed) {
  let sum = 0
  let amp = 1
  let total = 0
  let f = 1
  for (let i = 0; i < OCTAVES; i++) {
    sum += noise2(x * f, y * f, seed + i * OCTAVE_SEED) * amp
    total += amp
    amp *= GAIN
    f *= LACUNARITY
  }
  return sum / total
}
//
// A lattice point's value, 0 … 1.
//
function hash(ix, iy, seed) {
  let h = Math.imul(ix, HASH_X) ^ Math.imul(iy, HASH_Y) ^ Math.imul(seed, HASH_SEED)
  h = Math.imul(h ^ (h >>> HASH_SHIFT), HASH_MIX)
  h ^= h >>> HASH_FOLD
  return (h >>> 0) / UINT
}
function smooth(t) {
  return t * t * (3 - 2 * t)
}
