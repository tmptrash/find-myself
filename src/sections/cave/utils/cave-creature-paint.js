import * as PolyBatch from '../../../utils/poly-batch.js'
import { getRGB } from '../../../utils/helper.js'
import { FOREST_SUN_LIT_OFFSET_X, FOREST_SUN_LIT_OFFSET_Y, FOREST_EYE_LIT_FRAC } from '../../forest/utils/forest-eye-berry.js'
import { CAVE_CFG } from '../cfg.js'
import { BULB_EYE, upperEdge, lowerEdge, halfHeight } from './cave-bulb-eye.js'
//
// Shared live look of the cave's hostile stalk-eye (in the level and in
// the menu's picture), drawn into one polygon batch per frame: bloodshot
// eyes in fleshy bulbs, thorny (or leafy) contoured stalks with a vein
// and buds, and leaf blades. Kin of the forest's eye-berry look
// (forest-eye-berry.js), with CAVE_CFG.creature colours.
//
// An eyeball: the forest berry ball (contour, pinkish shaded underside,
// cream lit face), red veins running in from the rim (VEIN_* — each a
// short wandering line, thinner toward its end, leaving the rim within
// VEIN_SPREAD of its even share of the turn), an iris ring IRIS_FRAC times
// the pupil round it, the pupil and a small glint up right.
//
const VEIN_SPREAD = 0.8
const VEIN_FORK_CHANCE = 0.5
const VEIN_FROM = 0.95
const VEIN_TO_MIN = 0.4
const VEIN_TO_RANGE = 0.25
const VEIN_W = 0.11
const VEIN_W_MIN = 0.6
const VEIN_WANDER = 0.35
const VEIN_FORK_AT = 0.5
const VEIN_FORK_TURN = 0.6
const VEIN_FORK_LEN = 0.3
const IRIS_FRAC = 1.55
const GLINT_X = 0.3
const GLINT_Y = -0.35
const GLINT_R = 0.26
//
// Thorns along a stalk: one every THORN_STEP px of its length (alternating
// sides), leaning toward the tip by THORN_LEAN rad, base THORN_BASE times
// as wide as long; contour, dark body, then the bone-pale last THORN_TIP
// share of it.
//
const THORN_LEAN = 0.6
const THORN_BASE = 0.55
const THORN_TIP = 0.35
const THORN_CONTOUR = 1.2
//
// Pale buds behind a stalk: each stem leaning BUD_LEAN of its length back
// toward the stalk's root.
//
const BUD_LEAN = 0.5
//
// Leaf blades: a leaf-shaped width (narrow at the root, widest at
// BLADE_WIDEST, pointed tip), contour, body, then a lit midrib.
//
const BLADE_WIDEST = 0.4
const BLADE_CONTOUR = 2
const BLADE_MIDRIB = 0.35
//
// Leaflets on a stalk are round little leaves: as wide along them as the
// LEAF_ROUND power of the sine of how far along (round-bellied, round at
// both ends; LEAF_SIDE_PTS points a side), contoured LEAF_CONTOUR px
// round, a lit midrib LEAF_RIB px wide along LEAF_RIB_LONG of them; they
// sit where thorns would, leaning toward the tip LEAFLET_LEAN rad (all of
// it, LEAF_LOOK, for the loader's picture: cave-loader-eye.js).
//
const LEAF_ROUND = 0.6
const LEAF_SIDE_PTS = 8
const LEAF_CONTOUR = 1.2
const LEAF_RIB = 0.8
const LEAF_RIB_LONG = 0.75
const LEAFLET_LEAN = 0.7
const LEAF_SHAPE = leafShape()
const LEAF_FAN = fanIndices(LEAF_SHAPE.length)
export const LEAF_LOOK = { shape: LEAF_SHAPE, contour: LEAF_CONTOUR, rib: LEAF_RIB, ribLong: LEAF_RIB_LONG, lean: LEAFLET_LEAN }
//
// The level's stalk-eye's eye (addBulbEye; its shape: cave-bulb-eye.js):
// the bulb's tufts, the bulb with its lit top, the eyeball in it (its
// iris olive round amber), its two lids laid in
// LID_COLS columns across the ball — the upper one lit where the bulb's
// lit top lies on it — each lid's edge a rim LID_RIM px wide, contoured;
// then the bulb's spots wherever flesh shows under them (not on the open
// ball, SPOT_CLEAR of their radius kept off it).
//
const LID_RIM = 1.4
const LID_COLS = 16
const SPOT_CLEAR = 1.2
export const LID_POOL = LID_COLS
const COLOR_KEYS = ['contour', 'stem', 'stemLight', 'stalkVein', 'thorn', 'thornTip', 'sclera', 'scleraShade', 'vein', 'irisOuter', 'irisInner', 'pupil', 'glint', 'leaf', 'leafLight', 'bulb', 'bulbLight', 'bulbSpot', 'lidRim', 'bud']
const colorCache = new WeakMap()

