import { FOREST_PAL, forestRgb } from './forest-palette.js'
//
// Soft contact shadows of the forest — palette-only colours.
//
const CONTACT_SHADOW_CORE_ALPHA = 0.4
const CONTACT_SHADOW_MID_ALPHA = 0.17
const CONTACT_SHADOW_SINK_FRAC = 0.14

/**
 * RGB triplet for soft ground contact shadows (cool forest shadow swatch).
 * @returns {{ r: number, g: number, b: number }}
 */
export function forestContactShadowRgb() {
  return forestRgb(FOREST_PAL.forestShadow)
}

/**
 * Soft elliptical contact shadow on the ground line (paint before the object).
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} cx - Centre X on the ground
 * @param {number} groundY - Ground contact Y
 * @param {number} rx - Shadow half-width
 * @param {number} ry - Shadow half-height
 * @param {{ r: number, g: number, b: number }} shadowRgb
 * @param {number} [strength=1] - Scales opacity
 */
export function paintForestContactShadow(ctx, cx, groundY, rx, ry, shadowRgb, strength = 1) {
  const { r, g, b } = shadowRgb
  const coreA = CONTACT_SHADOW_CORE_ALPHA * strength
  const midA = CONTACT_SHADOW_MID_ALPHA * strength
  const grad = ctx.createRadialGradient(cx, groundY, 0, cx, groundY, rx)
  grad.addColorStop(0, `rgba(${r},${g},${b},${coreA})`)
  grad.addColorStop(0.55, `rgba(${r},${g},${b},${midA})`)
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`)
  ctx.fillStyle = grad
  ctx.beginPath()
  ctx.ellipse(cx, groundY + ry * CONTACT_SHADOW_SINK_FRAC, rx, ry, 0, 0, Math.PI * 2)
  ctx.fill()
}
