import { CFG } from '../cfg.js'
import { parseHex } from './helper.js'
//
// Takes light off the ground in a picture being baked (see
// CFG.visual.groundDarkening): every colour already painted on the canvas
// is multiplied by (1 - groundDarkening) toward black, its alpha kept — so
// whatever is painted after it (plants, water) is not touched. The fill is
// black atop what is there (source-atop: only where there is paint), the
// darker the more alpha it has: a colour c comes out as c * (1 - amount).
// A pure black on purpose: a multiplication toward any other dark hue
// would tint the soil instead of dimming it.
//
const DARKEN_COLOR = '#000000'
const HEX_RADIX = 16
const HEX_DIGITS = 2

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
 */
export function darken(ctx, x, y, w, h) {
  const amount = lightTaken()
  if (amount <= 0) return
  ctx.save()
  ctx.globalCompositeOperation = 'source-atop'
  ctx.globalAlpha = amount
  ctx.fillStyle = DARKEN_COLOR
  ctx.fillRect(x, y, w, h)
  ctx.restore()
}

/**
 * A tint toward a colour that also takes the ground's light off, for a
 * piece of ground painted among things that keep theirs (so no rect of the
 * canvas can be darkened): one tint giving exactly what tinting toward
 * `shade` by `shadeAmount` and darkening after would, in the shape the
 * atlas' pieces take it (Atlas.drawPiece). With shadeAmount 1 its colour
 * is `shade` itself darkened.
 * @param {string} shade - Colour tinted toward ('#rrggbb')
 * @param {number} shadeAmount - 0 = untouched, 1 = flat colour
 * @returns {{shade: string, shadeAmount: number}}
 */
export function tint(shade, shadeAmount) {
  const taken = lightTaken()
  const whole = shadeAmount + taken - shadeAmount * taken
  const share = whole > 0 ? shadeAmount * (1 - taken) / whole : 1
  const hex = parseHex(shade).map(c => Math.round(c * share).toString(HEX_RADIX).padStart(HEX_DIGITS, '0')).join('')
  return { shade: `#${hex}`, shadeAmount: whole }
}
//
// The share of light the ground loses (CFG.visual.groundDarkening, kept
// within 0 … 1).
//
function lightTaken() {
  return Math.max(0, Math.min(1, CFG.visual.groundDarkening))
}
