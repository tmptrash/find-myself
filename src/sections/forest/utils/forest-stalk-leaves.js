import { createSeededRandom } from '../../../utils/seeded-random.js'
//
// How the leaves at a stalk-eye's foot move (painted ones, forest-stalk-look.js draws them with the stalk).
//
const SEED = 8831
const KIN_SEEDS = 1000
//
// World px to a px of their sheet on a stalk FULL px tall, a shorter one's are less by the root of its share, SMALLEST of it at
// the least; each its own size and tilt, give or take STRAY.
//
const SCALE = 0.2875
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
// second, dying down in `rest` s — the swings dealt out over them (DEAL of them on from one to the next) so that no two of a stalk go alike —, by as much as it is easily
// pushed (`push`: rad/s², by something at its full speed). They go with a knock of the stalk's foot too (KNOCK: rad a px it is off its
// place, up to `most`), each at that same pace of its own. It bends no farther than `most` rad, down to the ground by no more than
// `down` of the way there, and springs back off it by `back` of its speed. What moves slower than SLOW of its full speed does not push it.
//
const SPRING = { hz: { least: 0.95, range: 1.5 }, rest: { least: 0.45, range: 0.65 }, push: { least: 9, range: 7 }, most: 0.26, down: 0.3, back: 0.35 }
const KNOCK = { by: 0.014, most: 0.12 }
const SLOW = 0.08
const DEAL = 0.618
const MAX_DT = 0.033
const TAU = Math.PI * 2

/**
 * The leaves of one stalk, dealt out once.
 * @param {number} kin - Which of its kind it is (any number)
 * @param {Array<{w: number, h: number, off: number, side: number}>} cells - Its painted leaves on their sheet
 * @param {number} tall - How tall the stalk is (world px)
 * @returns {Array<{cell: Object, side: number, x: number, size: number, tilt: number, beat: number, pace: number, middle: number, half: number, bend: number, vel: number}>}
 */
export function leavesOf(kin, cells, tall) {
  const rng = createSeededRandom(SEED + Math.round(Math.abs(kin) * KIN_SEEDS))
  const scale = SCALE * Math.max(SMALLEST, Math.min(1, Math.sqrt(tall / FULL)))
  const first = rng()
  return cells.map((cell, i) => newLeaf(cell, scale, (first + i * DEAL) % 1, rng))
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
// `own`: how quick it is among the others (0 … 1).
//
function newLeaf(cell, scale, own, rng) {
  const { side } = cell
  const size = scale * (1 + (rng() * 2 - 1) * STRAY.size)
  const half = cell.w * size / 2
  const x = cell.off * scale
  const speed = (SPRING.hz.least + own * SPRING.hz.range) * TAU
  const down = Math.atan2(cell.h, cell.w) * SPRING.down
  return {
    cell,
    side,
    x,
    size,
    tilt: (rng() * 2 - 1) * STRAY.tilt,
    middle: x + side * half,
    half,
    bend: 0,
    vel: 0,
    stiff: speed * speed,
    damp: 2 / (SPRING.rest.least + rng() * SPRING.rest.range),
    push: SPRING.push.least + rng() * SPRING.push.range,
    least: side > 0 ? -SPRING.most : -down,
    most: side > 0 ? down : SPRING.most,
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
