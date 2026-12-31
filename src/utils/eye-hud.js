import { loadPictureImage } from '../sections/forest/utils/forest-picture.js'
import * as BakeCache from './bake-cache.js'
import * as DiscMesh from './disc-mesh.js'
import { drawEyePupil, EYE_BLINK } from './eye-pupil.js'
import { cutSheet, FRAMES, SHEET_H } from './eye-sheet.js'
import * as StalkEyes from './stalk-eyes.js'
import { unloadSprite } from './sprite-unload.js'
//
// The ready screen's big watching eye: one sheet holding its three blink frames
// side by side (open, half shut, shut), forest/eye_line.png. Its frames and its white are
// read off the picture itself (eye-sheet.js), once: the cut sheet is kept in the bake store for the next visits.
// The three cuts are laid on one sheet SHEET_H px tall (kept for every
// engine booted on the page): a whole picture is over 2048 px wide, more
// than a texture may be on a phone. The scene loads the eye's sprite
// itself (load), no bigger than it draws it — SHARP times the
// height it is drawn at, for a screen denser than its px, SHEET_H at the
// most; sampled smoothly. The eye blinks now and then — EYE_BLINK (eye-pupil.js),
// the next blink BLINK_EVERY s after the last (a time drawn between its
// two ends).
// Its two mushrooms are eyes on stalks (stalk-eyes.js): taken out of every frame and drawn over it, each a picture of its
// own (the open frame's, turned upright), watching what they are told to. Where they are (STALKS, px of the sheet: the foot and the cap's middle in each
// frame, the radius of the cap's white and of its contour, half the width of the stalk with its contour) and where a firefly
// rests (RESTS) is all that is written down here: look at both again if the picture is redrawn.
//
const URL = './forest/compact/eye_line.webp'
const SPRITE = 'eye-line-forest'
const SHARP = 2
const BAKE_SCOPE = 'eye-line'
const SHEET_BAKE = 'sheet'
const FACTS_BAKE = 'facts'
const BLINK_EVERY = [10, 20]
//
// Where a firefly may rest on it: on the moss, the bark, the leaves' tips and the mushrooms' caps, off the white's middle in
// its radii.
//
const RESTS = [
  [0.06, -1.67], [0.64, -1.49], [-0.09, -2.48], [0.93, -2.33], [-1.61, -1.22], [-0.81, -1.7], [-1.28, -0.72], [1.62, -0.43], [2.04, 0.23], [-1.99, 0.13]
]
const STALKS = [
  { feet: [[330.7, 182.5], [330, 182.5], [327.5, 180]], balls: [[335.2, 116.3], [332.8, 117.8], [330, 117]], white: 14, cap: 20.5, half: 9, mate: 1 },
  { feet: [[346, 198.5], [346.5, 199.5], [344, 198.5]], balls: [[372.2, 153.8], [369.5, 154.8], [368, 154]], white: 11.3, cap: 17, half: 8, mate: 0 }
]
const STALK_SPRITE = 'eye-line-forest-stalk'
//
// A stalk's own picture goes so far past its foot, over what it stands on, and has so much room round it (px of the sheet).
//
const FOOT_PAST = 2
const STALK_ROOM = 1
const loadedFor = new WeakMap()
let sheet = null
let loading = null

/**
 * Creates the eye: open now, its first blink a while off.
 * @param {Object} k - Kaplay instance
 * @param {number} height - How tall it is drawn (px)
 * @returns {Object} Eye inst (its `frame` is the picture's frame to draw now)
 */
export function create(k, height) {
  const scale = height / SHEET_H
  return { k, height, frame: 0, step: -1, timer: 0, nextAt: k.time() + blinkDelay(), discs: DiscMesh.create(k), stalks: StalkEyes.create(k, STALKS.map((stalk, i) => layStalk(stalk, i, scale))) }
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
  for (let i = 0; i < FRAMES; i++) {
    ctx.drawImage(sheet.canvas, i * sheet.w, 0, sheet.w, SHEET_H, i * w, 0, w, tall)
    takeStalksOut(ctx, i, i * w, tall / SHEET_H)
  }
  STALKS.forEach((stalk, i) => loadStalk(k, stalk, i, tall / SHEET_H))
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
  if (!loadedFor.delete(k)) return
  unloadSprite(k, SPRITE)
  STALKS.forEach((_, i) => unloadSprite(k, stalkSprite(i)))
}

/**
 * Moves the eye on: its blink, its mushrooms.
 * @param {Object} inst - Eye inst
 * @param {number} dt - Seconds
 * @param {{x: number, y: number}} watched - What the mushrooms look at (in the space the eye is drawn in)
 */
