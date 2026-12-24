//
// Bending ways as rows of points, each knowing how far along the way it lies
// (`s`, px): for what grows, winds or lies along a line.
//
const HALF = 0.5
const LEAST_KNOT = 0.001

/**
 * Measures a way: a copy of its points, each with `s`, how far along it is.
 * @param {Array<{x: number, y: number}>} way - Its points in order
 * @returns {Array<{x: number, y: number, s: number}>}
 */
export function measured(way) {
  let s = 0
  return way.map((p, i) => {
    i > 0 && (s += Math.hypot(p.x - way[i - 1].x, p.y - way[i - 1].y))
    return { ...p, s }
  })
}

/**
 * The point so many px along a measured way (its end, past it).
 * @param {Array<{x: number, y: number, s: number}>} way - From measured
 * @param {number} s - Px from its start
 * @returns {{x: number, y: number}}
 */
export function pointAt(way, s) {
  if (s >= way.at(-1).s) return way.at(-1)
  const i = Math.max(1, way.findIndex(p => p.s >= s))
  const a = way[i - 1]
  const b = way[i]
  const u = (s - a.s) / Math.max(b.s - a.s, Number.EPSILON)
  return { x: mix(a.x, b.x, u), y: mix(a.y, b.y, u) }
}

/**
 * A place on the smooth line through points.
 * @param {Array<{x: number, y: number}>} points - What it goes through
 * @param {number} at - Where on it: 0 (the first point) … their count - 1 (the last)
 * @returns {{x: number, y: number}}
 */
export function through(points, at) {
  const i = Math.min(points.length - 2, Math.floor(at))
  const [a, b, c, d] = [-1, 0, 1, 2].map(n => points[Math.max(0, Math.min(points.length - 1, i + n))])
  return { x: spline(a.x, b.x, c.x, d.x, at - i), y: spline(a.y, b.y, c.y, d.y, at - i) }
}

/**
 * A place on the smooth line through points that lie at uneven distances: with
 * no loop or way back where a short stretch meets a long one (a centripetal
 * spline; its ends go straight on).
 * @param {Array<{x: number, y: number}>} points - What it goes through
 * @param {number} at - Where on it: 0 (the first point) … their count - 1 (the last)
 * @returns {{x: number, y: number}}
 */
export function flowing(points, at) {
  const i = Math.min(points.length - 2, Math.floor(at))
  const b = points[i]
  const c = points[i + 1]
  const a = points[i - 1] ?? beyond(b, c)
  const d = points[i + 2] ?? beyond(c, b)
  const [before, here, after] = [[a, b], [b, c], [c, d]].map(([p, q]) => Math.max(LEAST_KNOT, Math.sqrt(Math.hypot(q.x - p.x, q.y - p.y))))
  const knots = [before, here, after]
  return { x: flowOn(a.x, b.x, c.x, d.x, knots, at - i), y: flowOn(a.y, b.y, c.y, d.y, knots, at - i) }
}

/**
 * A value between two.
 * @param {number} a - At 0
 * @param {number} b - At 1
 * @param {number} u - 0 … 1
 * @returns {number}
 */
export function mix(a, b, u) {
  return a + (b - a) * u
}

/**
 * A value read off a row of them, evenly spaced over 0 … 1.
 * @param {number[]} row - The values
 * @param {number} u - 0 (the first) … 1 (the last)
 * @returns {number}
 */
export function along(row, u) {
  const at = Math.max(0, Math.min(1, u)) * (row.length - 1)
  const i = Math.min(row.length - 2, Math.floor(at))
  return mix(row[i], row[i + 1], at - i)
}

/**
 * A value on the smooth line through four evenly spaced ones, between the middle two.
 * @param {number} a - Before
 * @param {number} b - At 0
 * @param {number} c - At 1
 * @param {number} d - After
 * @param {number} u - 0 … 1
 * @returns {number}
 */
export function spline(a, b, c, d, u) {
  return b + HALF * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)))
}
//
// One coordinate of that spline between b and c, `knots` its three stretches.
//
function flowOn(a, b, c, d, [before, here, after], u) {
  const step = c - b
  const out = step + here * ((b - a) / before - (c - a) / (before + here))
  const into = step + here * ((d - c) / after - (d - b) / (here + after))
  return b + u * (out + u * (3 * step - 2 * out - into + u * (out + into - 2 * step)))
}
//
// The point as far past `p` as `next` is before it.
//
function beyond(p, next) {
  return { x: 2 * p.x - next.x, y: 2 * p.y - next.y }
}
