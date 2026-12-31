import { alphaOf } from '../../../utils/canvas-strips.js'
import * as StripPage from '../../../utils/strip-page.js'
//
// A row of the forest behind the level (level0.js bakes it) as it is kept on the GPU and drawn: only the strips of it that hold
// anything, not the sky between its trees — near to a half of a near row, and each one fills the window
// (strip-page.js). A strip is CELL_H px of its height, from its first cell of CELL_W px with a pixel in it to the last one.
// Of rows that never move against each other (the menu's) what nearer ones hide for good is left out too: each adds what it
// covers of the screen to a cover (newCover), the nearest first.
//
const CELL_W = 32
const CELL_H = 64
const OPAQUE = 255

/**
 * Takes a baked row onto the GPU.
 * @param {Object} k - Kaplay instance
 * @param {string} name - Its sprites' name
 * @param {HTMLCanvasElement} canvas - The row; its owner gives it back
 * @param {Object} [under] - Where it stands behind nearer rows, for good: `cover` (newCover) of those, given its own too, and its place `x`, `y` on it (whole px)
 * @returns {Object} Strip pages inst
 */
export function create(k, name, canvas, under = null) {
  const inst = StripPage.create(k, `${name}-`, { wide: StripPage.pageFor(canvas.width) })
  StripPage.take(inst, canvas, { x: 0, y: 0 }, stripsOf(canvas, under))
  StripPage.finish(inst)
  return inst
}

/**
 * What rows of trees cover of a screen: nothing yet.
 * @param {number} width - The screen's width (px)
 * @param {number} height - The screen's height (px)
 * @returns {{width: number, height: number, solid: Uint8Array}} `solid`: 1 for a pixel nothing shows through
 */
export function newCover(width, height) {
  return { width, height, solid: new Uint8Array(width * height) }
}

function stripsOf(canvas, under) {
  const { width, height } = canvas
  const alpha = alphaOf(canvas.getContext('2d'), width, height)
  under && layUnder(alpha, width, height, under)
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
//
// Clears a row's pixels that nearer rows hide, and adds the solid ones of the rest to what is covered.
//
function layUnder(alpha, width, height, { cover, x, y }) {
  const x2 = Math.min(width, cover.width - x)
  const y2 = Math.min(height, cover.height - y)
  for (let row = Math.max(0, -y); row < y2; row++) {
    for (let col = Math.max(0, -x); col < x2; col++) {
      const at = row * width + col
      const on = (row + y) * cover.width + col + x
      if (cover.solid[on]) alpha[at] = 0
      else if (alpha[at] === OPAQUE) cover.solid[on] = 1
    }
  }
}
function hasInk(alpha, width, x1, y1, x2, y2) {
  for (let y = y1; y < y2; y++) {
    for (let x = x1; x < x2; x++) {
      if (alpha[y * width + x]) return true
    }
  }
  return false
}
