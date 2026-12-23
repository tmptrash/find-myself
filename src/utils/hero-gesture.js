//
// What the hero does of his own accord while he stands still, and the one
// thing that happens to him: the state of it and its clock (hero.js draws it).
//
// LOOK: he looks down or up at something (setLook, given by the level:
// look-spots.js): his eyes go there first (EYES_SEC), then he turns side on
// after them over TURN_SEC (by TURN_FRAMES pictures, the last one all side on), his body leaning
// by LEAN deg down, up just as far as he has turned — his eye, on his body, goes round with
// it; asked no more, he turns back to the player likewise. Asked to look the other way up
// meanwhile, he leans over to it at TILT_RATE.
// SCRATCH: at a random moment (WAIT s of standing still), facing the player,
// he rubs one leg with the other foot: it is lifted over UP_SEC, goes up and
// down the other shin RUBS times in RUB_SEC and is set down again. Standing
// unevenly he rubs with the longer leg, the bent one straightened first, his
// body rising with it over STRAIGHTEN_SEC (and sinking back at the end);
// evenly, with either.
// DIZZY: fallen from high, he sits down on the ground over DOWN_SEC, his eyes
// going round and white fireflies circling over his head, then gets up over
// RISE_SEC. Nothing he is told to do reaches him meanwhile (isDizzy).
//
// The first two end the moment he moves.
//
export const KIND = { LOOK: 'look', SCRATCH: 'scratch', DIZZY: 'dizzy' }
const LEAN = { down: 9, up: -9 }
const TILT_RATE = 5
const EYES_SEC = 0.3
const TURN_SEC = 0.6
export const TURN_FRAMES = 24
const WAIT = { least: 6, range: 9 }
const UP_SEC = 0.2
const RUB_SEC = 1.5
const RUBS = 5
const SCRATCH_SEC = UP_SEC * 2 + RUB_SEC
const STRAIGHTEN_SEC = 0.3
//
// Where the feet stand side on (px ahead of their hips, the far one first),
// and what the rubbing foot does: how far over to the other leg it is, how
// high, and how much of both a stroke takes; where he looks meanwhile.
//
const STAND_AHEAD = [-0.5, 2.5]
const RUB = { over: 9, overReach: 1.5, lift: 4.5, liftReach: 2 }
export const SCRATCH_LOOK = { x: 0.25, y: 0.9 }
const DOWN_SEC = 0.16
const SIT_SEC = 2.3
const RISE_SEC = 0.45
const DIZZY_SEC = DOWN_SEC + SIT_SEC + RISE_SEC
const EYE_TURNS = 1.15
const TAU = Math.PI * 2
const HALF = 0.5

/**
 * Creates the gestures' state, none on.
 * @returns {Object} Gesture inst
 */
export function create() {
  return {
    kind: null,
    t: 0,
    still: false,
    scratchIn: scratchWait(),
    isUp: false,
    isAsked: false,
    turn: 0,
    tilt: 0,
    lean: 0,
    feet: STAND_AHEAD,
    rub: { leg: 1, up: 0, over: 0, lift: 0, isUneven: false, straight: 0 },
    eyes: { x: 0, y: 0 }
  }
}

/**
 * Runs the gesture on for a frame.
 * @param {Object} inst - Gesture inst
 * @param {boolean} still - Whether the hero stands still on the ground, told nothing
 * @param {number} dt - Frame delta
 * @param {number} longLeg - Which of his legs is the longer as he stands (HeroLegs.longLeg)
 */
export function onUpdate(inst, still, dt, longLeg) {
  inst.still = still
  inst.t += dt
  if (inst.kind === KIND.DIZZY) {
    inst.t >= DIZZY_SEC && end(inst)
    inst.eyes.x = Math.cos(inst.t * EYE_TURNS * TAU)
    inst.eyes.y = Math.sin(inst.t * EYE_TURNS * TAU)
    return
  }
  if (!still) {
    end(inst)
    return
  }
  inst.kind === null && waitScratch(inst, dt, longLeg)
  inst.kind === KIND.SCRATCH && scratch(inst)
  inst.kind === KIND.LOOK && turn(inst, dt)
}

/**
 * Has the hero look side on up or down while he stands still, or turn back.
 * @param {Object} inst - Gesture inst
 * @param {{up: boolean}|null} look - Null: no more
 */
export function setLook(inst, look) {
  if (inst.kind === KIND.DIZZY) return
  inst.isAsked = Boolean(look)
  if (!look) return
  const isOn = inst.kind === KIND.LOOK
  isOn || begin(inst, KIND.LOOK)
  inst.isUp = look.up
  isOn || (inst.tilt = tiltOf(inst))
}