/**
 * Kaplay rgb colours of the creatures, resolved once per live Kaplay inst.
 * @param {Object} k - Kaplay inst
 * @returns {Object} Colour per CAVE_CFG.creature key
 */
export function creatureColors(k) {
  let colors = colorCache.get(k)
  if (colors) return colors
  colors = Object.fromEntries(COLOR_KEYS.map(key => [key, getRGB(k, CAVE_CFG.creature[key])]))
  colorCache.set(k, colors)
  return colors
}

/**
 * Seeded vein layout of one eye: where each vein leaves the rim, how far
 * in it runs, how it wanders and where it forks.
 * @param {() => number} rng - Seeded random
 * @param {number} count - Number of veins
 * @param {number} [inner=VEIN_TO_MIN] - How far in the shortest-reaching vein ends (share of the radius from the centre; smaller reaches deeper)
 * @returns {Array<Object>} Vein layout (pass to addBulbEye)
 */
export function eyeVeins(rng, count, inner = VEIN_TO_MIN) {
  const veins = []
  for (let i = 0; i < count; i++) {
    veins.push({
      a: (i + rng() * VEIN_SPREAD) / count * Math.PI * 2,
      to: inner + rng() * VEIN_TO_RANGE,
      bend: (rng() * 2 - 1) * VEIN_WANDER,
      fork: rng() < VEIN_FORK_CHANCE ? -1 : 1
    })
  }
  return veins
}

/**
 * Seeded pale spots of a bulb eye's bulb (see addBulbEye): each at its
 * angle, BULB_EYE.spot of the bulb out, `size` times BULB_EYE.spotR.
 * @param {() => number} rng - Seeded random
 * @param {number} count - How many
 * @param {number[]} size - [from, to]
 * @returns {Array<{a: number, d: number, size: number}>}
 */
export function bulbSpots(rng, count, size) {
  return Array.from({ length: count }, () => ({ a: rng() * Math.PI * 2, d: BULB_EYE.spot[0] + rng() * (BULB_EYE.spot[1] - BULB_EYE.spot[0]), size: size[0] + rng() * (size[1] - size[0]) }))
}

/**
 * Queues the level's stalk-eye's eye: the fleshy bulb it sits in (its
 * tufts, its lit top), the eyeball, the lids over it — shut as far as
 * eye.close, squinting as far as eye.squint — and the bulb's spots on
 * whatever flesh shows (see cave-bulb-eye.js).
 * @param {Object} batch - PolyBatch inst
 * @param {Object} eye - {x, y, r: the eyeball's middle and radius, lookX, lookY: its pupil's offset, pupilR, close: 0 open … 1 shut, squint: 0 … 1, way: the way its stalk runs into it (rad), veins: from eyeVeins(), spots: [{a, d, size}] its bulb's (angle, share of its radius out, size), rim: {pool: LID_POOL + 1 points, run: []} for its lids' rims, lit: {x, y, r} written: its bulb's lit top}
 * @param {Object} colors - From creatureColors()
 * @param {number} contourW - Contour ring width
 */
