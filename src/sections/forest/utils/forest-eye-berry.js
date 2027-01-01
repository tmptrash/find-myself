import * as PolyBatch from '../../../utils/poly-batch.js'
import { getRGB } from '../../../utils/helper.js'
import { FOREST_PAL } from './forest-palette.js'
import { FOREST_SUN_LIT_OFFSET_X, FOREST_SUN_LIT_OFFSET_Y, FOREST_EYE_LIT_FRAC } from './forest-eye-light.js'
//
// Shared look of the island eye-flower and the stalk-eyes on the right:
// white eye-berries with a shaded underside and a dark pupil on red,
// contoured stalks with a lit line (where the sun lights a berry:
// forest-eye-light.js).
//
//
// Blink lid (same shape as the boot loader eye): arc bulge as a fraction of
// the berry radius, overhang past the ring, strip column count.
//
const BERRY_LID_BULGE_FRAC = 0.9
const BERRY_LID_OVERHANG = 2
const BERRY_LID_COLUMNS = 24
const BERRY_LID_EDGE_W = 1.1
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
 * Queues the lid of an eye drawn before it: it slides across from the left, its
 * edge an arc bulging ahead that sweeps from beyond one side of the eye to past
 * the other; the contour ring stays on top.
 * @param {Object} batch - PolyBatch inst
 * @param {number} x - Eye centre X
 * @param {number} y - Eye centre Y
 * @param {number} r - Radius of its white
 * @param {Object} color - The lid's Kaplay rgb
 * @param {Object} contour - Its edge's and the eye's rim's
 * @param {number} contourW - Rim width
 * @param {number} close - 0 open … 1 fully shut
 */
export function addLid(batch, x, y, r, color, contour, contourW, close) {
  if (close <= 0) return
  addLidFrom(batch, x, y, r, color, contour, contourW, close, 1, 0)
  addContourRing(batch, x, y, r + contourW * 0.5, contourW, contour)
}

/**
 * Queues the lid of an eye that peers: the upper one, let down over it.
 * @param {Object} batch - PolyBatch inst
 * @param {number} x - Eye centre X
 * @param {number} y - Eye centre Y
 * @param {number} r - Radius of its white
 * @param {Object} color - The lid's Kaplay rgb
 * @param {Object} contour - Its edge's and the eye's rim's
 * @param {number} contourW - Rim width
 * @param {number} shut - 0 open … 1 fully shut
 */
export function addSquint(batch, x, y, r, color, contour, contourW, shut) {
  addLidFrom(batch, x, y, r, color, contour, contourW, shut, 0, 1)
  addContourRing(batch, x, y, r + contourW * 0.5, contourW, contour)
}
//
// A lid sliding over the eye the way (ux, uy).
//
function addLidFrom(batch, x, y, r, color, contour, contourW, close, ux, uy) {
  const lidR = r + contourW * 0.5
  const bulge = r * BERRY_LID_BULGE_FRAC
  const side = lidR + BERRY_LID_OVERHANG
  const edgeY = -lidR - bulge * 0.5 + (lidR * 2 + bulge * 0.5) * close
  const shape = []
  const indices = []
  const edge = []
  for (let i = 0; i <= BERRY_LID_COLUMNS; i++) {
    const lx = -lidR + (2 * lidR * i) / BERRY_LID_COLUMNS
    const half = Math.sqrt(Math.max(0, lidR * lidR - lx * lx))
    const curve = edgeY + bulge * 0.5 * (1 - (lx / side) * (lx / side))
    const cap = Math.max(-half, Math.min(half, curve))
    shape.push([-half * ux - lx * uy, -half * uy + lx * ux], [cap * ux - lx * uy, cap * uy + lx * ux])
    edge.push(curve > -half && curve < half ? { x: x + curve * ux - lx * uy, y: y + curve * uy + lx * ux } : null)
    const a = i * 2
    i > 0 && indices.push(a - 2, a - 1, a, a - 1, a + 1, a)
  }
  PolyBatch.addShape(batch, shape, indices, x, y, 1, 1, 1, 0, color)
  for (let i = 1; i < edge.length; i++) {
    const p = edge[i - 1]
    const q = edge[i]
    p && q && PolyBatch.addLine(batch, p.x, p.y, q.x, q.y, BERRY_LID_EDGE_W, contour)
  }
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
