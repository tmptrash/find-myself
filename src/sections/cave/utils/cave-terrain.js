import * as BakeCache from '../../../utils/bake-cache.js'
import { pauseWhenDue } from '../../../utils/page-yield.js'
import * as StripPage from '../../../utils/strip-page.js'
import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import * as Layout from './cave-layout.js'
import * as MossFront from './cave-moss-front.js'
import * as Scene from './cave-scene.js'
import * as SoilStrip from './cave-soil-strip.js'
import * as Solid from './cave-solid.js'
//
// The cave's solid world (cave-scene.js) baked tile by tile once per live k, with
// the film grain, and drawn as far as the window reaches. A tile's sides are whole
// cells of SOLID_CELL px, and it is not kept itself: what of it is soil goes on the GPU's pages in strips,
// its air does not (cave-soil-strip.js).
// What grows on it is not in them: it is alive (cave-front.js). With the strips go the
// moss that is drawn over the hero (cave-moss-front.js), cut out of each tile
// as it is baked, and the cells that are solid soil (cave-solid.js): the back
// wall is not drawn behind them. All three are kept between visits (bake-cache.js):
// taken from the store, no tile is painted; where it lacks any of them, all are painted anew.
//
const TILE_W = 1200
const TILE_H = 750
const GRAIN_SEED = 9200
const SOLID_CELL = 30
const SOLID_BAKE = 'terrain-cells'
//
// A first bake builds the soil layers before its tiles (Scene.buildLayers),
// the most of its time: LAYERS_SHARE of the progress told (create's
// onProgress) is theirs, the rest the tiles'.
//
const LAYERS_SHARE = 0.75
const soilFor = new WeakMap()
let rebakes = 0

/**
 * Bakes the terrain tiles on this k (once).
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {(share: number) => void} [cfg.onProgress] - Told how far the bake is (0 … 1) as each soil layer and each tile comes in
 * @returns {Object} Terrain instance
 */
export function create(cfg) {
  const { k } = cfg
  soilFor.has(k) || bakeTiles(k, cfg.onProgress)
  return { k, ...soilFor.get(k), isTrial: false }
}

/**
 * Bakes the tiles ahead of the level (once per k), with a pause after each
 * step, so the page is not held by them.
 * @param {Object} k - Kaplay instance
 * @param {(share: number) => void} onProgress - Told how far the bake is (0 … 1)
 * @returns {Promise<void>}
 */
export async function prewarm(k, onProgress) {
  if (soilFor.has(k)) return
  const clock = { at: performance.now() }
  for (const share of tileSteps(k)) {
    onProgress(share)
    await pauseWhenDue(clock)
  }
}

/**
 * Bakes the tiles anew as cfg `earth` stands now (the layers panel's
 * numbers), a pause after each step, and draws them once all are done; they
 * are not kept for the next visit.
 * @param {Object} inst - Terrain instance
 * @returns {Promise<void>}
 */
export async function rebake(inst) {
  const { k } = inst
  const clock = { at: performance.now() }
  Scene.forgetSoil()
  const steps = tileSteps(k, `t${++rebakes}-`)
  let step = steps.next()
  while (!step.done) {
    await pauseWhenDue(clock)
    step = steps.next()
  }
  Scene.releaseBakeInputs()
  inst.isTrial && letGo(inst)
  Object.assign(inst, step.value, { isTrial: true })
}

/**
 * Gives the soil and its moss back to the GPU, half of what the level holds
 * there: called as a level that shows no cave starts. The next entry takes them
 * from the store.
 * @param {Object} k - Kaplay instance
 */
export function release(k) {
  if (!soilFor.has(k)) return
  letGo(soilFor.get(k))
  soilFor.delete(k)
}

/**
 * Whether the tiles are baked on this k.
 * @param {Object} k - Kaplay instance
 * @returns {boolean}
 */
export function isBaked(k) {
  return soilFor.has(k)
}

/**
 * Draws the soil the window overlaps.
 * @param {Object} inst - Terrain instance
 * @param {{left: number, top: number, right: number, bottom: number}} view - Visible world rect
 */
export function onDraw(inst, view) {
  StripPage.onDraw(inst.strips, view)
}