export function addBulbEye(batch, eye, colors, contourW) {
  const look = Math.hypot(eye.lookX, eye.lookY)
  const bx = look > 0 ? -eye.lookX / look : -Math.cos(eye.way)
  const by = look > 0 ? -eye.lookY / look : -Math.sin(eye.way)
  const R = eye.r * BULB_EYE.bulb
  const cx = eye.x + bx * eye.r * BULB_EYE.back
  const cy = eye.y + by * eye.r * BULB_EYE.back
  const back = Math.atan2(by, bx)
  for (const tuft of BULB_EYE.tufts) {
    const a = back + tuft.a
    const len = eye.r * tuft.len
    const root = R * BULB_EYE.tuftRoot
    addLeafInk(batch, cx + Math.cos(a) * root, cy + Math.sin(a) * root, a, len, len * BULB_EYE.tuftW, colors.bulb, colors.bulbLight, colors.contour)
  }
  const lit = eye.lit
  lit.x = cx - R * BULB_EYE.litAt * 0.5
  lit.y = cy - R * BULB_EYE.litAt
  lit.r = R * BULB_EYE.lit
  PolyBatch.addDisc(batch, cx, cy, R + contourW, colors.contour)
  PolyBatch.addDisc(batch, cx, cy, R, colors.bulb)
  PolyBatch.addDisc(batch, lit.x, lit.y, lit.r, colors.bulbLight)
  addBall(batch, eye, colors, contourW)
  addLids(batch, eye, colors, contourW)
  addSpots(batch, eye, cx, cy, R, colors, contourW)
}

/**
 * Queues a little leaf of given inks: from (x, y) heading `a`, `len` long
 * and `w` wide — its contour, its body, its lit midrib (see LEAF_ROUND).
 * @param {Object} batch - PolyBatch inst
 * @param {number} x - Its foot X
 * @param {number} y - Its foot Y
 * @param {number} a - Its way (rad)
 * @param {number} len - Its length
 * @param {number} w - Its width
 * @param {Object} body - Kaplay colour of its body
 * @param {Object} light - Of its midrib
 * @param {Object} contour - Of its contour
 */
export function addLeafInk(batch, x, y, a, len, w, body, light, contour) {
  if (len <= 0) return
  const cos = Math.cos(a)
  const sin = Math.sin(a)
  const c = LEAF_CONTOUR
  PolyBatch.addShape(batch, LEAF_SHAPE, LEAF_FAN, x - cos * c, y - sin * c, len + c * 2, w + c * 2, cos, sin, contour)
  PolyBatch.addShape(batch, LEAF_SHAPE, LEAF_FAN, x, y, len, w, cos, sin, body)
  PolyBatch.addLine(batch, x, y, x + cos * len * LEAF_RIB_LONG, y + sin * len * LEAF_RIB_LONG, LEAF_RIB, light)
}

/**
 * Queues a stalk: contour, body, a lit line on its upper-left side — its
 * tip rounded, and its root too where asked.
 * @param {Object} batch - PolyBatch inst
 * @param {Array<{x: number, y: number}>} pts - Stalk points, root first
 * @param {number} wBase - Width at the root
 * @param {number} wTip - Width at the tip
 * @param {Object} colors - From creatureColors()
 * @param {number} contourPad - Extra width of the contour
 * @param {number} lightFrac - Lit line width share
 * @param {boolean} [roundRoot=false] - Its root end rounded as its tip is
 */
export function addStalk(batch, pts, wBase, wTip, colors, contourPad, lightFrac, roundRoot = false) {
  const root = pts[0]
  roundRoot && PolyBatch.addDisc(batch, root.x, root.y, (wBase + contourPad) * 0.5, colors.contour)
  PolyBatch.addTaperedRibbon(batch, pts, wBase + contourPad, wTip + contourPad, colors.contour, true)
  roundRoot && PolyBatch.addDisc(batch, root.x, root.y, wBase * 0.5, colors.stem)
  PolyBatch.addTaperedRibbon(batch, pts, wBase, wTip, colors.stem, true)
  roundRoot && PolyBatch.addDisc(batch, root.x, root.y, wBase * lightFrac * 0.5, colors.stemLight)
  PolyBatch.addTaperedRibbon(batch, pts, wBase * lightFrac, wTip * lightFrac, colors.stemLight, true)
}

