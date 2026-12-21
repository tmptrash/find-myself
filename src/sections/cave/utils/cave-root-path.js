//
// The ways the cave's roots take through the soil (cave-root-growth.js
// grows and paints them, cave-stalk-roots.js lays the network): paths of
// points {x, y, s, …} with no corner in them. A path is laid out again in
// even steps of STEP px (even), its corners worked out of it (soften): where
// it turns more than BEND_MOST rad over BEND_RUN px it is eased — its points
// there, and SPREAD more either side, drawn toward their neighbours — again
// and again (PASSES times at the most) till it bends no harder than that,
// never out of the soil it lies in. One root runs out of another, or into
// it, as roots do: along it first, then away by degrees (leave, enter — a
// curve from a point of the other's middle line, the way that runs, to a
// point of its own; its handles HANDLE of the way between them).
//
const STEP = 6
const BEND_RUN = 24
const BEND_MOST = 0.5
const SPREAD = 4
const PASSES = 600
const HANDLE = 0.42
//
// Where the join of two roots lies: a root's own way starts ALONG px from
// its end there (AWAY_SHARE of its length at the most), the other is left
// BACK px before the point it was laid from (never less than its share of
// ALONG). A root leaving the other's way at a right angle or so takes the
// way it runs on, not the way back, unless that is FORWARD (as a cosine)
// against its own. One going back past the other's very start (laid from no
// more than END px along it) runs on from there: one root, no stub beside it.
//
const ALONG = 105
const AWAY_SHARE = 0.4
const BACK = 60
const FORWARD = -0.25
const END = 40
//
// Where two such roots touch: their middle lines within TOUCH px of each
// other, looked for over TOUCH_SHARE of the root's length by the join.
//
const TOUCH = 4
const TOUCH_SHARE = 0.4
//
// Soil looked for round a point that lies out of it (settled): SETTLE_STEP
// px farther a ring, SETTLE_RINGS of them, SETTLE_WAYS ways round.
//
const SETTLE_STEP = 8
const SETTLE_RINGS = 12
const SETTLE_WAYS = 12
//
// The places roots lie at (crowd): squares CROWD_CELL px a side; two roots
// keep CROWD_GAP px apart.
//
const CROWD_CELL = 24
const CROWD_GAP = 6
const CROWD_ROW = 4096
const HALF = 0.5
const TAU = Math.PI * 2

/**
 * A path laid out again in even steps, from its first point to its last.
 * @param {Array<{x: number, y: number}>} pts - The path
 * @returns {Array<{x: number, y: number, s: number, w: number}>} Its new points, its width kept (0: none)
 */
export function even(pts) {
  const way = pts.map(p => ({ x: p.x, y: p.y, s: 0, w: p.w ?? 0 }))
  measure(way)
  const total = way[way.length - 1].s
  const count = Math.max(2, Math.round(total / STEP))
  const out = []
  let i = 0
  for (let n = 0; n <= count; n++) {
    const s = total * n / count
    while (i < way.length - 2 && way[i + 1].s < s) i++
    const a = way[i]
    const b = way[i + 1]
    const u = Math.min(1, (s - a.s) / ((b.s - a.s) || 1))
    out.push({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, s, w: a.w + (b.w - a.w) * u })
  }
  return out
}

/**
 * Works the corners out of a path of even steps (see the module's note); its
 * ends stay. Changes its points in place (and their `s`).
 * @param {Array<{x: number, y: number, s: number}>} pts - The path
 * @param {(x: number, y: number) => boolean} soil - Whether a root may lie at a point
 */
export function soften(pts, soil) {
  const reach = Math.round(BEND_RUN / STEP * HALF)
  const hard = new Uint8Array(pts.length)
  for (let pass = 0; pass < PASSES; pass++) {
    hard.fill(0)
    let any = false
    for (let i = 1; i < pts.length - 1; i++) {
      if (Math.abs(bendAt(pts, i, reach)) <= BEND_MOST) continue
      hard.fill(1, Math.max(1, i - SPREAD), Math.min(pts.length - 1, i + SPREAD + 1))
      any = true
    }
    if (!any) break
    for (let i = 1; i < pts.length - 1; i++) hard[i] && ease(pts, i, soil)
  }
  measure(pts)
}

/**
 * Eases a whole path, its ends left where they are.
 * @param {Array<{x: number, y: number}>} pts - The path
 * @param {(x: number, y: number) => boolean} soil - Whether a root may lie at a point
 * @param {number} passes - How many times
 */
export function smooth(pts, soil, passes) {
  for (let pass = 0; pass < passes; pass++) {
    for (let i = 1; i < pts.length - 1; i++) ease(pts, i, soil)
  }
}

