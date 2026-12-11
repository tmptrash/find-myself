import * as Fly from '../components/cave-fly.js'
import * as Layout from './cave-layout.js'
//
// The flies lifting the hero (all of them sat on him: cave-level.js) and
// carrying him onto the prong (Layout.FLY_DROP): his middle along a
// cubic curve from where he stood to where his feet come down on the
// prong's top there — its control points straight over his start and
// straight over the drop, as high as FLY_DROP's `over`: he rises, goes
// across over the chamber and comes down onto the prong. Along it at
// LIFT_SPEED px/s on the whole, eased in and out (slow to lift off, slow
// to set down); the curve laid out by arc length (LIFT_STEPS points). His
// middle goes by whole px: he is drawn on whole px (hero.js rounds his
// place every frame), and the flies, that stay where they sat on him
// (Fly.carry: by this same point), must go exactly as he does — given the
// curve's own fractions of a px they slid to and fro over him, up to
// half a px from frame to frame. They let go once he is down
// (Fly.release).
//
const LIFT_SPEED = 240
const LIFT_STEPS = 64
const SET_DOWN = 2

/**
 * The lift, idle.
 * @returns {Object} Lift inst
 */
export function create() {
  return { on: false, t: 0, time: 0, pts: [], anchor: { x: 0, y: 0 }, flies: [] }
}

/**
 * The flies on the hero lift him: off along the curve (see the header).
 * @param {Object} inst - Lift inst
 * @param {number} x - World X of his middle
 * @param {number} y - World Y of his middle
 * @param {Array<Object>} flies - The flies on him
 */
export function start(inst, x, y, flies) {
  const prong = Layout.PLATFORMS.find(p => p.id === Layout.FLY_DROP.on)
  const toX = Layout.FLY_DROP.x
  const toY = Layout.topAt(prong, toX) - Layout.HERO_FEET_DY - SET_DOWN
  const over = Layout.FLY_DROP.over
  inst.pts = layCurve(x, y, x, over, toX, over, toX, toY)
  inst.time = inst.pts[inst.pts.length - 1].s / LIFT_SPEED
  inst.t = 0
  inst.on = true
  inst.anchor.x = Math.round(x)
  inst.anchor.y = Math.round(y)
  inst.flies = flies
  flies.forEach(fly => Fly.carry(fly, inst.anchor))
}

/**
 * On along the curve by a frame; at its end the flies let go of him.
 * @param {Object} inst - Lift inst
 * @param {number} dt - Frame time (s)
 * @returns {boolean} Whether he has just been set down
 */
export function onUpdate(inst, dt) {
  if (!inst.on) return false
  inst.t = Math.min(inst.time, inst.t + dt)
  const u = inst.t / inst.time
  pointAt(inst.pts, u * u * (3 - 2 * u) * inst.pts[inst.pts.length - 1].s, inst.anchor)
  inst.anchor.x = Math.round(inst.anchor.x)
  inst.anchor.y = Math.round(inst.anchor.y)
  if (inst.t < inst.time) return false
  inst.on = false
  inst.flies.forEach(fly => Fly.release(fly))
  inst.flies = []
  return true
}

/**
 * Whether it carries him now.
 * @param {Object} inst - Lift inst
 * @returns {boolean}
 */
export function isOn(inst) {
  return inst.on
}

/**
 * Where his middle is now.
 * @param {Object} inst - Lift inst
 * @returns {{x: number, y: number}}
 */
export function anchorOf(inst) {
  return inst.anchor
}
//
// A cubic curve's LIFT_STEPS + 1 points, each with its arc length so far.
//
function layCurve(ax, ay, bx, by, cx, cy, dx, dy) {
  const pts = []
  for (let i = 0; i <= LIFT_STEPS; i++) {
    const t = i / LIFT_STEPS
    const m = 1 - t
    const x = m * m * m * ax + 3 * m * m * t * bx + 3 * m * t * t * cx + t * t * t * dx
    const y = m * m * m * ay + 3 * m * m * t * by + 3 * m * t * t * cy + t * t * t * dy
    const last = pts[pts.length - 1]
    pts.push({ x, y, s: last ? last.s + Math.hypot(x - last.x, y - last.y) : 0 })
  }
  return pts
}
//
// The curve's point `s` px along it (written to out).
//
function pointAt(pts, s, out) {
  let i = 1
  while (i < pts.length - 1 && pts[i].s < s) i++
  const a = pts[i - 1]
  const b = pts[i]
  const u = b.s > a.s ? Math.max(0, Math.min(1, (s - a.s) / (b.s - a.s))) : 1
  out.x = a.x + (b.x - a.x) * u
  out.y = a.y + (b.y - a.y) * u
  return out
}
