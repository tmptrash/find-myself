import { CAVE_CFG } from '../cfg.js'
import * as Ground from './cave-ground.js'
import * as Layout from './cave-layout.js'
//
// The floors the burrows' animals walk (cave-eco.js): the tops of the
// soil the two corridors under the lake hall are made of (CAVE_CFG.eco
// .floors: platform ids), each read once per page off its platform's own
// line and kept as plain arrays — never read off a canvas at run time.
// A floor: its platform, its index, the span an animal may walk (x1..x2:
// EDGE_IN px in from a free end, where the soil drops into a shaft, and
// WALL_IN px off a wall's broken face over the FOOT_BAND px a body stands
// up from the soil — and short of where the soil curves up into a wall
// steeper than FOOT_RISE px over FOOT_RUN px: a body walking up there
// would stand in the rock), and every STEP px of that span the line a body
// rides (`walk`: the hero's own walking line, smoothed) and the soil's
// very top (`top`: with its small stones — where a foot is put).
// A tremor of the ground is felt only on the floor it was made on: a
// stone hanging in the air is no floor (floorOf: -1), so nothing made on
// it reaches the soil.
// The pool in the chamber's pocket (Layout.POCKET_POOL) lies on its floor:
// every column of it whose soil's top as drawn (not the floor's own top,
// held at its end short of the wall) lies more than POOL_DEEP px under its
// level is water (poolSpan), which nothing of the floor walks into. So is
// the depths' pool (Layout.GLOW_POOL) once it is clear.
//
const STEP = 2
const EDGE_IN = 16
const WALL_IN = 14
const FOOT_RUN = 8
const FOOT_RISE = 8
const FOOT_BAND = 16
const SLOPE_SPAN = 6
const POOL_DEEP = 1
//
// A floor along a drawn ground (along): the line a body rides over it is
// the ground's upper edge within RIDE_SPAN px either way, eased over as
// much again — it glides over the moss's tufts and up over a stone, never
// into it.
//
const RIDE_SPAN = 12
const FLAT_ID = 'flat'
let floors = null
const pools = new Map()
const NO_SPANS = []
const POOLS = [Layout.POCKET_POOL, { ...Layout.GLOW_POOL, level: Layout.GLOW_POOL.y }, ...Layout.DEN_WATERS]

/**
 * The floors (built once per page).
 * @returns {Array<{i: number, id: string, p: Object, x1: number, x2: number, walk: Float32Array, top: Float32Array}>}
 */
export function get() {
  floors ??= CAVE_CFG.eco.floors.map(build)
  return floors
}

/**
 * A floor of its own along a drawn ground from x1 to x2 — no platform, no
 * cave round it (the ready screen's moss and stones: its newt walks it as
 * a bare floor): its top the ground as given, the line a body rides its
 * upper edge, eased (see RIDE_SPAN).
 * @param {number} x1 - World X of its left end
 * @param {number} x2 - World X of its right end
 * @param {(x: number) => number} at - The ground's world Y at a world X
 * @returns {{i: number, id: string, p: null, x1: number, x2: number, walk: Float32Array, top: Float32Array}}
 */
export function along(x1, x2, at) {
  const count = Math.floor((x2 - x1) / STEP) + 1
  const reach = Math.round(RIDE_SPAN / STEP)
  const top = new Float32Array(count)
  const high = new Float32Array(count)
  const walk = new Float32Array(count)
  for (let n = 0; n < count; n++) top[n] = at(x1 + n * STEP)
  for (let n = 0; n < count; n++) high[n] = edgeOf(top, n, reach)
  for (let n = 0; n < count; n++) walk[n] = meanOf(high, n, reach)
  return { i: 0, id: FLAT_ID, p: null, x1, x2, walk, top }
}

/**
 * The line a body rides on a floor at X (held at the span's ends).
 * @param {Object} f - Floor
 * @param {number} x - World X
 * @returns {number} World Y
 */
export function walkY(f, x) {
  return lineAt(f, f.walk, x)
}

/**
 * The soil's very top on a floor at X (held at the span's ends).
 * @param {Object} f - Floor
 * @param {number} x - World X
 * @returns {number} World Y
 */