/**
 * Lays a path's `s` again from its points.
 * @param {Array<{x: number, y: number, s: number}>} pts - The path
 */
export function measure(pts) {
  for (let i = 1; i < pts.length; i++) pts[i].s = pts[i - 1].s + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y)
}

/**
 * A curve from one point to another, leaving and coming in the ways given.
 * @param {{x: number, y: number}} a - Its start
 * @param {{x: number, y: number}} from - The way it leaves it (a unit vector)
 * @param {{x: number, y: number}} b - Its end
 * @param {{x: number, y: number}} to - The way it comes into it (a unit vector)
 * @returns {Array<{x: number, y: number}>}
 */
export function sweep(a, from, b, to) {
  const far = Math.hypot(b.x - a.x, b.y - a.y)
  const h = far * HANDLE
  const count = Math.max(2, Math.ceil(far / STEP))
  const out = []
  for (let n = 0; n <= count; n++) {
    const t = n / count
    const u = 1 - t
    const [ka, kc, kd, kb] = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]
    out.push({
      x: ka * a.x + kc * (a.x + from.x * h) + kd * (b.x - to.x * h) + kb * b.x,
      y: ka * a.y + kc * (a.y + from.y * h) + kd * (b.y - to.y * h) + kb * b.y
    })
  }
  return out
}

/**
 * A path starting on another root made to run out of it along its way (see
 * the module's note).
 * @param {Array<{x: number, y: number, s: number}>} pts - The path, its first point on the other's line
 * @param {Array<{x: number, y: number, s: number}>} on - The other root's line
 * @param {number} [back=BACK] - How far before the point it was laid from it leaves the other (px)
 * @returns {Array<{x: number, y: number}>}
 */
export function leave(pts, on, back = BACK) {
  const total = pts[pts.length - 1].s
  const along = Math.min(ALONG, total * AWAY_SHARE)
  const i = pts.findIndex(p => p.s >= along)
  const own = pts[i]
  const n = nearest(on, pts[0])
  const run = wayAt(on, n)
  const straight = Math.hypot(own.x - pts[0].x, own.y - pts[0].y) || 1
  const ahead = (run.x * (own.x - pts[0].x) + run.y * (own.y - pts[0].y)) / straight >= FORWARD ? 1 : -1
  const from = ahead < 0 && on[n].s < END ? 0 : on[n].s - ahead * back * along / ALONG
  const start = on[indexAt(on, from)]
  return [...sweep(start, { x: run.x * ahead, y: run.y * ahead }, own, wayAt(pts, i)), ...pts.slice(i + 1)]
}

/**
 * A path ending on another root made to run into it along its way: `leave`
 * from the other end.
 * @param {Array<{x: number, y: number, s: number}>} pts - The path, its last point on the other's line
 * @param {Array<{x: number, y: number, s: number}>} on - The other root's line
 * @param {number} [back=BACK] - As leave's
 * @returns {Array<{x: number, y: number}>}
 */
export function enter(pts, on, back = BACK) {
  const turned = even([...pts].reverse())
  const against = on.map(p => ({ ...p, s: on[on.length - 1].s - p.s })).reverse()
  return leave(turned, against, back).reverse()
}

/**
 * Cuts a path that runs out of another root (leave) to where it parts from
 * it for good: no crossing over it and back, no loop beside it.
 * @param {Array<{x: number, y: number, s: number}>} pts - The path
 * @param {Array<{x: number, y: number}>} on - The other root's line
 */
export function cutStart(pts, on) {
  let i = Math.floor(pts.length * TOUCH_SHARE)
  while (i > 0 && !touches(pts[i], on)) i--
  pts.splice(0, i)
  pts[0].s = 0
  measure(pts)
}

/**
 * Cuts a path that runs into another root (enter) where it first touches it.
 * @param {Array<{x: number, y: number}>} pts - The path
 * @param {Array<{x: number, y: number}>} on - The other root's line
 */
export function cutEnd(pts, on) {
  let i = Math.ceil(pts.length * (1 - TOUCH_SHARE))
  while (i < pts.length - 1 && !touches(pts[i], on)) i++
  pts.length = i + 1
}

/**
 * A path with every point of it that lies out of the soil moved to the
 * nearest soil round it.
 * @param {Array<{x: number, y: number}>} pts - The path
 * @param {(x: number, y: number) => boolean} soil - Whether a root may lie at a point
 * @returns {Array<{x: number, y: number}>}
 */
