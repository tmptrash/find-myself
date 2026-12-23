import { applyParallaxPostFxToContext, FOREST_LAYER_GRADE } from './forest-parallax-grain.js'
import { forestDepthBlurRadiusPx } from './forest-focus-depth.js'
import { FOREST_PAL, forestRgb } from './forest-palette.js'
import * as PlantRoots from './forest-plant-roots.js'
import * as TreeRoots from './forest-tree-roots.js'
//
// The roots of the parallax rows' trees and bushes in the soil under them,
// drawn by the rows' own rules: each row goes with its own speed (the caller
// gives where its picture stands now), and the farther it is, the softer it
// is (its depth's blur) and the more it sinks into the haze — in the ground
// that is the soil's own colour (its row's contrast and saturation toward it).
//
// A tree's roots are one of STAMPS (the big trees' own ways of growing, by a
// seed of their own: painted once, as the trees are cut from one picture),
// scaled to its trunk, some mirrored; a bush has a tuft of thin ones.
//
// A row is baked at BAKE of the world's size: it is soft anyway, and it is as
// long as the level. It goes DEEP px into the soil.
//
const STAMPS = [
  { tree: TreeRoots.TREE.LEFT, seed: 9203, trunk: 56 },
  { tree: TreeRoots.TREE.SHORE, seed: 9209, trunk: 70 },
  { tree: TreeRoots.TREE.STUMP, seed: 9221, trunk: 66 },
  { tree: TreeRoots.TREE.LEFT, seed: 9227, trunk: 56 },
  { tree: TreeRoots.TREE.SHORE, seed: 9239, trunk: 70 }
]
const STAMP_HALF = 330
const STAMP_DEEP = 335
const SCALE_MOST = 0.85
const BAKE = 0.5
const DEEP = 250
const TILE = 2048
const GRAIN_SEED = 50401
//
// Over the lake the soil begins at its bed: the row is drawn there in slices
// SLICE px wide, each from under the bed on.
//
const SLICE = 8
const SPRITE_PREFIX = 'forest0-far-roots'
const rowsByK = new WeakMap()
let stamps = null

/**
 * What stands on a row whose bushes are drawn by themselves: tufts of roots at
 * uneven gaps along it.
 * @param {number} x1 - Left end (world X)
 * @param {number} x2 - Right end
 * @param {number} size - The bushes' height (px)
 * @param {number} gap - The gap between them on the average (px)
 * @returns {Array<{x: number, size: number}>}
 */
export function scatter(x1, x2, size, gap) {
  const plants = []
  for (let x = x1 + Math.random() * gap; x < x2; x += gap * (0.5 + Math.random())) plants.push({ x, size: size * (0.6 + Math.random() * 0.6) })
  return plants
}

/**
 * Bakes a row's roots (once per live k).
 * @param {Object} k - Kaplay instance
 * @param {string} row - The row's name
 * @param {Object} cfg
 * @param {Array<{x: number, w: number}>} cfg.trees - Its trees' feet (world X) and their trunks' widths
 * @param {Array<{x: number, size: number}>} cfg.plants - Its bushes' feet and heights
 * @param {number} cfg.x1 - World X of its picture's left end
 * @param {number} cfg.width - The picture's width (px)
 * @param {number} cfg.groundY - The ground line
 * @param {string} cfg.depth - Its depth (forestDepthBlurRadiusPx)
 * @param {string} cfg.grade - Its grade (FOREST_LAYER_GRADE)
 */
export function bake(k, row, cfg) {
  const w = Math.ceil(cfg.width * BAKE)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = DEEP * BAKE
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.scale(BAKE, BAKE)
  ctx.translate(-cfg.x1, -cfg.groundY)
  paint(ctx, cfg, cfg.groundY, 1)
  finish(canvas, cfg, BAKE)
  const tiles = []
  for (let x = 0; x < w; x += TILE) {
    const tile = document.createElement('canvas')
    tile.width = Math.min(TILE, w - x)
    tile.height = canvas.height
    tile.getContext('2d').drawImage(canvas, -x, 0)
    const sprite = `${SPRITE_PREFIX}-${row}-${tiles.length}`
    k.loadSprite(sprite, tile, { singular: true, filter: 'linear' })
    tiles.push({ sprite, x1: x / BAKE, x2: (x + tile.width) / BAKE })
    tile.width = 0
  }
  canvas.width = 0
  rowsByK.has(k) || rowsByK.set(k, new Map())
  rowsByK.get(k).set(row, { tiles, y: cfg.groundY, pos: k.vec2(0, 0) })
}