/**
 * Queues thorns along a stalk, alternating sides, leaning toward its tip.
 * @param {Object} batch - PolyBatch inst
 * @param {Array<{x: number, y: number}>} pts - Stalk points, root first
 * @param {number} wBase - Stalk width at the root
 * @param {number} wTip - Stalk width at the tip
 * @param {Object} cfg - {step: px between thorns, len: thorn length at the root, tipLen: at the tip, from: share of the stalk where they start, to: where they end}
 * @param {Object} colors - From creatureColors()
 */
export function addThorns(batch, pts, wBase, wTip, cfg, colors) {
  const total = pathLength(pts)
  const count = Math.floor(total * (cfg.to - cfg.from) / cfg.step)
  for (let i = 0; i < count; i++) {
    const u = cfg.from + (i + 0.5) * cfg.step / total
    const at = pointAt(pts, u * total)
    const side = i % 2 === 0 ? 1 : -1
    const half = (wBase + (wTip - wBase) * u) / 2
    const len = cfg.len + (cfg.tipLen - cfg.len) * u
    addThorn(batch, at, side, half, len, colors)
  }
}

/**
 * Queues small leaves along a stalk where its thorns would be (see
 * addThorns: the same places, alternating sides), leaning toward its tip.
 * @param {Object} batch - PolyBatch inst
 * @param {Array<{x: number, y: number}>} pts - Stalk points, root first
 * @param {number} wBase - Stalk width at the root
 * @param {number} wTip - Stalk width at the tip
 * @param {Object} cfg - {step, from, to: as addThorns' cfg; len: a leaflet's length, w: its width, of its length}
 * @param {Object} colors - From creatureColors()
 * @param {number} grow - How far out they are (0 drawn in … 1)
 */
export function addLeaflets(batch, pts, wBase, wTip, cfg, colors, grow) {
  const total = pathLength(pts)
  const count = Math.floor(total * (cfg.to - cfg.from) / cfg.step)
  const len = cfg.len * grow
  for (let i = 0; i < count; i++) {
    const u = cfg.from + (i + 0.5) * cfg.step / total
    const at = pointAt(pts, u * total)
    const side = i % 2 === 0 ? 1 : -1
    const half = (wBase + (wTip - wBase) * u) / 2
    const nx = -Math.sin(at.a) * side
    const ny = Math.cos(at.a) * side
    const out = Math.atan2(ny, nx) - side * LEAFLET_LEAN
    addLeafInk(batch, at.x + nx * half, at.y + ny * half, out, len, len * cfg.w, colors.leaf, colors.leafLight, colors.contour)
  }
}

/**
 * Queues a stalk's vein: a thin line wandering off its middle line — off
 * by `vein.wave` of its half width, the wander on `vein.apart` rad a
 * point —, `vein.w` wide at the root, half that at the tip.
 * @param {Object} batch - PolyBatch inst
 * @param {Array<{x: number, y: number}>} line - The stalk's middle line, root first
 * @param {Array<{x: number, y: number}>} out - As many points, written (the vein's)
 * @param {number} wBase - The stalk's width at its root
 * @param {number} wTip - At its tip
 * @param {{w: number, wave: number, apart: number}} vein - Its width and wander
 * @param {number} phase - Where its wander starts (rad)
 * @param {Object} color - Kaplay colour
 */
export function addStalkVein(batch, line, out, wBase, wTip, vein, phase, color) {
  const n = line.length - 1
  for (let i = 0; i <= n; i++) {
    const a = line[Math.max(0, i - 1)]
    const b = line[Math.min(n, i + 1)]
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1
    const off = Math.sin(i * vein.apart + phase) * vein.wave * (wBase + (wTip - wBase) * i / n) / 2
    out[i].x = line[i].x - (b.y - a.y) / len * off
    out[i].y = line[i].y + (b.x - a.x) / len * off
  }
  PolyBatch.addTaperedRibbon(batch, out, vein.w, vein.w / 2, color, true)
}

