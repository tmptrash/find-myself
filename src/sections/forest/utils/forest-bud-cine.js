import * as PropellerBud from '../components/propeller-bud.js'

//
// Valera's flight as a short film: the bud cries out by the hero and, as it
// takes off, the camera goes after it — so where it leads him is seen all the
// way —, stays HOLD_SEC with it once it has practically landed
// (PropellerBud.isNearlyLanded) and comes back. From the camera leaving him
// until it is back the level's creatures do not see him and nothing can hurt
// him (see isHeroUnseen): he is not on the screen.
//
// The camera flies like one held in hands: over TRAVEL_SEC it eases from the
// hero to the flying bud (a smoothstep), its aim trailing the bud softly
// (AIM_RATE a second); over RETURN_SEC it eases back. With the bud landed it settles
// with a soft swing (SWING_PX, swelling in over SWING_IN_SEC from nothing, so no
// jolt where the flight ends, then dying away over SWING_DECAY_SEC) and, as long as it
// is on the bud, sways the way a first-person shooter's camera does: a smooth
// wandering figure-of-eight of SWAY_PX made of slow waves at the frequencies of
// SWAY_X_HZ / SWAY_Y_HZ (their weights in SWAY_MIX), so his aim never rests dead
// centre.
//
const HOLD_SEC = 0.6
const TRAVEL_SEC = 1.3
const RETURN_SEC = 1.5
const AIM_RATE = 7
const SWING_PX = 28
const SWING_IN_SEC = 1
const SWING_DECAY_SEC = 2.2
const SWING_HZ = 0.5
const SWING_VERTICAL = 0.3
const SWAY_PX = 16
const SWAY_X_HZ = [0.22, 0.5, 0.85]
const SWAY_Y_HZ = [0.35, 0.7, 1.1]
const SWAY_PHASE_X = [0, 1.1, 2.3]
const SWAY_PHASE_Y = [0.5, 1.9, 0.3]
const SWAY_MIX = [0.78, 0.2, 0.02]
const SWAY_VERTICAL = 0.7
const PHASE = {
  IDLE: 'idle',
  LEAVE: 'leave',
  HOLD: 'hold',
  RETURN: 'return'
}

/**
 * Creates the film's state for a level's bud.
 * @param {Object} cfg
 * @param {Object} cfg.bud - Propeller bud inst
 * @returns {Object} Film inst
 */
export function create(cfg) {
  return {
    bud: cfg.bud,
    phase: PHASE.IDLE,
    holdLeft: 0,
    // How far the camera has gone from the hero to the bud (0 hero .. 1 bud)
    t: 0,
    // Progress (0..1) of the camera's current flight and where it started from
    u: 0,
    from: 0,
    time: 0,
    swingT: Infinity,
    head: { x: 0, y: 0 },
    last: { x: 0, y: 0 }
  }
}

/**
 * Advances the film. Call once per frame.
 * @param {Object} inst - Film inst
 * @param {number} dt - Frame delta (s)
 * @param {boolean} heroAlive - False while the hero is dying or drowning: the film is dropped
 */
export function onUpdate(inst, dt, heroAlive) {
  if (!heroAlive) {
    resetFilm(inst)
    return
  }
  PropellerBud.headPos(inst.bud, inst.head) && trailBud(inst, dt)
  inst.time += dt
  tickPhase(inst, dt)
}

/**
 * True from the camera leaving the hero for the bud until it is back on him:
 * the level's creatures do not see him and nothing in it may hurt him.
 * @param {Object|null} inst - Film inst
 * @returns {boolean}
 */
export function isHeroUnseen(inst) {
  return Boolean(inst) && inst.phase !== PHASE.IDLE
}

/**
 * True while the camera is away from the hero (on its way to the bud, on it,
 * or on its way back).
 * @param {Object|null} inst - Film inst
 * @returns {boolean}
 */
export function isCameraAway(inst) {
  return Boolean(inst) && inst.t > 0
}

/**
 * Where the camera looks: the hero's point moved toward the bud by the film's
 * progress, plus the swing and the wandering aim of the hands once it is on
 * the bud, written into out.
 * @param {Object|null} inst - Film inst
 * @param {number} heroX - Hero world X
 * @param {number} heroY - Hero world Y
 * @param {{x: number, y: number}} out - Point to fill
 * @returns {number} How far from the hero the view is (0 = on him)
 */
