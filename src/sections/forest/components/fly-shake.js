import * as Hero from '../../../components/hero.js'
import * as HeroSeats from '../../../utils/hero-seats.js'
//
// The flies that have settled on the standing hero (utils/hero-seats.js) get on his nerves: some time after
// the first of them has sat down he shakes himself all over, as a wet dog does (Hero.shakeOff), and they are
// flung off him as his body swings hardest, and leave him alone for a while. Told to run or jump he rids
// himself of them at once, as ever. Squatting, dizzy or kicking an ant off his leg he puts it off till he is done.
//
// Now and then one settles between his eyes (HeroSeats.onBrow): from NEAR px off on he follows it with his eyes, and once it sits there he squints at it, his
// pupils drawn together, for STARES s, and only then shakes them all off.
//
// He bears them for BEARS s, any of them; the fling comes FLING_AT s into the shake; the next one
// dares to come CALM s after it, if he still stands there.
//
const BEARS = { least: 2.5, range: 3 }
const STARES = { least: 2, range: 1.4 }
const NEAR = 46
const FLING_AT = 0.16
const CALM = { least: 7, range: 7 }

/**
 * Creates the shaking off.
 * @param {Object} midges - The level's flies (forest-fireflies.js)
 * @returns {Object} Shake inst
 */
export function create({ seats }) {
  HeroSeats.allowBrow(seats)
  return { seats, bearsFor: pick(BEARS), isStaring: false, flingIn: null }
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
  const brow = HeroSeats.onBrow(inst.seats)
  const wasStaring = inst.isStaring
  inst.isStaring = Boolean(brow?.sits)
  if (isFaceWanted(inst)) {
    Hero.stayAtEase(hero)
    Hero.facePlayer(hero)
  }
  if (!HeroSeats.isSatOn(inst.seats)) {
    inst.bearsFor = pick(BEARS)
    return
  }
  if (inst.isStaring && !wasStaring) inst.bearsFor = pick(STARES)
  if (!inst.isStaring && isFaceWanted(inst)) return
  inst.bearsFor -= dt
  if (inst.bearsFor <= 0 && Hero.shakeOff(hero)) inst.flingIn = FLING_AT
}

/**
 * Whether he is to face the player, for a fly between his eyes or one about to come there.
 * @param {Object|null} inst - Shake inst
 * @returns {boolean}
 */
export function isFaceWanted(inst) {
  return Boolean(inst) && (HeroSeats.isBrowDue(inst.seats) || Boolean(HeroSeats.onBrow(inst.seats)))
}

/**
 * The fly between his eyes that he looks at, or the one just coming there.
 * @param {Object|null} inst - Shake inst
 * @param {{x: number, y: number}} pos - The hero's middle
 * @returns {Object|null} Fly (`sits`: it is between his eyes, he squints at it)
 */
export function lookAt(inst, pos) {
  const fly = inst && inst.flingIn === null ? HeroSeats.onBrow(inst.seats) : null
  return fly && (fly.sits || Math.hypot(fly.x - pos.x, fly.y - pos.y) < NEAR) ? fly : null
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
