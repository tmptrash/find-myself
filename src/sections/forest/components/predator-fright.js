//
// The centipede's fright at a bomb bursting by it, before it runs: burst behind
// its head, it first throws the head round to it (TURN_SEC, by TURN_LIFT; not
// under a rider, whose stick holds its way); then it jerks
// away from the burst (FLINCH_SEC s, FLINCH_PX px, its head thrown up by
// FLINCH_LIFT), its eye wide open on it; hisses at it for HISS_SEC s with
// its mouth open; then draws itself in for SQUEEZE_SEC s — down to SQUEEZE
// of its length, its head low and pulled PULL_PX px further off — and
// springs away out of that (predator-move.js runs it from there, and its
// length comes back at SPRING_EASE per second). While frightened its body
// follows the head at FOLLOW_RATE per second, drawn in at SQUEEZE_RATE: the
// tail comes in with the rest, not left trailing. The eye goes wide and back at WIDE_EASE per
// second.
//
const TURN_SEC = 0.36
const TURN_LIFT = 7
const FLINCH_SEC = 0.16
const FLINCH_PX = 30
const FLINCH_LIFT = 13
const HISS_SEC = 0.55
const HISS_LIFT = 10
const SQUEEZE_SEC = 0.34
const SQUEEZE = 0.64
const SQUEEZE_LIFT = 1
const PULL_PX = 16
const SPRING_EASE = 7
const LIFT_EASE = 22
const FOLLOW_RATE = 34
const SQUEEZE_RATE = 150
const WIDE_EASE = 24
const SQUEEZE_FROM = FLINCH_SEC + HISS_SEC
const FRIGHT_SEC = SQUEEZE_FROM + SQUEEZE_SEC
export const STATE = 'fright'

/**
 * Sets up the calm state (once, as the centipede is made).
 * @param {Object} inst - Predator inst
 */
export function init(inst) {
  inst.squeeze = 1
  inst.eyeWide = 0
  inst.fright = { t: 0, away: 0, fromX: 0, turnLeft: 0 }
}

/**
 * Frightens it: from now on tick() moves it till it is over.
 * @param {Object} inst - Predator inst
 * @param {number} fromX - World X of the burst
 * @param {number} away - Which way from it is off, -1 left, 1 right
 */
export function start(inst, fromX, away) {
  const { fright } = inst
  fright.t = 0
  fright.fromX = fromX
  fright.away = away
  fright.turnLeft = inst.dir === away && !inst.holdFacing ? TURN_SEC : 0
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
  const drawn = eased((fright.t - SQUEEZE_FROM) / SQUEEZE_SEC)
  inst.squeeze = 1 - (1 - SQUEEZE) * drawn
  inst.headLift += (liftAt(fright.t) - inst.headLift) * Math.min(1, dt * LIFT_EASE)
  inst.spineFollowRate = drawn > 0 ? SQUEEZE_RATE : FOLLOW_RATE
  if (fright.t < FRIGHT_SEC) return false
  inst.spineFollowRate = null
  return true
}

/**
 * Lets the body back to its length and the eye to its size, whatever it
 * does; called every frame.
 * @param {Object} inst - Predator inst
 * @param {number} dt - Seconds
 */
export function settle(inst, dt) {
  const scared = inst.state === STATE
  scared || (inst.squeeze += (1 - inst.squeeze) * Math.min(1, dt * SPRING_EASE))
  inst.eyeWide += ((scared ? 1 : 0) - inst.eyeWide) * Math.min(1, dt * WIDE_EASE)
}

/**
 * Whether it hisses at the burst now, its mouth open.
 * @param {Object} inst - Predator inst
 * @returns {boolean}
 */
export function isHissing(inst) {
  return inst.state === STATE && inst.fright.t >= FLINCH_SEC && inst.fright.t < SQUEEZE_FROM
}
//
// Its head on the way round to the burst.
//
function turnTo(inst, dt) {
  inst.fright.turnLeft -= dt
  inst.dir = -inst.fright.away
  inst.headLift += (TURN_LIFT - inst.headLift) * Math.min(1, dt * LIFT_EASE)
  inst.spineFollowRate = FOLLOW_RATE
}
//
// How far off from the burst it has got by a moment (px): thrown back at
// once, then drawn in a little further.
//
function pathAt(t) {
  const flinch = Math.min(1, t / FLINCH_SEC)
  return FLINCH_PX * (1 - (1 - flinch) ** 2) + PULL_PX * eased((t - SQUEEZE_FROM) / SQUEEZE_SEC)
}
function liftAt(t) {
  if (t < FLINCH_SEC) return FLINCH_LIFT
  return t < SQUEEZE_FROM ? HISS_LIFT : SQUEEZE_LIFT
}
function eased(share) {
  const t = Math.max(0, Math.min(1, share))
  return t * t * (3 - 2 * t)
}
