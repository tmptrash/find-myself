import { loadPictureImage } from '../sections/forest/utils/forest-picture.js'
import { drawEyePupil, EYE_BLINK } from './eye-pupil.js'
import { cutSheet, FRAMES, SHEET_H } from './eye-sheet.js'
import { unloadSprite } from './sprite-unload.js'
//
// The ready screen's big watching eye: one sheet holding its three blink frames
// side by side (open, half shut, shut), forest/eye_line.png. Nothing about
// the picture is written down here: it is
// read off the picture itself, once per page (eye-sheet.js), so a redrawn
// sheet needs no change in the code.
// The three cuts are laid on one sheet SHEET_H px tall (kept for every
// engine booted on the page): a whole picture is over 2048 px wide, more
// than a texture may be on a phone. The scene loads the eye's sprite
// itself (load), no bigger than it draws it — SHARP times the
// height it is drawn at, for a screen denser than its px, SHEET_H at the
// most; sampled smoothly. The eye blinks now and then — EYE_BLINK (eye-pupil.js),
// the next blink BLINK_EVERY s after the last (a time drawn between its
// two ends).
//
const URL = './forest/compact/eye_line.webp'
const SPRITE = 'eye-line-forest'
const SHARP = 2
const BLINK_EVERY = [10, 20]
const loadedFor = new WeakMap()
let sheet = null
let loading = null

/**
 * Creates an eye's blink: open now, its first blink a while off.
 * @param {Object} k - Kaplay instance
 * @returns {Object} Blink state (its `frame` is the picture's frame to draw now)
 */
export function create(k) {
  return { k, frame: 0, step: -1, timer: 0, nextAt: k.time() + blinkDelay() }
}

/**
 * Decodes the eye's picture and cuts its sheet, once per page; a failed one is
 * asked for again. Call before load().
 * @returns {Promise<void>}
 */
export async function loadPicture() {
  if (sheet) return
  loading ??= cutPicture().finally(() => { loading = null })
  await loading
}

/**
 * Loads the eye's sprite into a live Kaplay instance for drawing it
 * `height` px tall (see SHARP) — once: again only for a bigger one than
 * it has. Does nothing while the picture has not been decoded
 * (loadPicture).
 * @param {Object} k - Kaplay instance
 * @param {number} height - How tall it will be drawn (px)
 */
export function load(k, height) {
  const tall = Math.min(SHEET_H, Math.ceil(height * SHARP))
  if (!sheet || loadedFor.get(k) >= tall) return
  const w = Math.round(sheet.w * tall / SHEET_H)
  const canvas = document.createElement('canvas')
  canvas.width = w * FRAMES
  canvas.height = tall
  const ctx = canvas.getContext('2d')
  for (let i = 0; i < FRAMES; i++) ctx.drawImage(sheet.canvas, i * sheet.w, 0, sheet.w, SHEET_H, i * w, 0, w, tall)
  k.loadSprite(SPRITE, canvas, { sliceX: FRAMES, singular: true, filter: 'linear' })
  canvas.width = 0
  canvas.height = 0
  loadedFor.set(k, tall)
}

/**
 * Takes the eye's sprite off a live Kaplay instance (its scene is left).
 * @param {Object} k - Kaplay instance
 */
export function unload(k) {
  loadedFor.delete(k) && unloadSprite(k, SPRITE)
}

/**
 * Moves an eye's blink on.
 * @param {Object} inst - Blink state
 * @param {number} dt - Seconds
 */
export function onUpdate(inst, dt) {
  if (inst.step < 0) {
    if (inst.k.time() < inst.nextAt) return
    inst.step = 0
    inst.timer = 0
  }
  inst.timer += dt
  inst.step += Math.floor(inst.timer / EYE_BLINK.step)
  inst.timer %= EYE_BLINK.step
  if (inst.step < EYE_BLINK.frames.length) {
    inst.frame = EYE_BLINK.frames[inst.step]
    return
  }
  inst.step = -1
  inst.frame = 0
  inst.nextAt = inst.k.time() + blinkDelay()
}

/**
 * How wide the eye's picture is drawn at a height (as wide as tall while
 * it is not decoded).
 * @param {number} height - Px
 * @returns {number} Px
 */
export function widthAt(height) {
  return sheet ? sheet.w * height / SHEET_H : height
}

/**
 * Where the middle of the eye's white is in its picture drawn at a height
 * (the picture's middle while it is not decoded).
 * @param {number} height - Px
 * @returns {{x: number, y: number}} From the picture's top left corner (px)
 */
export function whiteAt(height) {
  const scale = height / SHEET_H
  return sheet ? { x: sheet.white.x * scale, y: sheet.white.y * scale } : { x: height / 2, y: height / 2 }
}

/**
 * Draws the eye — its picture's frame, and its pupil turned toward what it
 * watches.
 * @param {Object} k - Kaplay instance
 * @param {Object} eye
 * @param {number} eye.x - Left edge
 * @param {number} eye.y - Top edge
 * @param {number} eye.height - How tall it is drawn (its width follows: widthAt)
 * @param {number} eye.frame - Blink frame (a blink state's `frame`)
 * @param {number} eye.targetX - X of what it watches (in the space it is drawn in)
 * @param {number} eye.targetY - Y of it
 * @param {number} [eye.opacity=1]
 */
export function onDraw(k, eye) {
  const { x, y, height, frame, opacity = 1 } = eye
  if (!sheet || !k.getSprite(SPRITE)) return
  const scale = height / SHEET_H
  k.drawSprite({ sprite: SPRITE, frame, pos: k.vec2(x, y), width: sheet.w * scale, height, opacity })
  drawEyePupil(k, {
    x: x + sheet.white.x * scale,
    y: y + sheet.white.y * scale,
    rx: sheet.white.rx * scale,
    ry: sheet.white.ry * scale,
    cover: sheet.cover[frame],
    targetX: eye.targetX,
    targetY: eye.targetY,
    opacity
  })
}
async function cutPicture() {
  const img = await loadPictureImage(URL)
  img && (sheet = cutSheet(img, newCanvas))
}
//
// A canvas off the page where there is one: only such a canvas outlives a
// lost GPU process (eye-sheet.js).
//
function newCanvas(width, height) {
  if (window.OffscreenCanvas) return new OffscreenCanvas(width, height)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}
function blinkDelay() {
  return BLINK_EVERY[0] + Math.random() * (BLINK_EVERY[1] - BLINK_EVERY[0])
}
