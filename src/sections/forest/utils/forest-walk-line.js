//
// The ground under a long low body as the body feels it: the uneven line its
// feet stand on, measured every GRID px (the mean of three places SPREAD px
// apart) and rounded (a cubic B-spline by the measures), so the body lies over
// a stone in one soft bend.
//
// A column is measured as the body first comes near it; after that one
// column a frame is measured anew (what stands there may change) and eased to.
//
const GRID = 22
const SPREAD = 7
const RENEW = 0.35

/**
 * Creates a line.
 * @param {function(number): number} measure - The ground's world Y under a world X
 * @returns {Object} Walk line inst
 */
export function create(measure) {
  return { measure, heights: new Map(), turn: 0 }
}

/**
 * Measures the ground round a body (once a frame).
 * @param {Object} inst - Walk line inst
 * @param {number} x - The body's middle, world X
 * @param {number} reach - How far to either side of it the body may lie
 */
export function follow(inst, x, reach) {
  const { heights } = inst
  const first = Math.floor((x - reach) / GRID) - 1
  const count = Math.ceil(reach * 2 / GRID) + 4
  for (let i = 0; i < count; i++) heights.has(first + i) || heights.set(first + i, measured(inst, first + i))
  inst.turn = (inst.turn + 1) % count
  const col = first + inst.turn
  const old = heights.get(col)
  heights.set(col, old + (measured(inst, col) - old) * RENEW)
}

/**
 * The rounded ground at a world X.
 * @param {Object} inst - Walk line inst
 * @param {number} x - World X
 * @param {{y: number, a: number}} out - Set to its world Y and its slope (rad, down to the right positive)
 */
export function at(inst, x, out) {
  const col = Math.floor(x / GRID)
  const t = x / GRID - col
  const a = heightOf(inst, col - 1)
  const b = heightOf(inst, col)
  const c = heightOf(inst, col + 1)
  const d = heightOf(inst, col + 2)
  const s = 1 - t
  out.y = (a * s * s * s + b * (3 * t * t * t - 6 * t * t + 4) + c * (3 * s * s * s - 6 * s * s + 4) + d * t * t * t) / 6
  out.a = Math.atan2((-a * s * s + b * (3 * t * t - 4 * t) - c * (3 * s * s - 4 * s) + d * t * t) / 2, GRID)
}
function measured({ measure }, col) {
  const x = col * GRID
  return (measure(x - SPREAD) + measure(x) + measure(x + SPREAD)) / 3
}
function heightOf(inst, col) {
  const known = inst.heights.get(col)
  if (known !== undefined) return known
  const y = measured(inst, col)
  inst.heights.set(col, y)
  return y
}