/**
 * Draws the moss of the terrain's tops alone round a world point and down from
 * it, for what stands in it.
 * @param {Object} inst - Terrain instance
 * @param {number} x - World X
 * @param {number} y - World Y it is drawn from
 * @param {number} reach - How far off the point, to the sides and down (world px)
 */
export function onDrawMoss(inst, x, y, reach) {
  MossFront.onDraw(inst.moss, x, y, reach)
}

/**
 * Whether there is any moss for onDrawMoss to draw.
 * @param {Object} inst - Terrain instance
 * @param {number} x - World X
 * @param {number} y - World Y it is drawn from
 * @param {number} reach - How far off the point, to the sides and down (world px)
 * @returns {boolean}
 */
export function hasMoss(inst, x, y, reach) {
  return MossFront.isAt(inst.moss, x, y, reach)
}
//
// The tiles the world is cut into.
//
function layTiles() {
  const tiles = []
  for (let y = 0; y < Layout.WORLD_H; y += TILE_H) {
    for (let x = 0; x < Layout.WORLD_W; x += TILE_W) {
      tiles.push({ x, y, w: Math.min(TILE_W, Layout.WORLD_W - x), h: Math.min(TILE_H, Layout.WORLD_H - y) })
    }
  }
  return tiles
}
function letGo({ strips, moss }) {
  StripPage.release(strips)
  MossFront.release(moss)
}
function bakeTiles(k, onProgress = null) {
  for (const share of tileSteps(k)) onProgress?.(share)
}
//
// What the terrain is drawn with (`strips`, `moss`, `solid`): the kept one, or worked out a step at a time (each soil layer to
// build, each tile), telling how far the bake is. A bake with a tag is a trial: handed back alone, the level's own stays.
//
function* tileSteps(k, tag = '') {
  const soil = (tag ? null : fromStore(k)) ?? (yield* paintSteps(k, tag))
  tag || soilFor.set(k, soil)
  return soil
}
function fromStore(k) {
  const solid = Solid.fromStore(SOLID_BAKE, Layout.WORLD_W, Layout.WORLD_H, SOLID_CELL)
  const strips = solid && SoilStrip.fromStore(k)
  const moss = strips && MossFront.fromStore(k)
  strips && !moss && StripPage.release(strips)
  return moss ? { strips, moss, solid } : null
}
function* paintSteps(k, tag) {
  const tiles = layTiles()
  const soil = { strips: SoilStrip.create(k, tag), moss: MossFront.create(k, tag), solid: Solid.create(Layout.WORLD_W, Layout.WORLD_H, SOLID_CELL) }
  for (const share of Scene.layerSteps()) yield share * LAYERS_SHARE
  for (let i = 0; i < tiles.length; i++) {
    yield LAYERS_SHARE + (1 - LAYERS_SHARE) * i / tiles.length
    paintTile(soil, tiles[i], i)
  }
  SoilStrip.finish(soil.strips)
  MossFront.finish(soil.moss)
  Solid.finish(soil.solid)
  tag || Solid.keep(soil.solid, SOLID_BAKE)
  return soil
}
//
// One tile painted, and all that is wanted of it taken.
//
function paintTile({ strips, moss, solid }, t, i) {
  const canvas = document.createElement('canvas')
  canvas.width = t.w
  canvas.height = t.h
  const ctx = canvas.getContext('2d')
  ctx.translate(-t.x, -t.y)
  const apart = mossCanvas(t)
  Scene.paintTerrain(ctx, { x1: t.x, y1: t.y, x2: t.x + t.w, y2: t.y + t.h }, true, false, apart.getContext('2d'))
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED + i)
  Solid.take(solid, canvas, t.x, t.y)
  SoilStrip.takeTile(strips, canvas, t, solid)
  MossFront.takeTile(moss, canvas, apart, t.x, t.y)
  BakeCache.freeCanvas(apart)
  BakeCache.freeCanvas(canvas)
}
function mossCanvas(t) {
  const canvas = document.createElement('canvas')
  canvas.width = t.w
  canvas.height = t.h
  canvas.getContext('2d', { willReadFrequently: true }).translate(-t.x, -t.y)
  return canvas
}
