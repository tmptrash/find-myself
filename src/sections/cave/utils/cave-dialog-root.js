import { createSeededRandom } from '../../../utils/seeded-random.js'
import * as RootNet from '../../../utils/root-net.js'
import { CAVE_CFG } from '../cfg.js'
//
// The cave roots the menu's restart plate hangs on (confirm-dialog.js
// lays a root's picture along its way as a strip; the holes they go in by
// and come out of are baked on the plate): one of the stalk-eyes' roots (utils/root-net.js:
// how such a line grows, puts out its forking rootlets and is painted;
// their thick look, RootNet.THICK; the eyes' own inks, CAVE_CFG.creature
// root…), all in the root net's own px — one a board px.
//
// A root's picture (paintRoot): `w` px wide, `h` long, its top (v 0) up
// in the ceiling, its bottom (v 1) its tip; `shares` tell where along it
// it goes into the plate by a hole (`entry`), comes out of another
// (`exit`) and crosses the plate's top and bottom edge (`top`, `bottom`).
// Down to the entry it hangs over the plate and ends in the hole (its line
// stops half its own width and END_CLEAR px short of it: the round end of
// its strokes lies whole in the strip); from the exit on it hangs under
// it; the HOLE_SHADE px of it next to either hole lie in the hole's shadow
// (its own ink, CLEAR_ALPHA … HOLE_SHADE_ALPHA) — in between there is no
// root: it is in the plate. It is a line down the picture's middle,
// grown from knot to knot — one every KNOT_GAP px or so, each up to
// KNOT_OFF px aside —, right on the picture's middle where it is cut (its
// last PIN points eased onto it), every point of it eased toward its
// neighbours SMOOTH times. Over the plate it is TOP_W px thick at its top
// and PLATE_W where it goes in; under it PLATE_W again, down to FRAY_W
// where its last FRAY_LONG px fray into FRAYS strands spread FRAY_SPREAD
// px either way, TIP_END px short of the picture's end (each up to
// FRAY_SHORT px shorter). Rootlets grow all along it but for its first
// BARE px, none past EDGE px off the picture's sides, none in the plate.
// It is bound twice (WRAP), round the plate's top edge and round its
// bottom one — turns of a thin root WRAP_W px thick a pitch apart,
// WRAP_OUT px past its sides, tilted, bulging, each painted whole over the
// one above it (its rim shows between them). Laid out UNITS root px across
// the picture (whatever its size).
//
// A hole (paintHole): HOLE_RX × HOLE_RY px, near-black (creature
// rootHole), its rim a twisted collar of HOLE_FIBERS root fibres, each
// from HOLE_FIBER_IN of the rim on out HOLE_FIBER_OUT px, HOLE_FIBER_TWIST
// rad along it, HOLE_FIBER_W px thick — on the plate's own pixels only.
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
const FRAY_W = [3.4, 1]
const FRAY_LONG = 46
const FRAYS = [4, 6]
const FRAY_SPREAD = 20
const FRAY_SHORT = 12
const BARE = 24
const EDGE = 5
const WRAP = { turns: 4, pitch: 3.2, w: 2.4, out: 1.2, tilt: 1.6, bulge: 1.4, contour: 1.2, light: 0.4, lift: 0.3 }
const HOLE_SHADE = 12
const HOLE_SHADE_ALPHA = 'e0'
const CLEAR_ALPHA = '00'
const HOLE_RX = 8.5
const HOLE_RY = 10
const HOLE_FIBERS = 16
const HOLE_FIBER_IN = 0.85
const HOLE_FIBER_OUT = [2.5, 5]
const HOLE_FIBER_TWIST = 0.5
const HOLE_FIBER_W = 2.2
const INKS = CAVE_CFG.creature
const ON_PLATE = 'source-atop'
const HALF = 0.5
const TURN = Math.PI * 2

/**
 * Paints a root (see the header) on a canvas of its own.
 * @param {number} w - Its picture's width (px)
 * @param {number} h - Its picture's length (px)
 * @param {number} seed - Its own draw
 * @param {{entry: number, exit: number, top: number, bottom: number}} shares - Where along it (shares of its length) it goes into the plate, comes out of it, and crosses its top and bottom edge
 * @returns {HTMLCanvasElement}
 */
export function paintRoot(w, h, seed, shares) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(w)
  canvas.height = Math.ceil(h)
  const ctx = canvas.getContext('2d')
  const rng = createSeededRandom(seed)
  const unit = w / UNITS
  const long = h / unit
  const round = (PLATE_W + RootNet.THICK.look.contour) * HALF + END_CLEAR
  const top = long * shares.entry - round
  const bottom = long * shares.exit + round
  const inPicture = (x, y) => x > EDGE && x < UNITS - EDGE && y > 0 && y < long
  const over = lineOf(rng, 0, top, inPicture, TOP_W, PLATE_W)
  const under = lineOf(rng, bottom, long - TIP_END - FRAY_LONG, inPicture, PLATE_W, FRAY_W[0])
  const frays = fraysOf(rng, under, long - TIP_END, inPicture)
  const lines = [over, under, ...frays]
  const rootlets = RootNet.sproutAll(rng, lines, BARE, (x, y) => inPicture(x, y) && (y < top || y > bottom), RootNet.THICK.rootlets)
  ctx.scale(unit, unit)
  RootNet.paint(ctx, { lines, roots: [], rootlets }, INKS, 0, 0, RootNet.THICK.look)
  const wrapHalf = (WRAP.turns - 1) * WRAP.pitch * HALF
  paintWraps(ctx, over, long * shares.top - wrapHalf)
  paintWraps(ctx, under, long * shares.bottom - wrapHalf)
  shadeInHole(ctx, long * shares.entry, round, -1)
  shadeInHole(ctx, long * shares.exit, round, 1)
  return canvas
}

