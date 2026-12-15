import * as PolyBatch from '../../../utils/poly-batch.js'
import { getRGB } from '../../../utils/helper.js'
import { FOREST_PAL } from './forest-palette.js'
//
// Shared look of the island eye-flower and the stalk-eyes on the right:
// white eye-berries with a shaded underside and a dark pupil on red,
// contoured stalks with a lit line.
//
//
// Sun from the upper-left — shaded disc at centre, lit face up-left (berries,
// loader eye, canopy apples).
//
export const FOREST_SUN_LIT_OFFSET_X = -0.14
export const FOREST_SUN_LIT_OFFSET_Y = -0.22
export const FOREST_SUN_LIT_FRAC = 0.86
//
// An eye's lit face stays inside its white (its offset plus its radius
// never past the rim), so no light spills onto the dark contour.
//
export const FOREST_EYE_LIT_FRAC = Math.min(FOREST_SUN_LIT_FRAC, 1 - Math.hypot(FOREST_SUN_LIT_OFFSET_X, FOREST_SUN_LIT_OFFSET_Y))
//
// Blink lid (same shape as the boot loader eye): arc bulge as a fraction of
// the berry radius, overhang past the ring, strip column count.
//
const BERRY_LID_BULGE_FRAC = 0.9
const BERRY_LID_OVERHANG = 2
const BERRY_LID_COLUMNS = 24
const BERRY_LID_EDGE_W = 1.1
//
// The lid's lit top (when asked for: the menu's icon, as the cave level's
// eye shows one on its shut lids): a disc LID_LIT_R of the lid's radius
// round, LID_LIT_UP of it up and LID_LIT_BACK back from the middle, in
// stemLight — where it lies on the lid.
//
const LID_LIT_R = 0.62
const LID_LIT_UP = 0.35
const LID_LIT_BACK = 0.17
const BERRY_RING_SEGMENTS = 32
const BERRY_RING_UNIT = Array.from({ length: BERRY_RING_SEGMENTS }, (_, i) => {
  const a = (i / BERRY_RING_SEGMENTS) * Math.PI * 2
  return { x: Math.cos(a), y: Math.sin(a) }
})
const COLOR_KEYS = ['contour', 'berry', 'berryShade', 'pupil', 'stem', 'stemLight', 'stalk', 'stalkLight', 'stalkContour']
const colorCache = new WeakMap()

/**
 * Kaplay rgb colours of the eye-berry look, resolved once per live Kaplay inst.
 * @param {Object} k - Kaplay inst
 * @returns {{ contour: Object, berry: Object, berryShade: Object, pupil: Object, stem: Object, stemLight: Object, stalk: Object, stalkLight: Object, stalkContour: Object }}
 */
export function forestEyeBerryColors(k) {
  let colors = colorCache.get(k)
  if (colors) return colors
  const pal = FOREST_PAL.forestEyeFlower
  colors = Object.fromEntries(COLOR_KEYS.map(key => [key, getRGB(k, pal[key])]))
  colorCache.set(k, colors)
  return colors
}

/**
 * Queues one eye-berry: contour ring, shaded underside, lit face, then the pupil.
 * @param {Object} batch - PolyBatch inst
 * @param {number} x - Berry centre X
 * @param {number} y - Berry centre Y
 * @param {number} r - Berry radius
 * @param {number} pupilX - Pupil centre X
 * @param {number} pupilY - Pupil centre Y
 * @param {number} pupilR - Pupil radius
 * @param {Object} colors - From forestEyeBerryColors()
 * @param {number} contourW - Contour ring width
 */
export function addEyeBerry(batch, x, y, r, pupilX, pupilY, pupilR, colors, contourW) {
  addBerryBall(batch, x, y, r, colors, contourW)
  PolyBatch.addDisc(batch, pupilX, pupilY, pupilR, colors.pupil)
}

/**
 * Queues an eye-berry with a stem-coloured lid sliding down over it, like the
 * boot loader eye: the lid's lower edge is an arc bulging downward that sweeps
 * from above the berry to past its bottom (or, from the side, the same lid
 * turned to slide across it from the left); the contour ring stays on top.
 * @param {Object} batch - PolyBatch inst
 * @param {number} x - Berry centre X
 * @param {number} y - Berry centre Y
 * @param {number} r - Berry radius
 * @param {number} pupilX - Pupil centre X
 * @param {number} pupilY - Pupil centre Y
 * @param {number} pupilR - Pupil radius
 * @param {Object} colors - From forestEyeBerryColors()
 * @param {number} contourW - Contour ring width
 * @param {number} close - 0 open … 1 fully shut
 * @param {boolean} [fromSide=false] - The lid slides across from the left instead of down from the top
 * @param {boolean} [litTop=false] - The lid shows a lit spot up and back on it (stemLight)
 */
