//
// The way a level's loader grows its stalk-eye: round a circle about the
// level's own watching eye (loader-center-eye.js), clockwise from the top
// till its head is back at its own root. The loader's eyes draw their
// stalks along a spine — s units from the root, `off` units aside — and
// this is the round one (the straight one lies in each eye's module).
// Nothing of the page is used: the eyes are drawn off the page's thread
// too (loader-worker.js).
//
const RADIUS = 92
const SIDE = 240
const HALF = 0.5
const START = -Math.PI * HALF
//
// The head end leans toward where the eye looks, LEAN_AMP units at the
// most, over the stalk's last LEAN_LEN units, coming round at LEAN_RATE a
// second: the whole head turns as it looks about, not its pupil alone.
//
const LEAN_AMP = 5
const LEAN_LEN = 60
const LEAN_RATE = 4

/**
 * How a stalk's own wave is laid round the circle: `amp` of its height,
 * `freq` times as many of them a unit — as it lies straight, four swells
 * came round to the circle and made a rounded square of it.
 */
export const WAVE = { amp: 0.55, freq: 1.75 }

/**
 * Its picture (as a loader eye's VIEW): a square, shown `zoom` CSS px a
 * unit at full size, swaying about its middle while the page is too busy
 * to draw it.
 */
export const VIEW = { w: SIDE, h: SIDE, zoom: 1.35, rootOrigin: '50% 50%' }

/**
 * Where the big eye stands: the circle's middle.
 */
export const CENTER = { x: SIDE * HALF, y: SIDE * HALF }

/**
 * The circle's whole length (units).
 */
export const LENGTH = Math.PI * 2 * RADIUS

/**
 * A spine's point: `s` units round the circle from the root, `off` units in
 * from it, with the way along it (tx, ty) and the way `off` goes (nx, ny).
 * @param {number} s - Units along the stalk
 * @param {number} off - Units aside (in toward the middle)
 * @returns {{x: number, y: number, tx: number, ty: number, nx: number, ny: number}}
 */
export function place(s, off) {
  const a = START + s / RADIUS
  const cos = Math.cos(a)
  const sin = Math.sin(a)
  const r = RADIUS - off
  return { x: CENTER.x + cos * r, y: CENTER.y + sin * r, tx: -sin, ty: cos, nx: -cos, ny: -sin }
}

/**
 * The head's lean run on by a frame, toward where the eye looks (see
 * LEAN_AMP).
 * @param {number} lean - The lean now (units)
 * @param {Object} motion - The eye's motion (loader-eye-motion.js)
 * @param {number} tip - The stalk's length now
 * @param {number} dt - Seconds since the last frame
 * @returns {number} The new lean
 */
export function easeLean(lean, motion, tip, dt) {
  const at = place(tip, 0)
  const want = (motion.pupilX * at.nx + motion.pupilY * at.ny) / motion.maxOffset * LEAN_AMP
  return lean + (want - lean) * Math.min(1, dt * LEAN_RATE)
}

/**
 * How far the lean carries the stalk's point aside: none at its root and
 * along its body, all of it at its head.
 * @param {number} lean - The lean now
 * @param {number} s - The point's units along the stalk
 * @param {number} tip - The stalk's length now
 * @returns {number} Units aside
 */
export function leanAt(lean, s, tip) {
  const near = Math.max(0, Math.min(1, (s - tip + LEAN_LEN) / LEAN_LEN))
  return lean * near * near * (3 - 2 * near) * Math.min(1, s / LEAN_LEN)
}
