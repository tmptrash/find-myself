import { createSeededRandom } from '../../../utils/seeded-random.js'
import { forgetPicture, lazyPicture, pictureOf } from './forest-picture.js'
//
// The rosette of toothed leaves at a stalk-eye's foot (forest-stalk-bark.js puts them on its sheet and draws them with
// the stalk): six painted ones, three to either side.
//
const URL = 'forest/compact/eye_leafs.webp'
const SEED = 8831
const KIN_SEEDS = 1000
//
// Each in the picture (px): its rect (`within`: the part of it that is this leaf's, the next one's foot reaching into the rest),
// and in it the point it grows from. `x`: how far off the stalk's middle that stands
// (world px, on a full-grown stalk), `side`: which way it leans. The two tallest stand behind the stalk; the rest grow from its
// far edge and lie across it, so that their lower ends hide its foot.
//
const PAINTED = [
  { rect: [604, 103, 374, 474], foot: [368, 469], x: -1.6, side: -1, isFront: false, within: [[604, 103], [978, 103], [978, 577], [760, 577], [604, 260]] },
  { rect: [1182, 98, 381, 478], foot: [6, 473], x: 1.6, side: 1, isFront: false, within: [[1182, 98], [1563, 98], [1568, 260], [1412, 577], [1182, 577]] },
  { rect: [339, 310, 380, 267], foot: [373, 262], x: 5, side: -1, isFront: true, within: [[339, 310], [719, 310], [719, 577], [560, 577], [339, 420]] },
  { rect: [1450, 320, 365, 256], foot: [6, 251], x: -5, side: 1, isFront: true, within: [[1450, 310], [1815, 310], [1815, 420], [1600, 577], [1450, 577]] },
  { rect: [35, 447, 381, 129], foot: [375, 124], x: 3, side: -1, isFront: true },
  { rect: [1742, 450, 391, 126], foot: [6, 121], x: -3, side: 1, isFront: true }
]
const SCALE = 0.14
//
// Painted dark, they were lost among the bushes behind them: each is laid over itself once more, as light on it, this strongly.
//
const LIGHT = 0.4
//
// A stalk FULL px tall has them full-grown, a shorter one by the root of its share, SMALLEST at the least; each its own size and
// tilt, give or take STRAY.
//
const FULL = 286
const SMALLEST = 0.62
const STRAY = { size: 0.12, tilt: 0.09 }
//
// They sway by SWAY.by rad at a pace of their own (rad/s), give to a knock of the stalk's foot (rad a px it is off its place, up
// to `most`) and stand up by RAISED rad as the eye gets angry.
//
const SWAY = { by: 0.035, least: 0.9, range: 0.7 }
const KNOCK = { by: 0.035, most: 0.3 }
const RAISED = 0.13
const TAU = Math.PI * 2
const picture = lazyPicture(URL)

/**
 * The leaves' cells on a sheet (world px): `w`, `h`, the point each grows from in it.
 */
export const CELLS = PAINTED.map(({ rect, foot }, leaf) => ({ leaf, w: rect[2] * SCALE, h: rect[3] * SCALE, footX: foot[0] * SCALE, footY: foot[1] * SCALE }))

/**
 * Loads their picture.
 * @returns {Promise<HTMLCanvasElement|ImageBitmap|null>} Null if it failed to load
 */
export function load() {
  return pictureOf(picture)
}

/**
 * Gives their picture back once it is on the sheet.
 */
export function release() {
  forgetPicture(picture)
}

/**
 * Paints a leaf into its cell.
 * @param {CanvasRenderingContext2D} ctx - The sheet's, scaled to world px
 * @param {HTMLCanvasElement|ImageBitmap} img - From load()
 * @param {{leaf: number, x: number, y: number, w: number, h: number}} cell - One of CELLS put at a place on the sheet
 */
export function paint(ctx, img, { leaf, x, y, w, h }) {
  const { rect, within } = PAINTED[leaf]
  ctx.save()
  if (within) {
    ctx.beginPath()
    within.forEach(([px, py]) => ctx.lineTo(x + (px - rect[0]) * SCALE, y + (py - rect[1]) * SCALE))
    ctx.clip()
  }
  ctx.drawImage(img, ...rect, x, y, w, h)
  ctx.globalCompositeOperation = 'screen'
  ctx.globalAlpha = LIGHT
  ctx.drawImage(img, ...rect, x, y, w, h)
  ctx.restore()
}

/**
 * The leaves of one stalk, dealt out once.
 * @param {number} kin - Which of its kind it is (any number)
 * @param {number} tall - How tall it is (world px)
 * @returns {Array<{cell: number, isFront: boolean, side: number, x: number, size: number, tilt: number, beat: number, pace: number}>}
 */
export function leavesOf(kin, tall) {
  const rng = createSeededRandom(SEED + Math.round(Math.abs(kin) * KIN_SEEDS))
  const grown = Math.max(SMALLEST, Math.min(1, Math.sqrt(tall / FULL)))
  return PAINTED.map(({ x, side, isFront }, cell) => ({
    cell,
    isFront,
    side,
    x: x * grown,
    size: grown * (1 + (rng() * 2 - 1) * STRAY.size),
    tilt: (rng() * 2 - 1) * STRAY.tilt,
    beat: rng() * TAU,
    pace: SWAY.least + rng() * SWAY.range
  }))
}

/**
 * How far a leaf is turned from the way it is painted now (rad, clockwise on the screen).
 * @param {Object} leaf - One of leavesOf()
 * @param {number} time - Seconds
 * @param {number} push - How far the stalk's foot is knocked aside (px)
 * @param {number} anger - 0 (calm) … 1
 * @returns {number}
 */
export function turnOf({ side, tilt, beat, pace }, time, push, anger) {
  const knocked = Math.max(-KNOCK.most, Math.min(KNOCK.most, push * KNOCK.by))
  return tilt + Math.sin(time * pace + beat) * SWAY.by + knocked - side * RAISED * anger
}
