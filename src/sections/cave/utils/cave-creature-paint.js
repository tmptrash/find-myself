import * as PolyBatch from '../../../utils/poly-batch.js'
import { getRGB } from '../../../utils/helper.js'
import { FOREST_SUN_LIT_OFFSET_X, FOREST_SUN_LIT_OFFSET_Y, FOREST_EYE_LIT_FRAC } from '../../forest/utils/forest-eye-berry.js'
import { CAVE_CFG } from '../cfg.js'
import { BULB_EYE, upperEdge, lowerEdge, halfHeight } from './cave-bulb-eye.js'
//
// Shared live look of the cave's hostile stalk-eye (in the level and in
// the menu's picture), drawn into one polygon batch per frame: eyes in
// fleshy bulbs, thorny (or leafy) contoured stalks with a vein, and leaf
// blades. Kin of the forest's eye-berry look
// (forest-eye-berry.js), with CAVE_CFG.creature colours.
//
// An eyeball: the forest berry ball (contour, pinkish shaded underside,
// cream lit face), an iris ring IRIS_FRAC times the pupil round it, the
// pupil and a small glint up right.
//
const IRIS_FRAC = 1.55
const GLINT_X = 0.3
const GLINT_Y = -0.35
const GLINT_R = 0.26
//
// Thorns along a stalk: one every THORN_STEP px of its length (alternating
// sides), leaning toward the tip by THORN_LEAN rad, base STALK_THORN.base
// times as wide as long; contour, then one bone-white body. A thorn is no
// straight triangle: its sides curve in (its width falls off as the
// THORN_TAPER power of what is left of it, so it flares at its root and
// runs out to a needle point) and it bends on toward the stalk's tip like
// a claw (its tip THORN_HOOK of its root's width aside; THORN_PTS points a
// side). Its root lies inside the stalk (see STALK_THORN.sink), which is
// drawn over it (addThorns goes first), so it comes out of the stalk's own
// contour. The bulb's tufts (green
// leaves, as the stalk's leaflets) turn to thick white spikes of that
// shape as it arms (eye.arm: the tufts drawn
// in, the spikes put out in their stead, TUFT_SPIKE of a tuft's length,
// TUFT_SPIKE_BASE of their own length wide at the root).
// A stalk's own thorns (addThorns) are rounder than those spikes: plump
// (their width falls off as the STALK_THORN.taper power of what is left of
// them — under 1: round-bellied, a round tip), flaring at the root into
// the stalk (STALK_THORN.fillet more of their width there, fading out over
// their first STALK_THORN.flare of their length: the stalk's edge runs
// into them in a curve, never a corner). Not all of them stand on its
// edge: STALK_THORN.front of them grow out of its near face (drawn over
// it, addThorns with `front`: their root STALK_THORN.frontIn of its half
// width in from its edge toward its middle — the white of them starting
// on the stalk itself; flaring less at the root, STALK_THORN.frontFillet:
// a wide root lay over the stalk as a white wedge), the rest from behind it (their root
// STALK_THORN.sink of its half width in, hidden under it) — which, and
// how far in, as it falls for each (thornLook: a thorn by its place along
// the stalk keeps its own): a little at random, so the stalk looks round.
// Slimmer than the spikes (STALK_THORN.base of their length wide), their
// root rounded off (a half round under it: no straight cut across it
// where it sits on the stalk; ROOT_PTS points round it). Every thorn is
// edged THORN_EDGE px all round in the contour's dark (addThornEdge: each
// of its points pushed that far out off its side, its tip and its root
// that far on — as thin at its tip as at its root, not a copy of it
// scaled up). That edge is drawn before the stalk (THORN_LAYER.EDGE: the
// stalk hides it on itself); one behind the stalk its white body before
// the stalk's contour (BACK: the stalk's contour runs on across its root —
// a dark line where it is set into the stalk); one on the near face its
// edge again, all round it, and its white body after the stalk and its
// vein (FRONT): ringed dark where it sits on the stalk.
//
export const THORN_LAYER = { EDGE: 'edge', BACK: 'back', FRONT: 'front' }
const THORN_LEAN = 0.6
const THORN_CONTOUR = 1.2
const THORN_EDGE = 1
const THORN_TAPER = 1.4
const THORN_HOOK = 0.45
const THORN_PTS = 12
const THORN_SHAPE = thornShape(THORN_TAPER, 0, 0)
const THORN_STRIP = stripIndices(THORN_SHAPE.length / 2)
const STALK_THORN = { taper: 0.6, fillet: 0.6, flare: 0.35, sink: [0.5, 0.95], front: 0.45, frontIn: [0.15, 0.55], frontFillet: 0.25, base: 0.36, seed: 7.31 }
const ROOT_PTS = 6
const STALK_THORN_SHAPE = roundRooted(thornShape(STALK_THORN.taper, STALK_THORN.fillet, STALK_THORN.flare), STALK_THORN.base)
const FRONT_THORN_SHAPE = roundRooted(thornShape(STALK_THORN.taper, STALK_THORN.frontFillet, STALK_THORN.flare), STALK_THORN.base)
const STALK_THORN_STRIP = stripIndices(STALK_THORN_SHAPE.length / 2)
const edgePts = []
const TUFT_SPIKE = 0.87
const TUFT_SPIKE_BASE = 0.56
//
// Leaflets on a stalk are round little leaves: as wide along them as the
// LEAF_ROUND power of the sine of how far along (round-bellied, round at
// both ends; LEAF_SIDE_PTS points a side), contoured LEAF_CONTOUR px
// round, a lit midrib LEAF_RIB px wide along LEAF_RIB_LONG of them; they
// sit where thorns would, leaning toward the tip LEAFLET_LEAN rad (all of
// it, LEAF_LOOK, for the loader's picture: cave-loader-eye.js). Every
// FACE.every-th of them (from FACE.at) faces the viewer instead: on the
// stalk's near face, its foot on its middle, along it toward its tip
// (turned FACE.lean rad off it, to one side and the other by turns),
// FACE.len of a leaflet's length and FACE.w of its width — its face seen
// whole, wider than one seen edge on.
//
const LEAF_ROUND = 0.6
const FACE = { every: 3, at: 1, lean: 0.35, len: 0.8, w: 1.7 }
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
// lit top lies on it — each lid's edge a rim LID_RIM px wide, contoured.
//
const LID_RIM = 1.4
const LID_COLS = 16
export const LID_POOL = LID_COLS
//
// Withering (a thorn shooter, the roots it grows from: dryTone): a colour
// goes DRY_MIX of the way (as far as it has dried) to the dry colour at
// its own lightness (LUMA weights, BYTE_MAX at the most) — dark stays
// dark, light light.
//
export const DRY_MIX = 0.8
const LUMA = { r: 0.299, g: 0.587, b: 0.114 }
const BYTE_MAX = 255
const COLOR_KEYS = ['contour', 'stem', 'stemLight', 'stalkVein', 'thorn', 'sclera', 'scleraShade', 'irisOuter', 'irisInner', 'pupil', 'glint', 'leaf', 'leafLight', 'footLeaf', 'footLeafShade', 'footLeafLight', 'footLeafRib', 'bulb', 'bulbLight', 'lidRim']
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
 * The stalk-eye's colours with some of them its own (a palette of hex
 * colours over creature's: keys not among them are left out).
 * @param {Object} k - Kaplay instance
 * @param {Object<string, string>} palette - Its own colours (e.g. CAVE_CFG.redEye)
 * @returns {Object} Colours, as creatureColors() gives them
 */
