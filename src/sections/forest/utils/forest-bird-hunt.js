import * as Fireflies from './forest-fireflies.js'
import * as TreeBird from './forest-tree-bird.js'
//
// How a little green bird (components/tree-birds.js) hunts the flies on the wing, as flycatchers do: it goes over from its branch to
// one of their swarms, picks a fly and chases it in sharp dashes. The fly sees it coming and gives way in a soft bend, gathering pace and losing it by and by, never at once; the bird shoots past, stops short, wheels round and
// is after that same one again, until it has pecked it: then the fly is gone. After a couple of them it is off to a tree again. It is steered there:
// it has a speed, and bends it to where it wants to go.
//
// No fly within CLEAR px of its swarm's lowest edge is hunted (the bird would be in the water, the wood); one out of the view, or within
// VIEW_IN px of its edge, only while there is none in it.
//
const CLEAR = 26
const VIEW_IN = 40
//
// MEAL: how many it means to eat, and how long (s) it has for it at the most, at the swarm.
//
const MEAL = { least: 2, more: 0.45, lasts: 11 }
//
// PACE (px/s): on the way there, dashing after a fly, nearing one (`slow` and `near` more for every px it is off). TURN: how fast its speed
// bends (1/s): on the way, in a chase, as it stops short, and at a fly that gets away no more.
//
const PACE = { way: 235, chase: 350, slow: 95, near: 6 }
const TURN = { way: 3.2, chase: 12, stop: 20, last: 17 }
const AT_SWARM = 130
//
// DODGE: with the beak within `near` px of it a fly gives way for `lasts` s, at `pace` px/s once it has gathered it (`gathers`, 1/s), its way bent by `bends` rad/s
// all along, and it never turns faster than `turns` rad/s: it flies in curves; then it loses it, `tires` a second. It does so `least` times or up to
// `more` more; the bird stops short for `stop` s then. Every `last` s of a chase it has one dodge less in it. ROOM: it turns
// back from its swarm's edges this near to them (px; no more than ROOM_SHARE of the swarm's room). RISE: how fast one that has got too low goes up (px/s).
//
const DODGE = { near: 52, pace: 215, gathers: 4, lasts: 0.6, bends: 1.6, turns: 3.4, slow: 25, tires: 2, least: 1, more: 2, stop: 0.16, last: 1.9 }
const ROOM = 90
const ROOM_SHARE = 0.34
const SOFT = 40
const RISE = 90
//
// PECK: with the tip of its beak within `near` px of a fly that is at its end it pecks for `lasts` s; `eats` s after it began the fly is gone.
// The beak opens from `opens` px on. Then it flies on for PAST.lasts s, rising at PAST.up px/s.
//
const PECK = { near: 7, lasts: 0.15, eats: 0.06, opens: 46 }
const PAST = { lasts: 0.2, up: 60, pace: 130 }
//
// Chewing: CHEW.times little bites of CHEW.open, CHEW.lasts s in all.
//
const CHEW = { lasts: 0.45, times: 2, open: 0.35 }
//
// It turns round once it flies the other way faster than ROUND px/s.
//
const ROUND = 30
const LEAST = 0.001
//
// How far on along the bird's way a fly gives way, for each px aside.
//
const ALONG = 0.8
const tip = { x: 0, y: 0 }

/**
 * Picks the swarm to go to: a fly of it.
 * @param {Object|null} flies - Midges controller (forest-fireflies.js)
 * @param {{x1: number, x2: number}|null} view - The world X span that shows
 * @param {(x: number, y: number) => boolean} mayBe - Whether a bird may go to a point
 * @returns {Object|null} Fly
 */
export function pickPrey(flies, view, mayBe) {
  if (!flies || flies.hidden) return null
  const free = flies.midges.filter(fly => isHuntable(flies, fly) && mayBe(fly.x, fly.y))
  const seen = free.filter(({ x }) => view && x > view.x1 + VIEW_IN && x < view.x2 - VIEW_IN)
  const among = seen.length ? seen : free
  return among[Math.floor(Math.random() * among.length)] ?? null
}

/**
 * A bird's hunt, from the moment it leaves its branch.
 * @param {Object} prey - The fly it goes for (pickPrey)
 * @returns {Object} Hunt: `vx`, `vy`, its speed (px/s); `gape`, how wide its beak is open; `peck`, how far its head is thrown forward in a peck (0 … 1)
 */
