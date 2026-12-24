//
// The centipede's fright at a bomb bursting by it, before it runs: burst behind
// its head, it first throws the head round to it (TURN_SEC at the most, by TURN_LIFT; not
// under a rider, whose stick holds its way); the moment it is round it jerks
// off (FLINCH_SEC s, FLINCH_PX px, its head thrown up by
// FLINCH_LIFT), its eye wide open on it, faster and faster (from FLINCH_START of the
// jerk's middle speed), so that it is on the run out of that very
// jerk with no stop between them (predator-move.js runs it from there), hissing with its mouth open for
// the first HISS_SEC s of the run. While frightened its body follows the head
// at FOLLOW_RATE per second. The eye goes wide and back at WIDE_EASE per second.
//
const TURN_SEC = 0.36
const TURN_LIFT = 7
const FLINCH_SEC = 0.12
const FLINCH_PX = 30
const FLINCH_START = 0.2
const FLINCH_LIFT = 13
const HISS_SEC = 0.6
const LIFT_EASE = 22
const FOLLOW_RATE = 34
const WIDE_EASE = 24
export const STATE = 'fright'

/**
 * Sets up the calm state (once, as the centipede is made).
 * @param {Object} inst - Predator inst
 */
export function init(inst) {
  inst.eyeWide = 0
  inst.fright = { t: 0, away: 0, side: 0, turnLeft: 0, hissLeft: 0 }
}

/**
 * Frightens it: from now on tick() moves it till it is over.
 * @param {Object} inst - Predator inst
 * @param {number} fromX - World X of the burst
 * @param {number} away - Which way it is off, -1 left, 1 right: from the burst, or past it where there is no room
 */
export function start(inst, fromX, away) {
  const { fright } = inst
  fright.t = 0
  fright.side = fromX > inst.x ? 1 : -1
  fright.away = away
  fright.hissLeft = 0
  fright.turnLeft = inst.dir !== fright.side && !inst.holdFacing ? TURN_SEC : 0
  inst.state = STATE
  inst.vx = 0
  inst.speedTarget = 0
  inst.stretch = 1
}

/**
 * Steps the fright.
 * @param {Object} inst - Predator inst
 * @param {number} dt - Seconds
 * @returns {boolean} True once it is over: it is to run now
 */
export function tick(inst, dt) {
  const { fright } = inst
  if (fright.turnLeft > 0) {
    turnTo(inst, dt)
    return false
  }
  const from = pathAt(fright.t)
  fright.t += dt
  inst.x = Math.max(inst.minX, Math.min(inst.maxX, inst.x + fright.away * (pathAt(fright.t) - from)))
  inst.headLift += (FLINCH_LIFT - inst.headLift) * Math.min(1, dt * LIFT_EASE)
  inst.spineFollowRate = FOLLOW_RATE
  if (fright.t < FLINCH_SEC) return false
  inst.spineFollowRate = null
  fright.hissLeft = HISS_SEC
  return true
}

/**
 * Lets the eye back to its size and its hiss run out, whatever it does;
 * called every frame.
 * @param {Object} inst - Predator inst
 * @param {number} dt - Seconds
 */
export function settle(inst, dt) {
  const scared = inst.state === STATE
  inst.fright.hissLeft = Math.max(0, inst.fright.hissLeft - dt)
  inst.eyeWide += ((scared ? 1 : 0) - inst.eyeWide) * Math.min(1, dt * WIDE_EASE)
}

/**
 * Whether it hisses at the burst now, its mouth open.
 * @param {Object} inst - Predator inst
 * @returns {boolean}
 */
export function isHissing(inst) {
  return inst.fright.hissLeft > 0
}
//
// Its head on the way round to the burst.
//
function turnTo(inst, dt) {
  const { fright } = inst
  fright.turnLeft -= dt
  inst.dir = fright.side
  if (inst.turn.at === (fright.side > 0 ? 0 : 1)) fright.turnLeft = 0
  inst.headLift += (TURN_LIFT - inst.headLift) * Math.min(1, dt * LIFT_EASE)
  inst.spineFollowRate = FOLLOW_RATE
}
//
// How far off it has got by a moment (px).
//
function pathAt(t) {
  const share = Math.min(1, t / FLINCH_SEC)
  return FLINCH_PX * share * (FLINCH_START + (1 - FLINCH_START) * share)
}
