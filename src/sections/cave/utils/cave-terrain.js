import * as BakeCache from '../../../utils/bake-cache.js'
import { pauseWhenDue } from '../../../utils/page-yield.js'
import { unloadSprite } from '../../../utils/sprite-unload.js'
import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import * as Layout from './cave-layout.js'
import * as Scene from './cave-scene.js'
//
// The cave's solid world (cave-scene.js) baked into tiles once per live k
// — each tile well under the 2048 px texture limit of mobile GPUs — with
// the film grain, and drawn as far as the window reaches. Every tile is a
// texture of its own: the narrow bottom row, small enough for Kaplay to
// pack onto a shared 2048² page, opened a 16 MB page for a strip of soil.
// With the plants painted into the rock hidden (the layers panel), the
// tiles are baked again without them (once per live k, the first time:
// BARE_PREFIX) and drawn instead, each as soon as it is loaded. The tiles
// with the plants are kept between visits (bake-cache.js, under their
// sprite's name): taken from the store, none is painted.
//
const SPRITE_PREFIX = 'cave0-terrain-v1-'
const BARE_PREFIX = 'cave0-terrain-bare-v1-'
const TILE_W = 1200
const TILE_H = 750
const GRAIN_SEED = 9200
//
// A first bake builds the soil layers before its tiles (Scene.buildLayers),
// the most of its time: LAYERS_SHARE of the progress told (create's
// onProgress) is theirs, the rest the tiles'.
//
const LAYERS_SHARE = 0.75
const bakedFor = new WeakSet()
const bareFor = new WeakSet()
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
  bakedFor.has(k) || bakeTiles(k, tiles, true, cfg.onProgress)
  bakedFor.add(k)
  return { k, tiles }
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
  for (const share of tileSteps(k, layTiles(), true)) {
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
  const tiles = layTiles().map(tile => ({ ...tile, name: tag + tile.name, bare: tag + tile.bare, isTrial: true }))
  const clock = { at: performance.now() }
  Scene.forgetSoil()
  for (const steps = tileSteps(k, tiles, true); !steps.next().done;) await pauseWhenDue(clock)
  Scene.releaseBakeInputs()
  const old = inst.tiles
  inst.tiles = tiles
  bareFor.delete(k)
  old.forEach(tile => tile.isTrial && [tile.name, tile.bare].forEach(name => unloadSprite(k, name)))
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
 * Draws the tiles the window overlaps — with the plants painted into the
 * rock, or (plants off) without them.
 * @param {Object} inst - Terrain instance
 * @param {{left: number, top: number, right: number, bottom: number}} view - Visible world rect
 * @param {boolean} [plants=true] - Whether its plants are shown
 */
export function onDraw(inst, view, plants = true) {
  if (!plants && !bareFor.has(inst.k)) {
    bareFor.add(inst.k)
    bakeTiles(inst.k, inst.tiles, false)
    Scene.releaseBakeInputs()
  }
  inst.tiles.forEach(tile => drawTile(inst.k, tile, view, plants))
}
//
// The tiles the world is cut into.
//
function layTiles() {
  const tiles = []
  for (let y = 0; y < Layout.WORLD_H; y += TILE_H) {
    for (let x = 0; x < Layout.WORLD_W; x += TILE_W) {
      tiles.push({ name: `${SPRITE_PREFIX}${x}-${y}`, bare: `${BARE_PREFIX}${x}-${y}`, x, y, w: Math.min(TILE_W, Layout.WORLD_W - x), h: Math.min(TILE_H, Layout.WORLD_H - y) })
    }
  }
  return tiles
}
function drawTile(k, t, view, plants) {
  const sprite = plants || !k.getSprite(t.bare)?.data ? t.name : t.bare
  t.x < view.right && t.x + t.w > view.left && t.y < view.bottom && t.y + t.h > view.top &&
    k.drawSprite({ sprite, pos: k.vec2(t.x, t.y) })
}
function bakeTiles(k, tiles, plants, onProgress = null) {
  for (const share of tileSteps(k, tiles, plants)) onProgress?.(share)
}
//
// The tiles a step at a time (each soil layer still to build, each tile),
// telling how far the bake is.
//
function* tileSteps(k, tiles, plants) {
  let built = false
  for (let i = 0; i < tiles.length; i++) {
    const t = tiles[i]
    yield built ? LAYERS_SHARE + (1 - LAYERS_SHARE) * i / tiles.length : i / tiles.length
    const kept = plants && !t.isTrial ? BakeCache.image(Layout.BAKE_SCOPE, t.name) : null
    if (kept) {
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
    Scene.paintTerrain(ctx, { x1: t.x, y1: t.y, x2: t.x + t.w, y2: t.y + t.h }, true, plants)
    applyForestFilmGrainToCanvas(canvas, GRAIN_SEED + i)
    k.loadSprite(plants ? t.name : t.bare, canvas, { singular: true })
    plants && !t.isTrial ? BakeCache.keepImage(Layout.BAKE_SCOPE, t.name, canvas, true) : BakeCache.freeCanvas(canvas)
  }
}