/**
 * Sits the hero down, his head going round.
 * @param {Object} inst - Gesture inst
 */
export function dizzy(inst) {
  begin(inst, KIND.DIZZY)
}

/**
 * Whether the hero's head is going round (he does nothing he is told).
 * @param {Object} inst - Gesture inst
 * @returns {boolean}
 */
export function isDizzy(inst) {
  return inst.kind === KIND.DIZZY
}

/**
 * Whether he looks down or up at something now, turned to it or not yet.
 * @param {Object} inst - Gesture inst
 * @returns {boolean}
 */
export function isLooking(inst) {
  return inst.kind === KIND.LOOK
}

/**
 * How far round he is from facing the player to side on.
 * @param {Object} inst - Gesture inst
 * @returns {number} 0 … 1, eased
 */
export function turnShare(inst) {
  return inst.kind === KIND.LOOK ? ease(inst.turn) : 0
}

/**
 * Which of the TURN_FRAMES pictures of him turned he shows.
 * @param {Object} inst - Gesture inst
 * @returns {number} Its index, the last one all side on; -1: none, he faces the player
 */
export function turnFrame(inst) {
  return Math.ceil(turnShare(inst) * TURN_FRAMES) - 1
}

/**
 * What his rubbing foot does now.
 * @param {Object} inst - Gesture inst
 * @returns {{leg: number, up: number, over: number, lift: number, straight: number}|null} Which leg's foot, how far it is lifted to rub (0 … 1), px over to the other leg and px up, how far the other leg, a bent one, is straightened (0 … 1); null: he does not scratch
 */
export function rubbing(inst) {
  return inst.kind === KIND.SCRATCH ? inst.rub : null
}

/**
 * How far down he sits.
 * @param {Object} inst - Gesture inst
 * @returns {number} 0 standing … 1 on the ground
 */
export function sitShare(inst) {
  if (!isDizzy(inst)) return 0
  return ease(Math.min(inst.t / DOWN_SEC, (DIZZY_SEC - inst.t) / RISE_SEC))
}
//
// Round to what he looks at, or back to the player.
//
function turn(inst, dt) {
  const way = inst.isAsked ? 1 : -1
  if (way < 0 || inst.t >= EYES_SEC) inst.turn = Math.max(0, Math.min(1, inst.turn + way * dt / TURN_SEC))
  inst.tilt += (tiltOf(inst) - inst.tilt) * Math.min(1, dt * TILT_RATE)
  inst.lean = turnShare(inst) * inst.tilt
  !inst.isAsked && inst.turn === 0 && end(inst)
}
function begin(inst, kind) {
  inst.kind = kind
  inst.t = 0
  inst.lean = 0
  inst.turn = 0
}
function end(inst) {
  inst.kind = null
  inst.t = 0
  inst.lean = 0
  inst.turn = 0
  inst.scratchIn = scratchWait()
}
function scratchWait() {
  return WAIT.least + Math.random() * WAIT.range
}
function waitScratch(inst, dt, longLeg) {
  inst.scratchIn -= dt
  if (inst.scratchIn > 0) return
  begin(inst, KIND.SCRATCH)
  inst.rub.isUneven = longLeg >= 0
  inst.rub.leg = inst.rub.isUneven ? longLeg : Number(Math.random() < HALF)
}
//
// The foot lifted, rubbing the other leg's shin, set down again.
//
function scratch(inst) {
  const lead = inst.rub.isUneven ? STRAIGHTEN_SEC : 0
  const t = inst.t - lead
  if (t >= SCRATCH_SEC + lead) {
    end(inst)
    return
  }
  inst.rub.straight = lead && ease(Math.min(inst.t, SCRATCH_SEC + lead - t) / STRAIGHTEN_SEC)
  const up = ease(Math.min(t, SCRATCH_SEC - t) / UP_SEC)
  const rub = Math.sin(Math.max(0, Math.min(1, (t - UP_SEC) / RUB_SEC)) * RUBS * TAU)
  inst.rub.up = up
  inst.rub.over = (RUB.over + rub * RUB.overReach) * up
  inst.rub.lift = (RUB.lift + rub * RUB.liftReach) * up
}
function tiltOf(inst) {
  return inst.isUp ? LEAN.up : LEAN.down
}
function ease(share) {
  const u = Math.max(0, Math.min(1, share))
  return u * u * (3 - 2 * u)
}
