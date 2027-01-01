import * as TreeBird from './forest-tree-bird.js'
import { forestTreeAppleAt } from './forest-tree-fruit.js'
//
// How a little green bird (components/tree-birds.js) pecks a ripe apple on the tree, as tits do: it goes over from its branch, hangs in the air
// beside the apple, its wings beating, and throws its head at it a few times, with a little rest to swallow after each; then it is off to a tree again.
// It is steered like a hunt for flies (forest-bird-hunt.js) and has the same functions.
//
// BESIDE: how far from the apple's skin the tip of its beak is as it hangs there, how much higher than the apple's middle (px). NEXT: another apple
// so near (px) leaves it no room on that side.
//
const BESIDE = { off: 4, up: 1 }
const NEXT = { x: 50, y: 20 }
const VIEW_IN = 30
//
// So often they come back to an apple that has been pecked already, as birds do to a fruit once open.
//
const BACK = 0.65
//
// PACE (px/s): on the way; nearing the place, `near` for every px it is off. TURN: how fast its speed bends (1/s): on the way, by the apple, in a peck.
// THERE: so near its place (px) it begins; BY: so near the apple it turns to it. LASTS: it gives up after so long (s).
//
const PACE = { way: 215, near: 5 }
const TURN = { way: 3.6, by: 9, peck: 26 }
const THERE = 4
const BY = 46
const LASTS = 14
//
// PECK: `lasts` s, the beak in the apple `hits` s after it began, the body thrown `reach` px at it; `least` of them or up to `more` more, `rest`
// s between them. CHEW: as it swallows its beak goes open `times` times by `open`, over `lasts` s.
//
const PECK = { lasts: 0.19, hits: 0.09, reach: 7, least: 3, more: 2, rest: { least: 0.42, range: 0.4 }, first: 0.3 }
const CHEW = { lasts: 0.34, times: 2, open: 0.4 }
const ROUND = 30
const LEAST = 0.001
const tip = { x: 0, y: 0 }
const at = { x: 0, y: 0 }

/**
 * Picks an apple to peck, one that is seen, and the side to hang at.
 * @param {Array<Object>} ripe - The ripe apples on the tree (tree fruit spots)
 * @param {{x1: number, x2: number}|null} view - The world X span that shows
 * @param {(x: number, y: number) => boolean} mayBe - Whether a bird may go to a point
 * @returns {{apple: Object, side: number}|null} The apple, the side of it (-1 or 1)
 */
export function pick(ripe, view, mayBe) {
  const free = ripe.filter(({ x, y }) => view && x > view.x1 + VIEW_IN && x < view.x2 - VIEW_IN && mayBe(x, y))
    .flatMap(apple => [-1, 1].filter(side => hasRoom(ripe, apple, side)).map(side => ({ apple, side })))
  const open = free.filter(({ apple }) => apple.dents)
  const from = open.length && Math.random() < BACK ? open : free
  return from[Math.floor(Math.random() * from.length)] ?? null
}

/**
 * A bird's visit to an apple, from the moment it leaves its branch.
 * @param {{apple: Object, side: number}} picked - What it goes for (pick)
 * @returns {Object} Visit: `vx`, `vy`, its speed (px/s); `gape`, how wide its beak is open; `peck`, how far its head is thrown forward (0 … 1)
 */
export function create({ apple, side }) {
  return { apple, side, vx: 0, vy: 0, left: LASTS, pecks: PECK.least + Math.floor(Math.random() * (PECK.more + 1)), rest: PECK.first, isThere: false, pecked: null, chew: 0, gape: 0, peck: 0 }
}

/**
 * Flies it on, pecking once it is there.
 * @param {Object} visit - Visit
 * @param {{onPeck: (apple: Object, x: number, y: number, side: number) => void}} apples - Told of every peck: where the beak is, at which side of the apple
 * @param {{x: number, y: number, way: number, pose: Object}} bird - Tree bird; its x and y are moved on
 * @param {number} dt - Frame delta
 * @returns {boolean} Whether it goes on (false: it has had enough, or the apple is off the tree)
 */
export function onUpdate(visit, apples, bird, dt) {
  const { apple, side } = visit
  visit.left -= dt
  visit.chew = Math.max(0, visit.chew - dt)
  TreeBird.beakTip(bird.pose, tip)
  forestTreeAppleAt(apple, at)
  const lunge = Math.sin((visit.pecked ?? 0) / PECK.lasts * Math.PI) * PECK.reach
  const dx = at.x + side * (apple.r + BESIDE.off - lunge) - tip.x
  const dy = at.y - BESIDE.up - tip.y
  const far = Math.max(LEAST, Math.hypot(dx, dy))
  far < THERE && bird.way === -side && (visit.isThere = true)
  const pace = Math.min(PACE.way, far * PACE.near * (visit.pecked === null ? 1 : 2))
  steer(visit, dx / far * pace, dy / far * pace, visit.pecked !== null ? TURN.peck : far < BY ? TURN.by : TURN.way, dt)
  bird.x += visit.vx * dt
  bird.y += visit.vy * dt
  visit.isNear = far < BY
  visit.isThere && peck(visit, apples, dt)
  visit.gape = visit.chew ? Math.abs(Math.sin(visit.chew / CHEW.lasts * CHEW.times * Math.PI)) * CHEW.open : 0
  return apple.attached && visit.left > 0 && (visit.pecks > 0 || visit.pecked !== null || visit.chew > 0)
}

/**
 * Whether it is to turn round: by the apple to it, on the way as it flies.
 * @param {Object} visit - Visit
 * @param {number} way - Which way it is turned: -1 or 1
 * @returns {boolean}
 */
export function isToTurn({ vx, side, isNear }, way) {
  return isNear ? way === side : vx * way < -ROUND
}
//
// Its head thrown forward and back, the beak in the apple on the way; then it swallows and rests.
//
function peck(visit, apples, dt) {
  if (visit.pecked === null) {
    visit.rest -= dt
    visit.rest <= 0 && visit.pecks > 0 && (visit.pecked = 0)
    return
  }
  const was = visit.pecked
  visit.pecked += dt
  visit.peck = Math.sin(Math.min(1, visit.pecked / PECK.lasts) * Math.PI)
  was < PECK.hits && visit.pecked >= PECK.hits && apples.onPeck(visit.apple, at.x + visit.side * visit.apple.r, at.y, visit.side)
  if (visit.pecked < PECK.lasts) return
  visit.pecked = null
  visit.peck = 0
  visit.pecks--
  visit.rest = PECK.rest.least + Math.random() * PECK.rest.range
  visit.chew = CHEW.lasts
}
function hasRoom(ripe, apple, side) {
  return !ripe.some(other => other !== apple && Math.abs(other.y - apple.y) < NEXT.y && (other.x - apple.x) * side > 0 && (other.x - apple.x) * side < NEXT.x)
}
function steer(visit, vx, vy, rate, dt) {
  const share = 1 - Math.exp(-rate * dt)
  visit.vx += (vx - visit.vx) * share
  visit.vy += (vy - visit.vy) * share
}