export function create(prey) {
  return { role: prey.role, prey, vx: 0, vy: 0, wants: MEAL.least + Number(Math.random() < MEAL.more), eaten: 0, left: MEAL.lasts, dodges: dodgesOf(), veer: { way: 0, pace: 0, rise: 0, wants: 0, bend: 0, left: 0 }, chased: 0, stop: 0, pecked: null, past: 0, chew: 0, gape: 0, peck: 0, isThere: false }
}

/**
 * Flies it on, snapping at what it gets to.
 * @param {Object} hunt - Hunt
 * @param {Object} flies - Midges controller
 * @param {{x: number, y: number, way: number, turnT: number, pose: Object}} bird - Tree bird; its x and y are moved on
 * @param {number} dt - Frame delta
 * @returns {boolean} Whether it goes on (false: it has had enough, or there is nothing more to catch)
 */
export function onUpdate(hunt, flies, bird, dt) {
  TreeBird.beakTip(bird.pose, tip)
  hunt.past = Math.max(0, hunt.past - dt)
  hunt.chew = Math.max(0, hunt.chew - dt)
  hunt.stop = Math.max(0, hunt.stop - dt)
  hunt.isThere && (hunt.left -= dt)
  if (!hunt.past && !(hunt.prey && Fireflies.isForestMidgeFree(hunt.prey))) chooseNext(hunt, flies)
  if (hunt.past) steer(hunt, Math.sign(hunt.vx) * PAST.pace, -PAST.up, TURN.way, dt)
  else if (hunt.prey) chase(hunt, flies.bands[hunt.role], dt)
  else steer(hunt, 0, 0, TURN.way, dt)
  bird.x += hunt.vx * dt
  bird.y += hunt.vy * dt
  hunt.pecked !== null && peck(hunt, dt)
  hunt.gape = gapeOf(hunt)
  return hunt.past > 0 || hunt.pecked !== null || (Boolean(hunt.prey) && hunt.eaten < hunt.wants && hunt.left > 0)
}

/**
 * Whether it flies the other way than it is turned.
 * @param {Object} hunt - Hunt
 * @param {number} way - Which way it is turned: -1 or 1
 * @returns {boolean}
 */
