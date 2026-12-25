//
// A polygon with a colour and an opacity at every vertex, put together anew each
// frame of only what shows (a round body's skin: Valera's tail round a branch).
// Its points, uvs and colours are made once and used again, so a frame leaves no
// garbage. Drawn by Kaplay's quick textured path.
//
const QUAD = 6

/**
 * Creates an empty mesh.
 * @param {Object} k - Kaplay instance
 * @returns {Object} Mesh inst
 */
export function create(k) {
  return { k, count: 0, used: 0, spare: { pts: [], uv: [], colors: [] }, pts: [], uv: [], colors: [], opacities: [], indices: [] }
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
  const { k, spare } = inst
  const n = inst.count++
  const pt = spare.pts[n] ??= k.vec2(0, 0)
  const at = spare.uv[n] ??= k.vec2(0, 0)
  const color = spare.colors[n] ??= k.rgb(0, 0, 0)
  pt.x = x
  pt.y = y
  at.x = uv.x
  at.y = uv.y
  color.r = color.g = color.b = light
  inst.pts[n] = pt
  inst.uv[n] = at
  inst.colors[n] = color
  inst.opacities[n] = opacity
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
 * Draws it (nothing while it is empty).
 * @param {Object} inst - Mesh inst
 * @param {Object} tex - The texture its uvs are on
 */
export function onDraw(inst, tex) {
  if (!inst.used) return
  const { k, pts, uv, colors, opacities, indices } = inst
  cut(pts, inst.count)
  cut(uv, inst.count)
  cut(colors, inst.count)
  cut(opacities, inst.count)
  cut(indices, inst.used)
  k.drawPolygon({ pts, uv, colors, opacities, indices, tex })
}
function cut(list, count) {
  list.length !== count && (list.length = count)
}
