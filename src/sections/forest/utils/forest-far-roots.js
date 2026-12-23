import { applyParallaxPostFxToContext, FOREST_LAYER_GRADE } from './forest-parallax-grain.js'
import { forestDepthBlurRadiusPx } from './forest-focus-depth.js'
import { FOREST_PAL, forestRgb } from './forest-palette.js'
import * as PlantRoots from './forest-plant-roots.js'
import * as TreeRoots from './forest-tree-roots.js'
//
// The roots of the parallax rows' trees and bushes, painted into the soil once,
// with it: they lie still in it, whatever the rows do. The farther a row is,
// the softer its roots are (its depth's blur) and the more they sink into the
// haze — in the ground that is the soil's own colour (its row's contrast and
// saturation toward it).
//
// A tree's roots are one of STAMPS (the big trees' own ways of growing, by a
// seed of their own: painted once, as the trees are cut from one picture),
// scaled to its trunk, some mirrored; a bush has a tuft of thin ones.
//
// The rows are painted at BAKE of the world's size: they are soft anyway, and as
// long as the level. They go DEEP px into the soil.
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
const GRAIN_SEED = 50401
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
 * Paints the rows' roots as one picture, the farthest row first, to be laid on
 * the soil (see lay).
 * @param {Array<{trees: Array<{x: number, w: number}>, plants: Array<{x: number, size: number}>, depth: string, grade: string}>} rows - What stands on each row (world px), its depth and grade
 * @param {{x1: number, x2: number, groundY: number}} box - The soil's ends and its ground line (world px)
 * @returns {{canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number}} The picture, its context in world px, its place in the world
 */
export function picture(rows, { x1, x2, groundY }) {
  const { canvas, ctx } = newPicture(x1, x2, groundY)
  rows.forEach(row => {
    const own = newPicture(x1, x2, groundY)
    paint(own.ctx, row, groundY, 1)
    finish(own.canvas, row, BAKE)
    ctx.drawImage(own.canvas, x1, groundY, x2 - x1, DEEP)
    own.canvas.width = 0
  })
  return { canvas, ctx, x: x1, y: groundY, w: x2 - x1, h: DEEP }
}

/**
 * Lays the rows' roots on a picture of the soil.
 * @param {CanvasRenderingContext2D} ctx - The soil's context, in world px
 * @param {{canvas: HTMLCanvasElement, x: number, y: number, w: number, h: number}} roots - From picture()
 */
export function lay(ctx, { canvas, x, y, w, h }) {
  ctx.drawImage(canvas, x, y, w, h)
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
//
// An empty picture of the soil between two world X's, its context in world px.
//
function newPicture(x1, x2, groundY) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil((x2 - x1) * BAKE)
  canvas.height = DEEP * BAKE
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.scale(BAKE, BAKE)
  ctx.translate(-x1, -groundY)
  return { canvas, ctx }
}
function paintStamp({ tree, seed }) {
  const canvas = document.createElement('canvas')
  canvas.width = STAMP_HALF * 2
  canvas.height = STAMP_DEEP
  TreeRoots.paintBare(canvas.getContext('2d'), tree, seed, FOREST_PAL.forestFarRoots, -STAMP_HALF)
  return canvas
}