export function isToTurn({ vx }, way) {
  return vx * way < -ROUND
}
//
// After the fly: a dash, slower only right at it. The fly gives way before its beak, and the bird stops short; once the fly has no
// more of that in it, it is pecked.
//
function chase(hunt, band, dt) {
  flee(hunt, band, dt)
  const dx = hunt.prey.x - tip.x
  const dy = hunt.prey.y - tip.y
  const far = Math.max(LEAST, Math.hypot(dx, dy))
  far < AT_SWARM && (hunt.isThere = true)
  if (!hunt.isThere) return steer(hunt, dx / far * PACE.way, dy / far * PACE.way, TURN.way, dt)
  hunt.chased += dt
  if (hunt.stop) return steer(hunt, 0, 0, TURN.stop, dt)
  const dodges = hunt.dodges - Math.floor(hunt.chased / DODGE.last)
  if (dodges > 0 && far < DODGE.near && !hunt.veer.left) return dodge(hunt)
  if (dodges <= 0 && far < PECK.near && hunt.pecked === null) hunt.pecked = 0
  const pace = Math.min(PACE.chase, PACE.slow + far * PACE.near)
  steer(hunt, dx / far * pace, dy / far * pace, dodges > 0 ? TURN.chase : TURN.last, dt)
}
//
// The fly sets off across the bird's way, a little on along it, to the side it flies to already, and bends farther round to it. One that hangs
// there (under `slow` px/s) goes right that way.
//
function dodge(hunt) {
  const { veer, vx, vy } = hunt
  const isMoving = veer.pace > DODGE.slow
  const side = isMoving ? Math.sign(vx * Math.sin(veer.way) - vy * Math.cos(veer.way)) || 1 : Math.random() < 0.5 ? -1 : 1
  veer.wants = Math.atan2(vy * ALONG + vx * side, vx * ALONG - vy * side)
  veer.bend = side * DODGE.bends
  veer.left = DODGE.lasts
  isMoving || (veer.way = veer.wants)
  hunt.dodges--
  hunt.stop = DODGE.stop
}
//
// A way that would take the fly out of its swarm's room is turned back.
//
function inward(at, from, to, way) {
  const room = Math.min(ROOM, (to - from) * ROOM_SHARE)
  if (at < from + room) return Math.abs(way)
  return at > to - room ? -Math.abs(way) : way
}
//
// The fly flies on in a curve: faster and faster while it gives way, slower and slower after that. One that gets too low as it is chased is brought up again.
//
function flee({ prey, veer }, band, dt) {
  const isAway = veer.left > 0
  veer.left = Math.max(0, veer.left - dt)
  veer.wants += isAway ? veer.bend * dt : 0
  const wantX = inward(prey.x, band.minX, band.maxX, Math.cos(veer.wants))
  const wantY = inward(prey.y, band.minY, band.maxY - CLEAR, Math.sin(veer.wants))
  const off = Math.atan2(wantY, wantX) - veer.way
  const most = DODGE.turns * dt
  veer.way += Math.max(-most, Math.min(most, Math.atan2(Math.sin(off), Math.cos(off))))
  veer.pace += ((isAway ? DODGE.pace : 0) - veer.pace) * (1 - Math.exp(-(isAway ? DODGE.gathers : DODGE.tires) * dt))
  veer.rise += ((prey.y > band.maxY - CLEAR ? RISE : 0) - veer.rise) * (1 - Math.exp(-DODGE.gathers * dt))
  Fireflies.moveForestMidge(prey, slowed(prey.x, band.minX, band.maxX, Math.cos(veer.way) * veer.pace) * dt, slowed(prey.y, band.minY, band.maxY, Math.sin(veer.way) * veer.pace - veer.rise) * dt)
}
//
// What is left of a pace towards an edge of its swarm's room, the less the nearer that is (from SOFT px on): it never comes up against it as against a wall.
//
function slowed(at, from, to, pace) {
  const left = pace < 0 ? at - from : to - at
  return pace * Math.max(0, Math.min(1, left / SOFT))
}
//
// The peck: its head thrown forward and back; the fly goes as it is there.
//
function peck(hunt, dt) {
  const was = hunt.pecked
  hunt.pecked += dt
  hunt.peck = Math.sin(Math.min(1, hunt.pecked / PECK.lasts) * Math.PI)
  if (was < PECK.eats && hunt.pecked >= PECK.eats) {
    Fireflies.catchForestMidge(hunt.prey)
    hunt.eaten++
    hunt.prey = null
    hunt.past = PAST.lasts
    hunt.chew = CHEW.lasts
  }
  if (hunt.pecked < PECK.lasts) return
  hunt.pecked = null
  hunt.peck = 0
}
function chooseNext(hunt, flies) {
  hunt.prey = nextPrey(hunt, flies)
  hunt.pecked = null
  hunt.peck = 0
  hunt.chased = hunt.veer.left = hunt.veer.pace = hunt.veer.rise = 0
  hunt.dodges = dodgesOf()
}
function dodgesOf() {
  return DODGE.least + Math.floor(Math.random() * (DODGE.more + 1))
}
function steer(hunt, vx, vy, rate, dt) {
  const share = 1 - Math.exp(-rate * dt)
  hunt.vx += (vx - hunt.vx) * share
  hunt.vy += (vy - hunt.vy) * share
}
//
// The next fly of the same swarm: the nearest, those behind it counting as farther.
//
function nextPrey(hunt, flies) {
  let best = null
  let least = Infinity
  flies.midges.forEach(fly => {
    if (fly.role !== hunt.role || !isHuntable(flies, fly)) return
    const far = Math.hypot(fly.x - tip.x, fly.y - tip.y) * ((fly.x - tip.x) * hunt.vx < 0 ? 2 : 1)
    if (far >= least) return
    least = far
    best = fly
  })
  return best
}
function isHuntable(flies, fly) {
  return Boolean(fly) && Fireflies.isForestMidgeFree(fly) && fly.y < flies.bands[fly.role].maxY - CLEAR
}
function gapeOf({ prey, past, chew }) {
  if (chew) return Math.abs(Math.sin(chew / CHEW.lasts * CHEW.times * Math.PI)) * CHEW.open
  if (past || !prey) return 0
  return Math.max(0, 1 - Math.hypot(prey.x - tip.x, prey.y - tip.y) / PECK.opens)
}