/**
 * Queues pale buds behind a stalk (their stems come out from under its
 * edge): each `u` of the way up its line, on its `side`, a stem leaning
 * back toward the root (BUD_LEAN) under a round cap, contoured.
 * @param {Object} batch - PolyBatch inst
 * @param {Array<{x: number, y: number}>} line - The stalk's middle line, root first
 * @param {number} wBase - The stalk's width at its root
 * @param {number} wTip - At its tip
 * @param {Array<{u: number, side: number}>} buds - Where they grow
 * @param {{stem: number, w: number, cap: number}} bud - A stem's length and width, its cap's radius
 * @param {Object} colors - From creatureColors()
 * @param {number} contourPad - Contour width
 */
export function addBuds(batch, line, wBase, wTip, buds, bud, colors, contourPad) {
  const n = line.length - 1
  for (const def of buds) {
    const at = def.u * n
    const i = Math.min(n - 1, Math.floor(at))
    const a = line[i]
    const b = line[i + 1]
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1
    const nx = -(b.y - a.y) / len * def.side
    const ny = (b.x - a.x) / len * def.side
    const half = (wBase + (wTip - wBase) * def.u) / 2
    const x = a.x + (b.x - a.x) * (at - i) + nx * half
    const y = a.y + (b.y - a.y) * (at - i) + ny * half
    const tx = x + (nx - (b.x - a.x) / len * BUD_LEAN) * bud.stem
    const ty = y + (ny - (b.y - a.y) / len * BUD_LEAN) * bud.stem
    PolyBatch.addLine(batch, x, y, tx, ty, bud.w + contourPad, colors.contour)
    PolyBatch.addDisc(batch, tx, ty, bud.cap + contourPad / 2, colors.contour)
    PolyBatch.addLine(batch, x, y, tx, ty, bud.w, colors.bud)
    PolyBatch.addDisc(batch, tx, ty, bud.cap, colors.bud)
  }
}

/**
 * Queues one leaf blade along a spine.
 * @param {Object} batch - PolyBatch inst
 * @param {Array<{x: number, y: number}>} pts - Blade spine, root first
 * @param {number} w - Widest width
 * @param {Object} colors - From creatureColors()
 */
export function addBlade(batch, pts, w, colors) {
  addLeafShape(batch, pts, w + BLADE_CONTOUR, colors.contour)
  addLeafShape(batch, pts, w, colors.leaf)
  addLeafShape(batch, pts, w * BLADE_MIDRIB, colors.leafLight)
}

/**
 * Fills pts with an arc: from (x, y) heading `angle`, bending by `bend`
 * rad over its length (shaped by pow), segments of segLen px.
 * @param {Array<{x: number, y: number}>} pts - Points to fill (length = segments + 1)
 * @param {number} x - Root X
 * @param {number} y - Root Y
 * @param {number} angle - Root heading (rad)
 * @param {number} bend - Total turn over the length (rad)
 * @param {number} pow - Bend shape (1 even, > 1 more toward the tip)
 * @param {number} segLen - Segment length
 */
export function fillArc(pts, x, y, angle, bend, pow, segLen) {
  const n = pts.length - 1
  pts[0].x = x
  pts[0].y = y
  let a = angle
  for (let i = 1; i <= n; i++) {
    a = angle + bend * Math.pow(i / n, pow)
    pts[i].x = pts[i - 1].x + Math.cos(a) * segLen
    pts[i].y = pts[i - 1].y + Math.sin(a) * segLen
  }
}

/**
 * How close something is, eased: 0 from `far` out, 1 from `near` in.
 * @param {number} far - Distance where it starts
 * @param {number} near - Distance where it is full
 * @param {number} dist - Distance
 * @returns {number} 0..1
 */
export function closeness(far, near, dist) {
  const t = Math.max(0, Math.min(1, (dist - far) / (near - far)))
  return t * t * (3 - 2 * t)
}

/**
 * Point array for fillArc.
 * @param {number} segments - Segment count
 * @returns {Array<{x: number, y: number}>}
 */
