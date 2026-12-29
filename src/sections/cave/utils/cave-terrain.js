import * as BakeCache from '../../../utils/bake-cache.js'
import { pauseWhenDue } from '../../../utils/page-yield.js'
import { unloadSprite } from '../../../utils/sprite-unload.js'
import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import * as Cover from './cave-cover.js'
import * as Layout from './cave-layout.js'
import * as MossFront from './cave-moss-front.js'
import * as Scene from './cave-scene.js'
import * as Solid from './cave-solid.js'
//
// The cave's solid world (cave-scene.js) baked into tiles once per live k
// — each tile well under the 2048 px texture limit of mobile GPUs — with
// the film grain, and drawn as far as the window reaches. Every tile is a
// texture of its own: the narrow bottom row, small enough for Kaplay to
// pack onto a shared 2048² page, opened a 16 MB page for a strip of soil.
// What grows on it is not in them: it is alive (cave-front.js). The tiles
// are kept between visits (bake-cache.js, under their
// sprite's name): taken from the store, none is painted. With them goes the
// moss that is drawn over the hero (cave-moss-front.js), cut out of each tile
// as it is baked: where the store has none of it, the tiles are painted anew.
// So do the cells of SOLID_CELL px that are solid soil (cave-solid.js): the back
// wall is not drawn behind them — and those with nothing in them: the tiles are drawn without them (cave-cover.js).
//
const SPRITE_PREFIX = 'cave0-terrain-v2-'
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
const bakedFor = new WeakSet()
const mossFor = new WeakMap()
const solidFor = new WeakMap()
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
  const tiles = layTiles()
  bakedFor.has(k) || bakeTiles(k, tiles, cfg.onProgress)
  bakedFor.add(k)
  return { k, tiles, moss: mossFor.get(k), solid: solidFor.get(k), cover: Cover.create(k, 1), draw: { sprite: '', pos: null, width: 0, height: 0, opacity: 1 } }
}

/**
 * Bakes the tiles ahead of the level (once per k), with a pause after each
 * step, so the page is not held by them.
 * @param {Object} k - Kaplay instance
 * @param {(share: number) => void} onProgress - Told how far the bake is (0 … 1)
 * @returns {Promise<void>}
 */
export async function prewarm(k, onProgress) {
  if (bakedFor.has(k)) return
  const clock = { at: performance.now() }
  for (const share of tileSteps(k, layTiles())) {
    onProgress(share)
    await pauseWhenDue(clock)
  }
  bakedFor.add(k)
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
  const tag = `t${++rebakes}-`
  const tiles = layTiles().map(tile => ({ ...tile, name: tag + tile.name, isTrial: true }))
  const clock = { at: performance.now() }
  Scene.forgetSoil()
  const steps = tileSteps(k, tiles)
  let step = steps.next()
  while (!step.done) {
    await pauseWhenDue(clock)
    step = steps.next()
  }
  Scene.releaseBakeInputs()
  const old = inst.tiles
  inst.moss.isTrial && MossFront.release(inst.moss)
  inst.moss = step.value.moss
  inst.solid = step.value.solid
  inst.tiles = tiles
  old.forEach(tile => tile.isTrial && unloadSprite(k, tile.name))
}

/**
 * Gives the tiles and their moss back to the GPU, half of what the level holds
 * there: called as a level that shows no cave starts. The next entry takes them
 * from the store.
 * @param {Object} k - Kaplay instance
 */
export function release(k) {
  if (!bakedFor.has(k)) return
  layTiles().forEach(tile => unloadSprite(k, tile.name))
  MossFront.release(mossFor.get(k))
  mossFor.delete(k)
  solidFor.delete(k)
  bakedFor.delete(k)
}

/**
 * Whether the tiles are baked on this k.
 * @param {Object} k - Kaplay instance
 * @returns {boolean}
 */
export function isBaked(k) {
  return bakedFor.has(k)
}

