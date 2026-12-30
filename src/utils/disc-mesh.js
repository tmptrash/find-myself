//
// Flat discs drawn in one go (a star field, an eye's pupil and its glint): Kaplay's own drawCircle lays each one's rim out anew every
// frame, and what it leaves behind was half of the ready screen's garbage. Here the rim is a table, and points and colours are
// made once and used again. Drawn by Kaplay's quick path for coloured polygons, later discs over earlier ones.
//
const RIMS = { small: rimOf(14), big: rimOf(36) }
const SMALL_R = 4
const ARC_STEPS = 18
const TRIANGLE = 3

/**
 * Creates an empty mesh.
 * @param {Object} k - Kaplay instance
 * @returns {Object} Mesh inst
 */
export function create(k) {
  return { k, count: 0, used: 0, spare: { pts: [], colors: [] }, pts: [], colors: [], opacities: [], indices: [] }
}

/**
 * Empties it for the next frame.
 * @param {Object} inst - Mesh inst
 */
export function clear(inst) {
  inst.count = 0
  inst.used = 0
}

/**
 * Adds a disc.
 * @param {Object} inst - Mesh inst
 * @param {number} x - Its middle
 * @param {number} y
 * @param {number} r - Its radius (px)
 * @param {{r: number, g: number, b: number}} color
 * @param {number} opacity - 0 … 1
 */
export function add(inst, x, y, r, color, opacity) {
  const { cos, sin, steps } = r <= SMALL_R ? RIMS.small : RIMS.big
  const from = inst.count
  for (let i = 0; i < steps; i++) put(inst, x + r * cos[i], y + r * sin[i], color, opacity)
  fan(inst, from)
}

/**
 * Adds what of a disc lies under a level line: whole, or the arc under it closed straight along it, or nothing.
 * @param {Object} inst - Mesh inst
 * @param {number} x - Its middle
 * @param {number} y
 * @param {number} r - Its radius (px)
 * @param {number} lineY - The line
 * @param {{r: number, g: number, b: number}} color
 * @param {number} opacity - 0 … 1
 */
export function addUnder(inst, x, y, r, lineY, color, opacity) {
  if (y + r <= lineY) return
  if (y - r >= lineY) return add(inst, x, y, r, color, opacity)
  const from = inst.count
  const beta = Math.asin((lineY - y) / r)
  for (let i = 0; i <= ARC_STEPS; i++) {
    const a = beta + (Math.PI - 2 * beta) * i / ARC_STEPS
    put(inst, x + r * Math.cos(a), y + r * Math.sin(a), color, opacity)
  }
  fan(inst, from)
}

/**
 * Draws it (nothing while it is empty).
 * @param {Object} inst - Mesh inst
 * @param {boolean} [fixed=false] - With no camera
 */
export function onDraw(inst, fixed = false) {
  if (!inst.used) return
  const { k, pts, colors, opacities, indices } = inst
  cut(pts, inst.count)
  cut(colors, inst.count)
  cut(opacities, inst.count)
  cut(indices, inst.used)
  k.drawPolygon({ pts, colors, opacities, indices, fixed })
}
function rimOf(steps) {
  const angles = Array.from({ length: steps }, (_, i) => i / steps * Math.PI * 2)
  return { steps, cos: Float64Array.from(angles, Math.cos), sin: Float64Array.from(angles, Math.sin) }
}
function put(inst, x, y, color, opacity) {
  const { k, spare, pts, colors, opacities } = inst
  const n = inst.count++
  if (pts.length <= n) {
    pts[n] = spare.pts[n] ??= k.vec2(0, 0)
    colors[n] = spare.colors[n] ??= k.rgb(0, 0, 0)
  }
  const pt = pts[n]
  const own = colors[n]
  pt.x = x
  pt.y = y
  own.r = color.r
  own.g = color.g
  own.b = color.b
  opacities[n] = opacity
}
//
// The triangles of the points put in since `from`, all from the first of them.
//
function fan(inst, from) {
  const { indices } = inst
  for (let n = from + 2; n < inst.count; n++) {
    indices[inst.used] = from
    indices[inst.used + 1] = n - 1
    indices[inst.used + 2] = n
    inst.used += TRIANGLE
  }
}
function cut(list, count) {
  list.length !== count && (list.length = count)
}
