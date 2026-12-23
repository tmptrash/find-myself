//
// What a loader's stalk-eye is drawn with on a 2D canvas
// (forest-loader-eye.js, cave-loader-eye.js): discs, lines, and the stalk's
// bands along its line. Nothing of the page is used: the eyes are drawn off the
// page's thread too (loader-worker.js).
//
// The line (loader-stalk-eye.js) is an array of points STEP px apart, each with the
// way along it (tx, ty) and the way to its left as it grows (nx, ny).
//
const TAU = Math.PI * 2
const ROUND = 'round'

/**
 * How far apart a line's points lie (px of the level).
 */
export const STEP = 2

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
 * Strokes the context's path, its ends and joins round.
 * @param {CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D} ctx - Canvas context
 * @param {string} color - Stroke colour
 * @param {number} width - Stroke width
 */
export function stroke(ctx, color, width) {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.lineCap = ROUND
  ctx.lineJoin = ROUND
  ctx.stroke()
}

/**
 * Strokes a straight line, its ends round.
 * @param {CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D} ctx - Canvas context
 * @param {number} x1 - From X
 * @param {number} y1 - From Y
 * @param {number} x2 - To X
 * @param {number} y2 - To Y
 * @param {string} color - Stroke colour
 * @param {number} width - Stroke width
 */
export function line(ctx, x1, y1, x2, y2, color, width) {
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo(x2, y2)
  stroke(ctx, color, width)
}

/**
 * Fills a band along a line, tapering evenly from its root to its tip, both
 * ends round.
 * @param {CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D} ctx - Canvas context
 * @param {Array<Object>} pts - The line's points
 * @param {number} wBase - Width at the root
 * @param {number} wTip - Width at the tip
 * @param {string} color - Fill colour
 * @param {(i: number) => number} [offAt] - How far left of the line its middle runs at a point
 */
export function band(ctx, pts, wBase, wTip, color, offAt = onLine) {
  const last = pts.length - 1
  ctx.fillStyle = color
  ctx.beginPath()
  for (let i = 0; i <= last; i++) edgeTo(ctx, pts[i], offAt(i) + widthAt(wBase, wTip, i / last) / 2)
  for (let i = last; i >= 0; i--) edgeTo(ctx, pts[i], offAt(i) - widthAt(wBase, wTip, i / last) / 2)
  ctx.fill()
  endDisc(ctx, pts[0], offAt(0), wBase / 2, color)
  endDisc(ctx, pts[last], offAt(last), wTip / 2, color)
}

/**
 * A tapering stalk's width.
 * @param {number} wBase - Width at the root
 * @param {number} wTip - Width at the tip
 * @param {number} share - How far along it (0 … 1)
 * @returns {number}
 */
export function widthAt(wBase, wTip, share) {
  return wBase + (wTip - wBase) * share
}

/**
 * The line's point nearest `s` px along it.
 * @param {Array<Object>} pts - The line's points
 * @param {number} s - Px from the root
 * @returns {Object}
 */
export function pointOn(pts, s) {
  return pts[Math.min(pts.length - 1, Math.round(s / STEP))]
}
function onLine() {
  return 0
}
function edgeTo(ctx, p, off) {
  ctx.lineTo(p.x + p.nx * off, p.y + p.ny * off)
}
function endDisc(ctx, p, off, r, color) {
  disc(ctx, p.x + p.nx * off, p.y + p.ny * off, r, color)
}
