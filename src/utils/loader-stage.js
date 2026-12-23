import { CFG } from '../cfg.js'
import * as RootEye from './loader-root-eye.js'
import * as CenterEye from './loader-center-eye.js'
import * as Ring from './loader-ring.js'
//
// What the loader shows (boot-loader.js): its stalk-eye
// (loader-root-eye.js) in the forest's look or the cave's, by `style`,
// and how far its stalk has grown, round that level's own eye
// (loader-ring.js, loader-center-eye.js): that eye's
// picture is handed in once it is cut (setPicture), the stalk-eye's pieces
// once they are loaded (setKit) — each is drawn from then on; a thread loads
// its own, so they are no part of a snapshot. The same stage runs where the loader's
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
// The eye is drawn in its picture's units (Ring.VIEW), PAD of them of room
// round its picture (what grows on the root leans out of it), `scale` canvas
// px a unit (sizeOf). A frame lasts FRAME_MOST s at the most (a page come
// back into view, a stall).
//
export const STYLE = { FOREST: 'forest', CAVE: 'cave' }
export const PAD = 24
export const FULL = 100
const INKS = CFG.visual.colors.loader
const LOOKS = {
  [STYLE.FOREST]: { strip: 272, sprouts: [0, 4, 6, 2, 5, 1, 3, 7, 0], inks: INKS },
  [STYLE.CAVE]: { strip: 104, sprouts: [0, 7, 4, 6, 1, 3, 8, 2, 5], inks: INKS }
}
const CENTER_HEIGHT = { [STYLE.FOREST]: 148, [STYLE.CAVE]: 150 }
const CREEP = { perSec: 22, headroom: 12 }
const BOOST = { perSec: 20, headroom: 16 }
const CATCHUP = { gain: 1.6, most: 45 }
const FINISH = { perSec: 140, sec: 0.25 }
const SHOWN_MOST = 99
const FRAME_MOST = 0.05
//
// How the stalk's growth is heard (heardGrowth): not at all under
// HEARD.least % a second (it looks to stand), at its loudest from HEARD.full.
//
const HEARD = { least: 1.2, full: 20, soft: 0.6 }
const MS_PER_SEC = 1000

/**
 * Creates a loader's stage: the style's eye, its stalk not yet grown.
 * @param {string} style - STYLE.FOREST or STYLE.CAVE
 * @returns {Object} Stage instance
 */
export function create(style) {
  return {
    style,
    eye: RootEye.create(LOOKS[style]),
    center: CenterEye.create(),
    pictures: {},
    kits: {},
    reported: 0,
    shown: 0,
    grown: 0,
    creepPerSec: CREEP.perSec,
    headroom: CREEP.headroom,
    finishing: false,
    finishRate: FINISH.perSec
  }
}

/**
 * The canvas the picture is drawn on at `scale` canvas px a unit (the
 * picture and PAD round it).
 * @param {number} scale - Canvas px a unit
 * @returns {{width: number, height: number, scale: number}} Canvas size (px) and the scale
 */
export function sizeOf(scale) {
  return { width: Math.round((Ring.VIEW.w + PAD * 2) * scale), height: Math.round((Ring.VIEW.h + PAD * 2) * scale), scale }
}

/**
 * How big the whole picture (Ring.VIEW, a square) is once its big eye is
 * `height` tall.
 * @param {string} style - STYLE.FOREST or STYLE.CAVE
 * @param {number} height - The big eye's height
 * @returns {number} The picture's side, in the same px
 */
export function sideFor(style, height) {
  return height * Ring.VIEW.h / CENTER_HEIGHT[style]
}

/**
 * Shows the other style's eye (a fresh eye; the stalk keeps its length).
 * @param {Object} inst - Stage instance
 * @param {string} style - STYLE.FOREST or STYLE.CAVE
 */
export function setStyle(inst, style) {
  if (inst.style === style) return
  inst.style = style
  inst.eye = RootEye.create(LOOKS[style])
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
 * Takes the pieces a style's stalk-eye is put together of.
 * @param {Object} inst - Stage instance
 * @param {string} style - STYLE.FOREST or STYLE.CAVE
 * @param {{img: CanvasImageSource, x: number, y: number}} kit - Its kit's picture and where that was cropped from its sheet (px)
 */
export function setKit(inst, style, kit) {
  inst.kits[style] = kit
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
  const { eye, center, pictures, kits, ...bar } = inst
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
  const from = inst.shown
  inst.shown < ceiling && (inst.shown = Math.min(ceiling, inst.shown + growthPerSec(inst) * dt))
  inst.grown = dt > 0 ? (inst.shown - from) / dt : 0
}

/**
 * How loud the stalk's growth of the last frame is to be heard.
 * @param {Object} inst - Stage instance
 * @returns {number} 0 (it stands) … 1
 */
export function heardGrowth(inst) {
  if (inst.grown < HEARD.least) return 0
  return Math.min(1, inst.grown / HEARD.full) ** HEARD.soft
}

/**
 * Draws the eye on a cleared canvas, its motion moved on by a frame, with
 * the level's eye in the middle, watching it.
 * @param {Object} inst - Stage instance
 * @param {CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D} ctx - The canvas's context (see sizeOf)
 * @param {number} scale - Canvas px a unit
 * @param {number} dt - Frame time (s)
 * @param {CanvasRenderingContext2D} [centerCtx=ctx] - Where the level's eye goes: a canvas of its own under the stalk's (the page's, so the stalk can sway without it)
 */
export function onDraw(inst, ctx, scale, dt, centerCtx = ctx) {
  clear(ctx, scale)
  centerCtx === ctx || clear(centerCtx, scale)
  RootEye.onUpdate(inst.eye, dt, inst.shown)
  drawCenter(inst, centerCtx, dt, RootEye.headAt(inst.eye, inst.shown))
  const kit = inst.kits[inst.style]
  kit && RootEye.onDraw(inst.eye, ctx, kit, inst.shown)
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
