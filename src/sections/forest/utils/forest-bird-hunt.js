import * as Fireflies from './forest-fireflies.js'
import * as TreeBird from './forest-tree-bird.js'
//
// How a little green bird (components/tree-birds.js) hunts the flies on the wing, as flycatchers do: it goes over from its branch to
// one of their swarms, darts at a fly with its beak open and snaps at it. Some it gets, some dodge; past each it swings round in a loop to the
// next one, and after a couple of them it is off to a tree again. It is steered there: it has a speed, and bends it to where it wants to go.
//
// No fly within CLEAR px of its swarm's lowest edge is hunted (the bird would be in the water, the wood); one out of the view, or within
// VIEW_IN px of its edge, only while there is none in it.
//
const CLEAR = 26
const VIEW_IN = 40
//
// MEAL: how many it means to eat, how many snaps (`tries`) and how long (s) it has for it at the most, at the swarm.
//
const MEAL = { least: 2, more: 0.45, tries: 6, lasts: 9 }
//
// PACE (px/s): on the way there, at the flies, nearing one (`slow` and `near` more for every px it is off). TURN: how fast its speed bends (1/s).
//
const PACE = { way: 235, chase: 165, slow: 55, near: 2.6 }
const TURN = { way: 3.2, chase: 6.5 }
const AT_SWARM = 130
//
// SNAP: with the tip of its beak within `near` px of a fly it snaps; that one is caught at `odds` (the third miss in a row there is not),
// else it darts off at DODGE px/s. The beak opens from `opens` px on, and is shut `shuts` s after. Then it flies on for PAST.lasts s, rising at PAST.up px/s.
//
const SNAP = { near: 6, odds: 0.58, misses: 2, opens: 46, shuts: 0.07 }
const DODGE = 170
const PAST = { lasts: 0.38, up: 75, keep: 0.8 }
//
// Chewing: CHEW.times little bites of CHEW.open, CHEW.lasts s in all.
//
const CHEW = { lasts: 0.45, times: 2, open: 0.35 }
//
// It turns round once it flies the other way faster than ROUND px/s.
//
const ROUND = 30
const LEAST = 0.001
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
 * @returns {Object} Hunt: `vx`, `vy`, its speed (px/s); `gape`, how wide its beak is open
 */
export function create(prey) {
  return { role: prey.role, prey, vx: 0, vy: 0, wants: MEAL.least + Number(Math.random() < MEAL.more), eaten: 0, tries: 0, misses: 0, left: MEAL.lasts, past: 0, chew: 0, shut: 0, gape: 0, isThere: false }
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
  hunt.shut = Math.max(0, hunt.shut - dt)
  hunt.isThere && (hunt.left -= dt)
  if (!hunt.past && !isHuntable(flies, hunt.prey)) hunt.prey = nextPrey(hunt, flies)
  if (hunt.past) flyPast(hunt, dt)
  else hunt.prey ? flyAt(hunt, dt) : steer(hunt, 0, 0, TURN.way, dt)
  bird.x += hunt.vx * dt
  bird.y += hunt.vy * dt
  hunt.gape = gapeOf(hunt)
  return hunt.past > 0 || (Boolean(hunt.prey) && hunt.eaten < hunt.wants && hunt.tries < MEAL.tries && hunt.left > 0)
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
// Bends its speed to the fly, the slower the nearer; at it, it snaps.
//
function flyAt(hunt, dt) {
  const dx = hunt.prey.x - tip.x
  const dy = hunt.prey.y - tip.y
  const far = Math.hypot(dx, dy)
  far < AT_SWARM && (hunt.isThere = true)
  if (far < SNAP.near) return snap(hunt)
  const pace = Math.min(hunt.isThere ? PACE.chase : PACE.way, PACE.slow + far * PACE.near)
  steer(hunt, dx / far * pace, dy / far * pace, hunt.isThere ? TURN.chase : TURN.way, dt)
}
function snap(hunt) {
  const { prey, vx, vy } = hunt
  hunt.tries++
  hunt.past = PAST.lasts
  hunt.shut = SNAP.shuts
  if (Math.random() < SNAP.odds || hunt.misses >= SNAP.misses) {
    Fireflies.catchForestMidge(prey)
    hunt.eaten++
    hunt.misses = 0
    hunt.chew = CHEW.lasts
    return
  }
  //
  // It darts aside, across the bird's way.
  //
  hunt.misses++
  const pace = Math.max(LEAST, Math.hypot(vx, vy))
  const side = Math.random() < 0.5 ? -1 : 1
  Fireflies.flingForestMidge(prey, -vy / pace * side * DODGE, vx / pace * side * DODGE)
}
function flyPast(hunt, dt) {
  steer(hunt, Math.sign(hunt.vx) * PACE.chase * PAST.keep, -PAST.up, TURN.way, dt)
  if (hunt.past <= dt) hunt.prey = null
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
function gapeOf({ prey, past, chew, shut }) {
  if (chew) return shut ? 0 : Math.abs(Math.sin(chew / CHEW.lasts * CHEW.times * Math.PI)) * CHEW.open
  if (past || !prey) return 0
  return Math.max(0, 1 - Math.hypot(prey.x - tip.x, prey.y - tip.y) / SNAP.opens)
}
