import * as PolyBatch from '../../../utils/poly-batch.js'
import { getRGB } from '../../../utils/helper.js'
import { addLiddedEyeBerry, FOREST_SUN_LIT_OFFSET_X, FOREST_SUN_LIT_OFFSET_Y, FOREST_EYE_LIT_FRAC } from '../../forest/utils/forest-eye-berry.js'
import { CAVE_CFG } from '../cfg.js'
//
// Shared live look of the cave's hostile stalk-eye (in the level and in
// the menu's picture), drawn into one polygon batch per frame: bloodshot
// eyes, thorny (or leafy) contoured stalks and leaf blades. Kin of the forest's eye-berry
// look (forest-eye-berry.js), with CAVE_CFG.creature colours.
//
// An eye: the forest berry ball (contour, pinkish shaded underside, cream
// lit face), red veins running in from the rim (VEIN_* — each a short
// wandering line, thinner toward its end, leaving the rim within
// VEIN_SPREAD of its even share of the turn), a red iris ring IRIS_FRAC times
// the pupil round it, the pupil and a small glint up right. A blinking eye
// is the forest's lidded berry for that moment (no veins under the lid).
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
// sit where thorns would, leaning toward the tip LEAFLET_LEAN rad.
//
const LEAF_ROUND = 0.6
const LEAF_SIDE_PTS = 8
const LEAF_CONTOUR = 1.2
const LEAF_RIB = 0.8
const LEAF_RIB_LONG = 0.75
const LEAFLET_LEAN = 0.7
const LEAF_SHAPE = leafShape()
const LEAF_FAN = fanIndices(LEAF_SHAPE.length)
//
// The level's stalk-eye's eye (addBulbEye), as its painting has it: a
// fleshy bulb BULB_R times the eyeball round, set BULB_BACK of the ball's
// radius back behind it (away from where it looks; looking nowhere, down
// its stalk), its lit top (BULB_LIT of it round, BULB_LIT_AT of it up and
// back from its middle), a few pale spots (eye.spots: SPOT_R of the bulb
// round, times their size) and TUFTS of little flesh leaves on its back
// (each `a` rad off straight back, `len` of the ball's radius long,
// TUFT_W of that wide, from TUFT_ROOT of the bulb out); in it the
// eyeball (as addVeinedEye's, its iris olive round amber: IRIS_INNER of
// its ring amber) behind two thick lids, which close as a man's do, the
// upper one coming down: open, the upper lid covers UPPER_OPEN of the
// ball's height and the lower one LOWER_OPEN, their edges arched LID_BOW
// of its radius over their ends (an almond); shut, the upper one lies
// LID_MEET of the radius over the lower one's edge. Each lid's edge is a
// rim LID_RIM px wide, contoured; the lids are laid in LID_COLS columns.
//
const BULB_R = 1.35
const BULB_BACK = 0.3
const BULB_LIT = 0.55
const BULB_LIT_AT = 0.3
const SPOT_R = 0.07
const TUFTS = [{ a: -0.75, len: 0.7 }, { a: 0, len: 0.95 }, { a: 0.75, len: 0.65 }]
const TUFT_W = 0.45
const TUFT_ROOT = 0.85
const IRIS_INNER = 0.62
const UPPER_OPEN = 0.24
const LOWER_OPEN = 0.2
const LID_BOW = 0.4
const LID_MEET = 0.08
const LID_RIM = 1.4
const LID_COLS = 12
export const LID_POOL = LID_COLS
const COLOR_KEYS = ['contour', 'stem', 'stemLight', 'stalkVein', 'thorn', 'thornTip', 'sclera', 'scleraShade', 'vein', 'iris', 'irisOuter', 'irisInner', 'pupil', 'glint', 'leaf', 'leafLight', 'bulb', 'bulbLight', 'bulbSpot', 'lidRim', 'bud']
const colorCache = new WeakMap()
const lidColors = new WeakMap()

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
  lidColors.set(colors, { contour: colors.contour, berry: colors.sclera, berryShade: colors.scleraShade, pupil: colors.pupil, stem: colors.stem })
  return colors
}

/**
 * Seeded vein layout of one eye: where each vein leaves the rim, how far
 * in it runs, how it wanders and where it forks.
 * @param {() => number} rng - Seeded random
 * @param {number} count - Number of veins
 * @param {number} [inner=VEIN_TO_MIN] - How far in the shortest-reaching vein ends (share of the radius from the centre; smaller reaches deeper)
 * @returns {Array<Object>} Vein layout (pass to addVeinedEye)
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
 * Queues one bloodshot eye.
 * @param {Object} batch - PolyBatch inst
 * @param {Object} eye - {x, y, r: centre and radius, lookX, lookY: pupil offset, pupilR, close: 0 open … 1 shut, lidFromSide: the lid slides across from the side, veins: from eyeVeins()}
 * @param {Object} colors - From creatureColors()
 * @param {number} contourW - Contour ring width
 */
export function addVeinedEye(batch, eye, colors, contourW) {
  const { x, y, r, pupilR } = eye
  const px = x + eye.lookX
  const py = y + eye.lookY
  if (eye.close > 0) {
    addLiddedEyeBerry(batch, x, y, r, px, py, pupilR, lidColors.get(colors), contourW, eye.close, Boolean(eye.lidFromSide))
    return
  }
  PolyBatch.addDisc(batch, x, y, r + contourW, colors.contour)
  PolyBatch.addDisc(batch, x, y, r, colors.scleraShade)
  PolyBatch.addDisc(batch, x + r * FOREST_SUN_LIT_OFFSET_X, y + r * FOREST_SUN_LIT_OFFSET_Y, r * FOREST_EYE_LIT_FRAC, colors.sclera)
  eye.veins.forEach(v => addVein(batch, x, y, r, v, colors.vein))
  PolyBatch.addDisc(batch, px, py, pupilR * IRIS_FRAC, colors.iris)
  PolyBatch.addDisc(batch, px, py, pupilR, colors.pupil)
  PolyBatch.addDisc(batch, px + pupilR * GLINT_X, py + pupilR * GLINT_Y, pupilR * GLINT_R, colors.glint)
}