/**
 * Draws the tiles the window overlaps, but for their bare cells.
 * @param {Object} inst - Terrain instance
 * @param {{left: number, top: number, right: number, bottom: number}} view - Visible world rect
 */
export function onDraw(inst, view) {
  Cover.onUpdateBare(inst.cover, view, inst.solid)
  inst.tiles.forEach(tile => drawTile(inst, tile, view))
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
      tiles.push({ name: `${SPRITE_PREFIX}${x}-${y}`, x, y, w: Math.min(TILE_W, Layout.WORLD_W - x), h: Math.min(TILE_H, Layout.WORLD_H - y) })
    }
  }
  return tiles
}
function drawTile({ cover, draw }, t, view) {
  if (t.x >= view.right || t.x + t.w <= view.left || t.y >= view.bottom || t.y + t.h <= view.top) return
  draw.sprite = t.name
  draw.pos = t
  draw.width = t.w
  draw.height = t.h
  Cover.onDraw(cover, 0, draw)
}
function bakeTiles(k, tiles, onProgress = null) {
  for (const share of tileSteps(k, tiles)) onProgress?.(share)
}
//
// The tiles a step at a time (each soil layer still to build, each tile),
// telling how far the bake is. The moss over the hero is cut out of them, their
// solid cells are read, and both are handed back at the end.
//
function* tileSteps(k, tiles) {
  let built = false
  const isTrial = tiles[0].isTrial
  const stored = isTrial ? null : MossFront.fromStore(k)
  const solid = stored && Solid.fromStore(SOLID_BAKE, Layout.WORLD_W, Layout.WORLD_H, SOLID_CELL)
  const read = solid ? null : Solid.create(Layout.WORLD_W, Layout.WORLD_H, SOLID_CELL)
  const moss = !stored ? MossFront.create(k, isTrial ? `t${rebakes}-` : '') : null
  for (let i = 0; i < tiles.length; i++) {
    const t = tiles[i]
    yield built ? LAYERS_SHARE + (1 - LAYERS_SHARE) * i / tiles.length : i / tiles.length
    const kept = stored ? BakeCache.image(Layout.BAKE_SCOPE, t.name, Boolean(read)) : null
    if (kept) {
      read && Solid.take(read, kept, t.x, t.y)
      k.loadSprite(t.name, kept, { singular: true })
      BakeCache.freeCanvas(kept)
      continue
    }
    if (!built) for (const share of Scene.layerSteps()) yield share * LAYERS_SHARE
    built = true
    const canvas = document.createElement('canvas')
    canvas.width = t.w
    canvas.height = t.h
    const ctx = canvas.getContext('2d')
    ctx.translate(-t.x, -t.y)
    const apart = moss && mossCanvas(t)
    Scene.paintTerrain(ctx, { x1: t.x, y1: t.y, x2: t.x + t.w, y2: t.y + t.h }, true, false, apart?.getContext('2d'))
    applyForestFilmGrainToCanvas(canvas, GRAIN_SEED + i)
    read && Solid.take(read, canvas, t.x, t.y)
    if (moss) {
      MossFront.takeTile(moss, canvas, apart, t.x, t.y)
      BakeCache.freeCanvas(apart)
    }
    k.loadSprite(t.name, canvas, { singular: true })
    t.isTrial ? BakeCache.freeCanvas(canvas) : BakeCache.keepImage(Layout.BAKE_SCOPE, t.name, canvas, true)
  }
  moss && MossFront.finish(moss)
  read && Solid.finish(read)
  read && !isTrial && Solid.keep(read, SOLID_BAKE)
  isTrial || mossFor.set(k, stored ?? moss)
  isTrial || solidFor.set(k, solid ?? read)
  return { moss, solid: solid ?? read }
}
function mossCanvas(t) {
  const canvas = document.createElement('canvas')
  canvas.width = t.w
  canvas.height = t.h
  canvas.getContext('2d', { willReadFrequently: true }).translate(-t.x, -t.y)
  return canvas
}
