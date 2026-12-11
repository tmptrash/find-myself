import { createSeededRandom } from '../../../utils/seeded-random.js'
import * as RootNet from '../../../utils/root-net.js'
import { CAVE_CFG } from '../cfg.js'
//
// A cave root for the menu's restart plate to hang on (confirm-dialog.js
// lays its picture along its way as a strip): a picture `w` px wide, `h`
// long, its top (v 0) up in the ceiling, its bottom (v 1) its tip. Down to
// `entry` (a share of its length) it hangs over the plate and goes into
// it; from `exit` on it comes out of it and hangs under it — in between it
// is inside the plate: not painted, and where it goes into a hole or
// comes out of one only what lies within the hole's own oval is (`hole`):
// its end takes the hole's rounded edge, as a root gone in under its lip,
// and along that edge the hole's dark line is drawn on the root itself
// (HOLE_LINE px, the roots' contour ink): the hole's line runs right
// along the root, nothing dark between the two.
// It is one of the stalk-eyes' roots (utils/root-net.js: how such a line
// grows, puts out its forking rootlets and is painted; the eyes' own inks,
// CAVE_CFG.creature root…): a line down the picture's middle, grown from
// knot to knot — one every KNOT_GAP px or so, each up to KNOT_OFF px aside
// —, so it wanders as they do, and right on the plate's holes where it
// goes in and comes out (its last PIN points eased onto them), every
// point of it eased toward its neighbours SMOOTH times (a grown line
// steps aside sharply here and there: no kink is left in a root this
// near the eye). Over the plate it is TOP_W px thick at its top and
// PLATE_W where it goes in; under it PLATE_W again, down to TIP_W at its
// tip, TIP_END px short of the picture's end. Rootlets grow all
// along it but for its first BARE px, none past EDGE px off the picture's
// sides, none over the plate. Laid out in the root net's own px, UNITS of
// them across the picture (whatever its size).
//
const UNITS = 110
const KNOT_GAP = 150
const KNOT_OFF = 9
const PIN = 8
const HOLE_LINE = 1.6
const SMOOTH = 4
const TIP_END = 6
const TOP_W = 11
const PLATE_W = 7.5
const TIP_W = 2.5
const BARE = 24
const EDGE = 5
const INKS = CAVE_CFG.creature
const HALF = 0.5
const TAU = Math.PI * 2

/**
 * Paints a root (see the header) on a canvas of its own.
 * @param {number} w - Its picture's width (px)
 * @param {number} h - Its picture's length (px)
 * @param {number} seed - Its own draw
 * @param {number} entry - Where it goes into the plate (share of its length)
 * @param {number} exit - Where it comes out under it
 * @param {{rx: number, ry: number}} hole - A hole's half width and half height (px)
 * @returns {HTMLCanvasElement}
 */
export function paintRoot(w, h, seed, entry, exit, hole) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(w)
  canvas.height = Math.ceil(h)
  const ctx = canvas.getContext('2d')
  const rng = createSeededRandom(seed)
  const unit = w / UNITS
  const long = h / unit
  const into = long * entry
  const out = long * exit
  const inPicture = (x, y) => x > EDGE && x < UNITS - EDGE && y > 0 && y < long
  const over = lineOf(rng, 0, into, inPicture, TOP_W, PLATE_W)
  const under = lineOf(rng, out, long - TIP_END, inPicture, PLATE_W, TIP_W)
  const rootlets = RootNet.sproutAll(rng, [over, under], BARE, (x, y) => inPicture(x, y) && (y < into || y > out))
  const shown = new Path2D()
  shown.rect(0, 0, UNITS, into)
  shown.ellipse(UNITS * HALF, into, hole.rx / unit, hole.ry / unit, 0, 0, TAU)
  shown.rect(0, out, UNITS, long - out)
  shown.ellipse(UNITS * HALF, out, hole.rx / unit, hole.ry / unit, 0, 0, TAU)
  ctx.scale(unit, unit)
  ctx.clip(shown)
  RootNet.paint(ctx, { lines: [over, under], roots: [], rootlets }, INKS, 0, 0)
  ctx.globalCompositeOperation = 'source-atop'
  ctx.strokeStyle = INKS.rootContour
  ctx.lineWidth = HOLE_LINE * 2
  holeLine(ctx, into, hole, unit, 0, Math.PI)
  holeLine(ctx, out, hole, unit, Math.PI, TAU)
  return canvas
}
//
// The hole's dark line on the root's end at a picture Y: the half of the
// hole's oval the root ends at (the stroke's outer half is cut away with
// the rest of the root there).
//
function holeLine(ctx, y, hole, unit, from, to) {
  ctx.beginPath()
  ctx.ellipse(UNITS * HALF, y, hole.rx / unit, hole.ry / unit, 0, from, to)
  ctx.stroke()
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