export function settled(pts, soil) {
  return pts.map((p, i) => (i === 0 || i === pts.length - 1 || soil(p.x, p.y) ? p : soilRound(p, soil)))
}

/**
 * The way a path runs at its point i (a unit vector).
 * @param {Array<{x: number, y: number}>} pts - The path
 * @param {number} i - The point's index
 * @returns {{x: number, y: number}}
 */
export function wayAt(pts, i) {
  const a = pts[Math.max(0, i - 1)]
  const b = pts[Math.min(pts.length - 1, i + 1)]
  const long = Math.hypot(b.x - a.x, b.y - a.y) || 1
  return { x: (b.x - a.x) / long, y: (b.y - a.y) / long }
}

/**
 * The index of a path's point nearest a point.
 * @param {Array<{x: number, y: number}>} pts - The path
 * @param {{x: number, y: number}} at - The point
 * @returns {number}
 */
export function nearest(pts, at) {
  let best = 0
  let far = Infinity
  pts.forEach((p, i) => {
    const d = Math.hypot(p.x - at.x, p.y - at.y)
    d < far && (far = d, best = i)
  })
  return best
}

/**
 * The index of a path's first point at `s` px along it or past that (its
 * last, a path shorter than that).
 * @param {Array<{s: number}>} pts - The path
 * @param {number} s - Px along it
 * @returns {number}
 */
export function indexAt(pts, s) {
  const i = pts.findIndex(p => p.s >= s)
  return i < 0 ? pts.length - 1 : i
}

/**
 * The places roots lie at, for new ones to keep clear of (take, isFree).
 * @returns {Map<number, Array<Object>>}
 */
export function crowd() {
  return new Map()
}

/**
 * Puts a root's path among the places taken.
 * @param {Map<number, Array<Object>>} taken - The places (crowd)
 * @param {Array<{x: number, y: number, w: number}>} pts - The path
 */
export function take(taken, pts) {
  pts.forEach(p => {
    const key = cellOf(p.x, p.y)
    taken.has(key) ? taken.get(key).push({ x: p.x, y: p.y, r: p.w * HALF, pts }) : taken.set(key, [{ x: p.x, y: p.y, r: p.w * HALF, pts }])
  })
}

/**
 * Whether no root lies at a point or within CROWD_GAP px of it.
 * @param {Map<number, Array<Object>>} taken - The places (crowd)
 * @param {number} x - World X
 * @param {number} y - World Y
 * @param {Array<Object>|null} but - A path that does not count (the root it grows out of)
 * @returns {boolean}
 */
export function isFree(taken, x, y, but) {
  for (let cy = -1; cy <= 1; cy++) {
    for (let cx = -1; cx <= 1; cx++) {
      const list = taken.get(cellOf(x + cx * CROWD_CELL, y + cy * CROWD_CELL))
      if (list?.some(p => p.pts !== but && Math.hypot(p.x - x, p.y - y) < p.r + CROWD_GAP)) return false
    }
  }
  return true
}
function cellOf(x, y) {
  return Math.floor(x / CROWD_CELL) * CROWD_ROW + Math.floor(y / CROWD_CELL)
}
//
// How far a path turns at its point i, from `reach` points before it to as
// many after (rad).
//
function bendAt(pts, i, reach) {
  const p = pts[i]
  const a = pts[Math.max(0, i - reach)]
  const b = pts[Math.min(pts.length - 1, i + reach)]
  const turn = Math.atan2(b.y - p.y, b.x - p.x) - Math.atan2(p.y - a.y, p.x - a.x)
  return Math.atan2(Math.sin(turn), Math.cos(turn))
}
//
// A point drawn toward its neighbours, unless that takes it out of the soil.
//
function ease(pts, i, soil) {
  const p = pts[i]
  const x = (pts[i - 1].x + p.x * 2 + pts[i + 1].x) * HALF * HALF
  const y = (pts[i - 1].y + p.y * 2 + pts[i + 1].y) * HALF * HALF
  if (!soil(x, y) && soil(p.x, p.y)) return
  p.x = x
  p.y = y
}
function touches(p, on) {
  const o = on[nearest(on, p)]
  return Math.hypot(o.x - p.x, o.y - p.y) < TOUCH
}
function soilRound(p, soil) {
  for (let ring = 1; ring <= SETTLE_RINGS; ring++) {
    for (let n = 0; n < SETTLE_WAYS; n++) {
      const a = TAU * n / SETTLE_WAYS
      const x = p.x + Math.cos(a) * ring * SETTLE_STEP
      const y = p.y + Math.sin(a) * ring * SETTLE_STEP
      if (soil(x, y)) return { x, y }
    }
  }
  return p
}
