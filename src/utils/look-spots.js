import * as Hero from '../components/hero.js'
import * as HeroGesture from './hero-gesture.js'
//
// Places in a level where the hero, standing still for WAIT_SEC, turns side
// on and looks at what is there — down into a lake or a pit, up a big tree —
// for LOOK_SEC, once a stop. Where nothing of that is near, he looks so at the
// one thing the level has him go to now: the first of its `goals` he has not
// reached. A thing that has just winked at him with its halo (halo.js) comes
// before all of it, however long he has stood; he leans to it as steeply as it lies
// from his eyes, and turns back to the player after it, to no other place at this stop.
// Every now and then (GLANCE.wait s, before all but a wink) he glances for GLANCE.sec
// at the thing he needs next (`next`), as it lies from his eyes: standing, he turns to it;
// on his way, only his eyes go there, if it lies before him. Not dozing off nor squatting.
//
const WAIT_SEC = 0.55
const LOOK_SEC = 6
const GLANCE = { wait: { least: 5, range: 5 }, sec: 2.2 }

/**
 * Creates the level's places.
 * @param {Object} cfg
 * @param {Array<{x1: number, x2: number, y1?: number, y2?: number, at: number, up?: boolean}>} cfg.spots - Each
 *   place's X span and the span his feet's Y is in (none: any), the X of what he looks at, and whether it is up
 * @param {Array<Object>} [cfg.goals] - Likewise, in the order he is to go to them, each with `isReached`: he has been there
 * @param {(hero: {x: number, y: number}) => ({x: number, y: number}|null)} cfg.next - Where the thing he needs next is, for a hero at a point (null: none)
 * @returns {Object} Look-spots inst
 */
export function create({ spots, goals = [], next }) {
  return { spots, goals, next, stillFor: 0, glanceIn: glanceWait(), glanceT: 0, glanced: null }
}

/**
 * Turns the hero to what he stands by (each frame).
 * @param {Object} inst - Look-spots inst
 * @param {Object} hero - Hero inst
 * @param {number} dt - Frame delta
 * @param {boolean} [isFree=true] - False: something else holds him now
 * @param {{x: number, y: number}|null} [winked=null] - What has just winked at him
 */
export function onUpdate(inst, hero, dt, isFree = true, winked = null) {
  const pos = hero.character?.pos
  inst.stillFor = pos && isFree && Hero.standsStill(hero) ? inst.stillFor + dt : 0
  const isIdle = inst.stillFor > WAIT_SEC
  //
  // Just come to a stop he stands side on for a while (Hero.isAside): what lies behind him has to wait.
  //
  const isAside = Hero.isAside(hero)
  const found = isIdle && inst.stillFor < WAIT_SEC + LOOK_SEC ? lookedAt(inst, pos.x, pos.y + Hero.HERO_FEET_OFFSET_Y) : null
  const place = found && isAside && sideOf(hero, found.at) !== hero.direction ? null : found
  if (isIdle && winked) {
    inst.stillFor = WAIT_SEC + LOOK_SEC
    Hero.setSideLook(hero, { dir: sideOf(hero, winked.x), pitch: Hero.pitchTo(hero, winked) })
    inst.glanced = null
    return
  }
  inst.glanced = pos && isFree && !winked ? glance(inst, hero, dt, isIdle && !isAside) : null
  if (isIdle && inst.glanced) {
    Hero.setSideLook(hero, { dir: sideOf(hero, inst.glanced.x), pitch: Hero.pitchTo(hero, inst.glanced) })
    return
  }
  Hero.setSideLook(hero, place && { dir: sideOf(hero, place.at), up: Boolean(place.up) })
}

/**
 * What he glances at now: the thing he needs next.
 * @param {Object} inst - Look-spots inst
 * @returns {{x: number, y: number}|null}
 */
export function glancedAt(inst) {
  return inst.glanced
}
//
// His glance at the thing he needs next, begun as its time comes and he can,
// held for GLANCE.sec.
//
function glance(inst, hero, dt, isIdle) {
  inst.glanceIn -= dt
  if (inst.glanceIn > 0) return null
  const isBusy = Hero.dozeShare(hero) > 0 || HeroGesture.isCrouching(hero.gesture) || !Hero.canLook(hero)
  const at = isBusy ? null : inst.next(hero.character.pos)
  const isSeen = at && (isIdle || sideOf(hero, at.x) === hero.direction)
  if (!isSeen && inst.glanceT <= 0) return null
  inst.glanceT += dt
  if (isSeen && inst.glanceT < GLANCE.sec) return at
  inst.glanceT = 0
  inst.glanceIn = glanceWait()
  return null
}
function glanceWait() {
  return GLANCE.wait.least + Math.random() * GLANCE.wait.range
}
function sideOf({ character, direction }, x) {
  return Math.sign(x - character.pos.x) || direction
}
//
// What he looks at here: the thing he stands by, or else his next goal.
//
function lookedAt(inst, x, feetY) {
  const spot = spotAt(inst.spots, x, feetY)
  if (spot) return spot
  const goal = inst.goals.find(({ isReached }) => !isReached())
  return goal && isIn(goal, x, feetY) ? goal : null
}
function isIn({ x1, x2, y1 = -Infinity, y2 = Infinity }, x, feetY) {
  return x >= x1 && x <= x2 && feetY >= y1 && feetY <= y2
}
//
// The place he stands in — of several, the one whose thing is nearest.
//
function spotAt(spots, x, feetY) {
  const near = spots.filter(spot => isIn(spot, x, feetY))
  return near.reduce((best, spot) => (best && Math.abs(best.at - x) <= Math.abs(spot.at - x) ? best : spot), null)
}