/**
 * Paints a row's roots on a canvas, not finished (see finish).
 * @param {CanvasRenderingContext2D} ctx - Target context
 * @param {{trees: Array<{x: number, w: number}>, plants: Array<{x: number, size: number}>}} feet - What stands on the row (canvas px)
 * @param {number} groundY - The ground line
 * @param {number} scale - Size over the level's
 */
export function paint(ctx, { trees, plants }, groundY, scale) {
  stamps ??= STAMPS.map(paintStamp)
  ctx.imageSmoothingQuality = 'high'
  trees.forEach(({ x, w }, i) => {
    const at = i % STAMPS.length
    const s = Math.min(SCALE_MOST * scale, w / STAMPS[at].trunk)
    ctx.save()
    ctx.translate(x, groundY)
    ctx.scale(Math.random() < 0.5 ? -s : s, s)
    ctx.drawImage(stamps[at], -STAMP_HALF, 0)
    ctx.restore()
  })
  PlantRoots.paint(ctx, plants, groundY, scale)
}

/**
 * Gives a painted row its depth: its blur and its grade, toward the soil.
 * @param {HTMLCanvasElement} canvas - The row's canvas
 * @param {{depth: string, grade: string}} row - Its depth and grade
 * @param {number} scale - The canvas's px a px of the level
 */
export function finish(canvas, { depth, grade }, scale) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  applyParallaxPostFxToContext(ctx, canvas.width, canvas.height, {
    blurRadius: forestDepthBlurRadiusPx(depth) * scale,
    grade: { ...FOREST_LAYER_GRADE[grade], haze: forestRgb(FOREST_PAL.forestFarRoots.soil) },
    grainSeedOffset: GRAIN_SEED
  })
}

/**
 * Lets go of what the rows are painted with.
 */
export function release() {
  stamps?.forEach(stamp => { stamp.width = 0 })
  stamps = null
}

/**
 * Draws a row's roots in the soil in sight.
 * @param {Object} k - Kaplay instance
 * @param {string} row - The row's name
 * @param {number} drawX - World X its picture's left end stands at now
 * @param {{left: number, right: number}} view - World X's in sight
 * @param {{x1: number, x2: number, tops: Float32Array}} lake - Where the soil begins under the lake (see lakeTops)
 */
export function onDraw(k, row, drawX, view, lake) {
  const baked = rowsByK.get(k)?.get(row)
  if (!baked) return
  baked.tiles.forEach(tile => {
    const x1 = Math.max(view.left, drawX + tile.x1)
    const x2 = Math.min(view.right, drawX + tile.x2)
    if (x2 <= x1) return
    drawPart(k, baked, tile, drawX, x1, Math.min(x2, lake.x1), baked.y)
    drawPart(k, baked, tile, drawX, Math.max(x1, lake.x2), x2, baked.y)
    const last = Math.min(lake.tops.length - 1, Math.floor((x2 - lake.x1) / SLICE))
    for (let i = Math.max(0, Math.floor((x1 - lake.x1) / SLICE)); i <= last; i++) {
      const at = lake.x1 + i * SLICE
      drawPart(k, baked, tile, drawX, Math.max(x1, at), Math.min(x2, at + SLICE, lake.x2), lake.tops[i])
    }
  })
}

/**
 * Where the soil begins under a lake, a slice of the rows at a time.
 * @param {number} x1 - The open water's left end (world X)
 * @param {number} x2 - Its right end
 * @param {function(number): number} bedAt - The bed's world Y at a world X
 * @returns {{x1: number, x2: number, tops: Float32Array}}
 */
export function lakeTops(x1, x2, bedAt) {
  const tops = Float32Array.from({ length: Math.ceil((x2 - x1) / SLICE) }, (_, i) => Math.max(bedAt(x1 + i * SLICE), bedAt(Math.min(x2, x1 + (i + 1) * SLICE))))
  return { x1, x2, tops }
}
//
// One stretch of a tile from world x1 to x2, from world Y `top` down.
//
function drawPart(k, baked, tile, drawX, x1, x2, top) {
  const h = baked.y + DEEP - top
  if (x2 <= x1 || h <= 0) return
  const w = tile.x2 - tile.x1
  baked.pos.x = x1
  baked.pos.y = top
  k.drawSprite({
    sprite: tile.sprite,
    pos: baked.pos,
    width: x2 - x1,
    height: h,
    quad: { x: (x1 - drawX - tile.x1) / w, y: (top - baked.y) / DEEP, w: (x2 - x1) / w, h: h / DEEP }
  })
}
function paintStamp({ tree, seed }) {
  const canvas = document.createElement('canvas')
  canvas.width = STAMP_HALF * 2
  canvas.height = STAMP_DEEP
  TreeRoots.paintBare(canvas.getContext('2d'), tree, seed, FOREST_PAL.forestFarRoots, -STAMP_HALF)
  return canvas
}
