import { FOREST_LAYER_GRADE, applyForestLayerGradeToCanvas, FOREST_GRAIN_BLOCK_PX } from './forest-parallax-grain.js'
import { forestContactShadowRgb, paintForestContactShadow } from './forest-atmosphere.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
import { SMALL_PLANT_MAX_H, drawForestPlant, forestPlantBounds } from './forest-plants.js'
import { drawForestMushroom } from './forest-mushrooms.js'
//
// Greens hiding the seam where a picture tree's trunk meets its roots: ferns,
// pictured stones, mushrooms and a row of grass tufts standing on the ground
// line round the trunk's foot, back to front, with soft contact shadows on
// the ground alone (over the line they lay as a bluish strip across the bark);
// baked into two sprites — the small ones (no taller than SMALL_PLANT_MAX_H)
// apart, to stand in front of the hero —, graded and grained like the forest
// floor (or painted as they are on one canvas, for the menu's backdrop:
// paintForestFootPlants).
//
const FERN_SHADOW_RX = 0.4
const FERN_SHADOW_RY = 5
const TUFT_SHADOW_RX = 9
const TUFT_SHADOW_RY = 3.2
const MUSH_SHADOW_RX = 14
const MUSH_SHADOW_RY = 4.5
const STONE_SHADOW_RX = 0.55
const STONE_SHADOW_RY = 4
//
// A stone's bottom sinks this share of its height into the ground.
//
const STONE_SINK_SHARE = 0.15
//
// For the clear span a plant counts by its footprint on the ground: this
// share of its height each side of its base; tufts and small mushrooms at
// their tallest default size.
//
const FOOTPRINT_SHARE = 0.35
const TUFT_MAX_SIZE = 22
const MUSHROOM_MAX_SIZE = 26

//
// The seam's own low grass and small stones (cfg.seam) hide the line under the trunk itself, clear spans or not.
//
const SEAM_STONE_SINK = 0.3
const RISE_STEP = 4

/**
 * Bakes the greens round one trunk's foot.
 * @param {Object} k - Kaplay instance
 * @param {Object} cfg
 * @param {string} cfg.name - Sprite name (unique per live k)
 * @param {number} cfg.halfW - Least canvas half-width round the foot (px; grows to fit the plants)
 * @param {number} cfg.above - Least canvas height above the ground line (px; grows to fit the plants)
 * @param {number} cfg.below - Canvas height under the ground line (px)
 * @param {number} cfg.seed - Seed of the plants' random looks and of the grain
 * @param {Array<{x: number, size: number}>} cfg.ferns - Ferns (x from the foot, height)
 * @param {{from: number, to: number, step: number}} cfg.tufts - Grass tuft row (x from the foot)
 * @param {number[]} [cfg.mushrooms=[]] - Small mushroom groups (x from the foot)
 * @param {number[]} [cfg.spotted=[]] - Spotted mushrooms (x from the foot)
 * @param {Array<{x: number, canvas: HTMLCanvasElement, w: number, h: number}>} [cfg.stones=[]] - Pictured stones (x from the foot, world size)
 * @param {{x1: number, x2: number}|Array<{x1: number, x2: number}>} [cfg.clear] - Ground span or spans (x from
 *   the foot) left bare: nothing reaching into them is drawn, but for the seam
 * @param {{from: number, to: number, step: number, size: number, range: number, stones: Array<{x: number, canvas: HTMLCanvasElement, w: number, h: number}>}} [cfg.seam] -
 *   Low grass (`size` to `size` + `range` px tall) and small stones right along the trunk's bottom (x from the foot)
 * @param {(x: number) => number} [cfg.riseAt] - How high the ground stands over the foot's, by X from it (none: it is level)
 * @returns {{sprite: string, small: string, dx: number, dy: number, stones: Array<{x1: number, x2: number, up: number}>, rooted: Array<{x: number, size: number}>, tall: Array<Object>, low: Array<Object>}}
 *   Sprites (the small plants' own: `small`), their top-left from the foot, the stones' spans from the foot with how high their tops are, the ground's rise, the grass and ferns (x from the foot, height), and what stands on each sprite (forest-plant-sway.js's plants, x from the foot)
 */
