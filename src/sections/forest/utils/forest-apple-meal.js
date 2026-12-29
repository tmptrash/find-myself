import * as AppleCrumb from './forest-apple-crumb.js'
import * as FruitBody from './forest-fruit-body.js'
//
// How a forest animal eats an apple lying to the right of it, the apple a body that rolls (forest-fruit-body.js): the centipede in its cave
// (den-centipede.js) and the apple bug in its burrow (apple-bug.js). Each has its own numbers, its `way`:
// Coming up to it, it knocks it on with its snout, once for every one of `nudges` (px/s), from `nudgeGap` px off it, and goes after it. A
// bite: it draws its head back with its jaws opening (AIM), shoots forward (LUNGE), its jaws shutting from `shutFrom` of it on, which shoves
// the apple (`shove` px/s); a piece comes off where their tips meet, it jerks back with it (BACK) and chews (CHEW), parting its jaws `times`
// times by `part`; `sec` s each. What is left of the apple is sent rolling by `jerk` px/s, away from it or back to it, whichever way it has
// more room (`drift` px about meal.x): so it turns over and shifts, and the next bite comes on another side of it. One that will not lie
// still it holds down after `patience` s. There are `bites` of them; it is near enough for one within `near` px.
// The piece it has bitten off is in its jaws till it has chewed it up (`piece`): `bites` times, `hz` a second, smaller each time, up to
// `crumbs` crumbs falling; `size` times a bird's piece. The jaws stand apart by `held` round a whole one; it turns `turn` rad a bite.
//
const LEFT = Math.PI
const AWAY_ODDS = 0.5
const OPENS = 1.5
const BITE = { AIM: 'aim', LUNGE: 'lunge', BACK: 'back', CHEW: 'chew' }
const BITE_NEXT = { aim: BITE.LUNGE, lunge: BITE.BACK, back: BITE.CHEW, chew: BITE.AIM }

/**
 * An animal's meal, not begun yet.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay inst
 * @param {{sprite: string, size: number}} cfg.piece - What a piece of the apple looks like, how wide it is (world px)
 * @param {(x: number) => number} cfg.groundAt - The ground's top at an X
 * @param {Object} cfg.way - How it eats (its numbers: see above)
 * @param {number} [cfg.deep] - How far under it some of the crumbs come to lie (px)
 * @param {Object} [cfg.tint] - Kaplay color over the pieces and crumbs
 * @returns {Object} Meal inst (left: bites still to come, mouthful: 0 … 1 of a piece in its mouth, x: where the apple is to stay about)
 */
export function create({ k, piece, groundAt, way, deep, tint }) {
  return { way, left: way.bites, phase: BITE.AIM, t: 0, nudged: 0, waited: 0, isShoved: false, x: 0, mouthful: 0, chewed: 0, crumbs: AppleCrumb.create({ k, piece, groundAt, deep, tint }) }
}

/**
 * It comes up to an apple.
 * @param {Object} inst - Meal inst
 * @param {number} x - World X about which the apple is to stay
 */
export function start(inst, x) {
  Object.assign(inst, { phase: BITE.AIM, t: 0, nudged: 0, waited: 0, isShoved: false, x })
}

/**
 * The next apple is a whole one.
 * @param {Object} inst - Meal inst
 */
export function renew(inst) {
  inst.left = inst.way.bites
}

/**
 * A frame of eating: up to the apple, a bite, chewing.
 * @param {Object} inst - Meal inst
 * @param {Object|null} fruit - The apple, on the ground (null: eaten up, only the last piece is chewed)
 * @param {number} gap - How far the eater still is from where it bites (px)
 * @param {number} dt - Seconds
 * @returns {boolean} True as a piece comes off
 */
export function step(inst, fruit, gap, dt) {
  const { way } = inst
  if (inst.phase === BITE.AIM) {
    if (isStillGoing(inst, fruit, gap)) {
      inst.waited += dt
      inst.waited > way.patience && FruitBody.halt(fruit)
      return false
    }
    inst.waited = 0
  }
  inst.t += dt
  if (inst.phase === BITE.LUNGE && !inst.isShoved && inst.t >= way.sec.lunge * way.shutFrom) {
    inst.isShoved = true
    FruitBody.push(fruit, way.shove)
  }
  if (inst.t < way.sec[inst.phase]) return false
  const isBite = inst.phase === BITE.LUNGE
  isBite && takeBite(inst, fruit)
  inst.phase = BITE_NEXT[inst.phase]
  inst.t = 0
  inst.isShoved = false
  return isBite
}

