import * as Hero from '../../../components/hero.js'
import * as Ants from './ants.js'
//
// Now and then an ant (components/ants.js) crawls up on the hero's foot as he stands doing
// nothing, on the ground or on wood or stone the ants walk on: it comes to the nearer foot, climbs up the leg, he looks at it, jerks
// that leg (Hero.shakeLeg) and the ant flies off it to its side, tumbles down and goes on its way.
// If he is told to run or jump meanwhile, it falls off him at once.
//
const PHASE = { WAIT: 0, COME: 1, CLIMB: 2, SHAKE: 3 }
//
// How long he stands so, in all, before the first one and between two (s), and after one he has walked
// away from; how soon it is tried again when none is near; how far it comes from (px). The time he stands
// looking at a place he has come to (Hero.isLookingAbout: six seconds of it by a branch, the lake, the cave)
// counts too — the ant sets off the moment he is at ease again: not counted, the first one came only
// after eight to fourteen seconds of standing there.
//
const FIRST = { least: 1.5, range: 2 }
const NEXT = { least: 7, range: 8 }
const MISSED = { least: 1.5, range: 2.5 }
const NONE_NEAR = 0.6
const REACH = 170
const LEGS = 2
//
// It climbs so far up the leg (0 its sole … 1 its knee) in CLIMB_SEC s, swaying; the
// kick throws it off FLING_AT s after its start, so fast (px/s).
//
const TOP = 0.85
const CLIMB_SEC = 1.6
const SWAY = { px: 1.2, pace: 9 }
const FLING_AT = 0.2
const FLING = { x: 95, range: 60, y: -165 }
const DROP = { x: 40, y: -60 }

/**
 * Creates the tickling.
 * @param {Object} ants - Ants inst
 * @returns {Object} Tickle inst
 */
export function create(ants) {
  return { ants, phase: PHASE.WAIT, waitLeft: waitOf(FIRST), t: 0, ant: null, leg: 0, side: 1, spot: { x: 0, y: 0 } }
}

/**
 * Runs it on.
 * @param {Object} inst - Tickle inst
 * @param {Object|null} hero - Hero inst (null: he is not there now)
 * @param {number} dt - Frame delta
 */
export function onUpdate(inst, hero, dt) {
  if (inst.phase === PHASE.SHAKE) {
    shake(inst, hero, dt)
    return
  }
  if (inst.phase === PHASE.WAIT && hero && Hero.isLookingAbout(hero)) {
    inst.waitLeft = Math.max(0, inst.waitLeft - dt)
    return
  }
  if (!hero || !Hero.isAtEase(hero)) {
    leave(inst)
    return
  }
  isOn(inst) && Hero.stayAtEase(hero)
  inst.phase === PHASE.WAIT && wait(inst, hero, dt)
  inst.phase === PHASE.COME && come(inst, hero, dt)
  inst.phase === PHASE.CLIMB && climb(inst, hero, dt)
}

/**
 * What he looks at: the ant on his leg.
 * @param {Object|null} inst - Tickle inst
 * @returns {{x: number, y: number}|null}
 */
export function lookAt(inst) {
  return inst?.phase === PHASE.CLIMB || inst?.phase === PHASE.SHAKE ? inst.spot : null
}

/**
 * Whether an ant is on its way to him, or on his leg: he looks nowhere else.
 * @param {Object|null} inst - Tickle inst
 * @returns {boolean}
 */
export function isOn(inst) {
  return Boolean(inst) && inst.phase !== PHASE.WAIT
}
function waitOf({ least, range }) {
  return least + Math.random() * range
}
//
// He has moved or is gone: the ant lets go of him.
//
function leave(inst) {
  const { ant, phase, side } = inst
  if (!ant) return
  if (phase === PHASE.CLIMB) Ants.fling(ant, side * DROP.x, DROP.y)
  else Ants.letGo(ant)
  rest(inst, MISSED)
}
function rest(inst, pause) {
  inst.ant = null
  inst.phase = PHASE.WAIT
  inst.waitLeft = waitOf(pause)
}
//
// Which ant comes, and to which foot: the nearer one of it.
//
function wait(inst, hero, dt) {
  inst.waitLeft -= dt
  if (inst.waitLeft > 0) return
  const { ants, spot } = inst
  const far = Array.from({ length: LEGS }, (_, leg) => Hero.spotUpLeg(hero, leg, 0, {}))
  const ant = Ants.visitorTo(ants, (far[0].x + far[1].x) / 2, far[0].y, REACH)
  if (!ant) {
    inst.waitLeft = NONE_NEAR
    return
  }
  inst.ant = ant
  inst.leg = Math.abs(far[0].x - ant.x) < Math.abs(far[1].x - ant.x) ? 0 : 1
  inst.side = Math.sign(far[inst.leg].x - far[1 - inst.leg].x) || 1
  inst.phase = PHASE.COME
  inst.t = 0
  Object.assign(spot, far[inst.leg])
}
function come(inst, hero, dt) {
  const { ants, ant, leg, spot } = inst
  Hero.spotUpLeg(hero, leg, 0, spot)
  if (Ants.leadTo(ants, ant, spot, dt)) inst.phase = PHASE.CLIMB
}
function climb(inst, hero, dt) {
  inst.t = Math.min(1, inst.t + dt / CLIMB_SEC)
  sitOnLeg(inst, hero, dt)
  if (inst.t < 1) return
  if (Hero.shakeLeg(hero, inst.leg)) {
    inst.phase = PHASE.SHAKE
    inst.t = 0
  } else leave(inst)
}
function sitOnLeg(inst, hero, dt) {
  const { ants, ant, leg, spot, t, phase } = inst
  const up = phase === PHASE.CLIMB ? t : 1
  Hero.spotUpLeg(hero, leg, up * TOP, spot)
  spot.x += Math.sin(up * SWAY.pace) * SWAY.px
  Ants.carry(ants, ant, spot, -Math.PI / 2, dt)
}
//
// Held on till the kick, then off it goes.
//
function shake(inst, hero, dt) {
  const { ant, side } = inst
  inst.t += dt
  if (hero && inst.t < FLING_AT) {
    sitOnLeg(inst, hero, dt)
    return
  }
  Ants.fling(ant, side * (FLING.x + Math.random() * FLING.range), FLING.y)
  rest(inst, NEXT)
}
