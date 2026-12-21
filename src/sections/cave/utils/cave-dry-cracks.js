import * as PolyBatch from '../../../utils/poly-batch.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
//
// Fractal cracks on a withering stalk-eye: each one a branching random
// walk (a crack runs on from a rim of the part, wandering JITTER rad a
// step, and now and then forks: a fork leaves it BRANCH_ANGLE rad off,
// shorter, up to DEPTH levels deep), laid out once per part — in the part's
// own frame, never in the world's —, then drawn every frame mapped onto
// the part as it moves: thin dark lines each over a wider, lighter edge.
// The cracks grow in as it dries: every crack (and fork) has a share of
// the drying at which it begins, and runs out to its full length over the
// GROW share after it — more of them the drier it is.
//
// Two frames: a strip (a stalk, a leaf: `u` 0 … 1 along its midline, `v`
// -1 … 1 across it, an edge to the other, the walk made equal in px by the
// part's aspect: its length over its half width) and a disc (a bulb, an
// eyeball: x, y in the unit disc).
//
const JITTER = 0.9
const BRANCH_ANGLE = 0.55
const BRANCH_ANGLE_RANGE = 0.6
const FIRST_AT_RANGE = 0.45
const FORK_AT = 0.12
const FORK_AT_RANGE = 0.18
const GROW = 0.22
const FORK_LENGTH = 0.62
const FORK_FROM = 0.25
const START_SPREAD = 0.6
const WIDTH_BY_DEPTH = [1, 0.8, 0.6]
const LINE_W = 1
const EDGE_W = 2.2
const EDGE_SHIFT = 0.6
const HALF = 0.5
const POINT_FLOATS = 2
const SCRATCH_POINTS = 24
const scratch = Array.from({ length: SCRATCH_POINTS }, () => ({ x: 0, y: 0 }))
//
// The plans (see create) of a withering plant's parts: its stalk (a strip:
// its `aspect` is the caller's), an eye's bulb and its eyeball.
//
export const STALK_PLAN = { disc: false, roots: 20, steps: 10, step: 1.1, branch: 0.35, depth: 3 }
export const BULB_PLAN = { disc: true, aspect: 1, roots: 5, steps: 8, step: 0.12, branch: 0.25, depth: 2 }
export const BALL_PLAN = { disc: true, aspect: 1, roots: 2, steps: 6, step: 0.1, branch: 0.15, depth: 2 }

/**
 * Lays out the cracks of one part of a stalk-eye.
 * @param {number} seed - Its own seed (the same one always gives the same cracks)
 * @param {Object} plan
 * @param {boolean} plan.disc - The part is a disc (else a strip)
 * @param {number} plan.aspect - A strip: its length over its half width (a disc: 1)
 * @param {number} plan.roots - How many cracks start at its rim
 * @param {number} plan.steps - How many steps the first of a crack has
 * @param {number} plan.step - How long a step is, in half widths (a disc: radii)
 * @param {number} plan.branch - How likely a step is to fork it (0 … 1)
 * @param {number} plan.depth - How many levels of forks there are (1: none)
 * @returns {Array<{pts: Float32Array, at: number, depth: number}>} Cracks: points (u, v pairs), the share of drying they begin at, their fork level
 */
export function create(seed, plan) {
  const rng = createSeededRandom(seed)
  const out = []
  for (let i = 0; i < plan.roots; i++) {
    const start = plan.disc ? discStart(rng) : stripStart(rng)
    grow(rng, plan, out, start, plan.steps, rng() * FIRST_AT_RANGE, 0)
  }
  return out
}

/**
 * Queues a strip's cracks, as far as it has dried, mapped onto its midline
 * (and the width it has there, as addTaperedRibbon takes it).
 * @param {Object} batch - PolyBatch inst
 * @param {Array<Object>} cracks - From create()
 * @param {number} dry - How dry it is (0 … 1)
 * @param {Array<{x: number, y: number}>} line - Its midline, root first
 * @param {number} wBase - Its width at the root
 * @param {number} wTip - Its width at the tip
 * @param {ArrayLike<number>|null} shape - Each midline point's width times this (null: none)
 * @param {Object} dark - Kaplay colour of the cracks
 * @param {Object} light - Kaplay colour of their edge
 */
export function addStrip(batch, cracks, dry, line, wBase, wTip, shape, dark, light) {
  const n = line.length - 1
  for (let c = 0; c < cracks.length; c++) {
    const crack = cracks[c]
    const count = visiblePoints(crack, dry)
    if (count < 2) continue
    for (let j = 0; j < count; j++) mapStrip(crack.pts, j, line, n, wBase, wTip, shape, scratch[j])
    addRun(batch, count, crack.depth, dark, light)
  }
}

/**
 * Queues a disc's cracks, as far as it has dried.
 * @param {Object} batch - PolyBatch inst
 * @param {Array<Object>} cracks - From create()
 * @param {number} dry - How dry it is (0 … 1)
 * @param {number} cx - World X of its middle
 * @param {number} cy - World Y of its middle
 * @param {number} r - Its radius
 * @param {Object} dark - Kaplay colour of the cracks
 * @param {Object} light - Kaplay colour of their edge
 */