export function focusPoint(inst, heroX, heroY, out) {
  if (!inst) {
    out.x = heroX
    out.y = heroY
    return 0
  }
  const s = inst.t
  const hand = handOffset(inst)
  out.x = heroX + (inst.last.x - heroX) * s + hand.x
  out.y = heroY + (inst.last.y - heroY) * s + hand.y
  return s > 0.001 ? s : 0
}
//
// The flight's easing: smoothly speeding up to the half way point, then
// slowing down the same way to a stop (u 0..1 → 0..1); its top speed is only
// 1.5 times the average, so the camera never lunges.
//
function ease(u) {
  return u * u * (3 - 2 * u)
}
//
// A smooth wander: slow waves at the given frequencies and phases, mixed by weight.
//
function wander(time, hz, phase) {
  let sum = 0
  for (let n = 0; n < hz.length; n++) sum += SWAY_MIX[n] * Math.sin(time * hz[n] * Math.PI * 2 + phase[n])
  return sum
}
//
// The settling swing at a time since arriving: it swells in smoothly (so the
// camera's speed does not jump where the flight ends), dies away over
// SWING_DECAY_SEC and goes on, ever fainter, while the camera leaves again.
//
function swingOffset(swingT) {
  if (!Number.isFinite(swingT)) return 0
  const attack = ease(Math.min(1, swingT / SWING_IN_SEC))
  return SWING_PX * attack * Math.exp(-swingT / SWING_DECAY_SEC) * Math.sin(swingT * SWING_HZ * Math.PI * 2)
}
//
// The hands' offset: the settling swing after arriving plus the shooter-style
// sway, both only as far as the camera is on the bud.
//
const handScratch = { x: 0, y: 0 }
function handOffset(inst) {
  const w = inst.t
  const swing = swingOffset(inst.swingT)
  handScratch.x = w * (swing + SWAY_PX * wander(inst.time, SWAY_X_HZ, SWAY_PHASE_X))
  handScratch.y = w * (swing * SWING_VERTICAL + SWAY_PX * SWAY_VERTICAL * wander(inst.time, SWAY_Y_HZ, SWAY_PHASE_Y))
  return handScratch
}
//
// The camera's aim on the bud: right on it while the camera is with the hero,
// trailing it once it is away.
//
function trailBud({ head, last, t }, dt) {
  const share = t > 0 ? Math.min(1, dt * AIM_RATE) : 1
  last.x += (head.x - last.x) * share
  last.y += (head.y - last.y) * share
}
//
// Take-off starts the film (a camera on its way back turns round to the bud);
// the hold runs only once the bud has practically landed (the swinging dies
// away in it), and its end starts the way back.
//
function tickPhase(inst, dt) {
  inst.swingT += dt
  const flying = PropellerBud.isMoving(inst.bud) && !PropellerBud.isNearlyLanded(inst.bud)
  flying && (inst.phase === PHASE.IDLE || inst.phase === PHASE.RETURN) && startLeave(inst)
  inst.phase === PHASE.LEAVE && tickLeave(inst, dt)
  inst.phase === PHASE.HOLD && tickHold(inst, dt, flying)
  inst.phase === PHASE.RETURN && tickReturn(inst, dt)
}
function startLeave(inst) {
  inst.phase = PHASE.LEAVE
  inst.u = 0
  inst.from = inst.t
}
function tickLeave(inst, dt) {
  inst.u = Math.min(1, inst.u + dt / TRAVEL_SEC)
  inst.t = inst.from + (1 - inst.from) * ease(inst.u)
  if (inst.u < 1) return
  inst.phase = PHASE.HOLD
  inst.holdLeft = HOLD_SEC
  inst.swingT = Infinity
}
function tickHold(inst, dt, flying) {
  if (flying) return
  inst.swingT === Infinity && (inst.swingT = 0)
  inst.holdLeft -= dt
  inst.holdLeft <= 0 && startReturn(inst)
}
function startReturn(inst) {
  inst.phase = PHASE.RETURN
  inst.u = 0
  inst.from = inst.t
}
function tickReturn(inst, dt) {
  inst.u = Math.min(1, inst.u + dt / RETURN_SEC)
  inst.t = inst.from * (1 - ease(inst.u))
  inst.u >= 1 && finishReturn(inst)
}
//
// The camera is back on the hero: the film is over.
//
function finishReturn(inst) {
  inst.phase = PHASE.IDLE
  inst.t = 0
  inst.u = 0
}
function resetFilm(inst) {
  inst.phase = PHASE.IDLE
  inst.t = 0
  inst.u = 0
  inst.swingT = Infinity
}