/**
 * The piece in its jaws is chewed on, whatever the eater does meanwhile.
 * @param {Object} inst - Meal inst
 * @param {number} dt - Seconds
 * @returns {boolean} True as its jaws squash it
 */
export function chew(inst, dt) {
  if (inst.mouthful <= 0) return false
  const { hz, bites } = inst.way.piece
  const was = Math.floor(inst.chewed)
  inst.chewed += dt * hz
  if (Math.floor(inst.chewed) === was) return false
  inst.mouthful = Math.max(0, 1 - Math.floor(inst.chewed) / bites)
  return true
}

/**
 * Crumbs fall out of its mouth.
 * @param {Object} inst - Meal inst
 * @param {{x: number, y: number}} mouth - World point
 */
export function spill(inst, mouth) {
  AppleCrumb.spill(inst.crumbs, mouth.x, mouth.y, 0, inst.way.piece.crumbs)
}

/**
 * Draws the piece in its mouth.
 * @param {Object} inst - Meal inst
 * @param {number} x - World X of its middle
 * @param {number} y - World Y of its middle
 */
export function drawPiece(inst, x, y) {
  const { size, turn } = inst.way.piece
  AppleCrumb.drawPiece(inst.crumbs, x, y, Math.sqrt(inst.mouthful) * size, Math.floor(inst.chewed) * turn, 1)
}

/**
 * Whether it is about to bite: coming up to the apple or drawing its head back.
 * @param {Object} inst - Meal inst
 * @returns {boolean}
 */
export function isAiming({ phase }) {
  return phase === BITE.AIM
}

/**
 * Whether it has its mouth at the apple or is on its way to it (between two bites its head is drawn back).
 * @param {Object} inst - Meal inst
 * @returns {boolean}
 */
export function isComingUp({ phase, t }) {
  return phase === BITE.AIM && t <= 0
}

/**
 * Whether it has bitten and now chews.
 * @param {Object} inst - Meal inst
 * @returns {boolean}
 */
export function isChewing({ phase }) {
  return phase === BITE.BACK || phase === BITE.CHEW
}

/**
 * How far its head has shot forward to the apple.
 * @param {Object} inst - Meal inst
 * @returns {number|null} 0 … 1, null when it does not lunge
 */
export function lungeShare({ phase, t, way }) {
  if (phase !== BITE.LUNGE) return null
  const share = Math.min(1, t / way.sec.lunge / way.shutFrom)
  return share * share * (3 - 2 * share)
}

/**
 * How far apart its jaws stand round the piece between them.
 * @param {Object} inst - Meal inst
 * @returns {number} 0 … 1
 */
export function jawsHeld({ mouthful, way }) {
  return way.piece.held * mouthful
}

/**
 * How far it opens its jaws at its meal, over that.
 * @param {Object} inst - Meal inst
 * @returns {number} 0 … 1
 */
export function jawsAt({ phase, t, way }) {
  const share = t / way.sec[phase]
  if (phase === BITE.AIM) return Math.min(1, share * OPENS)
  if (phase === BITE.LUNGE) return share < way.shutFrom ? 1 : (1 - share) / (1 - way.shutFrom)
  return phase === BITE.CHEW ? way.part * Math.sin(Math.PI * way.times * share) ** 2 : 0
}
//
// On its way to the apple, knocking it on; it waits till it lies still.
//
function isStillGoing(inst, fruit, gap) {
  const { way } = inst
  if (inst.t > 0) return false
  if (inst.left === way.bites && inst.nudged < way.nudges.length && gap < way.nudgeGap && !FruitBody.isRolling(fruit)) {
    FruitBody.push(fruit, way.nudges[inst.nudged++])
    return true
  }
  return FruitBody.isRolling(fruit) || gap > way.near
}
function takeBite(inst, fruit) {
  const { way: { drift, jerk } } = inst
  FruitBody.bite(fruit, LEFT, inst.left, Math.random)
  inst.left--
  inst.mouthful = 1
  inst.chewed = 0
  if (inst.left <= 0) return
  const off = fruit.x - inst.x
  const isAway = off > drift ? false : off < -drift || Math.random() < AWAY_ODDS
  FruitBody.push(fruit, (isAway ? 1 : -1) * (jerk.least + Math.random() * jerk.range))
}
