import * as Hero from '../components/hero.js'
//
// The hero as something to sit on: standing still among fireflies he is soon settled on by a few
// of them (the forest's midges, the cave's fireflies), as a statue or a sleeping animal would be.
// He has stood STANDS_FOR s, and one after another (every EVERY.least..+range s) the nearest free
// one within reach flies to a free SEAT on him, PACE px/s, turning at TURN rad/s — near the seat
// fast enough to turn in within half the way left, else it would circle it for good. It sits
// there STAY.least..+range s, riding his body, and flies off by itself, and another may come. The
// moment he runs or jumps all of them, sitting or on their way, are flung off him: away and up,
// FLING.least..+range px/s. So they are when he shakes them off where he stands (flingAll); then none
// comes for a while. One on its way moves along with its seat, the nearer the more (all of it at the seat, none from
// RIDE_R px on): over him it would else hang still in the air as he bends.
//
// Seats are places on his skin (Hero.spotRound: `up` him and `round` him), on his crown, his shoulders and his
// sides, clear of his eyes: they lean, squat and turn with him. Whoever sits there is put on its seat as it is drawn (settle), once he
// has his pose of that very frame. Turned round behind him it is out of sight (`seen` 0), gone over his outline
// within the last RIM of the way; none sets off for such a seat, one on its way there takes another, and one flung from there comes into sight in COME_OUT s.
//
// Now and then (at BROW.odds each time they begin to come), where the level has him look at it (allowBrow), the one that comes after BROW.after..+range others takes the
// last seat, between his eyes, once he faces the player (turned no more than BROW.round rad).
//
const SEATS = [{ up: 1, round: 0 }, { up: 0.94, round: -0.95 }, { up: 0.94, round: 0.95 }, { up: 0.62, round: -0.8 }, { up: 0.56, round: 0.8 }, { up: 0.48, round: -0.1 }, { up: 0.775, round: 0 }]
const BROW_SEAT = SEATS.length - 1
const BROW = { odds: 0.35, after: 1, range: 2, round: 0.1 }
const RIM = 0.2
const COME_OUT = 0.15
const STANDS_FOR = 0.8
const EVERY = { least: 0.3, range: 0.7 }
const STAY = { least: 6, range: 10 }
const PACE = 70
const TURN = 4
const LAND_R = 1.5
const RIDE_R = 60
const FLING = { least: 130, range: 90, up: 0.5, spread: 0.6 }
const DRIFT = { up: 34, aside: 40 }
const HALF = 0.5

/**
 * Creates the seats, all free.
 * @returns {Object} Seats inst
 */
export function create() {
  return { hero: null, shape: Hero.newShape(), spot: { x: 0, y: 0 }, stood: 0, nextIn: 0, sitting: 0, isShaking: false, isShaken: false, hasBrow: false, browIn: Infinity, brow: null, taken: SEATS.map(() => false) }
}

/**
 * Has one of them sit between his eyes now and then.
 * @param {Object} inst - Seats inst
 */
export function allowBrow(inst) {
  inst.hasBrow = true
}

/**
 * The one between his eyes, or on its way there, while he faces the player.
 * @param {Object} inst - Seats inst
 * @returns {Object|null} Flyer (`sits`: it is there)
 */
export function onBrow({ brow, hero, shape }) {
  return brow && hero && Math.abs(shape.round) < BROW.round ? brow : null
}

/**
 * Whether the next one to come is to sit between his eyes: he had better face the player.
 * @param {Object} inst - Seats inst
 * @returns {boolean}
 */
export function isBrowDue({ browIn, sitting }) {
  return browIn <= 0 && sitting > 0
}

/**
 * What a flying thing keeps of the seat it is at (spread into it as it is made).
 * @returns {{seat: number, sits: boolean, sitsFor: number, seatWay: number, seatX: number, seatY: number, seen: number}} `seatX`, `seatY`: where its seat was a frame ago; `seen`: how much of it shows, 0 behind him
 */
export function newSitter() {
  return { seat: -1, sits: false, sitsFor: 0, seatWay: 0, seatX: 0, seatY: 0, seen: 1 }
}

/**
 * Follows the hero for a frame.
 * @param {Object} inst - Seats inst
 * @param {Object|null} hero - Hero instance while he stands still (null: he runs, jumps or is not there)
 * @param {number} dt - Frame delta (s)
 */
export function onUpdate(inst, hero, dt) {
  inst.isShaken = inst.isShaking
  inst.isShaking = false
  inst.hero = hero
  inst.stood = hero ? inst.stood + dt : 0
  inst.stood < STANDS_FOR && (inst.browIn = browTurn(inst))
  inst.nextIn = inst.stood < STANDS_FOR ? 0 : inst.nextIn - dt
  hero && Hero.shapeNow(hero, inst.shape)
}

/**
 * Puts those who sit on him where their seats are now: call it as they are drawn, after him.
 * @param {Object} inst - Seats inst
 * @param {Array<Object>} flyers - Each with x, y and a sitter's fields (newSitter)
 * @param {number} dt - Frame delta (s)
 */
