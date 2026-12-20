import { CFG } from '../../../cfg.js'
import * as Ink from '../../../utils/loader-ink.js'
import * as EyeMotion from '../../../utils/loader-eye-motion.js'
import * as Ring from '../../../utils/loader-ring.js'
import { FOREST_SUN_LIT_FRAC, FOREST_SUN_LIT_OFFSET_X, FOREST_SUN_LIT_OFFSET_Y } from './forest-eye-light.js'
//
// The loader's eye for the forest (and every screen but a cave level:
// loader-stage.js draws it while they load): the Forest chain-buoy
// stalk-eye lying on its side (a level's loader: going round the level's
// own eye, loader-ring.js), drawn as the forest draws it
// (forest-chain-buoy.js) in the loader's inks (CFG.visual.colors.loader):
// a red stalk STALK_SEGMENT_W thick at its root tapering to STALK_TIP_FRAC
// of that at the eye, a lit line along its middle STALK_LIGHT_FRAC as
// thick, a side stem with a round tip on each joint — sized by ARM_BASE_W,
// the forest stalk's segment width (the stalk itself is 1.6 times that) —
// the contour round all of it, and the white eye-berry with its shaded
// underside and dark pupil. The stalk grows with the loading progress; it
// sways, the eye looks about and blinks (loader-eye-motion.js). Drawn on
// a 2D canvas, in units of its picture (VIEW: CSS px at full size) — off
// the page's thread too (loader-worker.js), so nothing of the page is
// used here.
//
const C = CFG.visual.colors.loader
const VIEW_W = 360
const VIEW_H = 96
const STALK_ROOT_X = 14
const STALK_Y = VIEW_H / 2
const STALK_SEGMENT_LEN = 30
const STALK_SEGMENT_W = 10
const STALK_TIP_FRAC = 0.6
const STALK_LIGHT_FRAC = 0.35
const ARM_BASE_W = 4.4
//
// The stalk itself is drawn through a point every STALK_PATH_STEP px (the spike
// joints stay every STALK_SEGMENT_LEN px), so the wave bends it smoothly
// instead of as a chain of straight, angled strips.
//
const STALK_PATH_STEP = 2
//
// One contour width per side for the stalk, spikes, balls and eye.
//
const OUTLINE_W = 1
const SPIKE_LEN = ARM_BASE_W * 2.6
const SPIKE_LEN_WOBBLE = ARM_BASE_W * 0.35
const SPIKE_LEN_WOBBLE_FREQ = 1.17
const SPIKE_LEAN_BACK = ARM_BASE_W * 0.35
const SPIKE_W = ARM_BASE_W * 0.72
const SPIKE_BALL_R = ARM_BASE_W * 0.95
//
// Slow sway: a main wave plus a weaker, slower one so the bend never repeats
// exactly. Spike tips trail the stalk by a phase lag (follow-through).
//
const STALK_WAVE_AMP = 7
const STALK_WAVE_FREQ = 0.045
const STALK_WAVE_SPEED = 2.2
const STALK_WAVE2_AMP = 2.2
const STALK_WAVE2_FREQ = 0.021
const STALK_WAVE2_SPEED = 0.9
const STALK_WAVE2_PHASE = 1.4
const SPIKE_SWAY_AMP = 1.4
const SPIKE_SWAY_LAG = 0.7
const SPIKE_SWAY_JOINT_PHASE = 0.9
//
// The wave as the stalk lies straight (round a circle: Ring.WAVE).
//
const STRAIGHT = { amp: 1, freq: 1 }
const EYE_R = 12
const EYE_CONTOUR_W = OUTLINE_W * 1.5
const EYE_PUPIL_FRAC = 0.4
const EYE_PUPIL_R = EYE_R * EYE_PUPIL_FRAC
const STALK_MAX_LEN = VIEW_W - STALK_ROOT_X - EYE_R * 2 - EYE_CONTOUR_W * 2
//
// How far the pupil looks off the middle (its darts and the blinks:
// loader-eye-motion.js).
//
const PUPIL_MAX_OFFSET = EYE_R - EYE_PUPIL_R - 1
//
// Blink: a stem-coloured lid slides down over the berry with its lower
// edge bowed into an arc, reaches the bottom, then lifts back.
//
const EYE_LID_BULGE = EYE_R * 0.9
const EYE_LID_OVERHANG = 2
//
// Extra lid reach past the contour ring so anti-aliased sclera pixels at the
// berry's edge never show through a closed lid.
//
const EYE_LID_AA_PAD = 0.5
const HALF = 0.5
const FULL = 100

/**
 * Its picture: `w` × `h` units, and where its stalk's root lies in it
 * (`rootOrigin`, a CSS transform-origin: what it sways about while the
 * page is too busy to draw it — boot-loader.js STALL_SWAY).
 */
export const VIEW = { w: VIEW_W, h: VIEW_H, zoom: 1, rootOrigin: `${STALK_ROOT_X / VIEW_W * FULL}% ${HALF * FULL}%` }

