//
// The life of a loader eye (boot-loader.js, its stalk-eyes): its pupil
// darts to a spot and holds there, as if it tracks something moving about
// the screen, and now and then it blinks.
//
// Pupil saccades: a dart (`dart` per s) to a random spot at least `reach`
// of the way out (`centre` of the time straight ahead), held
// `holdMin`..`holdMax` s. An eye going round a level's loader looks all
// about it (LOOK.survey): far out, never straight ahead, each new spot a
// quarter turn or more from the last (TURN_MIN .. TURN_MAX). Blinks:
// BLINK_SEC long, BLINK_GAP_MIN..MAX s apart.
//
const LOOK = {
  watch: { dart: 14, holdMin: 0.7, holdMax: 2.2, reach: 0.35, centre: 0.15, turns: false },
  survey: { dart: 9, holdMin: 0.35, holdMax: 1, reach: 0.8, centre: 0, turns: true }
}
const TURN_MIN = Math.PI * 0.5
const TURN_MAX = Math.PI * 1.5
const BLINK_SEC = 0.32
const BLINK_GAP_MIN_SEC = 0.9
const BLINK_GAP_MAX_SEC = 2.1

/**
 * Creates an eye's motion state.
 * @param {number} maxOffset - How far the pupil may move off the middle (SVG units)
 * @param {boolean} [survey] - It looks all about it (see LOOK)
 * @returns {Object} Motion instance: pupilX / pupilY are the pupil's offset now
 */
export function create(maxOffset, survey = false) {
  return {
    maxOffset,
    look: survey ? 'survey' : 'watch',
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
  const look = LOOK[inst.look]
  inst.holdLeft -= dt
  if (inst.holdLeft <= 0) {
    pickTarget(inst, look)
    inst.holdLeft = randomRange(look.holdMin, look.holdMax)
  }
  const ease = Math.min(1, dt * look.dart)
  inst.pupilX += (inst.targetX - inst.pupilX) * ease
  inst.pupilY += (inst.targetY - inst.pupilY) * ease
  return blink(inst, dt)
}
//
// A new spot to look at (now and then straight ahead, so it reads as
// looking around rather than jittering).
//
function pickTarget(inst, look) {
  if (Math.random() < look.centre) {
    inst.targetX = 0
    inst.targetY = 0
    return
  }
  inst.angle = look.turns ? inst.angle + randomRange(TURN_MIN, TURN_MAX) : Math.random() * Math.PI * 2
  const reach = inst.maxOffset * randomRange(look.reach, 1)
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
