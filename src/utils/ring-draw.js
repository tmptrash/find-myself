//
// Thin rings and small discs drawn cheaply: Kaplay's own drawEllipse /
// drawCircle build a new polygon every call, and an outline goes through
// its round-joined polyline — about a thousand indices for one small ring
// on the water. Here a ring is a ready strip of quads and a disc
// a fan of triangles, as many as its size needs (SIZES: up to `r` px of radius, `segments` of them;
// its sides are never 0.2 px off the round); their vertices are kept per live k and
// only moved, and they go to drawPolygon's quick path (vertices with
// their colours and indices): nothing is built per call.
//
const SIZES = [{ r: 5, segments: 12 }, { r: 10, segments: 16 }, { r: Infinity, segments: 24 }].map(newSize)
const HALF = 0.5
const toolsFor = new WeakMap()

/**
 * Draws an ellipse's outline as a ring `width` px wide.
 * @param {Object} k - Kaplay instance
 * @param {number} x - Middle X
 * @param {number} y - Middle Y
 * @param {number} rx - Radius across
 * @param {number} ry - Radius up and down
 * @param {number} width - The line's width (px)
 * @param {Object} color - Kaplay colour
 * @param {number} opacity - Opacity 0 … 1
 */
export function ring(k, x, y, rx, ry, width, color, opacity) {
  const { cos, sin, segments, ring: tool } = toolOf(k, Math.max(rx, ry))
  const pts = tool.opt.pts
  const half = width * HALF
  for (let i = 0; i <= segments; i++) {
    pts[i * 2].x = x + cos[i] * (rx + half)
    pts[i * 2].y = y + sin[i] * (ry + half)
    pts[i * 2 + 1].x = x + cos[i] * Math.max(0, rx - half)
    pts[i * 2 + 1].y = y + sin[i] * Math.max(0, ry - half)
  }
  paint(k, tool, color, opacity)
}

/**
 * Draws a filled ellipse (a circle with rx = ry).
 * @param {Object} k - Kaplay instance
 * @param {number} x - Middle X
 * @param {number} y - Middle Y
 * @param {number} rx - Radius across
 * @param {number} ry - Radius up and down
 * @param {Object} color - Kaplay colour
 * @param {number} opacity - Opacity 0 … 1
 */
export function disc(k, x, y, rx, ry, color, opacity) {
  const { cos, sin, segments, disc: tool } = toolOf(k, Math.max(rx, ry))
  const pts = tool.opt.pts
  pts[0].x = x
  pts[0].y = y
  for (let i = 0; i <= segments; i++) {
    pts[i + 1].x = x + cos[i] * rx
    pts[i + 1].y = y + sin[i] * ry
  }
  paint(k, tool, color, opacity)
}
//
// This k's ring and disc for a radius: their vertices, colours and draw options, made
// once.
//
function toolOf(k, r) {
  toolsFor.has(k) || toolsFor.set(k, SIZES.map(size => ({ ...size, ring: newTool(k, (size.segments + 1) * 2, size.ringIndices), disc: newTool(k, size.segments + 2, size.discIndices) })))
  return toolsFor.get(k).find(size => r <= size.r)
}
//
// What all rings and discs of so many segments share.
//
function newSize({ r, segments }) {
  const turn = Math.PI * 2 / segments
  return {
    r,
    segments,
    cos: Float64Array.from({ length: segments + 1 }, (_, i) => Math.cos(i * turn)),
    sin: Float64Array.from({ length: segments + 1 }, (_, i) => Math.sin(i * turn)),
    ringIndices: Array.from({ length: segments }, (_, i) => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2]).flat(),
    discIndices: Array.from({ length: segments }, (_, i) => [0, i + 1, i + 2]).flat()
  }
}
function newTool(k, count, indices) {
  return { color: null, opt: { pts: Array.from({ length: count }, () => k.vec2(0, 0)), colors: new Array(count).fill(null), indices, opacity: 1 } }
}
function paint(k, tool, color, opacity) {
  tool.color === color || tool.opt.colors.fill(color)
  tool.color = color
  tool.opt.opacity = opacity
  k.drawPolygon(tool.opt)
}
