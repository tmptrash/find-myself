import { createSeededRandom } from '../../../utils/seeded-random.js'
import * as RootNet from '../../../utils/root-net.js'
import * as Growth from '../../../utils/root-growth.js'
import * as Path from '../../../utils/root-path.js'
import * as HangingRoot from '../../../utils/hanging-root.js'
import { CAVE_CFG } from '../cfg.js'
//
// The cave roots the menu's restart plate hangs on (confirm-dialog.js
// lays a root's picture along its way as a strip; the holes they go in by
// and come out of are baked on the plate): one of the stalk-eyes' roots as they lie in the
// soil (utils/hanging-root.js: how its lines run; utils/root-growth.js: how it puts out its side
// roots and is painted with its twisted bark; their inks, CAVE_CFG.soilRoot), all in px of
// their own — one a board px.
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
// root: it is in the plate. Over the plate it is TOP_W px thick at its top
// and PLATE_W where it goes in, side roots (LIMBS) all along it but for its first
// LIMBS.from px; under it PLATE_W again and a tail thinning out into a hair, its
// own lesser roots leaving it one by one, TIP_END px short of the picture's
// end or up to TIP_SHORT px shorter (no two hang equally long). None grows past
// EDGE px off the picture's sides, none in the plate.
// It is bound twice (WRAP), round the plate's top edge and round its
// bottom one — turns of a thin root a pitch apart, `out` px past its sides, tilted,
// bulging, each as a hand has laid it (`vary` of all that), painted whole over the
// one above it (its rim shows between them). Laid out UNITS root px across
// the picture (whatever its size).
//
// A hole (paintHole): HOLE_RX × HOLE_RY px, near-black (creature
// rootHole), its rim a twisted collar of HOLE_FIBERS root fibres, each
// from HOLE_FIBER_IN of the rim on out HOLE_FIBER_OUT px, HOLE_FIBER_TWIST
// rad along it, HOLE_FIBER_W px thick — on the plate's own pixels only.
//
const UNITS = 110
const END_CLEAR = 1
const LIMBS = { from: 24, gap: 26, odds: [0, 0.5], reach: 0.62 }
const TIP_END = 6
const TIP_SHORT = 34
const TOP_W = 13
const PLATE_W = 9
const EDGE = 5
const WRAP = { turns: 4, pitch: 3.2, w: 2.4, out: 1.2, tilt: 1.6, bulge: 1.4, contour: 1.2, light: 0.4, lift: 0.3, vary: 0.9 }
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
const INKS = { ...CAVE_CFG.creature, ...CAVE_CFG.soilRoot }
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
  const mid = UNITS * HALF
  const over = HangingRoot.line(rng, { mid, y1: 0, y2: top, soil: inPicture, from: TOP_W, to: PLATE_W })
  const under = HangingRoot.tail(rng, { mid, y1: bottom, y2: long - TIP_END - rng() * TIP_SHORT, soil: inPicture, from: PLATE_W })
  const lines = [over, under]
  const taken = Path.crowd()
  lines.forEach(line => Path.take(taken, line))
  const inSoil = (x, y) => inPicture(x, y) && (y < top || y > bottom)
  const limbs = [...Growth.sprout(rng, over, inSoil, LIMBS, taken), ...HangingRoot.tailLimbs(rng, under, inSoil, taken)]
  ctx.scale(unit, unit)
  Growth.paint(ctx, { lines, limbs, necks: [] }, INKS, 0, 0)
  const wrapHalf = (WRAP.turns - 1) * WRAP.pitch * HALF
  paintWraps(ctx, rng, over, long * shares.top - wrapHalf)
  paintWraps(ctx, rng, under, long * shares.bottom - wrapHalf)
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
// A binding round a line from picture Y `y1` on down (see WRAP): its
// turns one by one, each whole (rim, body, lit top) over the one above.
//
function paintWraps(ctx, rng, line, y1) {
  const vary = () => (rng() * 2 - 1) * WRAP.vary
  ctx.lineCap = 'round'
  for (let n = 0; n < WRAP.turns; n++) {
    const y = y1 + n * WRAP.pitch + vary()
    const [tilt, bulge, w] = [WRAP.tilt + vary() * 2, WRAP.bulge + vary(), WRAP.w * (1 + vary() * HALF)]
    const at = pointAt(line, y)
    const half = at.w * HALF + WRAP.out
    for (const [ink, pad, share, lift] of [[INKS.rootContour, WRAP.contour, 1, 0], [INKS.root, 0, 1, 0], [INKS.rootLight, 0, WRAP.light, WRAP.lift]]) {
      ctx.strokeStyle = ink
      ctx.lineWidth = w * share + pad
      ctx.beginPath()
      ctx.moveTo(at.x - half, y + tilt - lift)
      ctx.quadraticCurveTo(at.x, y + bulge - lift, at.x + half, y - tilt - lift)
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
