import * as Lake from '../../../components/lake.js'
import * as LakeSand from '../../../components/lake-sand.js'
import * as InkAtlas from '../../../utils/ink-atlas.js'
import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { noise1 } from '../../../utils/value-noise.js'
import { CAVE_CFG } from '../cfg.js'
//
// The sandy floor of the hall's lake, seen a little from above as the
// forest lake's is: from its near edge — where the water ends in the soil —
// up to its far rim, RISE px higher where the bed is level and the water
// FULL_DEPTH px deep or more, ever lower towards the shores and where the bed
// is steeper (none from STEEP on; its slope read SLOPE_DX px either side of
// a column, the rise evened out over EVEN px either side), its rim wavering by
// WOBBLE px every WOBBLE_LEN px. Its plants stand all over it (Lake's algae
// field). Baked once per live k, HEAD px of room over the highest rim for the
// shade behind it. Its near edge thins out to nothing over FADE px, UNDER px short of
// the water's: ending right with it, the sand showed bare there in a bright line that flashed as
// the camera moved.
//
const RISE = 36
const FULL_DEPTH = 90
const STEEP = 1.3
const SLOPE_DX = 14
const EVEN = 36
const EVEN_STEP = 6
const WOBBLE = 4
const WOBBLE_LEN = 53
const WOBBLE_SEED = 7761
const HEAD = 24
const UNDER = 1.5
const FADE = 5
const SPRITE = 'cave0-lake-sand-v2'
const SAND_SEED = 7762
const GRAIN_SEED = 7763
const SAND = { bed: CAVE_CFG.colors.sand.sand, sandLight: CAVE_CFG.colors.sand.light, sandDark: CAVE_CFG.colors.sand.dark }
const SHADE = { bedShadow: CAVE_CFG.water.bedShade, bedLight: CAVE_CFG.colors.sand.light }
const bakedFor = new WeakMap()

/**
 * The lake's sandy floor on this k.
 * @param {Object} k - Kaplay instance
 * @param {Object} cfg
 * @param {number} cfg.x1 - The water's left end (world X)
 * @param {number} cfg.x2 - Its right end (world X)
 * @param {number} cfg.surfaceY - Its surface (world Y)
 * @param {(x: number) => number} cfg.bedAt - World Y its water reaches down to at a world X
 * @returns {Object} Lake sand instance
 */
export function create(k, cfg) {
  const x1 = Math.floor(cfg.x1)
  const beds = Array.from({ length: Math.ceil(cfg.x2) - x1 }, (_, i) => cfg.bedAt(x1 + i))
  const raw = beds.map((bed, i) => riseAt(beds, i, bed - cfg.surfaceY))
  const rims = beds.map((bed, i) => bed - Math.max(0, evened(raw, i) + waver(x1 + i, bed - cfg.surfaceY)))
  const box = bakedFor.get(k) ?? bake(k, x1, beds, rims)
  bakedFor.set(k, box)
  return { x1, rims, box }
}

/**
 * The far rim of the floor (the top of its sand) at a world X.
 * @param {Object} inst - Lake sand instance
 * @param {number} x - World X
 * @returns {number} World Y
 */
export function rimAt(inst, x) {
  return inst.rims[Math.min(inst.rims.length - 1, Math.max(0, Math.round(x - inst.x1)))]
}

/**
 * Draws it (over the soil, under all that lives in the water).
 * @param {Object} inst - Lake sand instance
 * @param {{left: number, right: number, top: number, bottom: number}} view - Visible world rect
 */
export function onDraw({ box }, view) {
  InkAtlas.onDraw(box.ink, box.x1, box.y1, 1, view)
}
//
// How high the sand would rise at a column by its own slope and depth.
//
function riseAt(beds, i, depth) {
  const from = Math.max(0, i - SLOPE_DX)
  const to = Math.min(beds.length - 1, i + SLOPE_DX)
  const slope = Math.abs(beds[to] - beds[from]) / (to - from)
  return RISE * Math.max(0, 1 - slope / STEEP) * Math.max(0, Math.min(1, depth / FULL_DEPTH))
}
function evened(raw, i) {
  let sum = 0
  let count = 0
  for (let d = -EVEN; d <= EVEN; d += EVEN_STEP) {
    sum += raw[Math.min(raw.length - 1, Math.max(0, i + d))]
    count++
  }
  return sum / count
}
function waver(x, depth) {
  return (noise1(x / WOBBLE_LEN, WOBBLE_SEED) - 1) * WOBBLE * Math.max(0, Math.min(1, depth / FULL_DEPTH))
}
function bake(k, x1, beds, rims) {
  const y1 = Math.floor(rims.reduce((high, y) => Math.min(high, y), Infinity)) - HEAD
  const canvas = document.createElement('canvas')
  canvas.width = beds.length
  canvas.height = Math.ceil(beds.reduce((low, y) => Math.max(low, y), -Infinity)) - y1
  const ctx = canvas.getContext('2d')
  const topAt = i => rims[i] - y1
  const bottomAt = i => beds[i] - y1 - UNDER
  LakeSand.paint(ctx, { width: canvas.width, height: canvas.height, topAt, bottomAt, colors: SAND, seed: SAND_SEED })
  Lake.paintFloorVolume(ctx, { width: canvas.width, topAt, bottomAt, colors: SHADE })
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED)
  fadeEdge(ctx, canvas.width, bottomAt)
  const ink = InkAtlas.create(k, SPRITE, canvas)
  canvas.width = 0
  canvas.height = 0
  return { x1, y1, ink }
}
//
// The near edge thinning out (see FADE).
//
function fadeEdge(ctx, width, bottomAt) {
  ctx.save()
  ctx.globalCompositeOperation = 'destination-out'
  for (let x = 0; x < width; x++) {
    const bottom = Math.ceil(bottomAt(x))
    for (let up = 0; up < FADE; up++) {
      ctx.globalAlpha = 1 - (up + 1) / (FADE + 1)
      ctx.fillRect(x, bottom - 1 - up, 1, 1)
    }
  }
  ctx.restore()
}
