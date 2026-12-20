import * as ForestEye from '../sections/forest/utils/forest-loader-eye.js'
import * as CaveEye from '../sections/cave/utils/cave-loader-eye.js'
import * as CenterEye from './loader-center-eye.js'
import * as Ring from './loader-ring.js'
//
// What the loader shows (boot-loader.js): its stalk-eye — the forest's
// (forest-loader-eye.js) or the cave's (cave-loader-eye.js), by `style` —
// and how far its stalk has grown. A level's loader (`ring`) grows it round
// the level's own eye (loader-ring.js, loader-center-eye.js): that eye's
// picture is handed in once it is cut (setPicture; a thread cuts its own,
// so it is no part of a snapshot). The same stage runs where the loader's
// frames are drawn: off the page's thread (loader-worker.js: the eye goes
// on swaying, looking about and growing while the page bakes a level in
// one long task), or on the page itself where that cannot be. So nothing
// of the page (window, document) is used here or in what this imports.
//
// The stalk's length: `reported` is the truth (boot-loader.js's reports),
// `shown` what is drawn — it never jumps to a report: it catches up at a
// speed proportional to the gap (CATCHUP.gain, CATCHUP.most % a second at
// the most), so bursts of progress still read as steady growth. Past the
// last report it creeps on (`creepPerSec` % a second, slowing as it nears
// `headroom` % over the report, never past it), so short gaps between
// reports still show motion (CREEP; BOOST: faster with more headroom,
// for a bootstrap that reports in bursts). Till the load is done it
// stops at SHOWN_MOST %. On a finish run it grows to its full length:
// what is left of it within FINISH.sec, never slower than FINISH.perSec (a
// load that was quick ended with a long grow: most of the wait).
//
// The big eye's picture is drawn CENTER_HEIGHT units tall (the cave's has
// roots hanging under it, the forest's sprouts on top: both stay inside
// the circle's stalk).
//
// The eye is drawn in its picture's units (viewOf), PAD of them of room
// round its picture (the cave eye's tufts lean out of it), `scale` canvas
// px a unit (sizeOf). A frame lasts FRAME_MOST s at the most (a page come
// back into view, a stall).
//
export const STYLE = { FOREST: 'forest', CAVE: 'cave' }
export const PAD = 24
export const FULL = 100
const EYES = { [STYLE.FOREST]: ForestEye, [STYLE.CAVE]: CaveEye }
const CENTER_HEIGHT = { [STYLE.FOREST]: 148, [STYLE.CAVE]: 150 }
const CREEP = { perSec: 22, headroom: 12 }
const BOOST = { perSec: 20, headroom: 16 }
const CATCHUP = { gain: 1.6, most: 45 }
const FINISH = { perSec: 140, sec: 0.25 }
const SHOWN_MOST = 99
const FRAME_MOST = 0.05
const MS_PER_SEC = 1000

/**
 * Creates a loader's stage: the style's eye, its stalk not yet grown.
 * @param {string} style - STYLE.FOREST or STYLE.CAVE
 * @returns {Object} Stage instance
 */
export function create(style) {
  return {
    style,
    ring: false,
    eye: EYES[style].create(false),
    center: CenterEye.create(),
    pictures: {},
    reported: 0,
    shown: 0,
    creepPerSec: CREEP.perSec,
    headroom: CREEP.headroom,
    finishing: false,
    finishRate: FINISH.perSec
  }
}

/**
 * A style's picture.
 * @param {string} style - STYLE.FOREST or STYLE.CAVE
 * @param {boolean} ring - A level's loader
 * @returns {{w: number, h: number, zoom: number, rootOrigin: string}} Its size in units, CSS px a unit at full size, and what it sways about (a CSS transform-origin)
 */
export function viewOf(style, ring) {
  return ring ? Ring.VIEW : EYES[style].VIEW
}

/**
 * The canvas a style's picture is drawn on at `scale` canvas px a unit
 * (its picture and PAD round it).
 * @param {string} style - STYLE.FOREST or STYLE.CAVE
 * @param {boolean} ring - A level's loader
 * @param {number} scale - Canvas px a unit
 * @returns {{width: number, height: number, scale: number}} Canvas size (px) and the scale
 */
export function sizeOf(style, ring, scale) {
  const view = viewOf(style, ring)
  return { width: Math.round((view.w + PAD * 2) * scale), height: Math.round((view.h + PAD * 2) * scale), scale }
}

/**
 * Shows the other style's eye, or the other layout (a fresh eye; the stalk
 * keeps its length).
 * @param {Object} inst - Stage instance
 * @param {string} style - STYLE.FOREST or STYLE.CAVE
 * @param {boolean} ring - A level's loader
 */
export function setStyle(inst, style, ring) {
  if (inst.style === style && inst.ring === ring) return
  inst.style = style
  inst.ring = ring
  inst.eye = EYES[style].create(ring)
}

/**
 * Takes a level eye's cut picture for a style's loader.
 * @param {Object} inst - Stage instance
 * @param {string} style - STYLE.FOREST or STYLE.CAVE
 * @param {Object} sheet - Its sheet (eye-sheet.js cutSheet)
 */
export function setPicture(inst, style, sheet) {
  inst.pictures[style] = sheet
}

/**
 * Takes a report of the loading progress.
 * @param {Object} inst - Stage instance
 * @param {number} pct - Progress 0..100
 */