export function makePoints(segments) {
  return Array.from({ length: segments + 1 }, () => ({ x: 0, y: 0 }))
}
//
// One vein: from the rim toward the centre, wandering, thinning, forking once.
//
function addVein(batch, x, y, r, v, color) {
  const w = Math.max(VEIN_W_MIN, r * VEIN_W)
  const ax = x + Math.cos(v.a) * r * VEIN_FROM
  const ay = y + Math.sin(v.a) * r * VEIN_FROM
  const mid = v.a + v.bend
  const mr = r * (VEIN_FROM + v.to) / 2
  const bx = x + Math.cos(mid) * mr
  const by = y + Math.sin(mid) * mr
  const cx = x + Math.cos(v.a - v.bend) * r * v.to
  const cy = y + Math.sin(v.a - v.bend) * r * v.to
  PolyBatch.addLine(batch, ax, ay, bx, by, w, color)
  PolyBatch.addLine(batch, bx, by, cx, cy, w * VEIN_FORK_AT, color)
  const fa = Math.atan2(by - ay, bx - ax) + v.fork * VEIN_FORK_TURN
  PolyBatch.addLine(batch, bx, by, bx + Math.cos(fa) * r * VEIN_FORK_LEN, by + Math.sin(fa) * r * VEIN_FORK_LEN, w * VEIN_FORK_AT, color)
}
//
// One thorn on the stalk's edge: a contoured dark triangle, its point bone-pale.
//
function addThorn(batch, at, side, half, len, colors) {
  const nx = -Math.sin(at.a) * side
  const ny = Math.cos(at.a) * side
  const out = Math.atan2(ny, nx) + side * -THORN_LEAN
  const dirX = Math.cos(out)
  const dirY = Math.sin(out)
  const bx = at.x + nx * half
  const by = at.y + ny * half
  const base = len * THORN_BASE / 2
  const tx = Math.cos(at.a) * base
  const ty = Math.sin(at.a) * base
  const tipX = bx + dirX * len
  const tipY = by + dirY * len
  const c = THORN_CONTOUR
  PolyBatch.addTriangle(batch, bx - tx * (1 + c / base) - nx * c, by - ty * (1 + c / base) - ny * c, bx + tx * (1 + c / base) - nx * c, by + ty * (1 + c / base) - ny * c, tipX + dirX * c, tipY + dirY * c, colors.contour)
  PolyBatch.addTriangle(batch, bx - tx - nx, by - ty - ny, bx + tx - nx, by + ty - ny, tipX, tipY, colors.thorn)
  const sx = bx + dirX * len * (1 - THORN_TIP)
  const sy = by + dirY * len * (1 - THORN_TIP)
  PolyBatch.addTriangle(batch, sx - tx * THORN_TIP, sy - ty * THORN_TIP, sx + tx * THORN_TIP, sy + ty * THORN_TIP, tipX, tipY, colors.thornTip)
}
//
// The eyeball in its bulb: its contour, its shaded white and lit face,
// its veins, its iris (olive round amber), its pupil and its glint.
//
function addBall(batch, eye, colors, contourW) {
  const { x, y, r, pupilR } = eye
  const px = x + eye.lookX
  const py = y + eye.lookY
  PolyBatch.addDisc(batch, x, y, r + contourW, colors.contour)
  PolyBatch.addDisc(batch, x, y, r, colors.scleraShade)
  PolyBatch.addDisc(batch, x + r * FOREST_SUN_LIT_OFFSET_X, y + r * FOREST_SUN_LIT_OFFSET_Y, r * FOREST_EYE_LIT_FRAC, colors.sclera)
  eye.veins.forEach(v => addVein(batch, x, y, r, v, colors.vein))
  PolyBatch.addDisc(batch, px, py, pupilR * IRIS_FRAC, colors.irisOuter)
  PolyBatch.addDisc(batch, px, py, pupilR * IRIS_FRAC * BULB_EYE.irisInner, colors.irisInner)
  PolyBatch.addDisc(batch, px, py, pupilR, colors.pupil)
  PolyBatch.addDisc(batch, px + pupilR * GLINT_X, py + pupilR * GLINT_Y, pupilR * GLINT_R, colors.glint)
}
//
// The eyeball's lids, column by column across it (see LID_COLS): the
// upper one from its top down to its edge (and the bulb's lit top over
// it, where that lies on it), the lower one from its edge down to its
// bottom; then each one's rim along its edge, where that crosses the
// ball.
//
function addLids(batch, eye, colors, contourW) {
  const R = eye.r + contourW
  for (let i = 1; i <= LID_COLS; i++) {
    const u0 = (i - 1) / LID_COLS * 2 - 1
    const u1 = i / LID_COLS * 2 - 1
    const x0 = eye.x + u0 * R
    const x1 = eye.x + u1 * R
    const h0 = halfHeight(R, u0)
    const h1 = halfHeight(R, u1)
    const e0 = onBall(upperEdge(R, u0, eye.close, eye.squint), h0)
    const e1 = onBall(upperEdge(R, u1, eye.close, eye.squint), h1)
    PolyBatch.addQuad(batch, x0, eye.y - h0, x1, eye.y - h1, x1, eye.y + e1, x0, eye.y + e0, colors.bulb)
    addLitLid(batch, eye, x0, eye.y - h0, eye.y + e0, x1, eye.y - h1, eye.y + e1, colors.bulbLight)
    const l0 = onBall(lowerEdge(R, u0, eye.close, eye.squint), h0)
    const l1 = onBall(lowerEdge(R, u1, eye.close, eye.squint), h1)
    PolyBatch.addQuad(batch, x0, eye.y + l0, x1, eye.y + l1, x1, eye.y + h1, x0, eye.y + h0, colors.bulb)
  }
  addRim(batch, eye, R, false, colors, contourW)
  addRim(batch, eye, R, true, colors, contourW)
}
//
// A lid's edge kept on the ball (h: its half height there).
//
function onBall(edge, h) {
  return Math.min(h, Math.max(-h, edge))
}
//
// The bulb's lit top over one column of the upper lid (from its top to its
// edge at either side): where the two overlap.
//
function addLitLid(batch, eye, x0, top0, edge0, x1, top1, edge1, color) {
  const lit = eye.lit
  const s0 = Math.sqrt(Math.max(0, lit.r * lit.r - (x0 - lit.x) ** 2))
  const s1 = Math.sqrt(Math.max(0, lit.r * lit.r - (x1 - lit.x) ** 2))
  const a0 = Math.max(top0, lit.y - s0)
  const a1 = Math.max(top1, lit.y - s1)
  const b0 = Math.max(a0, Math.min(edge0, lit.y + s0))
  const b1 = Math.max(a1, Math.min(edge1, lit.y + s1))
  if (b0 <= a0 && b1 <= a1) return
  PolyBatch.addQuad(batch, x0, a0, x1, a1, x1, b1, x0, b0, color)
}
//
// A lid's rim along its edge (the upper lid's or the lower one's) where
// that lies on the ball: contoured, then lit.
//
function addRim(batch, eye, R, upper, colors, contourW) {
  const run = eye.rim.run
  run.length = 0
  for (let i = 0; i <= LID_COLS; i++) {
    const u = i / LID_COLS * 2 - 1
    const e = upper ? upperEdge(R, u, eye.close, eye.squint) : lowerEdge(R, u, eye.close, eye.squint)
    const h = halfHeight(R, u)
    if (e < -h || e > h) continue
    const p = eye.rim.pool[i]
    p.x = eye.x + u * R
    p.y = eye.y + e
    run.push(p)
  }
  if (run.length < 2) return
  PolyBatch.addTaperedRibbon(batch, run, LID_RIM + contourW, LID_RIM + contourW, colors.contour, true)
  PolyBatch.addTaperedRibbon(batch, run, LID_RIM, LID_RIM, colors.lidRim, true)
}
//
// The bulb's pale spots (round its middle cx, cy; R its radius) wherever
// they lie on flesh: off the ball, or on it under a lid (see SPOT_CLEAR).
//
function addSpots(batch, eye, cx, cy, R, colors, contourW) {
  const ball = eye.r + contourW
  for (const spot of eye.spots) {
    const x = cx + Math.cos(spot.a) * R * spot.d
    const y = cy + Math.sin(spot.a) * R * spot.d
    const r = R * BULB_EYE.spotR * spot.size
    isOnOpenBall(eye, ball, x - eye.x, y - eye.y, r * SPOT_CLEAR) || PolyBatch.addDisc(batch, x, y, r, colors.bulbSpot)
  }
}
//
// Whether a spot (dx, dy off the ball's middle, `clear` round) comes onto
// the open part of the ball (R its radius).
//
function isOnOpenBall(eye, R, dx, dy, clear) {
  if (Math.hypot(dx, dy) > R + clear) return false
  const u = Math.max(-1, Math.min(1, dx / R))
  const top = upperEdge(R, u, eye.close, eye.squint)
  const bottom = lowerEdge(R, u, eye.close, eye.squint)
  return bottom > top && dy > top - clear && dy < bottom + clear
}
//
// A leaf's outline one long and one wide, its foot at the origin heading
// +x: its middle, then round one side to the tip and back round the other.
//
function leafShape() {
  const pts = [[0.5, 0]]
  for (let i = 0; i <= LEAF_SIDE_PTS; i++) pts.push([i / LEAF_SIDE_PTS, Math.sin(Math.PI * i / LEAF_SIDE_PTS) ** LEAF_ROUND * 0.5])
  for (let i = LEAF_SIDE_PTS - 1; i >= 1; i--) pts.push([i / LEAF_SIDE_PTS, -(Math.sin(Math.PI * i / LEAF_SIDE_PTS) ** LEAF_ROUND) * 0.5])
  return pts
}
//
// A fan of triangles from a shape's first point (its middle) round the
// rest of it, closed.
//
function fanIndices(count) {
  const out = []
  for (let i = 1; i < count; i++) out.push(0, i, i + 1 < count ? i + 1 : 1)
  return out
}
//
// A leaf-shaped ribbon along the spine (narrow root, wide at BLADE_WIDEST,
// pointed tip) as one polygon strip.
//
function addLeafShape(batch, pts, w, color) {
  const n = pts.length
  const left = []
  const right = []
  for (let i = 0; i < n; i++) {
    const a = pts[Math.min(i + 1, n - 1)]
    const b = pts[Math.max(i - 1, 0)]
    const d = Math.hypot(a.x - b.x, a.y - b.y) || 1
    const nx = -(a.y - b.y) / d
    const ny = (a.x - b.x) / d
    const u = i / (n - 1)
    const half = w / 2 * leafProfile(u)
    left.push({ x: pts[i].x + nx * half, y: pts[i].y + ny * half })
    right.push({ x: pts[i].x - nx * half, y: pts[i].y - ny * half })
  }
  const poly = [...left, ...right.reverse()]
  const indices = []
  for (let i = 0; i < n - 1; i++) {
    const a = i
    const b = i + 1
    const c = 2 * n - 1 - i
    const d = 2 * n - 2 - i
    indices.push(a, b, c, b, d, c)
  }
  PolyBatch.addPolygon(batch, poly, indices, color)
}
//
// Leaf width share along it: rising to 1 at BLADE_WIDEST, then easing to a point.
//
function leafProfile(u) {
  return u < BLADE_WIDEST ? Math.sin(u / BLADE_WIDEST * Math.PI / 2) : Math.cos((u - BLADE_WIDEST) / (1 - BLADE_WIDEST) * Math.PI / 2)
}
function pathLength(pts) {
  let total = 0
  for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y)
  return total
}
//
// Point and heading at a distance along the path.
//
function pointAt(pts, dist) {
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]
    const b = pts[i]
    const len = Math.hypot(b.x - a.x, b.y - a.y)
    if (dist <= len || i === pts.length - 1) {
      const u = len ? Math.min(1, dist / len) : 0
      return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, a: Math.atan2(b.y - a.y, b.x - a.x) }
    }
    dist -= len
  }
  return { x: pts[0].x, y: pts[0].y, a: 0 }
}
