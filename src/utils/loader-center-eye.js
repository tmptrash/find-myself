import { paintEyePupil } from './eye-pupil.js'
import { SHEET_H } from './eye-sheet.js'
//
// The big eye in the middle of a level's loader: the watching eye of that
// level's top right corner (utils/eye-hud.js — the same picture, cut the
// same way by eye-sheet.js, the same pupil), drawn large on the loader's
// canvas. Its pupil follows the stalk-eye going round it
// (loader-ring.js); it blinks now and then, oftener than the level's: a
// load is short. Nothing of the page is used: it is drawn off the page's
// thread too (loader-worker.js).
//
const BLINK_FRAMES = [0, 1, 2, 1, 0]
const BLINK_STEP = 0.09
const BLINK_GAP_MIN_SEC = 2.5
const BLINK_GAP_MAX_SEC = 5
const SMOOTHING = 'high'

/**
 * Creates the big eye's blink: open, its first blink a while off.
 * @returns {Object} Center eye instance (`frame`: the picture's frame now)
 */
export function create() {
  return { frame: 0, time: 0, nextAt: blinkGap() }
}

/**
 * Moves its blink on.
 * @param {Object} inst - Center eye instance
 * @param {number} dt - Seconds since the last frame
 */
export function onUpdate(inst, dt) {
  inst.time += dt
  const step = Math.floor((inst.time - inst.nextAt) / BLINK_STEP)
  inst.frame = step < 0 ? 0 : BLINK_FRAMES[step] ?? 0
  if (step < BLINK_FRAMES.length) return
  inst.time = 0
  inst.nextAt = blinkGap()
}

/**
 * Draws the eye: its white's middle at (x, y), its picture `height` units
 * tall, its pupil turned toward what it watches.
 * @param {Object} inst - Center eye instance
 * @param {CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D} ctx - Canvas context, set to the picture's units
 * @param {Object} eye
 * @param {Object} eye.sheet - The level's eye sheet (eye-sheet.js cutSheet)
 * @param {number} eye.x - X of the eye's white's middle
 * @param {number} eye.y - Y of it
 * @param {number} eye.height - How tall the picture is drawn
 * @param {{x: number, y: number}} eye.target - What it watches
 */
export function onDraw(inst, ctx, eye) {
  const { sheet, x, y, height, target } = eye
  const scale = height / SHEET_H
  const { white } = sheet
  ctx.save()
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = SMOOTHING
  ctx.drawImage(sheet.canvas, inst.frame * sheet.w, 0, sheet.w, SHEET_H, x - white.x * scale, y - white.y * scale, sheet.w * scale, height)
  ctx.restore()
  paintEyePupil(ctx, {
    x,
    y,
    rx: white.rx * scale,
    ry: white.ry * scale,
    cover: sheet.cover[inst.frame],
    targetX: target.x,
    targetY: target.y
  })
}
function blinkGap() {
  return BLINK_GAP_MIN_SEC + Math.random() * (BLINK_GAP_MAX_SEC - BLINK_GAP_MIN_SEC)
}