export function paletteColors(k, palette) {
  const own = Object.entries(palette).filter(([key]) => COLOR_KEYS.includes(key)).map(([key, hex]) => [key, getRGB(k, hex)])
  return { ...creatureColors(k), ...Object.fromEntries(own) }
}

/**
 * Queues the level's stalk-eye's eye: the fleshy bulb it sits in (its
 * tufts — thick spikes in their stead as far as eye.arm —, its lit top),
 * the eyeball and the lids over it — shut as far as eye.close, squinting
 * as far as eye.squint (see cave-bulb-eye.js).
 * @param {Object} batch - PolyBatch inst
 * @param {Object} eye - {x, y, r: the eyeball's middle and radius, lookX, lookY: its pupil's offset, pupilR, close: 0 open … 1 shut, squint: 0 … 1, arm: 0 calm … 1 its tufts all spikes (optional), way: the way its stalk runs into it (rad), rim: {pool: LID_POOL + 1 points, run: []} for its lids' rims, lit: {x, y, r} written: its bulb's lit top}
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
  const arm = eye.arm ?? 0
  for (const tuft of BULB_EYE.tufts) {
    const a = back + tuft.a
    const len = eye.r * tuft.len
    const root = R * BULB_EYE.tuftRoot
    const x = cx + Math.cos(a) * root
    const y = cy + Math.sin(a) * root
    arm < 1 && addLeafInk(batch, x, y, a, len * (1 - arm), len * (1 - arm) * BULB_EYE.tuftW, colors.leaf, colors.leafLight, colors.contour)
    arm > 0 && addTuftSpike(batch, x, y, a, len * TUFT_SPIKE * arm, colors)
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
 * @param {ArrayLike<number>|null} [shape=null] - Each point's width times this, its contour's too (pinched in here and there)
 */
