import { alphaOf } from '../../../utils/canvas-strips.js'
import * as StripPage from '../../../utils/strip-page.js'
//
// A row of the forest behind the level (level0.js bakes it) as it is kept on the GPU and drawn: only the strips of it that hold
// anything, not the sky between its trees — near to a half of a near row, and each one fills the window
// (strip-page.js). A strip is CELL_H px of its height, from its first cell of CELL_W px with a pixel in it to the last one.
//
const CELL_W = 32
const CELL_H = 64

/**
 * Takes a baked row onto the GPU.
 * @param {Object} k - Kaplay instance
 * @param {string} name - Its sprites' name
 * @param {HTMLCanvasElement} canvas - The row; its owner gives it back
 * @returns {Object} Strip pages inst
 */
export function create(k, name, canvas) {
  const inst = StripPage.create(k, `${name}-`, { wide: StripPage.pageFor(canvas.width) })
  StripPage.take(inst, canvas, { x: 0, y: 0 }, stripsOf(canvas))
  StripPage.finish(inst)
  return inst
}
function stripsOf(canvas) {
  const { width, height } = canvas
  const alpha = alphaOf(canvas.getContext('2d'), width, height)
  const longest = Math.floor(StripPage.longestOf(width) / CELL_W) * CELL_W
  const strips = []
  for (let y = 0; y < height; y += CELL_H) {
    const h = Math.min(CELL_H, height - y)
    let from = -1
    for (let x = 0; x < width + CELL_W; x += CELL_W) {
      const isInked = x < width && hasInk(alpha, width, x, y, Math.min(width, x + CELL_W), y + h)
      if (from >= 0 && (!isInked || x - from === longest)) {
        strips.push({ x: from, y, w: Math.min(width, x) - from, h })
        from = -1
      }
      from < 0 && isInked && (from = x)
    }
  }
  return strips
}
function hasInk(alpha, width, x1, y1, x2, y2) {
  for (let y = y1; y < y2; y++) {
    for (let x = x1; x < x2; x++) {
      if (alpha[y * width + x]) return true
    }
  }
  return false
}
