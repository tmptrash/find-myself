import * as HeroSeats from './hero-seats.js'
//
// Where fireflies rest: spots on things that stand still (trunks, stones, flowers, blades of grass),
// for a swarm strewn over a view (forest-fireflies.js, createStrewnMidges). Every EVERY.least..+range s
// a free spot is drawn — of the kind with the fewest on it, so that the many blades leave the few stones
// their share — and the nearest free one within REACH px flies there at PACE px/s, slowing down over the last SLOW px
// to SLOWEST of it. It sits STAY.least..+range s with its wings still and its lamp going on as ever,
// then lifts off and flies home, to its own place in the swarm: so they never gather by the spots for
// good. No more than MOST of them all are away at once, no two sit nearer than APART px, and SEATED of
// them all sit there from the start. Once it is calm no more all of them lift off at FLEE px/s.
//
const EVERY = { least: 0.4, range: 0.8 }
const STAY = { least: 9, range: 16 }
const REACH = 330
const PACE = 48
const FLEE = 120
const SLOW = 46
const SLOWEST = 0.4
const MOST = 0.4
const SEATED = 0.25
const APART = 16
const TRIES = 6
const LIFT_SPREAD = 1.6
//
// One that rested on something in front of the hero is drawn in front too till it is so far off it (px).
//
const CLEAR = 40
const HALF = 0.5

/**
 * Creates the spots, all free.
 * @param {Array<Array<{x: number, y: number, isFront: boolean}>>} kinds - The spots by kind: where the middle of one sitting there is, and whether that lies in front of the hero
 * @returns {Object} Perches inst
 */
export function create(kinds) {
  return { kinds: kinds.filter(spots => spots.length), taken: [], nextIn: 0, isCalm: true }
}

/**
 * What a firefly keeps of the spot it is at (spread into it as it is made, with a sitter's: HeroSeats.newSitter).
 * @returns {{perch: Object|null, perchLeft: Object|null, isFront: boolean}}
 */
export function newPercher() {
  return { perch: null, perchLeft: null, isFront: false }
}

/**
 * Puts the first ones on their spots, as if they had been there for a while.
 * @param {Object} inst - Perches inst
 * @param {Array<Object>} flyers - The swarm
 */
export function seat(inst, flyers) {
  const count = Math.round(flyers.length * SEATED)
  for (let i = 0; i < count; i++) {
    const flyer = sendOne(inst, flyers)
    if (!flyer) continue
    flyer.sits = true
    flyer.sitsFor *= Math.random()
    flyer.x = flyer.lastX = flyer.perch.x
    flyer.y = flyer.perch.y
  }
}

/**
 * Sends one more to a spot when it is time.
 * @param {Object} inst - Perches inst
 * @param {Array<Object>} flyers - The swarm
 * @param {number} dt - Frame delta (s)
 */
export function onUpdate(inst, flyers, dt) {
  inst.nextIn -= dt
  if (!inst.isCalm || inst.nextIn > 0) return
  inst.nextIn = EVERY.least + Math.random() * EVERY.range
  inst.taken.length < flyers.length * MOST && sendOne(inst, flyers)
}

/**
 * Whether one is at a spot, on its way there or on its way home.
 * @param {Object} flyer
 * @returns {boolean}
 */
export function isAway(flyer) {
  return Boolean(flyer.perch || flyer.perchLeft)
}

/**
 * Flies one that is away (isAway) on, or keeps it on its spot.
 * @param {Object} inst - Perches inst
 * @param {Object} flyer - Its x, y, seatWay are moved
 * @param {number} dt - Frame delta (s)
 */
export function carry(inst, flyer, dt) {
  const { perch } = flyer
  if (!perch) return flyHome(inst, flyer, dt)
  flyer.sits && (flyer.sitsFor -= dt)
  if (!inst.isCalm || flyer.sitsFor <= 0) return leave(inst, flyer)
  if (!flyer.sits) {
    flyer.sits = HeroSeats.flyTo(flyer, perch.x, perch.y, paceTo(flyer, perch.x, perch.y, PACE), dt)
    return
  }
  flyer.x = perch.x
  flyer.y = perch.y
}
function leave(inst, flyer) {
  inst.taken.splice(inst.taken.indexOf(flyer.perch), 1)
  flyer.perchLeft = flyer.perch
  flyer.perch = null
  flyer.sits = false
  flyer.seatWay = -Math.PI * HALF + (Math.random() - HALF) * LIFT_SPREAD
}
function flyHome(inst, flyer, dt) {
  const { perchLeft } = flyer
  const isHome = HeroSeats.flyTo(flyer, flyer.ownX, flyer.ownY, paceTo(flyer, flyer.ownX, flyer.ownY, inst.isCalm ? PACE : FLEE), dt)
  flyer.isFront &&= !isHome && Math.hypot(flyer.x - perchLeft.x, flyer.y - perchLeft.y) < CLEAR
  isHome && (flyer.perchLeft = null)
}
function paceTo(flyer, x, y, pace) {
  return pace * Math.max(SLOWEST, Math.min(1, Math.hypot(x - flyer.x, y - flyer.y) / SLOW))
}
//
// The nearest free one to a free spot, set off there; null if there is none for the spots tried.
//
function sendOne(inst, flyers) {
  const kinds = inst.kinds
    .map(spots => ({ spots, order: inst.taken.filter(spot => spots.includes(spot)).length + Math.random() }))
    .sort((a, b) => a.order - b.order)
  for (let i = 0; i < TRIES && kinds.length; i++) {
    const { spots } = kinds[i % kinds.length]
    const spot = spots[Math.floor(Math.random() * spots.length)]
    const flyer = inst.taken.some(taken => Math.hypot(taken.x - spot.x, taken.y - spot.y) < APART) ? null : nearestTo(spot, flyers)
    if (!flyer) continue
    inst.taken.push(spot)
    flyer.perch = spot
    flyer.isFront = spot.isFront
    flyer.sits = false
    flyer.sitsFor = STAY.least + Math.random() * STAY.range
    flyer.seatWay = Math.atan2(spot.y - flyer.y, spot.x - flyer.x) + (Math.random() - HALF) * LIFT_SPREAD
    return flyer
  }
  return null
}
function nearestTo(spot, flyers) {
  let best = null
  let bestFar = REACH
  for (const flyer of flyers) {
    const far = Math.hypot(flyer.x - spot.x, flyer.y - spot.y)
    if (far >= bestFar || isAway(flyer) || flyer.seat >= 0 || flyer.caught) continue
    best = flyer
    bestFar = far
  }
  return best
}
