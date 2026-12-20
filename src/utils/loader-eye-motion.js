//
// The life of a loader eye (boot-loader.js, its stalk-eyes): going round
// the level's eye, it looks all about it — its pupil darts far out, never
// straight ahead, each new spot a quarter turn or more from the last
// (TURN_MIN .. TURN_MAX), and holds there — and now and then it blinks.
//
// Pupil saccades: a dart (DART per s) to a spot at least REACH of the way
// out, held HOLD_MIN_SEC..HOLD_MAX_SEC s. Blinks: BLINK_SEC long,
// BLINK_GAP_MIN..MAX s apart.
//
const DART = 9
const HOLD_MIN_SEC = 0.35
const HOLD_MAX_SEC = 1
const REACH = 0.8
const TURN_MIN = Math.PI * 0.5
const TURN_MAX = Math.PI * 1.5
const BLINK_SEC = 0.32
const BLINK_GAP_MIN_SEC = 0.9
const BLINK_GAP_MAX_SEC = 2.1

/**
 * Creates an eye's motion state.
 * @param {number} maxOffset - How far the pupil may move off the middle (SVG units)
 * @returns {Object} Motion instance: pupilX / pupilY are the pupil's offset now
 */
export function create(maxOffset) {
  return {
    maxOffset,
    angle: 0,
    pupilX: 0,
    pupilY: 0,
    targetX: 0,
    targetY: 0,
    holdLeft: 0,
    blinkLeft: 0,
    blinkGap: randomRange(BLINK_GAP_MIN_SEC, BLINK_GAP_MAX_SEC)
  }
}

/**
 * Runs the eye on: the pupil's dart or hold, the blink.
 * @param {Object} inst - Motion instance
 * @param {number} dt - Seconds since the last frame
 * @returns {number} How far the lid is down (0 open, 1 closed)
 */
export function onUpdate(inst, dt) {
  inst.holdLeft -= dt
  if (inst.holdLeft <= 0) {
    pickTarget(inst)
    inst.holdLeft = randomRange(HOLD_MIN_SEC, HOLD_MAX_SEC)
  }
  const ease = Math.min(1, dt * DART)
  inst.pupilX += (inst.targetX - inst.pupilX) * ease
  inst.pupilY += (inst.targetY - inst.pupilY) * ease
  return blink(inst, dt)
}
//
// A new spot to look at.
//
function pickTarget(inst) {
  inst.angle += randomRange(TURN_MIN, TURN_MAX)
  const reach = inst.maxOffset * randomRange(REACH, 1)
  inst.targetX = Math.cos(inst.angle) * reach
  inst.targetY = Math.sin(inst.angle) * reach
}
//
// How far the lid is down: a smooth close-then-open over BLINK_SEC.
//
function blink(inst, dt) {
  if (inst.blinkLeft > 0) {
    inst.blinkLeft = Math.max(0, inst.blinkLeft - dt)
    return Math.sin(Math.PI * (1 - inst.blinkLeft / BLINK_SEC))
  }
  inst.blinkGap -= dt
  if (inst.blinkGap > 0) return 0
  inst.blinkLeft = BLINK_SEC
  inst.blinkGap = randomRange(BLINK_GAP_MIN_SEC, BLINK_GAP_MAX_SEC)
  return 0
}
function randomRange(min, max) {
  return min + Math.random() * (max - min)
}
