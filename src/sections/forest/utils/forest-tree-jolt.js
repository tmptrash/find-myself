//
// How a young tree gives to a blow at its foot (the hero lands there). It is a trunk held fast in the ground, not a stick on a hinge: it
// bends as a rod clamped at its foot does, hardly at all low down and the more the higher up. Three swings of it go on at once, each a spring
// of its own that dies out by itself: the slow one of the whole tree (FIRST: to the side he came down on, as the soil gives there), the quick
// shiver along the trunk, its middle one way and its top the other (SECOND), and the boughs, that go down with their own weight and
// spring up again, the farther from the trunk the more (BOUGHS). Another blow while it swings adds to it or takes from it, as the two fall together.
//
// `far`: px at the top (of the boughs: at their tips) after a blow right at the foot; `pace`: rad/s; `dies`: how much of a full swing's force its damping has.
// A thicker trunk (`quick`) swings faster and less far. SIDE: how much of a blow goes aside when it falls right at the foot, and px beside it from which all of it does.
//
const FIRST = { far: 10.5, pace: 8.5, dies: 0.11 }
const SECOND = { far: 2.6, pace: 33, dies: 0.1 }
const BOUGHS = { far: 5.5, pace: 17, dies: 0.13, power: 1.5 }
const SIDE = { least: 0.4, by: 28 }
const MOST = 1.5
const STEP = 1 / 240
const STEP_MOST = 1 / 20
const STILL = { far: 0.04, pace: 0.6 }
const NODE = 0.78

/**
 * Creates a tree's swing, at rest.
 * @param {number} [quick=1] - How many times as fast it swings (and as little)
 * @returns {Object} Jolt inst
 */
export function create(quick = 1) {
  return { first: newSwing(FIRST, quick), second: newSwing(SECOND, quick), boughs: newSwing(BOUGHS, quick), isMoving: false }
}

/**
 * A blow at its foot.
 * @param {Object} inst - Jolt inst
 * @param {number} off - How far from the trunk it falls (px, to the right positive)
 * @param {number} force - 0 … 1
 */
export function start(inst, off, force) {
  const side = (Math.sign(off) || 1) * (SIDE.least + (1 - SIDE.least) * Math.min(1, Math.abs(off) / SIDE.by))
  kick(inst.first, side * force)
  kick(inst.second, side * force)
  kick(inst.boughs, force)
  inst.isMoving = true
}

/**
 * Lets it swing on.
 * @param {Object} inst - Jolt inst
 * @param {number} dt - Frame delta (s)
 */
export function onUpdate(inst, dt) {
  if (!inst.isMoving) return
  const { first, second, boughs } = inst
  const time = Math.min(dt, STEP_MOST)
  const steps = Math.ceil(time / STEP)
  for (let i = 0; i < steps; i++) {
    swing(first, time / steps)
    swing(second, time / steps)
    swing(boughs, time / steps)
  }
  inst.isMoving = !(isStill(first) && isStill(second) && isStill(boughs))
  inst.isMoving || [first, second, boughs].forEach(settle)
}

/**
 * Moves a point of the tree to where it is now.
 * @param {Object} inst - Jolt inst
 * @param {{high: number, wide: number}} size - The tree's height and how far its longest bough reaches (px)
 * @param {{x: number, y: number}} point - From the trunk's foot, as the tree stands still (px; up is negative); changed
 * @returns {number} How far what is there is turned (rad)
 */
export function bend({ first, second, boughs, isMoving }, { high, wide }, point) {
  const up = -point.y / high
  if (!isMoving || up <= 0) return 0
  const { x } = point
  const turn = (first.at * (4 * up - 4 * up * up + 4 / 3 * up ** 3) + second.at * (2 * NODE * up - 3 * up * up) / (1 - NODE)) / high
  point.x += first.at * up * up * (6 - 4 * up + up * up) / 3 + second.at * up * up * (NODE - up) / (1 - NODE)
  point.y += x * turn + boughs.at * (Math.abs(x) / wide) ** BOUGHS.power
  return turn
}
function newSwing({ far, pace, dies }, quick) {
  return { at: 0, vel: 0, far: far / quick, pace: pace * quick, dies }
}
function kick(one, share) {
  const most = one.far * one.pace * MOST
  one.vel = Math.max(-most, Math.min(most, one.vel + share * one.far * one.pace))
}
function swing(one, h) {
  one.vel -= (one.at * one.pace * one.pace + 2 * one.dies * one.pace * one.vel) * h
  one.at += one.vel * h
}
function isStill({ at, vel }) {
  return Math.abs(at) < STILL.far && Math.abs(vel) < STILL.pace
}
function settle(one) {
  one.at = 0
  one.vel = 0
}