export function addLiddedEyeBerry(batch, x, y, r, pupilX, pupilY, pupilR, colors, contourW, close, fromSide = false, litTop = false) {
  addEyeBerry(batch, x, y, r, pupilX, pupilY, pupilR, colors, contourW)
  if (close <= 0) return
  const lidR = r + contourW * 0.5
  const bulge = r * BERRY_LID_BULGE_FRAC
  const side = lidR + BERRY_LID_OVERHANG
  const edgeY = -lidR - bulge * 0.5 + (lidR * 2 + bulge * 0.5) * close
  const shape = []
  const indices = []
  const edge = []
  const lit = []
  for (let i = 0; i <= BERRY_LID_COLUMNS; i++) {
    const lx = -lidR + (2 * lidR * i) / BERRY_LID_COLUMNS
    const half = Math.sqrt(Math.max(0, lidR * lidR - lx * lx))
    const curve = edgeY + bulge * 0.5 * (1 - (lx / side) * (lx / side))
    const cap = Math.max(-half, Math.min(half, curve))
    shape.push(lidPoint(fromSide, lx, -half), lidPoint(fromSide, lx, cap))
    litTop && lit.push(litSpan(lidR, fromSide, lx, -half, cap))
    const at = lidPoint(fromSide, lx, curve)
    edge.push(curve > -half && curve < half ? { x: x + at[0], y: y + at[1] } : null)
    const a = i * 2
    i > 0 && indices.push(a - 2, a - 1, a, a - 1, a + 1, a)
  }
  PolyBatch.addShape(batch, shape, indices, x, y, 1, 1, 1, 0, colors.stem)
  for (let i = 1; i < lit.length; i++) addLitColumn(batch, x, y, fromSide, lit[i - 1], lit[i], colors.stemLight)
  for (let i = 1; i < edge.length; i++) {
    const p = edge[i - 1]
    const q = edge[i]
    p && q && PolyBatch.addLine(batch, p.x, p.y, q.x, q.y, BERRY_LID_EDGE_W, colors.contour)
  }
  addContourRing(batch, x, y, lidR, contourW, colors.contour)
}

/**
 * Queues one round-jointed tapered polyline pass (run it once in the contour
 * colour, wider, then once in the fill colour).
 * @param {Object} batch - PolyBatch inst
 * @param {Array<{x: number, y: number}>} pts - Path points, root first
 * @param {number} wBase - Width at the root
 * @param {number} wTip - Width at the tip
 * @param {Object} color - Kaplay rgb
 */
export function addTaperedPass(batch, pts, wBase, wTip, color) {
  PolyBatch.addTaperedRibbon(batch, pts, wBase, wTip, color, true)
}

//
// A point of the lid (along / across its slide): as is for a lid from the
// top, its axes swapped for one from the left.
//
function lidPoint(fromSide, along, across) {
  return fromSide ? [across, along] : [along, across]
}
//
// Where the lid's lit spot lies on one column of the lid (along: the
// column; from `top` to `cap` across it: the lid there): its span across.
//
function litSpan(lidR, fromSide, along, top, cap) {
  const spotAlong = (fromSide ? -LID_LIT_UP : -LID_LIT_BACK) * lidR
  const spotAcross = (fromSide ? -LID_LIT_BACK : -LID_LIT_UP) * lidR
  const r = LID_LIT_R * lidR
  const s = Math.sqrt(Math.max(0, r * r - (along - spotAlong) ** 2))
  const a = Math.min(cap, Math.max(top, spotAcross - s))
  return { along, a, b: Math.max(a, Math.min(cap, spotAcross + s)) }
}
//
// The lit spot between two columns of the lid, where it shows on either.
//
function addLitColumn(batch, x, y, fromSide, p, q, color) {
  if (p.b <= p.a && q.b <= q.a) return
  const [x1, y1] = lidPoint(fromSide, p.along, p.a)
  const [x2, y2] = lidPoint(fromSide, q.along, q.a)
  const [x3, y3] = lidPoint(fromSide, q.along, q.b)
  const [x4, y4] = lidPoint(fromSide, p.along, p.b)
  PolyBatch.addQuad(batch, x + x1, y + y1, x + x2, y + y2, x + x3, y + y3, x + x4, y + y4, color)
}
//
// Contour ring re-drawn over the lid so the lid edge never eats into it.
//
function addContourRing(batch, x, y, ringR, w, color) {
  for (let i = 0; i < BERRY_RING_SEGMENTS; i++) {
    const u0 = BERRY_RING_UNIT[i]
    const u1 = BERRY_RING_UNIT[(i + 1) % BERRY_RING_SEGMENTS]
    PolyBatch.addLine(batch, x + u0.x * ringR, y + u0.y * ringR, x + u1.x * ringR, y + u1.y * ringR, w, color)
  }
}
function addBerryBall(batch, x, y, r, colors, contourW) {
  PolyBatch.addDisc(batch, x, y, r + contourW, colors.contour)
  PolyBatch.addDisc(batch, x, y, r, colors.berryShade)
  PolyBatch.addDisc(
    batch,
    x + r * FOREST_SUN_LIT_OFFSET_X,
    y + r * FOREST_SUN_LIT_OFFSET_Y,
    r * FOREST_EYE_LIT_FRAC,
    colors.berry
  )
}
