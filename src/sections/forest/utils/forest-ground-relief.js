import { perlin2 } from '../../../utils/gradient-noise.js'
import * as Hills from './forest-hills.js'
import * as Soil from './forest-soil.js'
//
// The uneven top of the forest's ground: the soil swells up over the line of its hills (forest-hills.js),
// which the bodies stand on, never more than MOST px — as much as the hero's
// legs take on their own — in long low mounds with slighter humps
// on them (WAVES: how high, how long, px). It lies down flat where
// something stands on that line (the trunks, the trampolines, the burrow)
// and where the hills only go down (their `fall`), EASE px round it, and at both ends of the stretch.
//
export const MOST = 11
const LIFT = 4
const WAVES = [{ up: 9, len: 190 }, { up: 2, len: 70 }]
const LOOK_STEP = 3
const EASE = 60
const SEED = 6007
const FOOT = 3
//
// A stone lies along the ground's line evened out over this many px to either side of each of its columns, so deep that no gap shows
// under it; what would hang below the ground's top is cut off along it, `over` px higher, so that the ground's lit edge shows: the feet
// go by that very top.
//
const BED = { px: 16, step: 4, over: 1 }

/**
 * Lays out the relief of a stretch of ground.
 * @param {Object} cfg
 * @param {number} cfg.x1 - Its left end (world X)
 * @param {number} cfg.x2 - Its right end
 * @param {Array<{x: number, half: number}>} cfg.flats - Where it keeps to the hills' line: a middle and a half-width
 * @param {Object|null} [cfg.hills=null] - The hills under it (none: a flat line)
 * @returns {Object} Relief inst
 */
export function create({ x1, x2, flats, hills = null }) {
  return { x1, x2, flats, hills, key: flats.map(({ x }) => Math.round(x)).join('-') }
}

/**
 * How high the ground stands over the flat line.
 * @param {Object} inst - Relief inst
 * @param {number} x - World X
 * @returns {number} Px up
 */
export function riseAt(inst, x) {
  return hillAt(inst, x) + swellAt(inst, x)
}

/**
 * How high the hills' line stands over the flat one: what the bodies stand on.
 * @param {Object} inst - Relief inst
 * @param {number} x - World X
 * @returns {number} Px up
 */
export function hillAt({ hills }, x) {
  return hills ? Hills.heightAt(hills, x) : 0
}

/**
 * How high the ground may stand over the flat line between two places.
 * @param {Object} inst - Relief inst
 * @param {number} x1 - Left world X
 * @param {number} x2 - Right world X
 * @returns {number} Px up
 */
export function mostRise(inst, x1, x2) {
  let most = 0
  for (let x = Math.floor(x1); x <= x2 + LOOK_STEP; x += LOOK_STEP) most = Math.max(most, hillAt(inst, x))
  return Math.ceil(most) + MOST
}

/**
 * Paints the soil of the swells over the hills' line (at bake time), the same soil as under it (forest-soil.js).
 * @param {CanvasRenderingContext2D} ctx - World-translated context
 * @param {Object} inst - Relief inst
 * @param {number} x1 - Left world X
 * @param {number} x2 - Right world X
 * @param {number} floorY - The flat line's Y
 * @param {{x: number, y: number}} [past] - How far from its place in the level all of it is painted (px)
 */
export function paint(ctx, inst, x1, x2, floorY, past = { x: 0, y: 0 }) {
  const left = Math.floor(x1)
  const top = Math.floor(floorY - mostRise(inst, x1, x2))
  const soil = document.createElement('canvas')
  soil.width = Math.ceil(x2) - left
  soil.height = Math.ceil(floorY) + FOOT - top
  const box = { x1: left - past.x, y1: top - past.y, x2: left - past.x + soil.width, y2: top - past.y + soil.height }
  const soilCtx = soil.getContext('2d')
  soilCtx.translate(-box.x1, -box.y1)
  Soil.paintBare(soilCtx, box)
  for (let x = left; x < x2; x++) {
    const swell = swellAt(inst, x)
    if (swell <= 0) continue
    const y = Math.round(floorY - hillAt(inst, x) - swell)
    const high = Math.ceil(swell) + FOOT
    ctx.drawImage(soil, x - left, y - top, 1, high, x, y, 1, high)
  }
  soil.width = 0
}

/**
 * A stone as it lies on the ground: its underside goes up and down with the ground under it and ends at the ground's top.
 * @param {Object} inst - Relief inst
 * @param {HTMLCanvasElement} picture - The stone on level ground
 * @param {number} x - Its middle's X
 * @param {number} sink - How deep it sits in the ground (px)
 * @param {number} floorY - The flat line's Y
 * @returns {{canvas: HTMLCanvasElement, x: number, y: number}} Its picture as it lies and the top-left of that
 */
export function lay(inst, picture, x, sink, floorY) {
  const { width, height } = picture
  const left = Math.round(x - width / 2)
  const rises = Array.from({ length: width }, (_, i) => bedAt(inst, left + i))
  const grounds = rises.map((_, i) => riseAt(inst, left + i))
  const deep = rises.reduce((most, rise, i) => Math.max(most, rise - grounds[i]), sink)
  const top = Math.ceil(Math.max(...rises))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height + top - Math.floor(Math.min(...rises))
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  rises.forEach((rise, i) => ctx.drawImage(picture, i, 0, 1, height, i, top - rise, 1, height))
  const y = Math.round(floorY + deep - height - top)
  grounds.forEach((ground, i) => ctx.clearRect(i, Math.round(floorY - ground) - BED.over - y, 1, canvas.height))
  return { canvas, x: left, y }
}
//
// The ground's line under one column of a stone, evened out.
//
function bedAt(inst, x) {
  let sum = 0
  let count = 0
  for (let off = -BED.px; off <= BED.px; off += BED.step) {
    sum += riseAt(inst, x + off)
    count++
  }
  return sum / count
}
//
// The mounds and humps on the hills' line: 0 … MOST px.
//
function swellAt(inst, x) {
  const share = freeShare(inst, x)
  if (share <= 0) return 0
  const waves = WAVES.reduce((sum, { up, len }, i) => sum + perlin2(x / len, 0.5, SEED + i) * up, LIFT)
  return Math.max(0, Math.min(MOST, waves)) * share
}
//
// 0 where the ground keeps flat, 1 well away from it all.
//
function freeShare({ x1, x2, flats, hills }, x) {
  let gap = Math.min(x - x1, x2 - x)
  if (hills?.fall) gap = Math.min(gap, Math.max(hills.fall.x1 - x, x - hills.fall.x2))
  for (const flat of flats) gap = Math.min(gap, Math.abs(x - flat.x) - flat.half)
  const u = Math.max(0, Math.min(1, gap / EASE))
  return u * u * (3 - 2 * u)
}
