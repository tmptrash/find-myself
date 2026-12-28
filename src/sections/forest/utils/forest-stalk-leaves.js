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
// They sway by SWAY.by rad at a pace of their own (rad/s) and stand up by RAISED rad as the eye gets angry.
//
const SWAY = { by: 0.035, least: 0.9, range: 0.7 }
const RAISED = 0.13
//
// Each stands on a spring of its own: whatever touches it (brush) sets it swinging, it alone, as it gets to it, at `hz` swings a
// second, dying down in `rest` s — the swings dealt out over the six (every DEALth, give or take OWN of the way to the next) so that no two of a stalk go alike —, by as much as it is easily
// pushed (`push`: rad/s², by something at its full speed). They go with a knock of the stalk's foot too (KNOCK: rad a px it is off its
// place, up to `most`), each at that same pace of its own. It bends no farther than `most` rad, down to the ground by no more than
// `down` of the way there, and springs back off it by `back` of its speed. What moves slower than SLOW of its full speed does not push it.
//
const SPRING = { hz: { least: 0.95, range: 1.5 }, rest: { least: 0.45, range: 0.65 }, push: { least: 24, range: 18 }, most: 0.55, down: 0.45, back: 0.35 }
const KNOCK = { by: 0.035, most: 0.3 }
const SLOW = 0.08
const DEAL = 5
const OWN = 0.6
const MAX_DT = 0.033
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
 * @returns {Array<{cell: number, isFront: boolean, side: number, x: number, size: number, tilt: number, beat: number, pace: number, middle: number, half: number, bend: number, vel: number}>}
 */
export function leavesOf(kin, tall) {
  const rng = createSeededRandom(SEED + Math.round(Math.abs(kin) * KIN_SEEDS))
  const grown = Math.max(SMALLEST, Math.min(1, Math.sqrt(tall / FULL)))
  const first = Math.floor(rng() * PAINTED.length)
  return PAINTED.map((painted, cell) => newLeaf(painted, cell, grown, (first + cell * DEAL) % PAINTED.length, rng))
}

/**
 * Lets every leaf of a stalk swing on its spring.
 * @param {Array<Object>} leaves - leavesOf()'s
 * @param {number} push - How far the stalk's foot is knocked aside (px)
 * @param {number} dt - Frame delta
 */
export function onUpdate(leaves, push, dt) {
  const step = Math.min(dt, MAX_DT)
  const knocked = Math.max(-KNOCK.most, Math.min(KNOCK.most, push * KNOCK.by))
  for (let i = 0; i < leaves.length; i++) swing(leaves[i], knocked, step)
}

/**
 * Something goes through a stalk's leaves: it pushes those it touches.
 * @param {Array<Object>} leaves - leavesOf()'s
 * @param {number} footX - World X of the stalk's foot
 * @param {{x: number, reach: number, vx: number, share: number, force?: number, fall?: number}} mover - Where it is, how far to either side it reaches, its speed (px/s), the share of its full speed, how hard it pushes, how fast it comes down on them (-1 … 1 of a full fall, negative: going up)
 * @param {number} dt - Frame delta
 */
export function brush(leaves, footX, { x, reach, vx, share, force = 1, fall = 0 }, dt) {
  if (reach <= 0) return
  const aside = share < SLOW ? 0 : Math.sign(vx) * share
  if (!aside && !fall) return
  for (let i = 0; i < leaves.length; i++) {
    const leaf = leaves[i]
    const near = 1 - Math.abs(footX + leaf.middle - x) / (reach + leaf.half)
    if (near > 0) leaf.vel += (aside + fall * leaf.side) * near * force * leaf.push * Math.min(dt, MAX_DT)
  }
}

/**
 * How far a leaf is turned from the way it is painted now (rad, clockwise on the screen).
 * @param {Object} leaf - One of leavesOf()
 * @param {number} time - Seconds
 * @param {number} anger - 0 (calm) … 1
 * @returns {number}
 */
export function turnOf({ side, tilt, beat, pace, bend }, time, anger) {
  return tilt + Math.sin(time * pace + beat) * SWAY.by + bend - side * RAISED * anger
}
//
// `turn`: which of the six paces it is dealt.
//
function newLeaf({ rect, x, side, isFront }, cell, grown, turn, rng) {
  const size = grown * (1 + (rng() * 2 - 1) * STRAY.size)
  const half = rect[2] * SCALE * size / 2
  const own = (turn + rng() * OWN) / PAINTED.length
  const speed = (SPRING.hz.least + own * SPRING.hz.range) * TAU
  const down = Math.atan2(rect[3], rect[2]) * SPRING.down
  return {
    cell,
    isFront,
    side,
    x: x * grown,
    size,
    middle: x * grown + side * half,
    half,
    bend: 0,
    vel: 0,
    stiff: speed * speed,
    damp: 2 / (SPRING.rest.least + rng() * SPRING.rest.range),
    push: SPRING.push.least + rng() * SPRING.push.range,
    least: side > 0 ? -SPRING.most : -down,
    most: side > 0 ? down : SPRING.most,
    tilt: (rng() * 2 - 1) * STRAY.tilt,
    beat: rng() * TAU,
    pace: SWAY.least + rng() * SWAY.range
  }
}
function swing(leaf, knocked, dt) {
  leaf.vel += (leaf.stiff * (knocked - leaf.bend) - leaf.damp * leaf.vel) * dt
  leaf.bend += leaf.vel * dt
  if (leaf.bend >= leaf.least && leaf.bend <= leaf.most) return
  leaf.bend = Math.max(leaf.least, Math.min(leaf.most, leaf.bend))
  leaf.vel *= -SPRING.back
}