/**
 * Paints a hole in the plate a root goes in by or comes out of (see the
 * header) at a canvas point.
 * @param {CanvasRenderingContext2D} ctx - The plate's canvas
 * @param {number} x - Its middle (canvas px)
 * @param {number} y
 * @param {number} s - Canvas px a board px
 * @param {number} seed - Its own draw
 */
export function paintHole(ctx, x, y, s, seed) {
  const rng = createSeededRandom(seed)
  ctx.save()
  ctx.globalCompositeOperation = ON_PLATE
  ctx.translate(x, y)
  ctx.scale(s, s)
  ctx.fillStyle = INKS.rootHole
  ctx.beginPath()
  ctx.ellipse(0, 0, HOLE_RX, HOLE_RY, 0, 0, TURN)
  ctx.fill()
  ctx.lineCap = 'round'
  const fibers = Array.from({ length: HOLE_FIBERS }, (_, i) => holeFiber(rng, i))
  for (const [ink, pad, share] of [[INKS.rootContour, RootNet.THICK.look.contour, 1], [INKS.root, 0, 1], [INKS.rootLight, 0, RootNet.THICK.look.light]]) {
    ctx.strokeStyle = ink
    ctx.lineWidth = HOLE_FIBER_W * share + pad
    fibers.forEach(fiber => {
      ctx.beginPath()
      ctx.moveTo(fiber.x1, fiber.y1)
      ctx.quadraticCurveTo(fiber.cx, fiber.cy, fiber.x2, fiber.y2)
      ctx.stroke()
    })
  }
  ctx.restore()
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
// The strands the root's end frays into (see FRAYS): out of its line's
// last point, spread across, down to about `end`.
//
function fraysOf(rng, line, end, soil) {
  const from = line[line.length - 1]
  const count = Math.round(FRAYS[0] + rng() * (FRAYS[1] - FRAYS[0]))
  return Array.from({ length: count }, (_, i) => {
    const x = from.x + FRAY_SPREAD * (((i + rng()) / count) * 2 - 1)
    const y = end - rng() * FRAY_SHORT
    const knots = [[from.x, from.y], [(from.x + x) * HALF + (rng() - HALF) * KNOT_OFF, (from.y + y) * HALF], [x, y]]
    const pts = RootNet.growLine(rng, knots, soil)
    RootNet.widen(pts, FRAY_W[0], FRAY_W[1])
    return pts
  })
}
//
// A binding round a line from picture Y `y1` on down (see WRAP): its
// turns one by one, each whole (rim, body, lit top) over the one above.
//
function paintWraps(ctx, line, y1) {
  ctx.lineCap = 'round'
  for (let n = 0; n < WRAP.turns; n++) {
    const y = y1 + n * WRAP.pitch
    const at = pointAt(line, y)
    const half = at.w * HALF + WRAP.out
    for (const [ink, pad, share, lift] of [[INKS.rootContour, WRAP.contour, 1, 0], [INKS.root, 0, 1, 0], [INKS.rootLight, 0, WRAP.light, WRAP.lift]]) {
      ctx.strokeStyle = ink
      ctx.lineWidth = WRAP.w * share + pad
      ctx.beginPath()
      ctx.moveTo(at.x - half, y + WRAP.tilt - lift)
      ctx.quadraticCurveTo(at.x, y + WRAP.bulge - lift, at.x + half, y - WRAP.tilt - lift)
      ctx.stroke()
    }
  }
}
//
// Where a line running down is at picture Y `y`, and how thick.
//
function pointAt(line, y) {
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1]
    const b = line[i]
    if (b.y < y) continue
    const t = b.y === a.y ? 0 : Math.max(0, (y - a.y) / (b.y - a.y))
    return { x: a.x + (b.x - a.x) * t, w: a.w + (b.w - a.w) * t }
  }
  const last = line[line.length - 1]
  return { x: last.x, w: last.w }
}
//
// The root next to a hole at picture Y `y` in the hole's shadow (see
// HOLE_SHADE): dark from its round end to the hole's middle, fading out
// away from it — down (`way` 1: it comes out of it) or up (-1: it goes
// in).
//
function shadeInHole(ctx, y, round, way) {
  const shade = ctx.createLinearGradient(0, y, 0, y + HOLE_SHADE * way)
  shade.addColorStop(0, INKS.rootHole + HOLE_SHADE_ALPHA)
  shade.addColorStop(1, INKS.rootHole + CLEAR_ALPHA)
  ctx.save()
  ctx.globalCompositeOperation = ON_PLATE
  ctx.fillStyle = shade
  ctx.fillRect(0, Math.min(y - round * way, y + HOLE_SHADE * way), UNITS, HOLE_SHADE + round)
  ctx.restore()
}
//
// One fibre of a hole's collar (see HOLE_FIBERS): from inside its rim on
// out, twisted along it.
//
function holeFiber(rng, i) {
  const a = (i + rng() * HALF) / HOLE_FIBERS * TURN
  const out = HOLE_FIBER_OUT[0] + rng() * (HOLE_FIBER_OUT[1] - HOLE_FIBER_OUT[0])
  const b = a + HOLE_FIBER_TWIST
  const reach = 1 + out / HOLE_RY
  return {
    x1: Math.cos(a) * HOLE_RX * HOLE_FIBER_IN,
    y1: Math.sin(a) * HOLE_RY * HOLE_FIBER_IN,
    cx: Math.cos((a + b) * HALF) * HOLE_RX * (1 + reach) * HALF,
    cy: Math.sin((a + b) * HALF) * HOLE_RY * (1 + reach) * HALF,
    x2: Math.cos(b) * HOLE_RX * reach,
    y2: Math.sin(b) * HOLE_RY * reach
  }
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
