import * as Hero from '../../../components/hero.js'
import * as HeroSeats from '../../../utils/hero-seats.js'
//
// The flies that have settled on the standing hero (utils/hero-seats.js) get on his nerves: some time after
// the first of them has sat down he shakes himself all over, as a wet dog does (Hero.shakeOff), and they are
// flung off him as his body swings hardest, and leave him alone for a while. Told to run or jump he rids
// himself of them at once, as ever. Squatting, dizzy or kicking an ant off his leg he puts it off till he is done.
//
// He bears them for BEARS s, any of them; the fling comes FLING_AT s into the shake; the next one
// dares to come CALM s after it, if he still stands there.
//
const BEARS = { least: 2.5, range: 3 }
const FLING_AT = 0.16
const CALM = { least: 7, range: 7 }

/**
 * Creates the shaking off.
 * @param {Object} midges - The level's flies (forest-fireflies.js)
 * @returns {Object} Shake inst
 */
export function create({ seats }) {
  return { seats, bearsFor: pick(BEARS), flingIn: null }
}

/**
 * Runs it on, before the flies' own update.
 * @param {Object} inst - Shake inst
 * @param {Object} hero - Hero inst
 * @param {number} dt - Frame delta
 */
export function onUpdate(inst, hero, dt) {
  inst.flingIn !== null && fling(inst, dt)
  if (inst.flingIn !== null) return
  if (!HeroSeats.isSatOn(inst.seats)) {
    inst.bearsFor = pick(BEARS)
    return
  }
  inst.bearsFor -= dt
  if (inst.bearsFor <= 0 && Hero.shakeOff(hero)) inst.flingIn = FLING_AT
}
function fling(inst, dt) {
  inst.flingIn -= dt
  if (inst.flingIn > 0) return
  HeroSeats.flingAll(inst.seats, pick(CALM))
  inst.flingIn = null
  inst.bearsFor = pick(BEARS)
}
function pick({ least, range }) {
  return least + Math.random() * range
}
