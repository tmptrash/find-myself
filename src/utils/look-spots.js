import * as Hero from '../components/hero.js'
//
// Places in a level where the hero, standing still for WAIT_SEC, turns side
// on and looks at what is there — down into a lake or a pit, up a big tree —
// for LOOK_SEC, once a stop.
//
const WAIT_SEC = 0.55
const LOOK_SEC = 6

/**
 * Creates the level's places.
 * @param {Object} cfg
 * @param {Array<{x1: number, x2: number, y1?: number, y2?: number, at: number, up?: boolean}>} cfg.spots - Each
 *   place's X span and the span his feet's Y is in (none: any), the X of what he looks at, and whether it is up
 * @returns {Object} Look-spots inst
 */
export function create({ spots }) {
  return { spots, stillFor: 0 }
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
  const looks = inst.stillFor > WAIT_SEC && inst.stillFor < WAIT_SEC + LOOK_SEC
  const spot = looks ? spotAt(inst, pos.x, pos.y + Hero.HERO_FEET_OFFSET_Y) : null
  Hero.setSideLook(hero, spot && { dir: Math.sign(spot.at - pos.x) || hero.direction, up: Boolean(spot.up) })
}
//
// The place he stands in — of several, the one whose thing is nearest.
//
function spotAt({ spots }, x, feetY) {
  const near = spots.filter(({ x1, x2, y1 = -Infinity, y2 = Infinity }) => x >= x1 && x <= x2 && feetY >= y1 && feetY <= y2)
  return near.reduce((best, spot) => (best && Math.abs(best.at - x) <= Math.abs(spot.at - x) ? best : spot), null)
}