export function topY(f, x) {
  return lineAt(f, f.top, x)
}

/**
 * How steeply a floor's walking line runs at X: its rise in px per px to
 * the right (below 0: it climbs to the right).
 * @param {Object} f - Floor
 * @param {number} x - World X
 * @returns {number}
 */
export function slope(f, x) {
  return (walkY(f, x + SLOPE_SPAN) - walkY(f, x - SLOPE_SPAN)) / (SLOPE_SPAN * 2)
}

/**
 * The water along a floor nearest an X on it (each water's first and last column, found once):
 * the pocket's, the last hall's two, and the depths' once its poison is gone (`glowSafe`: red, it
 * is no water to wade but death — Woodlouse.inGlowPool); null on a floor with none.
 * @param {Object} f - Floor
 * @param {number} x - World X
 * @returns {{x1: number, x2: number}|null}
 */
export function poolSpan(f, x) {
  let best = null
  for (const span of spansOf(f)) best = !best || offSpan(span, x) < offSpan(best, x) ? span : best
  return best
}

/**
 * Whether a floor's waters are too deep for a woodlouse to wade: what falls in drowns.
 * @param {Object} f - Floor
 * @returns {boolean}
 */
export function isDeep(f) {
  return f.id === Layout.POCKET_POOL.on || f.id === Layout.DEN_FLOOR
}

/**
 * A step along a floor stopped `shore` px short of the pool's water
 * (poolSpan) on the side `from` is on; one from in the water or at its
 * edge goes where it goes.
 * @param {Object} f - Floor
 * @param {number} from - World X it steps from
 * @param {number} to - World X it would step to
 * @param {number} shore - How far short of the water (px)
 * @returns {number} World X
 */
export function dryStep(f, from, to, shore) {
  let x = to
  for (const span of spansOf(f)) {
    if (from <= span.x1 - shore) x = Math.min(x, span.x1 - shore)
    else if (from >= span.x2 + shore) x = Math.max(x, span.x2 + shore)
  }
  return x
}

/**
 * Where an animal on a floor may walk to: a spot held short of the pool's
 * water as dryStep holds it — for one in the water or at its edge, out of
 * it: its nearer shore that lies on the floor (else the other).
 * @param {Object} f - Floor
 * @param {number} from - World X of the animal
 * @param {number} x - World X it would go to
 * @param {number} shore - How far short of the water (px)
 * @returns {number} World X
 */
export function dryGoal(f, from, x, shore) {
  const span = poolSpan(f, from)
  if (!span || from <= span.x1 - shore || from >= span.x2 + shore) return dryStep(f, from, x, shore)
  const left = span.x1 - shore
  const right = span.x2 + shore
  const near = from - span.x1 < span.x2 - from ? left : right
  const far = near === left ? right : left
  return near >= f.x1 && near <= f.x2 ? near : far
}

/**
 * The index of the floor a platform is (what the hero stands on, by its
 * id): -1 for anything that is no floor — a stone hanging in the air, a
 * creature's back, nothing.
 * @param {string|undefined} id - Platform id
 * @returns {number}
 */
export function floorOf(id) {
  return get().findIndex(f => f.id === id)
}

/**
 * The floor whose top lies nearest under a point (a thing that fell off a
 * ledge lands on it): the highest one at that X at or below `y - up`.
 * @param {number} x - World X
 * @param {number} y - World Y
 * @param {number} up - How far over the point a floor may still lie (px)
 * @returns {Object|null} Floor
 */
export function under(x, y, up) {
  let best = null
  let bestY = Infinity
  const all = get()
  for (let i = 0; i < all.length; i++) {
    const f = all[i]
    if (x < f.x1 || x > f.x2) continue
    const fy = walkY(f, x)
    if (fy < y - up || fy >= bestY) continue
    best = f
    bestY = fy
  }
  return best
}

/**
 * The floor whose top a point lies on (within `reach` px up or down): a
 * hold of the climber's hand, a spot something stands on.
 * @param {number} x - World X
 * @param {number} y - World Y
 * @param {number} reach - Px
 * @param {number} [slack=0] - How far past a floor's span the point may lie along it (px: the strip by its ends no animal walks)
 * @returns {number} Floor index, -1 for none
 */