export function settle(inst, flyers, dt) {
  const { hero, shape, sitting } = inst
  const isOn = sitting > 0 && Boolean(hero?.character?.exists?.())
  isOn && Hero.shapeNow(hero, shape)
  for (const flyer of flyers) {
    if (flyer.seat >= 0 && flyer.sits) isOn && sitDown(inst, flyer)
    else if (flyer.seen < 1) flyer.seen = Math.min(1, flyer.seen + dt / COME_OUT)
  }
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
  inst.browIn = browTurn(inst)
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
  const { shape } = inst
  let best = null
  let bestFar = reach * reach
  for (const flyer of flyers) {
    const far = (flyer.x - shape.x) ** 2 + (flyer.y - shape.y) ** 2
    if (far >= bestFar || flyer.seat >= 0 || !isFree(flyer)) continue
    best = flyer
    bestFar = far
  }
  const seat = best ? seatFor(inst, best) : -1
  if (seat < 0) return null
  best.sits = false
  best.sitsFor = STAY.least + Math.random() * STAY.range
  best.seatWay = Math.atan2(best.y - shape.y, best.x - shape.x) + Math.PI
  takeSeat(inst, best, seat)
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
  if (!inst.hero || inst.isShaken) return leave(inst, flyer, true, out)
  if (flyer.sits) {
    sitDown(inst, flyer)
    flyer.sitsFor -= dt
    return flyer.sitsFor > 0 || flyer.seen < 1 || leave(inst, flyer, false, out)
  }
  if (seenAt(inst, flyer.seat) < 1 && !changeSeat(inst, flyer)) return leave(inst, flyer, false, out)
  rideAlong(inst, flyer)
  flyer.sits = flyTo(flyer, inst.spot.x, inst.spot.y, PACE, dt)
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
  inst.brow === flyer && (inst.brow = null)
  flyer.seat = -1
  flyer.sits = false
}
//
// Which one of those to come takes the seat between his eyes: the so many-th from now, Infinity: none.
//
function browTurn({ hasBrow }) {
  return hasBrow && Math.random() < BROW.odds ? BROW.after + Math.floor(Math.random() * (BROW.range + 1)) : Infinity
}
function seatFor(inst, flyer) {
  const isBrow = inst.browIn <= 0 && !inst.taken[BROW_SEAT] && Math.abs(inst.shape.round) < BROW.round
  inst.browIn = isBrow ? Infinity : Math.max(0, inst.browIn - 1)
  return isBrow ? BROW_SEAT : freeSeat(inst, flyer)
}
//
// The nearest to one of the seats free and in sight, so that it does not fly all over him; -1: there is none.
//
function freeSeat(inst, { x, y }) {
  const { spot } = inst
  let best = -1
  let bestFar = Infinity
  for (let i = 0; i < BROW_SEAT; i++) {
    if (!isFreeSeat(inst, i)) continue
    const far = (spot.x - x) ** 2 + (spot.y - y) ** 2
    if (far >= bestFar) continue
    best = i
    bestFar = far
  }
  return best
}
function isFreeSeat(inst, i) {
  return !inst.taken[i] && seenAt(inst, i) === 1
}
//
// Where a seat is now (into `spot`) and how much of what sits there shows.
//
function seenAt({ shape, spot }, i) {
  const { up, round } = SEATS[i]
  return Math.max(0, Math.min(1, Hero.spotRound(shape, up, round, spot) / RIM))
}
function takeSeat(inst, flyer, seat) {
  inst.taken[seat] = true
  flyer.seat = seat
  if (seat === BROW_SEAT) inst.brow = flyer
  else if (inst.brow === flyer) inst.brow = null
  seenAt(inst, seat)
  noteSeat(inst, flyer)
}
function changeSeat(inst, flyer) {
  const seat = freeSeat(inst, flyer)
  if (seat < 0) return false
  inst.taken[flyer.seat] = false
  takeSeat(inst, flyer, seat)
  return true
}
function noteSeat({ spot }, flyer) {
  flyer.seatX = spot.x
  flyer.seatY = spot.y
}
//
// Moved as its seat has moved since the last frame (see RIDE_R).
//
function rideAlong(inst, flyer) {
  const { spot } = inst
  const share = Math.max(0, 1 - Math.hypot(flyer.seatX - flyer.x, flyer.seatY - flyer.y) / RIDE_R)
  flyer.x += (spot.x - flyer.seatX) * share
  flyer.y += (spot.y - flyer.seatY) * share
  noteSeat(inst, flyer)
}
function sitDown(inst, flyer) {
  flyer.seen = seenAt(inst, flyer.seat)
  flyer.x = inst.spot.x
  flyer.y = inst.spot.y
}
//
// Off him: flung as he starts, or lifting off by itself.
//
function leave(inst, flyer, isFlung, out) {
  const dx = flyer.x - inst.shape.x
  const dy = flyer.y - inst.shape.y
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
