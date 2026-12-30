//
// A polygon with a colour and an opacity at every vertex, put together anew each
// frame of only what shows (a round body's skin: Valera's tail round a branch, a bird).
// Its points, uvs and colours are made once and used again, so a frame leaves no
// garbage. Drawn by Kaplay's quick textured path.
//
const QUAD = 6
const TRIANGLE = 3

/**
 * Creates an empty mesh.
 * @param {Object} k - Kaplay instance
 * @returns {Object} Mesh inst
 */
export function create(k) {
  return { k, count: 0, used: 0, spare: { pts: [], uv: [], colors: [] }, pts: [], uv: [], colors: [], opacities: [], indices: [], kept: [], ring: [] }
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
 * Adds a vertex.
 * @param {Object} inst - Mesh inst
 * @param {number} x - World X
 * @param {number} y - World Y
 * @param {{x: number, y: number}} uv - Its place on the texture
 * @param {number} light - Its grey (0 … 255: the picture as dark as that)
 * @param {number} opacity - 0 … 1
 */
export function addPoint(inst, x, y, uv, light, opacity) {
  put(inst, x, y, uv, light, light, light, opacity)
}

/**
 * Adds a vertex of a colour for the caller to put in its place itself (pts[n], uv[n]): what goes through many of them a
 * frame, for whose every number handed to a function here a piece of garbage would be left behind.
 * @param {Object} inst - Mesh inst
 * @param {{r: number, g: number, b: number}} color - What the picture is seen through
 * @param {number} opacity - 0 … 1
 * @returns {number} n
 */
export function addBlank(inst, color, opacity) {
  const n = inst.count++
  hasSpare(inst, n) || takeSpare(inst, n)
  const own = inst.colors[n]
  own.r = color.r
  own.g = color.g
  own.b = color.b
  inst.opacities[n] = opacity
  return n
}

/**
 * Adds many vertices of one colour at once, their numbers in rows (typed arrays: nothing is left behind).
 * @param {Object} inst - Mesh inst
 * @param {number} count - How many
 * @param {ArrayLike<number>} xs - Each one's world X
 * @param {ArrayLike<number>} ys - World Y
 * @param {ArrayLike<number>} us - Place across the texture
 * @param {ArrayLike<number>} vs - And down it
 * @param {{r: number, g: number, b: number}} color - What the picture is seen through
 * @param {number} opacity - 0 … 1
 */
export function addRun(inst, count, xs, ys, us, vs, { r, g, b }, opacity) {
  const { pts, uv, colors, opacities } = inst
  for (let i = 0; i < count; i++) {
    const n = inst.count++
    hasSpare(inst, n) || takeSpare(inst, n)
    const pt = pts[n]
    const at = uv[n]
    const color = colors[n]
    pt.x = xs[i]
    pt.y = ys[i]
    at.x = us[i]
    at.y = vs[i]
    color.r = r
    color.g = g
    color.b = b
    opacities[n] = opacity
  }
}

/**
 * Adds a triangle of three of its vertices.
 * @param {Object} inst - Mesh inst
 * @param {number} a - Vertex (counted from clear())
 * @param {number} b
 * @param {number} c
 */
export function addTriangle(inst, a, b, c) {
  const { indices } = inst
  indices[inst.used] = a
  indices[inst.used + 1] = b
  indices[inst.used + 2] = c
  inst.used += TRIANGLE
}

/**
 * Adds the quads between its last two rows of vertices.
 * @param {Object} inst - Mesh inst
 * @param {number} rows - Vertices a row
 */
export function joinRows(inst, rows) {
  const { indices } = inst
  const last = inst.count - rows
  for (let n = 1; n < rows; n++) {
    const b = last + n
    const a = b - rows
    const at = inst.used
    indices[at] = a - 1
    indices[at + 1] = a
    indices[at + 2] = b - 1
    indices[at + 3] = a
    indices[at + 4] = b
    indices[at + 5] = b - 1
    inst.used += QUAD
  }
}

/**
 * Cuts off what lies lower than a line over a span of X (a swimmer under the water): a triangle across it is cut in two
 * there, its picture staying where it was.
 * @param {Object} inst - Mesh inst
 * @param {number} maxY - The line (world Y)
 * @param {number} x1 - Left end of the span
 * @param {number} x2 - Right end of the span
 */
export function cutBelow(inst, maxY, x1, x2) {
  const { pts, indices, kept, ring } = inst
  let count = 0
  for (let n = 0; n < inst.used; n += TRIANGLE) {
    const isAside = !isWithin(pts[indices[n]], x1, x2) && !isWithin(pts[indices[n + 1]], x1, x2) && !isWithin(pts[indices[n + 2]], x1, x2)
    const corners = isAside ? takeWhole(indices, n, ring) : takeAbove(inst, n, maxY)
    for (let c = 2; c < corners; c++) {
      kept[count++] = ring[0]
      kept[count++] = ring[c - 1]
      kept[count++] = ring[c]
    }
  }
  inst.kept = indices
  inst.indices = kept
  inst.used = count
}

/**
 * Draws it (nothing while it is empty).
 * @param {Object} inst - Mesh inst
 * @param {Object} tex - The texture its uvs are on
 * @param {{shader: string, uniform: Object, fixed: boolean}} [look] - A shader it is drawn by; `fixed`: with no camera
 */
export function onDraw(inst, tex, look) {
  if (!inst.used) return
  const { k, pts, uv, colors, opacities, indices } = inst
  cut(pts, inst.count)
  cut(uv, inst.count)
  cut(colors, inst.count)
  cut(opacities, inst.count)
  cut(indices, inst.used)
  k.drawPolygon({ pts, uv, colors, opacities, indices, tex, ...look })
}
function isWithin(pt, x1, x2) {
  return pt.x > x1 && pt.x < x2
}
function takeWhole(indices, n, ring) {
  for (let c = 0; c < TRIANGLE; c++) ring[c] = indices[n + c]
  return TRIANGLE
}
//
// The corners (in `ring`) of what a triangle has over the line, and how many they are.
//
function takeAbove(inst, n, maxY) {
  const { pts, indices, ring } = inst
  let count = 0
  for (let c = 0; c < TRIANGLE; c++) {
    const a = indices[n + c]
    const b = indices[n + (c + 1) % TRIANGLE]
    const isOver = pts[a].y <= maxY
    isOver && (ring[count++] = a)
    isOver !== pts[b].y <= maxY && (ring[count++] = addBetween(inst, a, b, (maxY - pts[a].y) / (pts[b].y - pts[a].y)))
  }
  return count
}
//
// A new vertex `share` of the way from one to another.
//
function addBetween(inst, a, b, share) {
  const n = addBlank(inst, inst.colors[a], inst.opacities[a])
  setBetween(inst.pts[n], inst.pts[a], inst.pts[b], share)
  setBetween(inst.uv[n], inst.uv[a], inst.uv[b], share)
  return n
}
function setBetween(out, a, b, share) {
  out.x = a.x + (b.x - a.x) * share
  out.y = a.y + (b.y - a.y) * share
}
function put(inst, x, y, uv, r, g, b, opacity) {
  const n = inst.count++
  hasSpare(inst, n) || takeSpare(inst, n)
  const pt = inst.pts[n]
  const at = inst.uv[n]
  const color = inst.colors[n]
  pt.x = x
  pt.y = y
  at.x = uv.x
  at.y = uv.y
  color.r = r
  color.g = g
  color.b = b
  inst.opacities[n] = opacity
}
//
// Whether its n-th vertex is there yet from the frame before: nothing but takeSpare() puts one in.
//
function hasSpare({ pts }, n) {
  return pts.length > n
}
//
// Its n-th vertex is the one it has kept for that place (made the first time).
//
function takeSpare(inst, n) {
  const { k, spare } = inst
  inst.pts[n] = spare.pts[n] ??= k.vec2(0, 0)
  inst.uv[n] = spare.uv[n] ??= k.vec2(0, 0)
  inst.colors[n] = spare.colors[n] ??= k.rgb(0, 0, 0)
}
function cut(list, count) {
  list.length !== count && (list.length = count)
}
