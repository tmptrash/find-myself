//
// The hero as something to sit on: standing still among fireflies he is soon settled on by a few
// of them (the forest's midges, the cave's fireflies), as a statue or a sleeping animal would be.
// He has stood STANDS_FOR s, and one after another (every EVERY.least..+range s) the nearest free
// one within reach flies to a free SEAT on him, PACE px/s, turning at TURN rad/s — near the seat
// fast enough to turn in within half the way left, else it would circle it for good. It sits
// there STAY.least..+range s, riding his body, and flies off by itself, and another may come. The
// moment he runs or jumps all of them, sitting or on their way, are flung off him: away and up,
// FLING.least..+range px/s. So they are when he shakes them off where he stands (flingAll); then none
// comes for a while.
//
// Seats: px from his body's middle, on his crown, his shoulders and his sides, clear of his eyes. Turned
// side on he leans the way he looks: by LEAN.by px at his middle, LEAN.up more for each px higher.
//
const SEATS = [{ x: 0, y: -28 }, { x: -10, y: -24 }, { x: 10, y: -24 }, { x: -14, y: -4 }, { x: 14, y: 0 }, { x: -2, y: 5 }]
const LEAN = { by: 4.6, up: 0.1 }
const STANDS_FOR = 0.8
const EVERY = { least: 0.3, range: 0.7 }
const STAY = { least: 6, range: 10 }
const PACE = 70
const TURN = 4
const LAND_R = 1.5
const FLING = { least: 130, range: 90, up: 0.5, spread: 0.6 }
const DRIFT = { up: 34, aside: 40 }
const HALF = 0.5

/**
 * Creates the seats, all free.
 * @returns {Object} Seats inst
 */
export function create() {
  return { x: 0, y: 0, side: 0, stands: false, stood: 0, nextIn: 0, sitting: 0, isShaking: false, isShaken: false, taken: SEATS.map(() => false) }
}

/**
 * What a flying thing keeps of the seat it is at (spread into it as it is made).
 * @returns {{seat: number, sits: boolean, sitsFor: number, seatWay: number}}
 */
export function newSitter() {
  return { seat: -1, sits: false, sitsFor: 0, seatWay: 0 }
}

/**
 * Follows the hero for a frame.
 * @param {Object} inst - Seats inst
 * @param {{x: number, y: number, side: number}|null} hero - His body's middle while he stands still, and how far he is turned side on (Hero.sideShare) (null: he runs, jumps or is not there)
 * @param {number} dt - Frame delta (s)
 */
export function onUpdate(inst, hero, dt) {
  inst.isShaken = inst.isShaking
  inst.isShaking = false
  inst.stands = Boolean(hero)
  inst.stood = hero ? inst.stood + dt : 0
  inst.nextIn = inst.stood < STANDS_FOR ? 0 : inst.nextIn - dt
  if (!hero) return
  inst.x = hero.x
  inst.y = hero.y
  inst.side = hero.side
}

/**
 * Whether any of them sits on him now.
 * @param {Object} inst - Seats inst
 * @returns {boolean}
 */
export function isSatOn({ sitting }) {
  return sitting > 0
}

/**
 * Flings all of them off him in the next frame's update, standing as he is.
 * @param {Object} inst - Seats inst
 * @param {number} calm - How long none comes to him then (s), if he stands on
 */
export function flingAll(inst, calm) {
  inst.isShaking = true
  inst.nextIn = calm
}

/**
 * Sends the nearest free one to him, when it is time for one more.
 * @param {Object} inst - Seats inst
 * @param {Array<Object>} flyers - Each with x, y and a sitter's fields (newSitter)
 * @param {number} reach - From how far they come (px)
 * @param {(flyer: Object) => boolean} isFree - Whether this one may go to him
 * @returns {Object|null} The one that has set off
 */