export function addStalk(batch, pts, wBase, wTip, colors, contourPad, lightFrac, roundRoot = false, shape = null) {
  addStalkEdge(batch, pts, wBase, wTip, colors, contourPad, roundRoot, shape)
  addStalkFill(batch, pts, wBase, wTip, colors, lightFrac, roundRoot, shape)
}

/**
 * Queues a stalk's contour alone (addStalk's first part: what lies
 * between it and its body — a stalk-eye's thorns — goes between the two).
 * @param {Object} batch - PolyBatch inst
 * @param {Array<{x: number, y: number}>} pts - Stalk points, root first
 * @param {number} wBase - Width at the root
 * @param {number} wTip - Width at the tip
 * @param {Object} colors - From creatureColors()
 * @param {number} contourPad - Extra width of the contour
 * @param {boolean} [roundRoot=false] - Its root end rounded as its tip is
 * @param {ArrayLike<number>|null} [shape=null] - As addStalk's
 */
export function addStalkEdge(batch, pts, wBase, wTip, colors, contourPad, roundRoot = false, shape = null) {
  const root = pts[0]
  roundRoot && PolyBatch.addDisc(batch, root.x, root.y, (wBase + contourPad) * 0.5, colors.contour)
  PolyBatch.addTaperedRibbon(batch, pts, wBase + contourPad, wTip + contourPad, colors.contour, true, shape)
}

/**
 * Queues a stalk's body and its lit line alone (addStalk's second part).
 * @param {Object} batch - PolyBatch inst
 * @param {Array<{x: number, y: number}>} pts - Stalk points, root first
 * @param {number} wBase - Width at the root
 * @param {number} wTip - Width at the tip
 * @param {Object} colors - From creatureColors()
 * @param {number} lightFrac - Lit line width share
 * @param {boolean} [roundRoot=false] - Its root end rounded as its tip is
 * @param {ArrayLike<number>|null} [shape=null] - As addStalk's
 */
export function addStalkFill(batch, pts, wBase, wTip, colors, lightFrac, roundRoot = false, shape = null) {
  const root = pts[0]
  roundRoot && PolyBatch.addDisc(batch, root.x, root.y, wBase * 0.5, colors.stem)
  PolyBatch.addTaperedRibbon(batch, pts, wBase, wTip, colors.stem, true, shape)
  roundRoot && PolyBatch.addDisc(batch, root.x, root.y, wBase * lightFrac * 0.5, colors.stemLight)
  PolyBatch.addTaperedRibbon(batch, pts, wBase * lightFrac, wTip * lightFrac, colors.stemLight, true, shape)
}