/**
 * Creates the forest's loader eye.
 * @param {boolean} ring - Going round the level's eye (loader-ring.js)
 * @returns {Object} Eye instance: its sway's time (s), its head's lean, its lid, its pupil's and lid's motion
 */
export function create(ring) {
  return { ring, time: 0, lean: 0, lid: 0, motion: EyeMotion.create(PUPIL_MAX_OFFSET, ring) }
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
  inst.ring && (inst.lean = Ring.easeLean(inst.lean, inst.motion, lengthAt(inst, pct), dt))
}

/**
 * Where its eye-berry's middle is.
 * @param {Object} inst - Eye instance
 * @param {number} pct - Shown progress (0..100)
 * @returns {{x: number, y: number}} In the picture's units
 */
export function headAt(inst, pct) {
  const len = lengthAt(inst, pct)
  const tip = pointAt(inst, len, len)
  return { x: tip.x + tip.tx * EYE_R, y: tip.y + tip.ty * EYE_R }
}

/**
 * Draws the eye in three passes, as the forest's: every outline, then
 * every red fill, then the stalk's lit line — the outline survives only on
 * the outer silhouette and never crosses the stalk where a spike joins it
 * —, the stalk grown to the shown progress, swaying, the eye at its tip
 * looking about and blinking.
 * @param {Object} inst - Eye instance
 * @param {CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D} ctx - Canvas context, set to the picture's units
 * @param {number} pct - Shown progress (0..100)
 */
