import * as EyeMotion from './loader-eye-motion.js'
import * as Ring from './loader-ring.js'
import { createSeededRandom } from './seeded-random.js'
//
// The loader's small eye (loader-stage.js draws it while a scene loads): it
// grows on a root round the level's big eye (loader-ring.js). Nothing of it
// is drawn by code but its pupil: it is put together of pieces cut out of
// that very eye's picture (the level's loader_kit.png, off its eye_line.png),
// so the two are one painting — a strip of the big eye's ring of mossy bark
// (the forest's) or of its hanging roots (the cave's) laid along the root,
// its leaves, balls on stems, horns and strands of moss growing out of it,
// and at the tip that eye itself, small, its crown ahead and its roots
// holding on to the one it grows on. The root grows with the loading
// progress; it sways, the eye looks about and blinks (loader-eye-motion.js).
// Drawn on a 2D canvas, in the units of the loader's picture (Ring.VIEW) —
// off the page's thread too (loader-worker.js), so nothing of the page is
// used here. A `look` tells the levels apart: how long its kit's strip is,
// what grows on the root (the kit's sprouts, in turn), the pupil's inks.
//
// A kit's sheet, KIT_SCALE px a unit, its parts by units (both levels' kits
// are laid out alike): the root's strip (its middle line half way down it;
// it repeats seamlessly, and runs on past its length a little, for the last
// slice), the head (the whole eye, upright, its white's middle at the cell's),
// the three discs of the white (open, half shut, shut), the sprouts in rows
// of `row` (each heading +x, its foot at the middle of its left side, the
// last `clear` units of its cell left out: the next one's foot begins there).
//
const KIT_SCALE = 4
const STRIP = { x: 0, y: 0, h: 20 }
const HEAD = { x: 0, y: 20, side: 64 }
const DISC = { x: 64, y: 20, side: 26 }
const SPROUT = { x: 64, y: 48, w: 24, h: 20, row: 8, clear: 1 }
//
// The strip is laid in slices SLICE units long, each SEAM longer so that no
// gap opens on a bend; at the root's very end it starts END.w of its width and
// is whole END.len units on.
//
const SLICE = 3
const SEAM = 0.6
const END = { w: 0.12, len: 22 }
//
// All that grows on the root is laid once, by SEED: the same in the page's
// eye and in the worker's that takes over from it.
//
const SEED = 23
//
// One every step..+stepRange units, sides taking turns, `size`..+sizeRange of
// its size in the kit, leaning toward the tip by `lean` rad, swaying by `sway`
// rad, its foot `foot` units off the root's middle; it comes out over GROW
// units of the root grown past it.
//
const GROWTH = { from: 24, step: 20, stepRange: 14, size: 0.95, sizeRange: 0.3, lean: 0.5, sway: 0.12, lag: 0.7, end: 34, foot: 2.6 }
const GROW = 26
//
// Slow sway: a main wave and a weaker, slower one, so the bend never repeats
// exactly; both grow from nothing at the root's foot.
//
const WAVE = { amp: 7, freq: 0.045, speed: 2.2 }
const WAVE2 = { amp: 2.2, freq: 0.021, speed: 0.9, phase: 1.4 }
//
// The eye's white is EYE_R in radius; its pupil and the glint on it are the
// big eye's (eye-pupil.js), as shares of it.
//
const EYE_R = 11
const PUPIL_R = EYE_R * 0.46
const GLINT = { x: 0.27, y: -0.35, r: 0.21 }
const PUPIL_MAX_OFFSET = EYE_R - PUPIL_R - 1.4
//
// The disc shown by how far the lid is down: half shut from LID.half on, shut
// from LID.shut. The half shut lid's edge runs through the eye's middle.
//
const LID = { half: 0.25, shut: 0.75 }
const HALF = 0.5
const FULL = 100
const TURN = Math.PI * 2
//
// The root's whole length: all round the circle but for the eye, which ends
// on its foot.
//
const STALK_MAX_LEN = Ring.LENGTH - EYE_R