/**
 * Queues thorns along a stalk, alternating sides, leaning toward its tip.
 * @param {Object} batch - PolyBatch inst
 * @param {Array<{x: number, y: number}>} pts - Stalk points, root first
 * @param {number} wBase - Stalk width at the root
 * @param {number} wTip - Stalk width at the tip
 * @param {Object} cfg - {step: px between thorns, len: thorn length at the root, tipLen: at the tip, from: share of the stalk where they start, to: where they end}
 * @param {Object} colors - From creatureColors()
 * @param {string} layer - What of them (see THORN_LAYER): all their contours (before the stalk), the bodies of those behind it (between its contour and its body), the bodies of those on its near face (after it and its vein)
 */
export function addThorns(batch, pts, wBase, wTip, cfg, colors, layer) {
  const total = pathLength(pts)
  const count = Math.floor(total * (cfg.to - cfg.from) / cfg.step)
  for (let i = 0; i < count; i++) {
    const look = thornLook(i)
    if (layer !== THORN_LAYER.EDGE && look.front !== (layer === THORN_LAYER.FRONT)) continue
    const u = cfg.from + (i + 0.5) * cfg.step / total
    const at = pointAt(pts, u * total)
    const side = i % 2 === 0 ? 1 : -1
    const half = (wBase + (wTip - wBase) * u) / 2
    const len = cfg.len + (cfg.tipLen - cfg.len) * u
    addThorn(batch, at, side, half * (1 - look.inset), len, colors, look.front ? FRONT_THORN_SHAPE : STALK_THORN_SHAPE, layer)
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
    if (i % FACE.every === FACE.at) {
      addLeafInk(batch, at.x, at.y, at.a + side * FACE.lean, len * FACE.len, len * cfg.w * FACE.w, colors.leaf, colors.leafLight, colors.contour)
      continue
    }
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

/**
 * How far a point lies from the segment a..b (a stalk's piece).
 * @param {number} x - World X
 * @param {number} y - World Y
 * @param {{x: number, y: number}} a - One end
 * @param {{x: number, y: number}} b - The other end
 * @returns {number} px
 */
export function toSegment(x, y, a, b) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / ((dx * dx + dy * dy) || 1)))
  return Math.hypot(x - a.x - dx * t, y - a.y - dy * t)
}

/**
 * A whole palette (key → Kaplay colour) gone toward the dry colour as far
 * as it has dried (dryTone, DRY_MIX of the way when wholly dry), written
 * into `out` — its colours made the first time, then reused.
 * @param {Object} k - Kaplay instance
 * @param {Object<string, Object>} colors - The living palette
 * @param {Object} to - The dry colour (CAVE_CFG.creature.dry)
 * @param {number} share - How dry (0 … 1)
 * @param {Object<string, Object>} out - Written (and returned)
 * @returns {Object<string, Object>} out
 */
export function driedInto(k, colors, to, share, out) {
  for (const key in colors) {
    out[key] ??= k.rgb(0, 0, 0)
    dryTone(colors[key], to, DRY_MIX * share, out[key])
  }
  return out
}

/**
 * A colour gone toward the dry one at its own lightness (see DRY_MIX).
 * @param {{r: number, g: number, b: number}} from - The living colour
 * @param {{r: number, g: number, b: number}} to - The dry colour
 * @param {number} mix - How far toward it (0 … 1)
 * @param {{r: number, g: number, b: number}} out - Written
 * @returns {{r: number, g: number, b: number}} out
 */
export function dryTone(from, to, mix, out) {
  const f = lumaOf(from) / (lumaOf(to) || 1)
  out.r = from.r + (Math.min(BYTE_MAX, to.r * f) - from.r) * mix
  out.g = from.g + (Math.min(BYTE_MAX, to.g * f) - from.g) * mix
  out.b = from.b + (Math.min(BYTE_MAX, to.b * f) - from.b) * mix
  return out
}

