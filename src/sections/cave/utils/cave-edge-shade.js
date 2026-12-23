import { drawFiltered } from '../../../utils/canvas-filter.js'
import { CAVE_CFG } from '../cfg.js'
//
// The soft shade the soil casts on the far wall behind it: all along its
// edge — under the platforms, over them, at their ends, along the ceiling
// and the walls —, darkest at the edge (about half of ALPHA) and gone some
// twice BLUR px out. It is the soil's own shape blurred, laid behind it; no
// more than a soft smear, so it is worked out SMALL times smaller.
//
const SMALL = 4
const BLUR = 7
const ALPHA = 0.72

/**
 * Lays the shade behind what is painted on a canvas (at bake time).
 * @param {CanvasRenderingContext2D} ctx - Its context
 * @param {HTMLCanvasElement} shape - What castShape gave of the soil on it
 */
export function paint(ctx, shape) {
  const { width, height } = ctx.canvas
  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.globalCompositeOperation = 'destination-over'
  ctx.globalAlpha = ALPHA
  ctx.imageSmoothingEnabled = true
  ctx.drawImage(shape, 0, 0, shape.width, shape.height, 0, 0, width, height)
  ctx.restore()
  shape.width = 0
  shape.height = 0
}

/**
 * The shade of the soil on a canvas, small, before anything but soil is on it.
 * @param {HTMLCanvasElement} soil - The soil
 * @returns {HTMLCanvasElement} For paint, which gives it back
 */
export function castShape(soil) {
  const small = blank(soil)
  const sctx = small.getContext('2d')
  sctx.imageSmoothingEnabled = true
  sctx.imageSmoothingQuality = 'high'
  sctx.drawImage(soil, 0, 0, small.width, small.height)
  const shape = blank(soil)
  const ctx = shape.getContext('2d')
  drawFiltered(ctx, { blur: BLUR / SMALL }, small, 0, 0)
  ctx.globalCompositeOperation = 'source-in'
  ctx.fillStyle = CAVE_CFG.earth.detail.under
  ctx.fillRect(0, 0, shape.width, shape.height)
  small.width = 0
  small.height = 0
  return shape
}
function blank(soil) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(soil.width / SMALL)
  canvas.height = Math.ceil(soil.height / SMALL)
  return canvas
}