export function onDraw(inst, ctx, pct) {
  const len = lengthAt(inst, pct)
  const points = stalkPoints(inst, len, STALK_SEGMENT_LEN)
  const joints = points.slice(1, -1)
  const spikeTips = joints.map((p, i) => spikeTipFor(inst, p, i))
  const spikes = new Path2D(joints.map((p, i) => linePath(p, spikeTips[i])).join(' '))
  const stalk = stalkPoints(inst, len, STALK_PATH_STEP)
  Ink.fillPath(ctx, taperedPath(stalk, STALK_SEGMENT_W + OUTLINE_W * 2, STALK_SEGMENT_W * STALK_TIP_FRAC + OUTLINE_W * 2), C.contour)
  Ink.strokePath(ctx, spikes, C.contour, SPIKE_W + OUTLINE_W * 2)
  Ink.fillPath(ctx, spikeBallPath(spikeTips, SPIKE_BALL_R + OUTLINE_W), C.contour)
  Ink.strokePath(ctx, spikes, C.stem, SPIKE_W)
  Ink.fillPath(ctx, spikeBallPath(spikeTips, SPIKE_BALL_R), C.stem)
  Ink.fillPath(ctx, taperedPath(stalk, STALK_SEGMENT_W, STALK_SEGMENT_W * STALK_TIP_FRAC), C.stem)
  Ink.fillPath(ctx, taperedPath(stalk, STALK_SEGMENT_W * STALK_LIGHT_FRAC, STALK_SEGMENT_W * STALK_TIP_FRAC * STALK_LIGHT_FRAC), C.stemLight)
  const head = headAt(inst, pct)
  ctx.save()
  ctx.translate(head.x, head.y)
  drawBerry(ctx)
  Ink.disc(ctx, inst.motion.pupilX, inst.motion.pupilY, EYE_PUPIL_R, C.pupil)
  inst.lid > 0 && drawLid(ctx, inst.lid)
  ctx.restore()
}
//
// The stalk's whole length: across its picture, or all round the circle
// but for the eye-berry, which ends on the root.
//
function fullLength(inst) {
  return inst.ring ? Ring.LENGTH - EYE_R : STALK_MAX_LEN
}
function lengthAt(inst, pct) {
  return fullLength(inst) * pct / FULL
}
//
// The stalk's line from its root to its tip: a point every `step` units
// (STALK_SEGMENT_LEN: its joints; STALK_PATH_STEP: its own smooth path),
// plus the tip.
//
function stalkPoints(inst, len, step) {
  const points = []
  for (let s = 0; s < len; s += step) points.push(pointAt(inst, s, len))
  points.push(pointAt(inst, len, len))
  return points
}
//
// One point of it, `s` units along a stalk `len` long: swaying aside (the
// wave grows from zero at the root, so the knot stays planted while the
// tip and the eye sway), along the straight spine or the round one; `u`
// its share of the whole length.
//
function pointAt(inst, s, len) {
  const u = s / fullLength(inst)
  const x = STALK_ROOT_X + s
  const along = inst.ring ? Ring.WAVE : STRAIGHT
  const wave = Math.sin(x * STALK_WAVE_FREQ * along.freq - inst.time * STALK_WAVE_SPEED) * STALK_WAVE_AMP
  const drift = Math.sin(x * STALK_WAVE2_FREQ * along.freq - inst.time * STALK_WAVE2_SPEED + STALK_WAVE2_PHASE) * STALK_WAVE2_AMP
  const off = (wave + drift) * u * along.amp
  const point = inst.ring ? Ring.place(s, off + Ring.leanAt(inst.lean, s, len)) : { x, y: STALK_Y + off, tx: 1, ty: 0, nx: 0, ny: 1 }
  point.u = u
  return point
}
//
// Spikes alternate to either side per joint with a fixed per-joint length
// wobble, leaning back toward the root like the buoy arms droop toward the
// ground.
//
function spikeTipFor(inst, joint, index) {
  const side = index % 2 === 0 ? -1 : 1
  const len = (SPIKE_LEN + Math.sin(index * SPIKE_LEN_WOBBLE_FREQ) * SPIKE_LEN_WOBBLE) * side
  const sway = Math.sin(inst.time * STALK_WAVE_SPEED - SPIKE_SWAY_LAG - index * SPIKE_SWAY_JOINT_PHASE) * SPIKE_SWAY_AMP
  const along = sway - SPIKE_LEAN_BACK
  return { x: joint.x + joint.tx * along + joint.nx * len, y: joint.y + joint.ty * along + joint.ny * len }
}
function linePath(a, b) {
  return `M${a.x.toFixed(1)} ${a.y.toFixed(1)} L${b.x.toFixed(1)} ${b.y.toFixed(1)}`
}
function circlePath(cx, cy, r) {
  return `M${(cx - r).toFixed(1)} ${cy.toFixed(1)} a${r} ${r} 0 1 0 ${r * 2} 0 a${r} ${r} 0 1 0 ${-r * 2} 0`
}
//
// Discs on the spike ends (contour ring or fill, by radius).
//
function spikeBallPath(spikeTips, r) {
  return spikeTips.map(p => circlePath(p.x, p.y, r)).join(' ')
}
//
// A line through points as a band `w0` thick at the stalk's root tapering
// to `w1` at its full length: every point as thick as it
// will stay while the stalk grows on — both its ends rounded (half rounds
// about them).
//
function taperedPath(points, w0, w1) {
  const n = points.length
  const left = []
  const right = []
  for (let i = 0; i < n; i++) {
    const a = points[Math.max(0, i - 1)]
    const b = points[Math.min(n - 1, i + 1)]
    const long = Math.hypot(b.x - a.x, b.y - a.y) || 1
    const half = widthAt(points[i], w0, w1) * HALF
    const nx = -(b.y - a.y) / long * half
    const ny = (b.x - a.x) / long * half
    left.push(`${(points[i].x + nx).toFixed(1)} ${(points[i].y + ny).toFixed(1)}`)
    right.unshift(`${(points[i].x - nx).toFixed(1)} ${(points[i].y - ny).toFixed(1)}`)
  }
  const r0 = (widthAt(points[0], w0, w1) * HALF).toFixed(2)
  const r1 = (widthAt(points[n - 1], w0, w1) * HALF).toFixed(2)
  return `M${left.join(' L')} A${r1} ${r1} 0 0 0 ${right[0]} L${right.join(' L')} A${r0} ${r0} 0 0 0 ${left[0]} Z`
}
function widthAt(p, w0, w1) {
  return w0 + (w1 - w0) * Math.max(0, Math.min(1, p.u))
}
//
// Eye-berry stack matching the in-level chain-buoy (contour, shade, lit
// face), its middle at the origin.
//
function drawBerry(ctx) {
  Ink.disc(ctx, 0, 0, EYE_R + EYE_CONTOUR_W, C.contour)
  Ink.disc(ctx, 0, 0, EYE_R, C.berryShade)
  Ink.disc(ctx, EYE_R * FOREST_SUN_LIT_OFFSET_X, EYE_R * FOREST_SUN_LIT_OFFSET_Y, EYE_R * FOREST_SUN_LIT_FRAC, C.berry)
}
//
// The lid `close` of the way down (kept on the berry): its lower edge is a
// downward-bowed arc; its ends start just above the berry (arc middle on
// the top rim) and end at the bottom rim, so a full blink covers the whole
// eye. The lid covers the berry's contour ring too (so no sclera rim peeks
// out), so the ring is redrawn on top of it.
//
function drawLid(ctx, close) {
  const side = EYE_R + EYE_LID_OVERHANG
  const edgeY = -EYE_R - EYE_LID_BULGE * HALF + (EYE_R * 2 + EYE_LID_BULGE * HALF) * close
  const arc = `Q0 ${(edgeY + EYE_LID_BULGE).toFixed(2)} ${-side} ${edgeY.toFixed(2)}`
  ctx.save()
  Ink.clipDisc(ctx, 0, 0, EYE_R + EYE_CONTOUR_W + EYE_LID_AA_PAD)
  Ink.fillPath(ctx, `M${-side} ${-side} L${side} ${-side} L${side} ${edgeY.toFixed(2)} ${arc} Z`, C.stem)
  Ink.strokePath(ctx, `M${side} ${edgeY.toFixed(2)} ${arc}`, C.contour, EYE_CONTOUR_W)
  Ink.ring(ctx, 0, 0, EYE_R + (EYE_CONTOUR_W + EYE_LID_AA_PAD) * HALF, C.contour, EYE_CONTOUR_W + EYE_LID_AA_PAD)
  ctx.restore()
}
