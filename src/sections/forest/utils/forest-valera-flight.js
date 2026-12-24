import { measured, pointAt, through } from '../../../utils/measured-way.js'

//
// A winged snake's flight: one flowing way through its points, with no corner
// and no stop on it. It gathers speed (PUSH px/s²) and brakes before the end
// (BRAKE, down to CRAWL px/s); what flies has weight, so it comes after the point
// going along that way on a soft spring (STIFF rad/s, DAMP), cutting the bends,
// by steps of STEP s, the same at any frame rate. Its wings lift it and it sinks
// again, LIFT.px either way, LIFT.hz times a second. It is there once the way is
// over and it is within NEAR px of its end.
//
const PUSH = 420
const BRAKE = 260
const CRAWL = 45
const STIFF = 6.5
const DAMP = 0.95
const STEP = 1 / 240
const LIFT = { px: 8, hz: 0.85 }
const NEAR = 9
const LEG_POINTS = 14
const TAU = Math.PI * 2

/**
 * Creates the flight of what hangs still at a point.
 * @param {number} x - World X
 * @param {number} y - World Y
 * @returns {Object} Flight inst: x, y, vx, vy where it is and how fast it goes, ax its push across (px/s²)
 */
export function create(x, y) {
  return { x, y, vx: 0, vy: 0, ax: 0, aim: { x, y }, way: null, s: 0, v: 0, speed: 0, t: 0 }
}

/**
 * Sends it through points, on from where it is.
 * @param {Object} inst - Flight inst
 * @param {Array<{x: number, y: number}>} points - Where to, in order
 * @param {{speed: number, within?: number}} pace - How fast (px/s), and the time all of it should take at most (s)
 */
export function glide(inst, points, { speed, within = Infinity }) {
  const marks = [{ ...inst.aim }, ...points]
  const count = (marks.length - 1) * LEG_POINTS
  inst.way = measured(Array.from({ length: count + 1 }, (_, i) => through(marks, i / LEG_POINTS)))
  inst.s = 0
  inst.speed = Math.max(speed, inst.way.at(-1).s / within)
}

/**
 * Keeps it by a point, wherever it was going.
 * @param {Object} inst - Flight inst
 * @param {number} x - World X
 * @param {number} y - World Y
 */
export function hold(inst, x, y) {
  inst.way = null
  inst.v = 0
  inst.aim.x = x
  inst.aim.y = y
}

/**
 * Advances it.
 * @param {Object} inst - Flight inst
 * @param {number} dt - Frame delta (s)
 */
export function onUpdate(inst, dt) {
  const { aim } = inst
  const was = inst.vx
  for (let left = dt; left > 0; left -= STEP) {
    const step = Math.min(STEP, left)
    moveAim(inst, step)
    const lift = Math.sin(inst.t * LIFT.hz * TAU) * LIFT.px
    inst.vx += (STIFF * STIFF * (aim.x - inst.x) - 2 * DAMP * STIFF * inst.vx) * step
    inst.vy += (STIFF * STIFF * (aim.y - lift - inst.y) - 2 * DAMP * STIFF * inst.vy) * step
    inst.x += inst.vx * step
    inst.y += inst.vy * step
  }
  inst.ax = (inst.vx - was) / dt
}

/**
 * Whether it has come to the end of its way.
 * @param {Object} inst - Flight inst
 * @returns {boolean}
 */
export function isThere({ way, s, x, y, aim }) {
  return !way || (s >= way.at(-1).s && Math.hypot(aim.x - x, aim.y - y) < NEAR)
}
//
// The point it is after, on along the way.
//
function moveAim(inst, step) {
  const { way } = inst
  inst.t += step
  if (!way) return
  const left = way.at(-1).s - inst.s
  inst.v = Math.min(inst.speed, inst.v + PUSH * step, Math.max(CRAWL, Math.sqrt(2 * BRAKE * Math.max(0, left))))
  inst.s = Math.min(way.at(-1).s, inst.s + inst.v * step)
  const { x, y } = pointAt(way, inst.s)
  inst.aim.x = x
  inst.aim.y = y
}
