//
// The inks a loader's eye is drawn with on a 2D canvas (the forest's and
// the cave's loader eyes): a path filled or stroked round-ended, a disc, a
// ring, a clip to a disc. A path is an SVG path string (or a Path2D kept
// from one). Nothing of the page is used: the eyes are drawn off the
// page's thread too (loader-worker.js).
//
const TAU = Math.PI * 2
const ROUND = 'round'

/**
 * Fills a path.
 * @param {CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D} ctx - Canvas context
 * @param {string|Path2D} path - SVG path string, or a path made of one
 * @param {string} color - Fill colour
 */
export function fillPath(ctx, path, color) {
  ctx.fillStyle = color
  ctx.fill(pathOf(path))
}

/**
 * Strokes a path, its ends and joins round.
 * @param {CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D} ctx - Canvas context
 * @param {string|Path2D} path - SVG path string, or a path made of one
 * @param {string} color - Stroke colour
 * @param {number} width - Stroke width
 */
export function strokePath(ctx, path, color, width) {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.lineCap = ROUND
  ctx.lineJoin = ROUND
  ctx.stroke(pathOf(path))
}

/**
 * Fills a disc.
 * @param {CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D} ctx - Canvas context
 * @param {number} x - Its middle X
 * @param {number} y - Its middle Y
 * @param {number} r - Its radius
 * @param {string} color - Fill colour
 */
export function disc(ctx, x, y, r, color) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(x, y, r, 0, TAU)
  ctx.fill()
}

/**
 * Strokes a ring.
 * @param {CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D} ctx - Canvas context
 * @param {number} x - Its middle X
 * @param {number} y - Its middle Y
 * @param {number} r - Its radius (to the stroke's middle)
 * @param {string} color - Stroke colour
 * @param {number} width - Stroke width
 */
export function ring(ctx, x, y, r, color, width) {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.beginPath()
  ctx.arc(x, y, r, 0, TAU)
  ctx.stroke()
}

/**
 * Keeps what is drawn next on a disc (till the context is restored).
 * @param {CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D} ctx - Canvas context
 * @param {number} x - Its middle X
 * @param {number} y - Its middle Y
 * @param {number} r - Its radius
 */
export function clipDisc(ctx, x, y, r) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, TAU)
  ctx.clip()
}
function pathOf(path) {
  return typeof path === 'string' ? new Path2D(path) : path
}
