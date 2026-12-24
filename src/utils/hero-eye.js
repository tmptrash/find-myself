import { CFG } from '../cfg.js'
//
// The hero's open eyes as he faces the player, drawn over his picture (its eye
// rings are empty): into his baked frames (hero-picture.js) and, live, into
// the loader's hero (loader-hero.js) — off the page's thread too, so nothing of
// the page is used here. All of it in px of his sheet (hero.png).
//
// The eyes (ring centres, left then right) and the pupil painted into
// them, measured from the run/jump eyes: a near-black disc of PUPIL_R that
// sits PUPIL_TRAVEL off the eye's centre when it looks aside, with a light
// notch (the glint) on its upper left — GLINT_X/Y off the pupil's centre,
// GLINT_R wide, cutting GLINT_CUT of the pupil away.
//
export const IDLE_EYES = [{ x: 2018, y: 502.3 }, { x: 2048.6, y: 502.3 }]
const PUPIL_R = 5.2
export const PUPIL_TRAVEL = 5
const GLINT_X = -3.4
const GLINT_Y = -2.8
const GLINT_R = 1.9
const GLINT_CUT = 0.7
/**
 * The side of the square a pupil is baked on (px of the sheet).
 */
export const PUPIL_SIDE = Math.ceil(PUPIL_R * 2) + 2
//
// A lid closing over an open eye (the hero dozing off, blinking): its edge is a
// LID_LINE_W stroke across the ring (EYE_RING_R, the ring line's middle)
// sagging LID_SAG at the middle; the pupil shows only below it. At lid 0
// the edge stands EYE_INNER_R above the eye's centre, at 1 as far below.
//
const EYE_RING_R = 9.8
export const EYE_INNER_R = 8.5
const LID_LINE_W = 2.2
const LID_SAG = 2
const FULL_TURN = Math.PI * 2

/**
 * Bakes one pupil, centred on its canvas (PUPIL_SIDE square): the dark disc
 * with the glint notch cut out of it.
 * @param {CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D} ctx - The context of an empty canvas, PUPIL_SIDE × `density` px a side
 * @param {number} [density=1] - Canvas px a px of the sheet
 */
export function bakePupil(ctx, density = 1) {
  const c = PUPIL_SIDE / 2
  ctx.scale(density, density)
  ctx.fillStyle = CFG.visual.colors.hero.eyePupil
  ctx.beginPath()
  ctx.arc(c, c, PUPIL_R, 0, FULL_TURN)
  ctx.fill()
  ctx.globalCompositeOperation = 'destination-out'
  ctx.globalAlpha = GLINT_CUT
  ctx.beginPath()
  ctx.arc(c + GLINT_X, c + GLINT_Y, GLINT_R, 0, FULL_TURN)
  ctx.fill()
}

/**
 * Paints one open eye's pupil, under its lid when the lid has started closing:
 * the pupil is clipped to below the lid's edge, and the edge is drawn.
 * @param {CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D} ctx - Canvas context, set to the sheet's px
 * @param {CanvasImageSource} pupil - A baked pupil (bakePupil)
 * @param {number} cx - X of the eye's centre
 * @param {number} cy - Y of it
 * @param {{x: number, y: number}} look - Look direction, length 0..1
 * @param {number} lid - How far the lid has closed (0..1)
 */
export function paintEye(ctx, pupil, cx, cy, look, lid) {
  const px = cx + look.x * PUPIL_TRAVEL - PUPIL_SIDE / 2
  const py = cy + look.y * PUPIL_TRAVEL - PUPIL_SIDE / 2
  if (lid <= 0) {
    ctx.drawImage(pupil, px, py, PUPIL_SIDE, PUPIL_SIDE)
    return
  }
  const lidY = cy - EYE_INNER_R + lid * EYE_INNER_R * 2
  const halfW = Math.sqrt(Math.max(0, EYE_RING_R * EYE_RING_R - (lidY - cy) * (lidY - cy)))
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(cx - halfW, lidY)
  ctx.quadraticCurveTo(cx, lidY + LID_SAG * 2, cx + halfW, lidY)
  ctx.lineTo(cx + EYE_RING_R, cy + EYE_RING_R)
  ctx.lineTo(cx - EYE_RING_R, cy + EYE_RING_R)
  ctx.closePath()
  ctx.clip()
  ctx.drawImage(pupil, px, py, PUPIL_SIDE, PUPIL_SIDE)
  ctx.restore()
  ctx.strokeStyle = CFG.visual.colors.hero.eyeLid
  ctx.lineWidth = LID_LINE_W
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(cx - halfW, lidY)
  ctx.quadraticCurveTo(cx, lidY + LID_SAG * 2, cx + halfW, lidY)
  ctx.stroke()
}
