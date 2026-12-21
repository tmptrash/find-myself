import { CFG } from '../cfg.js'
import { parseHex } from './helper.js'
//
// Takes light off the ground in a picture being baked (see
// CFG.visual.groundDarkening): every colour already painted on the canvas
// goes groundDarkening of the way to CFG.visual.groundShade, its alpha
// kept — so whatever is painted after it (plants, water) is not touched.
// The fill is atop what is there (source-atop: only where there is paint).
//
const BYTE_MAX = 255
const MOST_TAKEN = 0.95

/**
 * Darkens everything painted so far in a rect of a canvas (the context's
 * current transform places the rect). Call it once per picture, once all
 * the ground is painted and before anything that is not ground goes on —
 * not twice over the same paint.
 * @param {CanvasRenderingContext2D} ctx - Target context
 * @param {number} x - Left of the rect (in the context's units)
 * @param {number} y - Top of the rect
 * @param {number} w - Width of the rect
 * @param {number} h - Height of the rect
 * @param {function(CanvasRenderingContext2D): void} [spare] - Paints what
 *   keeps its light, in the same units: the more opaque, the less is taken
 */
export function darken(ctx, x, y, w, h, spare = null) {
  const amount = lightTaken()
  if (amount <= 0) return
  const mask = spare && sparedMask(x, y, w, h, spare)
  ctx.save()
  ctx.globalCompositeOperation = 'source-atop'
  ctx.globalAlpha = amount
  ctx.fillStyle = CFG.visual.groundShade
  mask ? ctx.drawImage(mask, x, y) : ctx.fillRect(x, y, w, h)
  ctx.restore()
  mask && (mask.width = 0)
}

/**
 * The colour to paint before the darkening for it to look as given after it.
 * @param {string} hex - The colour as it is to look
 * @returns {Array<number>} Its red, green and blue, 0 … 255
 */
export function undarkened(hex) {
  const amount = Math.min(MOST_TAKEN, lightTaken())
  const shade = parseHex(CFG.visual.groundShade)
  return parseHex(hex).map((v, i) => Math.round(Math.max(0, Math.min(BYTE_MAX, (v - shade[i] * amount) / (1 - amount)))))
}

//
// The rect's darkening with holes in it: the shade all over, then what is to
// keep its light taken back out of it.
//
function sparedMask(x, y, w, h, spare) {
  const mask = document.createElement('canvas')
  mask.width = Math.ceil(w)
  mask.height = Math.ceil(h)
  const ctx = mask.getContext('2d')
  ctx.fillStyle = CFG.visual.groundShade
  ctx.fillRect(0, 0, mask.width, mask.height)
  ctx.translate(-x, -y)
  ctx.globalCompositeOperation = 'destination-out'
  spare(ctx)
  return mask
}
//
// The share of light the ground loses (CFG.visual.groundDarkening, kept
// within 0 … 1).
//
function lightTaken() {
  return Math.max(0, Math.min(1, CFG.visual.groundDarkening))
}