export function addDisc(batch, cracks, dry, cx, cy, r, dark, light) {
  for (let c = 0; c < cracks.length; c++) {
    const crack = cracks[c]
    const count = visiblePoints(crack, dry)
    if (count < 2) continue
    for (let j = 0; j < count; j++) {
      const p = scratch[j]
      p.x = cx + crack.pts[j * POINT_FLOATS] * r
      p.y = cy + crack.pts[j * POINT_FLOATS + 1] * r
    }
    addRun(batch, count, crack.depth, dark, light)
  }
}
//
// Where a crack of a strip starts: on one of its two edges, anywhere along
// it.
//
function stripStart(rng) {
  return { u: rng(), v: rng() < HALF ? -1 : 1 }
}
//
// Where a crack of a disc starts: on its rim, anywhere round it.
//
function discStart(rng) {
  const a = rng() * Math.PI * 2
  return { u: Math.cos(a), v: Math.sin(a) }
}
//
// A crack's walk, from (u, v) heading in from the rim (START_SPREAD rad
// off straight in) — its points laid in `out` with the others — and its
// forks, each from a later point, begun later in the drying.
//
function grow(rng, plan, out, start, steps, at, depth) {
  const heading = plan.disc ? Math.atan2(-start.v, -start.u) : (start.v > 0 ? -Math.PI * HALF : Math.PI * HALF)
  walk(rng, plan, out, start, heading + (rng() - HALF) * START_SPREAD * 2, steps, at, depth)
}
function walk(rng, plan, out, start, heading, steps, at, depth) {
  const pts = [start.u, start.v]
  let u = start.u
  let v = start.v
  let a = heading
  const forks = []
  for (let i = 1; i <= steps; i++) {
    a += (rng() - HALF) * JITTER
    u += Math.cos(a) * plan.step / plan.aspect
    v += Math.sin(a) * plan.step
    if (!inside(plan, u, v) || pts.length >= SCRATCH_POINTS * POINT_FLOATS) break
    pts.push(u, v)
    const share = i / steps
    depth + 1 < plan.depth && share >= FORK_FROM && rng() < plan.branch && forks.push({ u, v, a, share })
  }
  if (pts.length < POINT_FLOATS * 2) return
  out.push({ pts: Float32Array.from(pts), at, depth })
  for (const fork of forks) {
    const side = rng() < HALF ? -1 : 1
    const turn = side * (BRANCH_ANGLE + rng() * BRANCH_ANGLE_RANGE)
    const forkAt = at + FORK_AT + rng() * FORK_AT_RANGE
    walk(rng, plan, out, fork, fork.a + turn, Math.max(2, Math.round(steps * FORK_LENGTH * (1 - fork.share * HALF))), forkAt, depth + 1)
  }
}
//
// Whether a point lies on the part (a strip: along it and across it; a
// disc: in the unit circle).
//
function inside(plan, u, v) {
  return plan.disc ? u * u + v * v <= 1 : u >= 0 && u <= 1 && v >= -1 && v <= 1
}
//
// How many of a crack's points are out at this dryness: none before its
// share, all of them GROW later (a crack runs out point by point).
//
function visiblePoints(crack, dry) {
  const total = crack.pts.length / POINT_FLOATS
  const grown = Math.min(1, Math.max(0, (dry - crack.at) / GROW))
  return Math.floor(grown * (total - 1)) + (grown > 0 ? 1 : 0)
}
//
// A strip's crack point `j` mapped onto its midline: u along it (between
// two of its points), v across it, as wide as it is there.
//
function mapStrip(pts, j, line, n, wBase, wTip, shape, out) {
  const u = pts[j * POINT_FLOATS]
  const v = pts[j * POINT_FLOATS + 1]
  const at = u * n
  const i = Math.min(n - 1, Math.floor(at))
  const f = at - i
  const a = line[i]
  const b = line[i + 1]
  const len = Math.hypot(b.x - a.x, b.y - a.y) || 1
  const wide = (wBase + (wTip - wBase) * u) * (shape ? shape[i] + (shape[i + 1] - shape[i]) * f : 1)
  out.x = a.x + (b.x - a.x) * f - (b.y - a.y) / len * v * wide * HALF
  out.y = a.y + (b.y - a.y) * f + (b.x - a.x) / len * v * wide * HALF
}
//
// The run laid in scratch drawn: its lighter edge first (shifted a little
// down and aside, as light catches the lip), then the dark line on it.
//
function addRun(batch, count, depth, dark, light) {
  const w = WIDTH_BY_DEPTH[Math.min(depth, WIDTH_BY_DEPTH.length - 1)]
  for (let j = 1; j < count; j++) PolyBatch.addLine(batch, scratch[j - 1].x + EDGE_SHIFT, scratch[j - 1].y + EDGE_SHIFT, scratch[j].x + EDGE_SHIFT, scratch[j].y + EDGE_SHIFT, EDGE_W * w, light)
  for (let j = 1; j < count; j++) PolyBatch.addLine(batch, scratch[j - 1].x, scratch[j - 1].y, scratch[j].x, scratch[j].y, LINE_W * w, dark)
}