/**
 * Creates a loader eye.
 * @param {Object} look - What it is made of
 * @param {number} look.strip - How long its kit's strip of root is (units)
 * @param {number[]} look.sprouts - What grows on its root, in turn (places in its kit)
 * @param {{pupil: string, glint: string}} look.inks - Its pupil's colours
 * @returns {Object} Eye instance: its sway's time (s), its head's lean, its lid, its pupil's and lid's motion, what grows on its root
 */
export function create(look) {
  return {
    look,
    time: 0,
    lean: 0,
    lid: 0,
    motion: EyeMotion.create(PUPIL_MAX_OFFSET),
    sprouts: laidSprouts(look.sprouts, createSeededRandom(SEED))
  }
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
 * Where its eye's middle is.
 * @param {Object} inst - Eye instance
 * @param {number} pct - Shown progress (0..100)
 * @returns {{x: number, y: number, angle: number}} In the picture's units, with the way it heads (rad)
 */
export function headAt(inst, pct) {
  const len = lengthAt(pct)
  const tip = pointAt(inst, len, len)
  return { x: tip.x + tip.tx * EYE_R, y: tip.y + tip.ty * EYE_R, angle: Math.atan2(tip.ty, tip.tx) }
}

/**
 * Draws the eye: the root grown to the shown progress, swaying, with all
 * that grows on it, the eye at its tip looking about and blinking.
 * @param {Object} inst - Eye instance
 * @param {CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D} ctx - Canvas context, set to the picture's units
 * @param {Object} kit - Its level's kit (see drawPiece)
 * @param {number} pct - Shown progress (0..100)
 */
export function onDraw(inst, ctx, kit, pct) {
  const len = lengthAt(pct)
  drawSprouts(inst, ctx, kit, len)
  drawRoot(inst, ctx, kit, len)
  drawHead(ctx, kit, headAt(inst, pct), discOf(inst.lid))
  drawPupil(inst, ctx, headAt(inst, pct))
}

/**
 * Draws the eye as it stands at 0 %, open, without its pupil (its still, till
 * its kit is in: scripts/compact-assets.js; the pupil is index.html's).
 * @param {Object} inst - Eye instance
 * @param {CanvasRenderingContext2D} ctx - Canvas context, set to the picture's units
 * @param {Object} kit - Its level's kit (see drawPiece)
 */
export function drawStill(inst, ctx, kit) {
  drawHead(ctx, kit, headAt(inst, 0), 0)
}
function lengthAt(pct) {
  return STALK_MAX_LEN * pct / FULL
}
//
// One point of the root, `s` units along it, with `len` of it grown (see
// Ring.place).
//
function pointAt(inst, s, len) {
  const u = s / STALK_MAX_LEN
  const wave = Math.sin(s * WAVE.freq * Ring.WAVE.freq - inst.time * WAVE.speed) * WAVE.amp
  const drift = Math.sin(s * WAVE2.freq * Ring.WAVE.freq - inst.time * WAVE2.speed + WAVE2.phase) * WAVE2.amp
  return Ring.place(s, (wave + drift) * u * Ring.WAVE.amp + Ring.leanAt(inst.lean, s, len))
}
function laidSprouts(kinds, rng) {
  const sprouts = []
  for (let s = GROWTH.from; s < STALK_MAX_LEN - GROWTH.end; s += GROWTH.step + rng() * GROWTH.stepRange) {
    const i = sprouts.length
    sprouts.push({ s, kind: kinds[i % kinds.length], side: i % 2 ? 1 : -1, size: GROWTH.size + rng() * GROWTH.sizeRange, phase: i })
  }
  return sprouts
}
//
// One piece of a kit (its image and where that was cropped from the kit's
// sheet, px): the box (sx, sy, w, h) of the sheet, in units, drawn at (x, y),
// its height scaled by `tall`. Only what of the box lies on the image is asked
// for: Safari's engine draws nothing at all of an ImageBitmap's box that goes
// past its edge, however little (the cave's root was gone on an iPhone: its
// sheet is cropped at the top).
//
function drawPiece(ctx, { img, x: left, y: top }, sx, sy, w, h, x, y, tall = 1) {
  const x1 = Math.max(0, sx * KIT_SCALE - left)
  const y1 = Math.max(0, sy * KIT_SCALE - top)
  const x2 = Math.min(img.width, (sx + w) * KIT_SCALE - left)
  const y2 = Math.min(img.height, (sy + h) * KIT_SCALE - top)
  if (x2 <= x1 || y2 <= y1) return
  const dx = (x1 + left) / KIT_SCALE - sx
  const dy = (y1 + top) / KIT_SCALE - sy
  ctx.drawImage(img, x1, y1, x2 - x1, y2 - y1, x + dx, y + dy * tall, (x2 - x1) / KIT_SCALE, (y2 - y1) / KIT_SCALE * tall)
}
//
// The root: the kit's strip bent along it slice by slice, each slice turned
// the way its two ends lie.
//
function drawRoot(inst, ctx, kit, len) {
  let from = pointAt(inst, 0, len)
  for (let s = 0; s < len; s += SLICE) {
    const long = Math.min(SLICE, len - s)
    const to = pointAt(inst, s + long, len)
    const tall = END.w + (1 - END.w) * Math.sin(Math.min(1, s / END.len) * Math.PI * HALF)
    ctx.save()
    ctx.translate(from.x, from.y)
    ctx.rotate(Math.atan2(to.y - from.y, to.x - from.x))
    drawPiece(ctx, kit, STRIP.x + s % inst.look.strip, STRIP.y, long + SEAM, STRIP.h, 0, -STRIP.h * HALF * tall, tall)
    ctx.restore()
    from = to
  }
}
//
// What grows on the root, under it.
//
function drawSprouts(inst, ctx, kit, len) {
  for (const { s, kind, side, size, phase } of inst.sprouts) {
    if (s >= len) break
    const grown = Math.min(1, (len - s) / GROW) * size
    const at = pointAt(inst, s, len)
    const sway = Math.sin(inst.time * WAVE.speed - GROWTH.lag - phase) * GROWTH.sway
    ctx.save()
    ctx.translate(at.x, at.y)
    ctx.rotate(Math.atan2(at.ny * side, at.nx * side) + side * (GROWTH.lean + sway))
    ctx.scale(grown, grown * side)
    drawPiece(ctx, kit, SPROUT.x + kind % SPROUT.row * SPROUT.w, SPROUT.y + Math.floor(kind / SPROUT.row) * SPROUT.h, SPROUT.w - SPROUT.clear, SPROUT.h, GROWTH.foot, -SPROUT.h * HALF)
    ctx.restore()
  }
}
//
// The eye: its ring heading the way the root grows, its white and its lids
// upright.
//
function drawHead(ctx, kit, { x, y, angle }, disc) {
  ctx.save()
  ctx.translate(x, y)
  ctx.save()
  ctx.rotate(angle + Math.PI * HALF)
  drawPiece(ctx, kit, HEAD.x, HEAD.y, HEAD.side, HEAD.side, -HEAD.side * HALF, -HEAD.side * HALF)
  ctx.restore()
  drawPiece(ctx, kit, DISC.x + disc * DISC.side, DISC.y, DISC.side, DISC.side, -DISC.side * HALF, -DISC.side * HALF)
  ctx.restore()
}
function discOf(lid) {
  if (lid < LID.half) return 0
  return lid < LID.shut ? 1 : 2
}
//
// The pupil with its glint: what of them is under the half shut lid's edge,
// none once it is shut.
//
function drawPupil(inst, ctx, { x, y }) {
  const disc = discOf(inst.lid)
  if (disc > 1) return
  const { inks } = inst.look
  const { pupilX, pupilY } = inst.motion
  ctx.save()
  ctx.beginPath()
  ctx.rect(x - EYE_R, disc ? y : y - EYE_R, EYE_R * 2, EYE_R * 2)
  ctx.clip()
  fillDisc(ctx, x + pupilX, y + pupilY, PUPIL_R, inks.pupil)
  fillDisc(ctx, x + pupilX + PUPIL_R * GLINT.x, y + pupilY + PUPIL_R * GLINT.y, PUPIL_R * GLINT.r, inks.glint)
  ctx.restore()
}
function fillDisc(ctx, x, y, r, color) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(x, y, r, 0, TURN)
  ctx.fill()
}