export function bakeForestFootPlants(k, cfg) {
  const { canvas, front, dx, dy, rooted, tall, low } = paintPlants(cfg, true)
  const small = `${cfg.name}-small`
  const { riseAt = level } = cfg
  bakePlants(k, cfg.name, canvas, cfg.seed)
  bakePlants(k, small, front, cfg.seed + 1)
  const stones = (cfg.stones ?? []).map(s => ({ x1: s.x - s.w / 2, x2: s.x + s.w / 2, up: s.h * (1 - STONE_SINK_SHARE) + riseAt(s.x) }))
  return { sprite: cfg.name, small, dx, dy, stones, riseAt, rooted, tall, low }
}

/**
 * Paints the greens round one trunk's foot on a canvas of their own, not
 * graded (bakeForestFootPlants grades its bake; the menu's backdrop grains
 * its whole picture at once), the small ones on a second canvas (`front`).
 * @param {Object} cfg - As bakeForestFootPlants' cfg (no name)
 * @returns {{canvas: HTMLCanvasElement, front: HTMLCanvasElement, dx: number, dy: number, tall: Array<Object>, low: Array<Object>}} The canvases, their top-left from the foot, and what stands on each (forest-plant-sway.js's plants, x from the foot)
 */
export function paintForestFootPlants(cfg) {
  return paintPlants(cfg)
}
function bakePlants(k, name, canvas, seed) {
  applyForestLayerGradeToCanvas(canvas, {
    ...FOREST_LAYER_GRADE.material,
    grainBlockSize: FOREST_GRAIN_BLOCK_PX
  }, seed)
  k.loadSprite(name, canvas)
}
//
// The greens on their canvas, the small ones on a second one over it (`front`),
// all the shadows staying on the first.
//
function paintPlants(cfg) {
  const { seed, ferns, tufts, mushrooms = [], spotted = [], stones = [], clear = null, riseAt = level } = cfg
  const reach = plantsReach(ferns, tufts)
  const halfW = Math.ceil(Math.max(cfg.halfW, reach.halfW))
  const { most, least } = risesOver(riseAt, halfW)
  const above = Math.ceil(Math.max(cfg.above, reach.above) + most)
  const below = Math.ceil(cfg.below - least)
  const canvas = plantsCanvas(halfW * 2, above + below)
  const front = plantsCanvas(halfW * 2, above + below)
  const ctx = canvas.getContext('2d')
  const smallCtx = front.getContext('2d')
  const rooted = []
  const tall = []
  const low = []
  const shadow = forestContactShadowRgb()
  const rng = createSeededRandom(seed)
  const cx = halfW
  const baseAt = x => above - riseAt(x)
  ferns.forEach(f => {
    if (inClear(f.x, f.size * FOOTPRINT_SHARE, clear)) return
    paintShadow(ctx, cx + f.x, baseAt(f.x), f.size * FERN_SHADOW_RX, FERN_SHADOW_RY, shadow)
    const isTall = f.size > SMALL_PLANT_MAX_H
    keepPlant(isTall ? tall : low, drawForestPlant(isTall ? ctx : smallCtx, { x: cx + f.x, baseY: baseAt(f.x), size: f.size, rng }), cx)
    rooted.push(f)
  })
  stones.forEach(s => {
    if (inClear(s.x, s.w / 2, clear)) return
    paintShadow(ctx, cx + s.x, baseAt(s.x), s.w * STONE_SHADOW_RX, STONE_SHADOW_RY, shadow)
    ctx.drawImage(s.canvas, cx + s.x - s.w / 2, baseAt(s.x) - s.h * (1 - STONE_SINK_SHARE), s.w, s.h)
  })
  mushrooms.forEach(x => {
    if (inClear(x, MUSHROOM_MAX_SIZE * FOOTPRINT_SHARE, clear)) return
    paintShadow(ctx, cx + x, baseAt(x), MUSH_SHADOW_RX, MUSH_SHADOW_RY, shadow)
    keepPlant(low, drawForestMushroom(smallCtx, { x: cx + x, baseY: baseAt(x), rng }), cx)
  })
  spotted.forEach(x => {
    inClear(x, MUSHROOM_MAX_SIZE * FOOTPRINT_SHARE, clear) || keepPlant(low, drawForestMushroom(smallCtx, { x: cx + x, baseY: baseAt(x), rng }), cx)
  })
  for (let x = tufts.from; x <= tufts.to; x += tufts.step) {
    if (inClear(x, TUFT_MAX_SIZE * FOOTPRINT_SHARE, clear)) continue
    paintShadow(ctx, cx + x, baseAt(x), TUFT_SHADOW_RX, TUFT_SHADOW_RY, shadow)
    keepPlant(low, drawForestPlant(smallCtx, { x: cx + x, baseY: baseAt(x), rng }), cx)
    rooted.push({ x, size: TUFT_MAX_SIZE })
  }
  cfg.seam && paintSeam(ctx, smallCtx, cfg.seam, { cx, baseAt, rng, rooted, low })
  return { canvas, front, dx: -halfW, dy: -above, rooted, tall, low }
}
//
// Grass of every height, a little off its even places, the stones between and before it.
//
function paintSeam(ctx, smallCtx, { from, to, step, size, range, stones }, { cx, baseAt, rng, rooted, low }) {
  stones.forEach(s => ctx.drawImage(s.canvas, cx + s.x - s.w / 2, baseAt(s.x) - s.h * (1 - SEAM_STONE_SINK), s.w, s.h))
  for (let at = from; at <= to; at += step) {
    const x = at + (rng() - 0.5) * step
    const tall = size + rng() * range
    keepPlant(low, drawForestPlant(smallCtx, { x: cx + x, baseY: baseAt(x), size: tall, rng }), cx)
    rooted.push({ x, size: tall })
  }
}
//
// Level ground, and the ground's highest and lowest over the plants' reach (never under and over the foot's).
//
function level() {
  return 0
}
function risesOver(riseAt, halfW) {
  let most = 0
  let least = 0
  for (let x = -halfW; x <= halfW; x += RISE_STEP) {
    most = Math.max(most, riseAt(x))
    least = Math.min(least, riseAt(x))
  }
  return { most, least }
}
//
// Keeps a painted plant (null: its sheet is not there), its foot from the trunk's.
//
function keepPlant(plants, plant, cx) {
  plant && plants.push({ ...plant, x: plant.x - cx })
}
//
// A contact shadow with nothing of it over the ground line.
//
function paintShadow(ctx, x, groundY, rx, ry, shadow) {
  ctx.save()
  ctx.beginPath()
  ctx.rect(x - rx, groundY, rx * 2, ry * 2)
  ctx.clip()
  paintForestContactShadow(ctx, x, groundY, rx, ry, shadow)
  ctx.restore()
}
function plantsCanvas(w, h) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  canvas.getContext('2d').imageSmoothingQuality = 'high'
  return canvas
}
//
// Whether a footprint (base x, half width) reaches into a clear span.
//
function inClear(x, half, clear) {
  if (!clear) return false
  const spans = Array.isArray(clear) ? clear : [clear]
  return spans.some(span => x + half > span.x1 && x - half < span.x2)
}
//
// How far the plants reach from the foot (half-width, height above the
// ground line), the default-size tufts at their tallest.
//
function plantsReach(ferns, tufts) {
  const boxes = [
    ...ferns.map(f => forestPlantBounds(f.x, 0, f.size)),
    forestPlantBounds(tufts.from, 0),
    forestPlantBounds(tufts.to, 0)
  ]
  return {
    halfW: Math.max(...boxes.map(b => Math.max(-b.x1, b.x2))),
    above: Math.max(...boxes.map(b => -b.y1))
  }
}
