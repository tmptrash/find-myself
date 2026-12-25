import * as RootNet from './root-net.js'
import * as Growth from './root-growth.js'
import * as Path from './root-path.js'
//
// Roots hanging in the air: what the levels' Yes / No dialogs hang on
// (cave-dialog-root.js, forest-dialog-art.js). Each is one of the
// stalk-eyes' roots as they lie in the soil (root-growth.js), but running
// down its picture's middle.
//
// A line (line) is grown from knot to knot — one every KNOT_GAP px or so,
// each up to KNOT_OFF px aside —, right on the middle where it is cut (its
// last PIN points eased onto it), wandering SWAY px, swelling and thinning by
// THICK of its width.
//
// A tail (tail) ends as a root in nature does: it does not split, it goes on
// thinning (by the power TAPER, so it stays strong for a while and runs out
// into a hair of TIP px), its tip up to TIP_OFF px off the middle, and lesser
// roots leave it one by one at uneven heights (TAIL_LIMBS), each with its own,
// drooping: nothing holds them up.
//
const KNOT_GAP = 150
const TAIL_KNOT_GAP = 52
const KNOT_OFF = 9
const PIN = 8
const SWAY = [16, 9]
const THICK = 0.26
const TAPER = 0.8
const TIP = 0.9
const TIP_OFF = 16
const TAIL_LIMBS = { from: 24, gap: 15, odds: [0.28, 0.6], reach: 0.62, droop: 0.45 }
const HALF = 0.5

/**
 * Grows a root's line down its picture's middle, cut at both ends.
 * @param {() => number} rng - Seeded random
 * @param {Object} spec
 * @param {number} spec.mid - The picture's middle X
 * @param {number} spec.y1 - Where it starts
 * @param {number} spec.y2 - Where it is cut
 * @param {(x: number, y: number) => boolean} spec.soil - Whether a root may lie at a point
 * @param {number} spec.from - Its width at its start
 * @param {number} spec.to - Its width at its end
 * @returns {Array<{x: number, y: number, s: number, w: number}>} Its points
 */
export function line(rng, { mid, y1, y2, soil, from, to }) {
  const pts = RootNet.growLine(rng, knotsOf(rng, mid, y1, y2, KNOT_GAP, mid), soil)
  pinEnd(pts, mid, y2)
  finish(rng, pts, soil)
  RootNet.widen(pts, from, to)
  Growth.thicken(rng, pts, THICK)
  return pts
}

/**
 * Grows a root's tail: a line thinning out into a hair.
 * @param {() => number} rng - Seeded random
 * @param {Object} spec
 * @param {number} spec.mid - The picture's middle X, where it starts
 * @param {number} spec.y1 - Where it starts
 * @param {number} spec.y2 - How far down its tip hangs
 * @param {(x: number, y: number) => boolean} spec.soil - Whether a root may lie at a point
 * @param {number} spec.from - Its width at its start
 * @returns {Array<{x: number, y: number, s: number, w: number}>} Its points
 */
export function tail(rng, { mid, y1, y2, soil, from }) {
  const tipX = mid + (rng() < HALF ? -1 : 1) * TIP_OFF * (HALF + rng() * HALF)
  const pts = RootNet.growLine(rng, knotsOf(rng, mid, y1, y2, TAIL_KNOT_GAP, tipX), soil)
  finish(rng, pts, soil)
  const long = pts[pts.length - 1].s
  pts.forEach(p => (p.w = from))
  Growth.thicken(rng, pts, THICK)
  pts.forEach(p => (p.w = TIP + (p.w - TIP) * Math.pow(1 - p.s / long, TAPER)))
  return pts
}

/**
 * The lesser roots leaving a tail (see TAIL_LIMBS).
 * @param {() => number} rng - Seeded random
 * @param {Array<Object>} pts - The tail
 * @param {(x: number, y: number) => boolean} soil - Whether a root may lie at a point
 * @param {Map<number, Array<Object>>} taken - The places roots lie at (Path.crowd)
 * @returns {Array<Array<Object>>} Them and theirs
 */
export function tailLimbs(rng, pts, soil, taken) {
  return Growth.sprout(rng, pts, soil, TAIL_LIMBS, taken)
}
function knotsOf(rng, mid, y1, y2, gap, endX) {
  const count = Math.max(1, Math.round((y2 - y1) / gap))
  const knots = [[mid, y1]]
  for (let i = 1; i < count; i++) knots.push([mid + (endX - mid) * i / count + (rng() * 2 - 1) * KNOT_OFF, y1 + (y2 - y1) * i / count])
  knots.push([endX, y2])
  return knots
}
function finish(rng, pts, soil) {
  Growth.meander(rng, pts, soil, SWAY)
  Path.measure(pts)
}
//
// A line's last PIN points eased over so that it ends right on a point (a
// grown line stops short of its last knot).
//
function pinEnd(pts, x, y) {
  const last = pts.length - 1
  const first = Math.max(1, last - PIN)
  const dx = x - pts[last].x
  const dy = y - pts[last].y
  for (let i = first; i <= last; i++) {
    const share = (i - first + 1) / (last - first + 1)
    pts[i].x += dx * share
    pts[i].y += dy * share
  }
}
