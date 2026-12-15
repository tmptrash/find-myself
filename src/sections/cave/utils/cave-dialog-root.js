import { createSeededRandom } from '../../../utils/seeded-random.js'
import * as RootNet from '../../../utils/root-net.js'
import { CAVE_CFG } from '../cfg.js'
//
// A cave root for the menu's restart plate to hang on (confirm-dialog.js
// lays its picture along its way as a strip): a picture `w` px wide, `h`
// long, its top (v 0) up in the ceiling, its bottom (v 1) its tip. Down to
// `entry` (a share of its length) it hangs over the plate and ends on it;
// from `exit` on it begins on the plate again and hangs under it — in
// between there is no root: it has gone into the plate. Nothing on the
// plate marks where (no hole): each of those two ends is the root itself
// cut round — its line stops half its own width (with its contour) and
// END_CLEAR px short of `entry` / `exit`, so the round end of its strokes
// (its contour's, its body's) lies whole in the picture's part the strip
// shows: a half round as wide as the root, the roots' contour running on
// round it in one unbroken outline (an end cut to an oval of its own left
// a step where that met the root's sides).
// It is one of the stalk-eyes' roots (utils/root-net.js: how such a line
// grows, puts out its forking rootlets and is painted; their thick look,
// RootNet.THICK: a darker rim, a lit middle, rootlets hanging and forking
// into hairs; the eyes' own inks, CAVE_CFG.creature root…): a line down
// the picture's middle, grown from knot to knot — one every KNOT_GAP px or
// so, each up to KNOT_OFF px aside —, so it wanders as they do, and right
// on the picture's middle where it is cut (its last PIN points eased onto
// it), every point of it eased toward its neighbours SMOOTH times (a grown
// line steps aside sharply here and there: no kink is left in a root this
// near the eye). Over the plate it is TOP_W px thick at its top and
// PLATE_W where it goes in; under it PLATE_W again, down to TIP_W at its
// tip, TIP_END px short of the picture's end. Rootlets grow all along it but for its first BARE
// px, none past EDGE px off the picture's sides, none past its cuts. Laid
// out in the root net's own px, UNITS of them across the picture
// (whatever its size).
//
const UNITS = 110
const KNOT_GAP = 150
const KNOT_OFF = 9
const PIN = 8
const END_CLEAR = 1
const SMOOTH = 4
const TIP_END = 6
const TOP_W = 13
const PLATE_W = 9
const TIP_W = 3
const BARE = 24
const EDGE = 5
const INKS = CAVE_CFG.creature
const HALF = 0.5

/**
 * Paints a root (see the header) on a canvas of its own.
 * @param {number} w - Its picture's width (px)
 * @param {number} h - Its picture's length (px)
 * @param {number} seed - Its own draw
 * @param {number} entry - Where it goes into the plate (share of its length)
 * @param {number} exit - Where it comes out under it
 * @returns {HTMLCanvasElement}
 */
export function paintRoot(w, h, seed, entry, exit) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(w)
  canvas.height = Math.ceil(h)
  const ctx = canvas.getContext('2d')
  const rng = createSeededRandom(seed)
  const unit = w / UNITS
  const long = h / unit
  const round = (PLATE_W + RootNet.THICK.look.contour) * HALF + END_CLEAR
  const top = long * entry - round
  const bottom = long * exit + round
  const inPicture = (x, y) => x > EDGE && x < UNITS - EDGE && y > 0 && y < long
  const over = lineOf(rng, 0, top, inPicture, TOP_W, PLATE_W)
  const under = lineOf(rng, bottom, long - TIP_END, inPicture, PLATE_W, TIP_W)
  const rootlets = RootNet.sproutAll(rng, [over, under], BARE, (x, y) => inPicture(x, y) && (y < top || y > bottom), RootNet.THICK.rootlets)
  ctx.scale(unit, unit)
  RootNet.paint(ctx, { lines: [over, under], roots: [], rootlets }, INKS, 0, 0, RootNet.THICK.look)
  return canvas
}
//
// The root's line from one picture Y to another (see KNOT_GAP), both its
// ends on the picture's middle, `from` px thick at its top and `to` at its
// bottom.
//
function lineOf(rng, y1, y2, soil, from, to) {
  const mid = UNITS * HALF
  const count = Math.max(1, Math.round((y2 - y1) / KNOT_GAP))
  const knots = [[mid, y1]]
  for (let i = 1; i < count; i++) knots.push([mid + (rng() * 2 - 1) * KNOT_OFF, y1 + (y2 - y1) * i / count])
  knots.push([mid, y2])
  const pts = RootNet.growLine(rng, knots, soil)
  pinEnd(pts, mid, y2)
  for (let pass = 0; pass < SMOOTH; pass++) smooth(pts)
  RootNet.widen(pts, from, to)
  return pts
}
//
// Every point of a line but its ends eased toward its neighbours.
//
function smooth(pts) {
  let px = pts[0].x
  let py = pts[0].y
  for (let i = 1; i < pts.length - 1; i++) {
    const x = (px + pts[i].x * 2 + pts[i + 1].x) * HALF * HALF
    const y = (py + pts[i].y * 2 + pts[i + 1].y) * HALF * HALF
    px = pts[i].x
    py = pts[i].y
    pts[i].x = x
    pts[i].y = y
  }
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
