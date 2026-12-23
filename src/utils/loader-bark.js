import * as Ink from './loader-ink.js'
import * as Ring from './loader-ring.js'
import { createSeededRandom } from './seeded-random.js'
//
// The bark a loader's stalk wears (forest-loader-eye.js, cave-loader-eye.js), so
// that it sits in its level's painted, darkened backdrop: a round body lit from
// the upper left all the way round the circle, short fibres along it, moss on
// what faces up. Laid out once a level (create), in that level's px; nothing of
// the page is used: the eyes are drawn off the page's thread too
// (loader-worker.js).
//
// The body's tones: the darkest over the whole width, the others `w` of it
// wide, `off` of it toward the light (SUN).
//
const BODY = { w: 0.7, off: 0.14 }
const LIT = { w: 0.26, off: 0.24 }
//
// The fibres: one every EVERY px, turn about dark and pale, `min` … `max` px
// long, within SPREAD of the stalk's width across it, `w` of the width at the
// foot wide.
//
const FIBRE = { every: 3.2, min: 6, max: 17, spread: 0.72, w: 0.09 }
//
// The moss: its cushions stand at `at` (shares of the circle, none where the
// stalk runs straight up or down) and are `long` px long, of tufts `every` px
// apart, `min` … `max` px in radius, thinner toward a cushion's ends, sunk
// `sink` of the stalk's width under its edge, give or take `uneven` of it, and
// up to `jitter` px off their place along it, so no row of beads shows; a tuft's
// lit top is LIT_TUFT of it.
//
const MOSS = { at: [0.055, 0.135, 0.36, 0.47, 0.58, 0.87, 0.93], long: [14, 30], every: 0.85, min: 0.5, max: 2.1, sink: 0.4, jitter: 1.6, uneven: 0.3 }
const LIT_TUFT = { r: 0.55, off: 0.3 }
const HALF = 0.5
const TAU = Math.PI * 2

/**
 * The way to the light, from the upper left.
 */
export const SUN = { x: -0.54, y: -0.84 }

/**
 * Lays out a level's bark: its fibres and its moss.
 * @param {number} px - Units of the loader's picture a px of the level
 * @param {number} seed - What its fibres and tufts lie by
 * @param {Object} colors - Its inks: shade, body, light, fibre, fibreLight, moss, mossLight
 * @returns {Object} Bark instance
 */
export function create(px, seed, colors) {
  const rng = createSeededRandom(seed)
  const long = Ring.LENGTH / px
  return { colors, fibres: fibresOf(rng, long), tufts: MOSS.at.flatMap(at => cushionOf(rng, long, at)) }
}

/**
 * Draws the bark along a stalk (its contour is under it already).
 * @param {Object} inst - Bark instance
 * @param {CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D} ctx - Canvas context
 * @param {Array<Object>} line - The stalk's line (loader-ink.js)
 * @param {number} len - Its length (px)
 * @param {number} wBase - Its width at the root
 * @param {number} wTip - Its width at the tip
 */
export function onDraw(inst, ctx, line, len, wBase, wTip) {
  const { colors } = inst
  const last = line.length - 1
  const toSun = share => i => sunOn(line[i]) * share * Ink.widthAt(wBase, wTip, i / last)
  Ink.band(ctx, line, wBase, wTip, colors.shade)
  Ink.band(ctx, line, wBase * BODY.w, wTip * BODY.w, colors.body, toSun(BODY.off))
  Ink.band(ctx, line, wBase * LIT.w, wTip * LIT.w, colors.light, toSun(LIT.off))
  drawFibres(ctx, inst.fibres.dark, line, len, wBase, wTip, colors.fibre)
  drawFibres(ctx, inst.fibres.pale, line, len, wBase, wTip, colors.fibreLight)
}

/**
 * Draws the moss on the stalk's upper side.
 * @param {Object} inst - Bark instance
 * @param {CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D} ctx - Canvas context
 * @param {Array<Object>} line - The stalk's line (loader-ink.js)
 * @param {number} len - Its length (px)
 * @param {number} wBase - Its width at the root
 * @param {number} wTip - Its width at the tip
 */
export function drawMoss(inst, ctx, line, len, wBase, wTip) {
  const { colors } = inst
  const grown = inst.tufts.filter(tuft => tuft.s < len).map(tuft => placed(tuft, line, len, wBase, wTip))
  fillTufts(ctx, grown, 1, 0, colors.moss)
  fillTufts(ctx, grown, LIT_TUFT.r, LIT_TUFT.off, colors.mossLight)
}
//
// How far a point's left side is turned to the light: 1 full on, -1 away.
//
function sunOn({ nx, ny }) {
  return nx * SUN.x + ny * SUN.y
}
function fibresOf(rng, long) {
  const all = Array.from({ length: Math.floor(long / FIBRE.every) }, (_, i) => ({
    s: (i + rng()) * FIBRE.every,
    len: FIBRE.min + (FIBRE.max - FIBRE.min) * rng(),
    off: (rng() - HALF) * FIBRE.spread
  }))
  return { dark: all.filter((_, i) => i % 2), pale: all.filter((_, i) => i % 2 === 0) }
}
//
// One cushion's tufts, on the side of the stalk that faces up there: the
// circle's outer one over its upper half, the inner one over its lower half.
//
function cushionOf(rng, long, at) {
  const length = MOSS.long[0] + (MOSS.long[1] - MOSS.long[0]) * rng()
  const count = Math.round(length / MOSS.every)
  const side = Math.sign(Math.cos(at * TAU))
  return Array.from({ length: count }, (_, i) => {
    const thick = Math.sin(Math.PI * (i + HALF) / count)
    return {
      s: at * long + i * MOSS.every + (rng() - HALF) * 2 * MOSS.jitter,
      off: side * (MOSS.sink - rng() * MOSS.uneven),
      r: MOSS.min + (MOSS.max - MOSS.min) * thick * rng()
    }
  })
}
//
// The fibres of one tone in one path; one shows once the stalk has grown
// past its end.
//
function drawFibres(ctx, fibres, line, len, wBase, wTip, color) {
  ctx.beginPath()
  for (const fibre of fibres) {
    const end = fibre.s + fibre.len
    if (end > len) break
    const off = fibre.off * Ink.widthAt(wBase, wTip, fibre.s / len)
    for (let s = fibre.s; s <= end; s += Ink.STEP) fibreTo(ctx, Ink.pointOn(line, s), off, s === fibre.s)
  }
  Ink.stroke(ctx, color, wBase * FIBRE.w)
}
function fibreTo(ctx, p, off, isStart) {
  const x = p.x + p.nx * off
  const y = p.y + p.ny * off
  isStart ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
}
function placed({ s, off: share, r }, line, len, wBase, wTip) {
  const p = Ink.pointOn(line, s)
  const off = share * Ink.widthAt(wBase, wTip, s / len)
  return { x: p.x + p.nx * off, y: p.y + p.ny * off, r }
}
//
// The tufts in one path, `size` of their radius, `off` of it toward the light.
//
function fillTufts(ctx, tufts, size, off, color) {
  ctx.fillStyle = color
  ctx.beginPath()
  for (const { x, y, r } of tufts) {
    const cx = x + SUN.x * r * off
    const cy = y + SUN.y * r * off
    ctx.moveTo(cx + r * size, cy)
    ctx.arc(cx, cy, r * size, 0, TAU)
  }
  ctx.fill()
}
