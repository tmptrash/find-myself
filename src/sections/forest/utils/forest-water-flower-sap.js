import * as Shape from './forest-water-flower-shape.js'
import * as MeasuredWay from '../../../utils/measured-way.js'
import * as PolyBatch from '../../../utils/poly-batch.js'
import { forestRgb } from './forest-palette.js'

//
// The water going up the water flower: the lake's, drunk by its root's tip,
// up the vein in the middle of the root and of the stem into the bell, whose
// pipette the drop gathers at. The vein stands full of still water; through it,
// slowly, SPEED px/s, go swells of it, one every GAP px or so (JITTER of that sooner
// or later), LONG px long: the vein grows lighter there, softly from either end
// to the middle, and wider, by SWELL px. No two alike: how long and how bright each
// is goes by its number. At the root's tip and at the bell they come and go
// over FADE px.
//
// It is drawn in pieces PIECE px long, each in one of SHADES tones from the
// still water's to the lightest, none where it is all but still (STILL). WIDE px is
// the vein's width; in the root it is thinner as the root is, down to THIN of it.
//
const SPEED = 12
const GAP = 34
const JITTER = 0.24
const LONG = { min: 18, max: 30 }
const WIDE = 1.2
const SWELL = 0.9
const THIN = 0.55
const FADE = 12
const BRIGHT = { min: 0.7, max: 1 }
const PIECE = 1.5
const SHADES = 12
const STILL = 0.04
const HALF = 0.5
const HASH = 12.9898
const HASH_MUL = 43758.5453
const HASH_NEXT = 7.31

/**
 * Creates the water, already on its way all along.
 * @param {Object} k - Kaplay instance
 * @param {Object} shape - The flower's shape (forest-water-flower-shape.js)
 * @param {Array<{x: number, y: number, s: number, w: number}>} root - The root's middle line from the stem's foot
 * @param {{vein: string, water: string}} colors - The still water and the lightest of what goes (hex)
 * @returns {Object} Sap inst
 */
export function create(k, shape, root, colors) {
  return {
    k,
    shape,
    root,
    rootLong: root.at(-1).s,
    stemLong: shape.vein.at(-1).s,
    shades: Array.from({ length: SHADES }, (_, i) => shadeOf(k, colors, i / (SHADES - 1))),
    batch: PolyBatch.create(),
    gone: 0,
    a: { x: 0, y: 0, w: 0 },
    b: { x: 0, y: 0, w: 0 }
  }
}

/**
 * Moves the water on.
 * @param {Object} inst - Sap inst
 * @param {number} dt - Frame delta (s)
 */
export function onUpdate(inst, dt) {
  inst.gone += SPEED * dt
}

/**
 * Draws what of the water is in the root, or in the stem.
 * @param {Object} inst - Sap inst
 * @param {boolean} isInRoot - The root's part
 * @param {number} x - World X of the stem's foot
 * @param {number} y - World Y of the ground line
 * @param {number} angle - How far the stem's end has turned (rad)
 */
export function onDraw(inst, isInRoot, x, y, angle) {
  const [from, to] = isInRoot ? [-inst.rootLong, 0] : [0, inst.stemLong]
  const count = Math.ceil((to - from) / PIECE)
  let { a, b } = inst
  placeAt(inst, from, angle, a)
  for (let i = 1; i <= count; i++) {
    const s = from + (to - from) * i / count
    const full = swellAt(inst, s - PIECE * HALF)
    placeAt(inst, s, angle, b)
    full > STILL && PolyBatch.addLine(inst.batch, x + a.x, y + a.y, x + b.x, y + b.y, b.w * (1 + SWELL / WIDE * full), inst.shades[Math.round(full * (SHADES - 1))])
    ;[a, b] = [b, a]
  }
  PolyBatch.flush(inst.batch, inst.k)
}
//
// How full of the going water the vein is at a place, 0 (still) .. 1.
//
function swellAt(inst, s) {
  const near = Math.round((s - inst.gone) / GAP)
  let full = 0
  for (let n = near - 1; n <= near + 1; n++) {
    const long = LONG.min + (LONG.max - LONG.min) * scatter(n)
    const middle = n * GAP + inst.gone + (scatter(n + HASH_NEXT) * 2 - 1) * GAP * JITTER
    const off = Math.min(1, Math.abs(s - middle) / (long * HALF))
    const bright = BRIGHT.min + (BRIGHT.max - BRIGHT.min) * scatter(n - HASH_NEXT)
    full = Math.max(full, bright * (1 - off * off) * (1 - off * off))
  }
  return full * Math.max(0, Math.min(1, (s + inst.rootLong) / FADE, (inst.stemLong - s) / FADE))
}
function placeAt(inst, s, angle, out) {
  if (s >= 0) {
    Shape.veinPoint(inst.shape, s, angle, out)
    out.w = WIDE
    return
  }
  const { root } = inst
  const at = Math.min(root.length - 1, -s / inst.rootLong * (root.length - 1))
  const i = Math.min(root.length - 2, Math.floor(at))
  out.x = MeasuredWay.mix(root[i].x, root[i + 1].x, at - i)
  out.y = MeasuredWay.mix(root[i].y, root[i + 1].y, at - i)
  out.w = WIDE * Math.max(THIN, root[i].w / root[0].w)
}
function shadeOf(k, colors, u) {
  const from = forestRgb(colors.vein)
  const to = forestRgb(colors.water)
  return k.rgb(MeasuredWay.mix(from.r, to.r, u), MeasuredWay.mix(from.g, to.g, u), MeasuredWay.mix(from.b, to.b, u))
}
//
// A number of a swell's own, 0..1.
//
function scatter(n) {
  const v = Math.sin(n * HASH) * HASH_MUL
  return v - Math.floor(v)
}