export function near(x, y, reach, slack = 0) {
  const all = get()
  for (let i = 0; i < all.length; i++) {
    const f = all[i]
    if (x >= f.x1 - slack && x <= f.x2 + slack && Math.abs(walkY(f, x) - y) <= reach) return i
  }
  return -1
}
//
// A floor read off its platform: the span where the hero's walking line
// exists, drawn in from its free ends and the walls, and both lines every
// STEP px of it.
//
function build(id, i) {
  const p = Layout.PLATFORMS.find(q => q.id === id)
  const own = Layout.FLOOR_SPANS[id] ?? p
  let x1 = Math.max(own.x1, Layout.WALL_COLLIDE_W + WALL_IN)
  let x2 = Math.min(own.x2, Layout.WORLD_W - Layout.WALL_COLLIDE_W - WALL_IN)
  while (x1 < x2 && Ground.walkOn(p, x1) === null) x1 += STEP
  while (x2 > x1 && Ground.walkOn(p, x2) === null) x2 -= STEP
  while (x1 < x2 && isWallFoot(p, x1, 1)) x1 += STEP
  while (x2 > x1 && isWallFoot(p, x2, -1)) x2 -= STEP
  x1 += p.x1 > 0 ? EDGE_IN : 0
  x2 -= p.x2 < Layout.WORLD_W ? EDGE_IN : 0
  const count = Math.floor((x2 - x1) / STEP) + 1
  const walk = new Float32Array(count)
  const top = new Float32Array(count)
  for (let n = 0; n < count; n++) {
    const x = x1 + n * STEP
    top[n] = Ground.topAt(p, x)
    walk[n] = Ground.walkOn(p, x) ?? top[n]
  }
  return { i, id, p, x1, x2, walk, top }
}
//
// X at a wall's foot (the wall on the far side from `inward`, 1: to the
// right): within WALL_IN px of its face (or past it), or the soil there
// curving up into it — higher than FOOT_RUN px further in by more than
// FOOT_RISE px.
//
function isWallFoot(p, x, inward) {
  const top = Ground.topAt(p, x)
  const face = Layout.wallFaceOver(-inward, top - FOOT_BAND, top)
  return (face - x) * inward > -WALL_IN || Ground.topAt(p, x + inward * FOOT_RUN) - top > FOOT_RISE
}
//
// The highest (least Y) of a line's samples within `reach` of n.
//
function edgeOf(line, n, reach) {
  let y = Infinity
  for (let i = Math.max(0, n - reach); i <= Math.min(line.length - 1, n + reach); i++) y = Math.min(y, line[i])
  return y
}
//
// The mean of a line's samples within `reach` of n.
//
function meanOf(line, n, reach) {
  let sum = 0
  let count = 0
  for (let i = Math.max(0, n - reach); i <= Math.min(line.length - 1, n + reach); i++) {
    sum += line[i]
    count++
  }
  return sum / count
}
//
// A floor's line at X, eased between its two nearest samples.
//
function lineAt(f, line, x) {
  const at = Math.max(0, Math.min(line.length - 1, (x - f.x1) / STEP))
  const n = Math.min(line.length - 2, Math.floor(at))
  return line[n] + (line[n + 1] - line[n]) * (at - n)
}
//
// The spans of the waters on a floor (see poolSpan), and how far an X lies off one (0: in it).
//
function spansOf(f) {
  if (f.id === Layout.GLOW_POOL.on && !f.glowSafe) return NO_SPANS
  pools.has(f.id) || pools.set(f.id, POOLS.filter(pool => pool.on === f.id).map(pool => spanOf(f, pool)).filter(Boolean))
  return pools.get(f.id)
}
function spanOf(f, pool) {
  let x1 = Infinity
  let x2 = -Infinity
  for (let x = Math.floor(pool.x1); x <= pool.x2; x++) {
    if (Ground.topAt(f.p, x) - pool.level <= POOL_DEEP) continue
    x1 = Math.min(x1, x)
    x2 = Math.max(x2, x)
  }
  return x1 <= x2 ? { x1, x2 } : null
}
function offSpan(span, x) {
  return Math.max(span.x1 - x, x - span.x2, 0)
}