/**
 * Queues the level's stalk-eye's eye: the fleshy bulb it sits in (its
 * tufts, its lit top, its spots), the eyeball, and the lids over it —
 * shut as far as eye.close (see BULB_R).
 * @param {Object} batch - PolyBatch inst
 * @param {Object} eye - {x, y, r: the eyeball's middle and radius, lookX, lookY: its pupil's offset, pupilR, close: 0 open … 1 shut, way: the way its stalk runs into it (rad), veins: from eyeVeins(), spots: [{a, d, size}] its bulb's (angle, share of its radius out, size), rim: {pool: points (LID_COLS + 1), run: []} for its lids' rims}
 * @param {Object} colors - From creatureColors()
 * @param {number} contourW - Contour ring width
 */
export function addBulbEye(batch, eye, colors, contourW) {
  const look = Math.hypot(eye.lookX, eye.lookY)
  const bx = look > 0 ? -eye.lookX / look : -Math.cos(eye.way)
  const by = look > 0 ? -eye.lookY / look : -Math.sin(eye.way)
  const R = eye.r * BULB_R
  const cx = eye.x + bx * eye.r * BULB_BACK
  const cy = eye.y + by * eye.r * BULB_BACK
  const back = Math.atan2(by, bx)
  for (const tuft of TUFTS) {
    const a = back + tuft.a
    const len = eye.r * tuft.len
    addLeafInk(batch, cx + Math.cos(a) * R * TUFT_ROOT, cy + Math.sin(a) * R * TUFT_ROOT, a, len, len * TUFT_W, colors.bulb, colors.bulbLight, colors.contour)
  }
  PolyBatch.addDisc(batch, cx, cy, R + contourW, colors.contour)
  PolyBatch.addDisc(batch, cx, cy, R, colors.bulb)
  PolyBatch.addDisc(batch, cx - R * BULB_LIT_AT * 0.5, cy - R * BULB_LIT_AT, R * BULB_LIT, colors.bulbLight)
  for (const spot of eye.spots) PolyBatch.addDisc(batch, cx + Math.cos(spot.a) * R * spot.d, cy + Math.sin(spot.a) * R * spot.d, R * SPOT_R * spot.size, colors.bulbSpot)
  addBall(batch, eye, colors, contourW)
  addLids(batch, eye, colors, contourW)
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
  PolyBatch.addDisc(batch, px, py, pupilR * IRIS_FRAC * IRIS_INNER, colors.irisInner)
  PolyBatch.addDisc(batch, px, py, pupilR, colors.pupil)
  PolyBatch.addDisc(batch, px + pupilR * GLINT_X, py + pupilR * GLINT_Y, pupilR * GLINT_R, colors.glint)
}
//
// The eyeball's lids, column by column across it (see LID_COLS): the
// upper one from its top down to its edge — eye.close of the way from its
// open place onto the lower one —, the lower one from its edge down to
// its bottom; then each one's rim along its edge, where that crosses the
// ball.
//
function addLids(batch, eye, colors, contourW) {
  const R = eye.r + contourW
  for (let i = 1; i <= LID_COLS; i++) {
    const u0 = (i - 1) / LID_COLS * 2 - 1
    const u1 = i / LID_COLS * 2 - 1
    const x0 = eye.x + u0 * R
    const x1 = eye.x + u1 * R
    const h0 = R * Math.sqrt(Math.max(0, 1 - u0 * u0))
    const h1 = R * Math.sqrt(Math.max(0, 1 - u1 * u1))
    const e0 = Math.min(h0, Math.max(-h0, upperEdge(eye, R, u0)))
    const e1 = Math.min(h1, Math.max(-h1, upperEdge(eye, R, u1)))
    PolyBatch.addQuad(batch, x0, eye.y - h0, x1, eye.y - h1, x1, eye.y + e1, x0, eye.y + e0, colors.bulb)
    const l0 = Math.min(h0, Math.max(-h0, lowerEdge(R, u0)))
    const l1 = Math.min(h1, Math.max(-h1, lowerEdge(R, u1)))
    PolyBatch.addQuad(batch, x0, eye.y + l0, x1, eye.y + l1, x1, eye.y + h1, x0, eye.y + h0, colors.bulb)
  }
  addRim(batch, eye, R, u => lowerEdge(R, u), colors, contourW)
  addRim(batch, eye, R, u => upperEdge(eye, R, u), colors, contourW)
}
//
// Where a lid's edge lies `u` of the way across the ball (-1 … 1), down
// from its middle: the upper one's (as far shut as the eye is), the lower
// one's.
//
function upperEdge(eye, R, u) {
  const open = -R + R * 2 * UPPER_OPEN + LID_BOW * R * u * u
  return open + (lowerEdge(R, u) + LID_MEET * R - open) * eye.close
}
function lowerEdge(R, u) {
  return R - R * 2 * LOWER_OPEN - LID_BOW * R * u * u
}
//
// A lid's rim along its edge (`edge`: down from the ball's middle, `u` of
// the way across it) where that lies on the ball: contoured, then lit.
//
function addRim(batch, eye, R, edge, colors, contourW) {
  const run = eye.rim.run
  run.length = 0
  for (let i = 0; i <= LID_COLS; i++) {
    const u = i / LID_COLS * 2 - 1
    const e = edge(u)
    const h = R * Math.sqrt(Math.max(0, 1 - u * u))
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
