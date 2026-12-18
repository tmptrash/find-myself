import * as ForestEye from '../sections/forest/utils/forest-loader-eye.js'
import * as CaveEye from '../sections/cave/utils/cave-loader-eye.js'
//
// What the loader shows (boot-loader.js): its stalk-eye — the forest's
// (forest-loader-eye.js) or the cave's (cave-loader-eye.js), by `style` —
// and how far its stalk has grown. The same stage runs where the loader's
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
// The eye is drawn in its picture's units (viewOf), PAD of them of room
// round its picture (the cave eye's tufts lean out of it), `scale` canvas
// px a unit (sizeOf). A frame lasts FRAME_MOST s at the most (a page come
// back into view, a stall).
//
export const STYLE = { FOREST: 'forest', CAVE: 'cave' }
export const PAD = 24
export const FULL = 100
const EYES = { [STYLE.FOREST]: ForestEye, [STYLE.CAVE]: CaveEye }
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
    eye: EYES[style].create(),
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
 * @returns {{w: number, h: number, rootOrigin: string}} Its size in units, and its stalk's root in it (a CSS transform-origin)
 */
export function viewOf(style) {
  return EYES[style].VIEW
}

/**
 * The canvas a style's picture is drawn on at `scale` canvas px a unit
 * (its picture and PAD round it).
 * @param {string} style - STYLE.FOREST or STYLE.CAVE
 * @param {number} scale - Canvas px a unit
 * @returns {{width: number, height: number, scale: number}} Canvas size (px) and the scale
 */
export function sizeOf(style, scale) {
  const view = viewOf(style)
  return { width: Math.round((view.w + PAD * 2) * scale), height: Math.round((view.h + PAD * 2) * scale), scale }
}

/**
 * Shows the other style's eye (a fresh one; the stalk keeps its length).
 * @param {Object} inst - Stage instance
 * @param {string} style - STYLE.FOREST or STYLE.CAVE
 */
export function setStyle(inst, style) {
  if (inst.style === style) return
  inst.style = style
  inst.eye = EYES[style].create()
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
  const { eye, ...bar } = inst
  return { ...bar, time: eye.time, motion: { ...eye.motion } }
}

/**
 * Takes over from a snapshot: the same style, stalk and eye, mid-motion.
 * @param {Object} inst - Stage instance
 * @param {Object} snap - Another stage's snapshot
 */
export function restore(inst, snap) {
  const { time, motion, style, ...bar } = snap
  setStyle(inst, style)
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
 * Draws the eye on a cleared canvas, its motion moved on by a frame.
 * @param {Object} inst - Stage instance
 * @param {CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D} ctx - The canvas's context (see sizeOf)
 * @param {number} scale - Canvas px a unit
 * @param {number} dt - Frame time (s)
 */
export function onDraw(inst, ctx, scale, dt) {
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  ctx.setTransform(scale, 0, 0, scale, PAD * scale, PAD * scale)
  EYES[inst.style].onDraw(inst.eye, ctx, dt, inst.shown)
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