/**
 * Queues a thorn's shape (see THORN_TAPER) from (x, y) heading `a`, `len`
 * long, `w` wide at its root (its sign: which way it bends): a dark
 * contour, then the bone-white body.
 * @param {Object} batch - PolyBatch inst
 * @param {number} x - Its root X
 * @param {number} y - Its root Y
 * @param {number} a - Its way (rad)
 * @param {number} len - Its length
 * @param {number} w - Its width at its root (signed)
 * @param {Object} colors - From creatureColors()
 */
export function addSpike(batch, x, y, a, len, w, colors) {
  addShaped(batch, THORN_SHAPE, THORN_STRIP, x, y, a, len, w, colors)
}
//
// A spike of a shape (thornShape, its strip's triangles) from its root at
// (x, y) heading `a`: its contour, then its bone-white body (either alone:
// `edge`, `body`).
//
function addShaped(batch, shape, strip, x, y, a, len, w, colors, edge = true, body = true) {
  const cos = Math.cos(a)
  const sin = Math.sin(a)
  const c = THORN_CONTOUR
  edge && PolyBatch.addShape(batch, shape, strip, x - cos * c, y - sin * c, len + c * 2, w + Math.sign(w) * c * 2, cos, sin, colors.contour)
  body && PolyBatch.addShape(batch, shape, strip, x, y, len, w, cos, sin, colors.thorn)
}
//
// One thorn of the stalk, round (STALK_THORN; its shape), its root `root`
// px off the stalk's middle line on its side, bent on toward the stalk's
// tip (see THORN_HOOK) — what of it its layer (THORN_LAYER) draws.
//
function addThorn(batch, at, side, root, len, colors, shape, layer) {
  const nx = -Math.sin(at.a) * side
  const ny = Math.cos(at.a) * side
  const out = Math.atan2(ny, nx) + side * -THORN_LEAN
  const toTip = Math.sin(at.a - out) < 0 ? -1 : 1
  const x = at.x + nx * root
  const y = at.y + ny * root
  const w = len * STALK_THORN.base * toTip
  layer === THORN_LAYER.EDGE && addThornEdge(batch, shape, 0, STALK_THORN_STRIP, x, y, out, len, w, colors.contour)
  layer === THORN_LAYER.FRONT && addThornEdge(batch, shape, 0, STALK_THORN_STRIP, x, y, out, len, w, colors.contour)
  layer !== THORN_LAYER.EDGE && addShaped(batch, shape, STALK_THORN_STRIP, x, y, out, len, w, colors, false, true)
}
//
// A thorn's edge (see THORN_EDGE): its shape from its `from`th pair of
// points on (0: its rounded root too), laid as it is (len, w, turned
// `a`), every point pushed THORN_EDGE px out off its side, away from its
// pair's other point — but its last pair (its tip) and its first (from
// its very root: its rounded root's end), where the two meet, pushed that
// far on along it instead.
//
function addThornEdge(batch, shape, from, strip, x, y, a, len, w, color) {
  const cos = Math.cos(a)
  const sin = Math.sin(a)
  const pairs = shape.length / 2
  const n = (pairs - from) * 2
  while (edgePts.length < n) edgePts.push({ x: 0, y: 0 })
  for (let j = from; j < pairs; j++) {
    for (let side = 0; side < 2; side++) {
      const p = shape[j * 2 + side]
      const o = shape[j * 2 + 1 - side]
      const prev = shape[Math.max(from, j - 1) * 2 + side]
      const next = shape[Math.min(pairs - 1, j + 1) * 2 + side]
      const tx = (next[0] - prev[0]) * len
      const ty = (next[1] - prev[1]) * w
      const tl = Math.hypot(tx, ty) || 1
      const flip = tx * (p[1] - o[1]) * w < 0 ? -1 : 1
      const end = j === pairs - 1 ? THORN_EDGE : j === 0 ? -THORN_EDGE : 0
      const push = end ? 0 : THORN_EDGE * flip
      const lx = p[0] * len - ty / tl * push + end
      const ly = p[1] * w + tx / tl * push
      const pt = edgePts[(j - from) * 2 + side]
      pt.x = x + lx * cos - ly * sin
      pt.y = y + lx * sin + ly * cos
    }
  }
  edgePts.length = n
  PolyBatch.addPolygon(batch, edgePts, strip, color)
}
//
// Where the `i`th thorn of a stalk grows (see STALK_THORN): on its near
// face or behind it, and how far in from its edge its root lies (a share
// of its half width) — the same for it every frame.
//
function thornLook(i) {
  const a = noiseOf(i, STALK_THORN.seed)
  const b = noiseOf(i, STALK_THORN.seed * 2)
  const front = a < STALK_THORN.front
  const [lo, hi] = front ? STALK_THORN.frontIn : STALK_THORN.sink
  return { front, inset: lo + (hi - lo) * b }
}
//
// A steady number 0 … 1 for an index and a seed.
//
function noiseOf(i, seed) {
  const v = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453
  return v - Math.floor(v)
}
//
// One thick spike out of the bulb's back where a tuft grows (see
// TUFT_SPIKE), from its root heading `a`.
//
function addTuftSpike(batch, x, y, a, len, colors) {
  addSpike(batch, x, y, a, len, len * TUFT_SPIKE_BASE, colors)
}
//
// The eyeball in its bulb: its contour, its shaded white and lit face,
// its iris (olive round amber), its pupil and its glint.
//
function addBall(batch, eye, colors, contourW) {
  const { x, y, r, pupilR } = eye
  const px = x + eye.lookX
  const py = y + eye.lookY
  PolyBatch.addDisc(batch, x, y, r + contourW, colors.contour)
  PolyBatch.addDisc(batch, x, y, r, colors.scleraShade)
  PolyBatch.addDisc(batch, x + r * FOREST_SUN_LIT_OFFSET_X, y + r * FOREST_SUN_LIT_OFFSET_Y, r * FOREST_EYE_LIT_FRAC, colors.sclera)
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
// A thorn's outline one long and one wide at its root, heading +x: pairs
// of points (one each side) from its root to its tip — its width falling
// off as the `taper` power of what is left of it, `fillet` more of it at
// the root fading out over its first `flare` of its length (none: 0) —
// bent on toward the tip (THORN_HOOK).
//
function thornShape(taper, fillet, flare) {
  const pts = []
  for (let i = 0; i <= THORN_PTS; i++) {
    const u = i / THORN_PTS
    const half = thornHalf(u, taper, fillet, flare)
    const bend = THORN_HOOK * u * u
    pts.push([u, bend + half], [u, bend - half])
  }
  return pts
}
//
// A thorn's shape with its root rounded off (see ROOT_PTS): a half round
// under its root, as long as it is wide there (its width `base` of its
// length) — pairs of points first round it, then on as the shape.
//
function roundRooted(shape, base) {
  const half = (shape[0][1] - shape[1][1]) / 2
  const mid = (shape[0][1] + shape[1][1]) / 2
  const cap = half * base
  const pts = []
  for (let j = ROOT_PTS; j >= 1; j--) {
    const s = j / ROOT_PTS
    const round = half * Math.sqrt(1 - s * s)
    pts.push([-cap * s, mid + round], [-cap * s, mid - round])
  }
  return [...pts, ...shape]
}
//
// A thorn's half width `u` of its length out (see thornShape).
//
function thornHalf(u, taper, fillet, flare) {
  const root = flare > 0 ? fillet * Math.pow(Math.max(0, 1 - u / flare), 2) : 0
  return (Math.pow(1 - u, taper) + root) / 2
}
//
// Triangles along a strip of point pairs (`pairs` of them, side by side).
//
function stripIndices(pairs) {
  const out = []
  for (let i = 0; i < pairs - 1; i++) out.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2)
  return out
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
function lumaOf(c) {
  return c.r * LUMA.r + c.g * LUMA.g + c.b * LUMA.b
}