export function report(inst, pct) {
  inst.reported = pct
}

/**
 * Sets how the stalk creeps on between reports (see BOOST).
 * @param {Object} inst - Stage instance
 * @param {boolean} boosted - Faster creep with more headroom
 */
export function setCreepBoost(inst, boosted) {
  const creep = boosted ? BOOST : CREEP
  inst.creepPerSec = creep.perSec
  inst.headroom = creep.headroom
}

/**
 * The loader shows (again): no finish run; the stalk starts over unless
 * its length is kept.
 * @param {Object} inst - Stage instance
 * @param {boolean} keepBar - Keep the stalk's length (a loader still on screen, a re-show)
 */
export function restart(inst, keepBar) {
  inst.finishing = false
  if (keepBar) return
  inst.reported = 0
  inst.shown = 0
}

/**
 * Starts the finish run: the stalk grows to its full length (see FINISH).
 * @param {Object} inst - Stage instance
 */
export function finish(inst) {
  inst.finishing = true
  inst.finishRate = Math.max(FINISH.perSec, (FULL - inst.shown) / FINISH.sec)
  inst.reported = FULL
}

/**
 * The loader has gone: its stalk at its full length, no finish run.
 * @param {Object} inst - Stage instance
 */
export function complete(inst) {
  inst.shown = FULL
  inst.reported = Math.max(inst.reported, FULL)
  inst.finishing = false
}

/**
 * All of a stage as plain data (its eye's sway time and its pupil's and
 * lids' motion with it): what another stage takes over from (restore).
 * @param {Object} inst - Stage instance
 * @returns {Object} Snapshot
 */
export function snapshot(inst) {
  const { eye, center, pictures, ...bar } = inst
  return { ...bar, time: eye.time, motion: { ...eye.motion } }
}

/**
 * Takes over from a snapshot: the same style, stalk and eye, mid-motion.
 * @param {Object} inst - Stage instance
 * @param {Object} snap - Another stage's snapshot
 */
export function restore(inst, snap) {
  const { time, motion, style, ring, ...bar } = snap
  setStyle(inst, style, ring)
  Object.assign(inst, bar)
  inst.eye.time = time
  Object.assign(inst.eye.motion, motion)
}

/**
 * A frame's length in seconds, of the time since the last one (see
 * FRAME_MOST).
 * @param {number} ms - Milliseconds since the last frame
 * @returns {number} Seconds to move the stage on by
 */
export function frameSeconds(ms) {
  return Math.min(FRAME_MOST, Math.max(0, ms / MS_PER_SEC))
}

/**
 * Grows the shown stalk by a frame.
 * @param {Object} inst - Stage instance
 * @param {number} dt - Frame time (s)
 */
export function onUpdate(inst, dt) {
  const ceiling = ceilingPct(inst)
  inst.shown < ceiling && (inst.shown = Math.min(ceiling, inst.shown + growthPerSec(inst) * dt))
}

/**
 * Draws the eye on a cleared canvas, its motion moved on by a frame; a
 * level's loader with the level's eye in the middle, watching it.
 * @param {Object} inst - Stage instance
 * @param {CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D} ctx - The canvas's context (see sizeOf)
 * @param {number} scale - Canvas px a unit
 * @param {number} dt - Frame time (s)
 * @param {CanvasRenderingContext2D} [centerCtx=ctx] - Where the level's eye goes: a canvas of its own under the stalk's (the page's, so the stalk can sway without it)
 */
export function onDraw(inst, ctx, scale, dt, centerCtx = ctx) {
  const eye = EYES[inst.style]
  clear(ctx, scale)
  centerCtx === ctx || clear(centerCtx, scale)
  eye.onUpdate(inst.eye, dt, inst.shown)
  inst.ring && drawCenter(inst, centerCtx, dt, eye.headAt(inst.eye, inst.shown))
  eye.onDraw(inst.eye, ctx, inst.shown)
}
//
// A cleared canvas, set to the picture's units.
//
function clear(ctx, scale) {
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  ctx.setTransform(scale, 0, 0, scale, PAD * scale, PAD * scale)
}
//
// The level's eye, once its picture is in, watching the stalk-eye's head.
//
function drawCenter(inst, ctx, dt, target) {
  const sheet = inst.pictures[inst.style]
  CenterEye.onUpdate(inst.center, dt)
  sheet && CenterEye.onDraw(inst.center, ctx, { sheet, x: Ring.CENTER.x, y: Ring.CENTER.y, height: CENTER_HEIGHT[inst.style], target })
}
//
// How far the shown stalk may grow now.
//
function ceilingPct(inst) {
  if (inst.finishing || inst.reported >= FULL) return FULL
  return Math.min(SHOWN_MOST, inst.reported + inst.headroom)
}
//
// Behind the last report the stalk catches up (bounded speed); past it, it
// creeps toward the headroom ceiling and slows as it nears it, so it never
// stops dead. A finish run grows it to the end fast (finishRate).
//
function growthPerSec(inst) {
  if (inst.finishing) return inst.finishRate
  const gap = inst.reported - inst.shown
  if (gap > 0) return Math.min(CATCHUP.most, Math.max(inst.creepPerSec, gap * CATCHUP.gain))
  const room = ceilingPct(inst) - inst.shown
  return inst.creepPerSec * Math.max(0, room / inst.headroom)
}