export function invite(inst, flyers, reach, isFree) {
  if (inst.stood < STANDS_FOR || inst.nextIn > 0) return null
  inst.nextIn = EVERY.least + Math.random() * EVERY.range
  const free = inst.taken.reduce((count, isTaken) => count + (isTaken ? 0 : 1), 0)
  if (!free) return null
  let best = null
  let bestFar = reach * reach
  for (const flyer of flyers) {
    const far = (flyer.x - inst.x) ** 2 + (flyer.y - inst.y) ** 2
    if (far >= bestFar || flyer.seat >= 0 || !isFree(flyer)) continue
    best = flyer
    bestFar = far
  }
  if (!best) return null
  best.seat = freeSeat(inst, Math.floor(Math.random() * free))
  best.sits = false
  best.sitsFor = STAY.least + Math.random() * STAY.range
  best.seatWay = Math.atan2(best.y - inst.y, best.x - inst.x) + Math.PI
  inst.taken[best.seat] = true
  return best
}

/**
 * Flies one on to its seat, or keeps it there.
 * @param {Object} inst - Seats inst
 * @param {Object} flyer - One with a seat: its x, y, seatWay (which way it flies, rad) are moved
 * @param {number} dt - Frame delta (s)
 * @param {{x: number, y: number}} out - Written as it leaves: its speed then, px/s
 * @returns {boolean} False: it has left him, its seat free again
 */
export function carry(inst, flyer, dt, out) {
  if (!inst.stands || inst.isShaken) return leave(inst, flyer, true, out)
  const seat = SEATS[flyer.seat]
  const x = inst.x + seat.x + inst.side * (LEAN.by - LEAN.up * seat.y)
  const y = inst.y + seat.y
  if (flyer.sits) {
    flyer.x = x
    flyer.y = y
    flyer.sitsFor -= dt
    return flyer.sitsFor > 0 || leave(inst, flyer, false, out)
  }
  flyer.sits = flyTo(flyer, x, y, PACE, dt)
  flyer.sits && inst.sitting++
  return true
}

/**
 * Flies one on to a place, turning in to it bit by bit.
 * @param {Object} flyer - Its x, y, seatWay (which way it flies, rad) are moved
 * @param {number} x - Where to
 * @param {number} y
 * @param {number} pace - How fast (px/s)
 * @param {number} dt - Frame delta (s)
 * @returns {boolean} It is there
 */
export function flyTo(flyer, x, y, pace, dt) {
  const dx = x - flyer.x
  const dy = y - flyer.y
  const far = Math.sqrt(dx * dx + dy * dy)
  if (far <= LAND_R) return true
  const off = Math.atan2(dy, dx) - flyer.seatWay
  const turn = Math.atan2(Math.sin(off), Math.cos(off))
  const most = Math.max(TURN, pace * 2 / far) * dt
  flyer.seatWay += Math.max(-most, Math.min(most, turn))
  const step = Math.min(pace * dt, far)
  flyer.x += Math.cos(flyer.seatWay) * step
  flyer.y += Math.sin(flyer.seatWay) * step
  return false
}

/**
 * Frees the seat of one that is gone from the level (eaten, put out).
 * @param {Object} inst - Seats inst
 * @param {Object} flyer
 */
export function release(inst, flyer) {
  flyer.seat >= 0 && (inst.taken[flyer.seat] = false)
  flyer.seat >= 0 && flyer.sits && inst.sitting--
  flyer.seat = -1
  flyer.sits = false
}
function freeSeat({ taken }, nth) {
  let left = nth
  return taken.findIndex(isTaken => !isTaken && left-- === 0)
}
//
// Off him: flung as he starts, or lifting off by itself.
//
function leave(inst, flyer, isFlung, out) {
  const dx = flyer.x - inst.x
  const dy = flyer.y - inst.y
  const far = Math.sqrt(dx * dx + dy * dy) || 1
  const x = dx / far + (Math.random() - HALF) * FLING.spread
  const y = dy / far - FLING.up
  const long = Math.sqrt(x * x + y * y) || 1
  const speed = FLING.least + Math.random() * FLING.range
  out.x = isFlung ? x / long * speed : (Math.random() - HALF) * DRIFT.aside
  out.y = isFlung ? y / long * speed : -DRIFT.up
  release(inst, flyer)
  return false
}