export function onUpdate(inst, dt, watched) {
  StalkEyes.watch(inst.stalks, watched.x, watched.y)
  StalkEyes.onUpdate(inst.stalks, dt)
  blink(inst, dt)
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
 * Where a firefly may rest on the eye, over whoever walks by (nowhere while it is not decoded).
 * @param {number} x - The eye's left edge
 * @param {number} y - Its top edge
 * @param {number} height - How tall it is drawn
 * @returns {Array<{x: number, y: number, isFront: boolean}>}
 */
export function rests(x, y, height) {
  if (!sheet) return []
  const { white } = sheet
  const scale = height / SHEET_H
  return RESTS.map(([across, down]) => ({ x: x + (white.x + across * white.rx) * scale, y: y + (white.y + down * white.ry) * scale, isFront: true }))
}

/**
 * Draws the eye — its picture's frame, its pupil turned toward what it
 * watches, its mushrooms.
 * @param {Object} inst - Eye inst
 * @param {Object} eye
 * @param {number} eye.x - Left edge
 * @param {number} eye.y - Top edge
 * @param {number} eye.targetX - X of what it watches (in the space it is drawn in)
 * @param {number} eye.targetY - Y of it
 * @param {number} [eye.opacity=1]
 */
export function onDraw({ k, height, frame, stalks, discs }, eye) {
  const { x, y, opacity = 1 } = eye
  if (!sheet || !k.getSprite(SPRITE)) return
  const scale = height / SHEET_H
  k.drawSprite({ sprite: SPRITE, frame, pos: k.vec2(x, y), width: sheet.w * scale, height, opacity })
  drawEyePupil(discs, {
    x: x + sheet.white.x * scale,
    y: y + sheet.white.y * scale,
    rx: sheet.white.rx * scale,
    ry: sheet.white.ry * scale,
    cover: sheet.cover[frame],
    targetX: eye.targetX,
    targetY: eye.targetY,
    opacity
  })
  StalkEyes.onDraw(stalks, x, y, opacity, false)
}
function blink(inst, dt) {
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
//
// A mushroom of its own, drawn at `scale` (StalkEyes.create).
//
function layStalk({ feet: [[fx, fy]], balls: [[bx, by]], white, cap, mate }, i, scale) {
  const long = Math.hypot(bx - fx, by - fy) + FOOT_PAST
  const tilt = Math.atan2(bx - fx, fy - by)
  return {
    sprite: stalkSprite(i),
    x: (fx - Math.sin(tilt) * FOOT_PAST) * scale,
    y: (fy + Math.cos(tilt) * FOOT_PAST) * scale,
    x1: -(cap + STALK_ROOM) * scale,
    x2: (cap + STALK_ROOM) * scale,
    neck: (long - white) * scale,
    tall: (long + cap + STALK_ROOM) * scale,
    mate,
    ballX: 0,
    ballY: long * scale,
    ballR: white * scale,
    tilt
  }
}
function stalkSprite(i) {
  return `${STALK_SPRITE}-${i}`
}
//
// The mushrooms cut out of a frame laid at `left` of the sprite's sheet, `scale` times as big as the sheet.
//
function takeStalksOut(ctx, frame, left, scale) {
  ctx.save()
  ctx.translate(left, 0)
  ctx.scale(scale, scale)
  ctx.globalCompositeOperation = 'destination-out'
  STALKS.forEach(stalk => fillStalk(ctx, stalk, stalk.feet[frame], stalk.balls[frame]))
  ctx.restore()
}
function fillStalk(ctx, { cap, half }, foot, ball) {
  ctx.lineWidth = half * 2
  ctx.beginPath()
  ctx.moveTo(...foot)
  ctx.lineTo(...ball)
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(...ball, cap, 0, Math.PI * 2)
  ctx.fill()
}
//
// One of them as a sprite, upright.
//
function loadStalk(k, stalk, i, scale) {
  const { x, y, x2, tall, tilt } = layStalk(stalk, i, 1)
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(x2 * 2 * scale)
  canvas.height = Math.ceil(tall * scale)
  const ctx = canvas.getContext('2d')
  ctx.scale(canvas.width / x2 / 2, canvas.height / tall)
  ctx.translate(x2, tall)
  ctx.rotate(-tilt)
  ctx.translate(-x, -y)
  fillStalk(ctx, stalk, [x, y], stalk.balls[0])
  ctx.globalCompositeOperation = 'source-in'
  ctx.drawImage(sheet.canvas, 0, 0, sheet.w, SHEET_H, 0, 0, sheet.w, SHEET_H)
  k.loadSprite(stalkSprite(i), canvas, { singular: true, filter: 'linear' })
  canvas.width = 0
  canvas.height = 0
}
async function cutPicture() {
  await BakeCache.open(BAKE_SCOPE, false)
  sheet = keptSheet()
  if (sheet) return
  const img = await loadPictureImage(URL)
  if (!img) return
  sheet = cutSheet(img, newCanvas)
  keepSheet(sheet)
}
//
// The sheet as an earlier visit kept it (null: not kept).
//
function keptSheet() {
  const facts = BakeCache.json(BAKE_SCOPE, FACTS_BAKE)
  const kept = facts && BakeCache.image(BAKE_SCOPE, SHEET_BAKE)
  if (!kept) return null
  const canvas = copyOnto(newCanvas(kept.width, kept.height), kept)
  BakeCache.freeCanvas(kept)
  return { ...facts, canvas }
}
function keepSheet({ canvas, ...facts }) {
  const copy = document.createElement('canvas')
  copy.width = canvas.width
  copy.height = canvas.height
  BakeCache.keepImage(BAKE_SCOPE, SHEET_BAKE, copyOnto(copy, canvas), true)
  BakeCache.keepJson(BAKE_SCOPE, FACTS_BAKE, facts)
  BakeCache.save(BAKE_SCOPE)
}
function copyOnto(canvas, from) {
  canvas.getContext('2d', { willReadFrequently: true }).drawImage(from, 0, 0)
  return canvas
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
