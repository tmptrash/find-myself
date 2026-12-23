import { perlin2 } from '../../../utils/gradient-noise.js'
import * as Soil from './forest-soil.js'
//
// The uneven top of the forest's ground: the soil swells up over the flat
// line the bodies stand on, never more than MOST px — as much as the hero's
// legs take on their own — in long low mounds with smaller humps and torn
// edges on them (WAVES: how high, how long, px). It lies down flat where
// something stands on that line (the trunks, the trampolines, the burrow),
// EASE px round it, and at both ends of the stretch.
//
export const MOST = 11
const LIFT = 5.2
const WAVES = [{ up: 13, len: 74 }, { up: 7, len: 27 }, { up: 3, len: 8 }]
const TORN = { up: 1.8, step: 3 }
const EASE = 34
const SEED = 6007
const FOOT = 3

/**
 * Lays out the relief of a stretch of ground.
 * @param {Object} cfg
 * @param {number} cfg.x1 - Its left end (world X)
 * @param {number} cfg.x2 - Its right end
 * @param {Array<{x: number, half: number}>} cfg.flats - Where it keeps flat: a middle and a half-width
 * @returns {Object} Relief inst
 */
export function create({ x1, x2, flats }) {
  return { x1, x2, flats, key: flats.map(({ x }) => Math.round(x)).join('-') }
}

/**
 * How high the ground stands over its flat line.
 * @param {Object} inst - Relief inst
 * @param {number} x - World X
 * @returns {number} Px up, 0 … MOST
 */
export function riseAt(inst, x) {
  const share = freeShare(inst, x)
  if (share <= 0) return 0
  const waves = WAVES.reduce((sum, { up, len }, i) => sum + perlin2(x / len, 0.5, SEED + i) * up, LIFT)
  const torn = perlin2(Math.floor(x / TORN.step) * 0.83, 0.5, SEED + WAVES.length) * TORN.up
  return Math.max(0, Math.min(MOST, waves + torn)) * share
}

/**
 * The least the ground rises under a thing lying on it, so none of its
 * underside hangs in the air.
 * @param {Object} inst - Relief inst
 * @param {number} x1 - The thing's left end (world X)
 * @param {number} x2 - Its right end
 * @returns {number} Px up
 */
export function leastRise(inst, x1, x2) {
  let least = MOST
  for (let x = Math.floor(x1); x <= x2; x += TORN.step) least = Math.min(least, riseAt(inst, x))
  return least
}

/**
 * Paints the soil of the swells over the flat line (at bake time).
 * @param {CanvasRenderingContext2D} ctx - World-translated context
 * @param {Object} inst - Relief inst
 * @param {number} x1 - Left world X
 * @param {number} x2 - Right world X
 * @param {number} floorY - The flat line's Y
 */
export function paint(ctx, inst, x1, x2, floorY) {
  const { r, g, b } = Soil.color()
  ctx.fillStyle = `rgb(${r}, ${g}, ${b})`
  for (let x = Math.floor(x1); x < x2; x++) {
    const rise = riseAt(inst, x)
    rise > 0 && ctx.fillRect(x, floorY - rise, 1, rise + FOOT)
  }
}
//
// 0 where the ground keeps flat, 1 well away from it all.
//
function freeShare({ x1, x2, flats }, x) {
  let gap = Math.min(x - x1, x2 - x)
  for (const flat of flats) gap = Math.min(gap, Math.abs(x - flat.x) - flat.half)
  const u = Math.max(0, Math.min(1, gap / EASE))
  return u * u * (3 - 2 * u)
}
