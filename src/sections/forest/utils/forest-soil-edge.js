import * as CaveMoss from '../../cave/utils/cave-moss.js'
import * as SoilDetail from '../../cave/utils/cave-soil-detail.js'
import { perlin2 } from '../../../utils/gradient-noise.js'
import * as Soil from './forest-soil.js'
//
// The soil round an open space under the forest (the cave at its right end,
// the cut the eye-flower's roots tear, the roof over the cave under it): its
// edge is the edge of the cave level's grounds — the soil itself, crumbly
// and lit along the open side (cave-soil-detail.js), with that level's moss
// on it (cave-moss.js).
//
// The edge is torn by ROUGH: big and small nicks ([px, px a wave]). The soil
// is painted BELT px deep on the average (more or less by BELT_WAVE) and runs
// out over BELT_SOFT px into what it is laid on.
//
const ROUGH = [[3.4, 13], [1.5, 4.5]]
const BELT = 46
const BELT_WAVE = 12
const BELT_LEN = 37
const BELT_SOFT = 20
const SEED = { rough: 47, fade: 53 }
const HALF = 0.5
const RGBA = 4
const OPAQUE = 255
//
// The deepest the soil reaches from the edge (px).
//
export const REACH = BELT + BELT_WAVE + BELT_SOFT

/**
 * Paints the soil round an open space on a canvas of its own (at bake time
 * only; the space itself is left clear).
 * @param {Object} cfg
 * @param {{x1: number, y1: number, x2: number, y2: number}} cfg.box - World rect, whole px
 * @param {function(number, number): number} cfg.openAt - How open a world point is (0 soil … 1)
 * @param {function(Object): void} cfg.paintEdges - Lays the loose earth along the edges on the soil's layer ({canvas, ctx, x, y})
 * @param {function(number, number): number} [cfg.keepAt] - How much of the soil is kept at a point (0 … 1; none: all of it)
 * @returns {HTMLCanvasElement}
 */
export function paint({ box, openAt, paintEdges, keepAt }) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(box.x2 - box.x1)
  canvas.height = Math.ceil(box.y2 - box.y1)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const mask = document.createElement('canvas')
  mask.width = canvas.width
  mask.height = canvas.height
  fillMask(mask, box, openAt)
  const layer = { canvas, ctx, x: box.x1, y: box.y1 }
  ctx.translate(-box.x1, -box.y1)
  Soil.paintBare(ctx, { x1: box.x1, y1: box.y1, x2: box.x1 + canvas.width, y2: box.y1 + canvas.height }, () => {
    cutBy(ctx, mask, 'destination-out')
    paintEdges(layer)
  })
  cutBy(ctx, mask, 'destination-out')
  CaveMoss.paint(canvas, box.x1, box.y1, null, true)
  if (keepAt) {
    fillMask(mask, box, keepAt)
    cutBy(ctx, mask, 'destination-in')
  }
  mask.width = 0
  return canvas
}

/**
 * How far the edge is torn out of its line at a point.
 * @param {number} x - X
 * @param {number} y - Y
 * @returns {number} Px (over 0: into the open)
 */
export function tornBy(x, y) {
  return ROUGH.reduce((sum, [px, len], i) => sum + perlin2(x / len, y / len, SEED.rough + i) * px, 0)
}

/**
 * How open a point is by its depth in the soil: a soft px at the edge.
 * @param {number} edge - Px in the soil (under 0 in the open)
 * @returns {number} 0 … 1
 */
export function openBy(edge) {
  return Math.max(0, Math.min(1, HALF - edge))
}

/**
 * How much of the soil is kept so deep behind the edge.
 * @param {number} edge - How deep in the soil the point lies (px)
 * @param {number} x - X
 * @param {number} y - Y
 * @param {number} [share=1] - How much of its depth it has here (0 … 1)
 * @returns {number} 0 … 1
 */
export function beltAt(edge, x, y, share = 1) {
  const deep = (BELT + perlin2(x / BELT_LEN, y / BELT_LEN, SEED.fade) * BELT_WAVE * 2) * share
  return Math.max(0, Math.min(1, (deep - edge) / BELT_SOFT))
}

/**
 * Lays the loose earth along two upright walls of a soil layer: the painter
 * works along level edges, so the layer is turned on its side for it (the left
 * wall is an underside there, the right one a top).
 * @param {{canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, x: number, y: number}} layer - The soil's layer
 * @param {Float32Array} left - The left wall's world X a row of the layer
 * @param {Float32Array} right - The right wall's
 * @param {number} seed - Seed
 */
export function paintWalls(layer, left, right, seed) {
  const canvas = document.createElement('canvas')
  canvas.width = layer.canvas.height
  canvas.height = layer.canvas.width
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  drawTurned(ctx, layer.canvas)
  const turned = { canvas, ctx, x: layer.y, y: layer.x }
  ctx.translate(-turned.x, -turned.y)
  const open = new Float32Array(left.length).fill(1)
  SoilDetail.paintEdge(turned, { line: left, open, way: -1 }, seed)
  SoilDetail.paintEdge(turned, { line: right, open, way: 1 }, seed + 1)
  drawTurned(layer.ctx, canvas)
  canvas.width = 0
}
//
// Puts a picture in the place of a canvas's own, its rows as columns.
//
function drawTurned(ctx, picture) {
  ctx.save()
  ctx.setTransform(0, 1, 1, 0, 0, 0)
  ctx.imageSmoothingEnabled = false
  ctx.globalCompositeOperation = 'copy'
  ctx.drawImage(picture, 0, 0)
  ctx.restore()
}
//
// Every pixel's alpha by `alphaAt` (world X, Y).
//
function fillMask(mask, box, alphaAt) {
  const ctx = mask.getContext('2d')
  const { width, height } = mask
  const image = ctx.createImageData(width, height)
  for (let row = 0; row < height; row++) {
    for (let col = 0; col < width; col++) {
      image.data[(row * width + col) * RGBA + RGBA - 1] = alphaAt(box.x1 + col, box.y1 + row) * OPAQUE
    }
  }
  ctx.putImageData(image, 0, 0)
}
//
// Keeps or takes away what a mask as big as the canvas covers.
//
function cutBy(ctx, mask, how) {
  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.globalCompositeOperation = how
  ctx.drawImage(mask, 0, 0)
  ctx.restore()
}
