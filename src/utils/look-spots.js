import * as Hero from '../components/hero.js'
//
// Places in a level where the hero, standing still for WAIT_SEC, turns side
// on and looks at what is there — down into a lake or a pit, up a big tree —
// for LOOK_SEC, once a stop. Where nothing of that is near, he looks so at the
// one thing the level has him go to now: the first of its `goals` he has not
// reached. A thing that has just caught the light near him (glint.js) comes
// before all of it, however long he has stood.
//
const WAIT_SEC = 0.55
const LOOK_SEC = 6
const HEAD_UP = 20

/**
 * Creates the level's places.
 * @param {Object} cfg
 * @param {Array<{x1: number, x2: number, y1?: number, y2?: number, at: number, up?: boolean}>} cfg.spots - Each
 *   place's X span and the span his feet's Y is in (none: any), the X of what he looks at, and whether it is up
 * @param {Array<Object>} [cfg.goals] - Likewise, in the order he is to go to them, each with `isReached`: he has been there
 * @returns {Object} Look-spots inst
 */
export function create({ spots, goals = [] }) {
  return { spots, goals, stillFor: 0 }
}

/**
 * Turns the hero to what he stands by (each frame).
 * @param {Object} inst - Look-spots inst
 * @param {Object} hero - Hero inst
 * @param {number} dt - Frame delta
 * @param {boolean} [isFree=true] - False: something else holds him now
 * @param {{x: number, y: number}|null} [glint=null] - What has just caught the light near him
 */
export function onUpdate(inst, hero, dt, isFree = true, glint = null) {
  const pos = hero.character?.pos
  inst.stillFor = pos && isFree && Hero.standsStill(hero) ? inst.stillFor + dt : 0
  const isIdle = inst.stillFor > WAIT_SEC
  const place = isIdle && inst.stillFor < WAIT_SEC + LOOK_SEC ? lookedAt(inst, pos.x, pos.y + Hero.HERO_FEET_OFFSET_Y) : null
  const spot = isIdle && glint ? { at: glint.x, up: glint.y < pos.y - HEAD_UP } : place
  Hero.setSideLook(hero, spot && { dir: Math.sign(spot.at - pos.x) || hero.direction, up: Boolean(spot.up) })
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
