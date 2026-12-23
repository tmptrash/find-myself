import * as EyeMotion from './loader-eye-motion.js'
import * as Ring from './loader-ring.js'
import { STEP } from './loader-ink.js'
//
// The loader's stalk-eye (loader-stage.js draws it while a scene loads): a
// level's own one, growing round the hero (loader-ring.js) with the loading
// progress. It sways, looks about and blinks (loader-eye-motion.js). How it
// looks is its level's: a `look` (forest-loader-eye.js, cave-loader-eye.js)
// draws its stalk and its eye on a 2D canvas, in that level's own px, `px` units
// of the loader's picture (Ring.VIEW) to each. Drawn off the page's thread too
// (loader-worker.js), so nothing of the page is used here.
//
// Slow sway: a main wave and a weaker, slower one, so the bend never repeats
// exactly; both grow from nothing at the stalk's foot.
//
const WAVE = { amp: 7, freq: 0.045, speed: 2.2 }
const WAVE2 = { amp: 2.2, freq: 0.021, speed: 0.9, phase: 1.4 }
const FULL = 100

/**
 * Creates a loader eye.
 * @param {Object} look - How its level draws it
 * @param {number} look.px - Units of the loader's picture a px of the level
 * @param {number} look.pupilOut - How far its pupil looks off the middle (px)
 * @param {(ctx: Object, line: Array<Object>, len: number, kit: Object|null, time: number) => void} look.drawStalk - Draws the stalk `len` px long along its line (loader-ink.js), from its painted pieces once they are in
 * @param {(ctx: Object, pupilX: number, pupilY: number, lid: number, kit: Object|null) => void} look.drawEye - Draws the eye round the origin
 * @returns {Object} Eye instance: its sway's time (s), its head's lean, its lid, its pupil's and lid's motion
 */
export function create(look) {
  return { look, time: 0, lean: 0, lid: 0, motion: EyeMotion.create(look.pupilOut) }
}

/**
 * Runs the eye on: its sway, its look, its blink.
 * @param {Object} inst - Eye instance
 * @param {number} dt - Seconds since the last frame
 * @param {number} pct - Shown progress (0..100)
 */
export function onUpdate(inst, dt, pct) {
  inst.time += dt
  inst.lid = EyeMotion.onUpdate(inst.motion, dt)
  inst.lean = Ring.easeLean(inst.lean, inst.motion, lengthAt(pct), dt)
}

/**
 * Where its eye's middle is: on the stalk's very tip.
 * @param {Object} inst - Eye instance
 * @param {number} pct - Shown progress (0..100)
 * @returns {{x: number, y: number}} In the picture's units
 */
export function headAt(inst, pct) {
  const len = lengthAt(pct)
  return pointAt(inst, len, len)
}

/**
 * Draws the eye: the stalk grown to the shown progress, swaying, with all
 * that grows on it, the eye at its tip looking about and blinking.
 * @param {Object} inst - Eye instance
 * @param {CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D} ctx - Canvas context, set to the picture's units
 * @param {number} pct - Shown progress (0..100)
 * @param {Object} [kit] - Its look's painted pieces (none: not in yet, or it has none)
 */
export function onDraw(inst, ctx, pct, kit = null) {
  const { look, motion, lid } = inst
  const len = lengthAt(pct)
  const tip = pointAt(inst, len, len)
  ctx.save()
  ctx.scale(look.px, look.px)
  len >= look.px * STEP && look.drawStalk(ctx, lineOf(inst, len), len / look.px, kit, inst.time)
  ctx.translate(tip.x / look.px, tip.y / look.px)
  look.drawEye(ctx, motion.pupilX, motion.pupilY, lid, kit)
  ctx.restore()
}
//
// The stalk's length: at its fullest all round the circle, its eye on its foot.
//
function lengthAt(pct) {
  return Ring.LENGTH * pct / FULL
}
//
// One point of the stalk, `s` units along it, with `len` of it grown (see
// Ring.place).
//
function pointAt(inst, s, len) {
  const u = s / Ring.LENGTH
  const wave = Math.sin(s * WAVE.freq * Ring.WAVE.freq - inst.time * WAVE.speed) * WAVE.amp
  const drift = Math.sin(s * WAVE2.freq * Ring.WAVE.freq - inst.time * WAVE2.speed + WAVE2.phase) * WAVE2.amp
  return Ring.place(s, (wave + drift) * u * Ring.WAVE.amp + Ring.leanAt(inst.lean, s, len))
}
//
// The stalk's line in its level's px: a point every STEP of them and its tip,
// each with the way along it and the way to its left.
//
function lineOf(inst, len) {
  const { px } = inst.look
  const pts = []
  for (let s = 0; s < len; s += STEP * px) pts.push(inLevelPx(pointAt(inst, s, len), px))
  pts.push(inLevelPx(pointAt(inst, len, len), px))
  pts.forEach((p, i) => turnAlong(p, pts[Math.max(0, i - 1)], pts[Math.min(pts.length - 1, i + 1)]))
  return pts
}
function inLevelPx({ x, y }, px) {
  return { x: x / px, y: y / px, tx: 0, ty: 0, nx: 0, ny: 0 }
}
function turnAlong(p, from, to) {
  const long = Math.hypot(to.x - from.x, to.y - from.y) || 1
  p.tx = (to.x - from.x) / long
  p.ty = (to.y - from.y) / long
  p.nx = p.ty
  p.ny = -p.tx
}
