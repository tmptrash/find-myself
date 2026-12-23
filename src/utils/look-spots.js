import * as Hero from '../components/hero.js'
//
// Places in a level where the hero, standing still for WAIT_SEC, turns side
// on and looks at what is there — down into a lake or a pit, up a big tree —
// for LOOK_SEC, once a stop. Where nothing of that is near, he looks one by
// one at what the level has him go to (`goals`: TOUR_LOOK_SEC each, facing the
// player for TOUR_REST_SEC between them), leaving out where he has been.
//
const WAIT_SEC = 0.55
const LOOK_SEC = 6
const TOUR_LOOK_SEC = 2.4
const TOUR_REST_SEC = 0.9

/**
 * Creates the level's places.
 * @param {Object} cfg
 * @param {Array<{x1: number, x2: number, y1?: number, y2?: number, at: number, up?: boolean}>} cfg.spots - Each
 *   place's X span and the span his feet's Y is in (none: any), the X of what he looks at, and whether it is up;
 *   `isOn`: whether it counts now (none: always)
 * @param {Array<Object>} [cfg.goals] - Likewise, in the order he looks at them, each with `isReached`: he has been there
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
 */
export function onUpdate(inst, hero, dt, isFree = true) {
  const pos = hero.character?.pos
  inst.stillFor = pos && isFree && Hero.standsStill(hero) ? inst.stillFor + dt : 0
  const spot = inst.stillFor > WAIT_SEC ? lookedAt(inst, pos.x, pos.y + Hero.HERO_FEET_OFFSET_Y) : null
  Hero.setSideLook(hero, spot && { dir: Math.sign(spot.at - pos.x) || hero.direction, up: Boolean(spot.up) })
}
//
// What he looks at now: the thing he stands by, or else his next goal.
//
function lookedAt(inst, x, feetY) {
  const t = inst.stillFor - WAIT_SEC
  const spot = spotAt(inst.spots, x, feetY)
  if (spot) return t < LOOK_SEC ? spot : null
  const goals = inst.goals.filter(goal => !goal.isReached() && isIn(goal, x, feetY))
  return t % (TOUR_LOOK_SEC + TOUR_REST_SEC) < TOUR_LOOK_SEC ? goals[Math.floor(t / (TOUR_LOOK_SEC + TOUR_REST_SEC))] ?? null : null
}
function isIn({ x1, x2, y1 = -Infinity, y2 = Infinity, isOn }, x, feetY) {
  return (isOn?.() ?? true) && x >= x1 && x <= x2 && feetY >= y1 && feetY <= y2
}
//
// The place he stands in — of several, the one whose thing is nearest.
//
function spotAt(spots, x, feetY) {
  const near = spots.filter(spot => isIn(spot, x, feetY))
  return near.reduce((best, spot) => (best && Math.abs(best.at - x) <= Math.abs(spot.at - x) ? best : spot), null)
}
