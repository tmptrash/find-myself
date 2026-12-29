import { alphaOf } from '../../../utils/canvas-strips.js'
import * as BakeCache from '../../../utils/bake-cache.js'
import * as Layout from './cave-layout.js'
//
// Which cells of a picture are solid, not a pixel in them seen through: what
// lies behind those need not be drawn (cave-cover.js). A cell counts only if the pixels
// next to it, REACH off, are solid too: a texture smoothed as it is drawn
// takes from them. The cells are read off the picture once, as it is
// baked, and kept between visits with it (bake-cache.js). Asked about a
// rect, the answer is one difference of sums (`sums`: how many solid cells
// lie above and left of each corner), however large it is.
//
const REACH = 1
const SOLID = 255

/**
 * Creates a map with no solid cell yet.
 * @param {number} width - The picture's width (its own px)
 * @param {number} height - Its height
 * @param {number} cell - A cell's side (px)
 * @returns {Object} Solid inst
 */
export function create(width, height, cell) {
  const cols = Math.ceil(width / cell)
  const rows = Math.ceil(height / cell)
  return { cell, cols, rows, solid: new Uint8Array(cols * rows), sums: new Int32Array((cols + 1) * (rows + 1)) }
}

/**
 * Reads the cells of a part of the picture (at bake time: a pixel read).
 * @param {Object} inst - Solid inst
 * @param {HTMLCanvasElement} canvas - The part, kept in memory
 * @param {number} [x=0] - Where its left lies in the picture: whole cells
 * @param {number} [y=0] - And its top
 */
export function take({ cell, cols, solid }, canvas, x = 0, y = 0) {
  const { width, height } = canvas
  const alpha = alphaOf(canvas.getContext('2d', { willReadFrequently: true }), width, height)
  for (let top = 0; top < height; top += cell) {
    for (let left = 0; left < width; left += cell) {
      isFilled(alpha, width, height, left, top, cell) && (solid[(y + top) / cell * cols + (x + left) / cell] = 1)
    }
  }
}

/**
 * Closes the map once all of the picture is read: it may be asked now.
 * @param {Object} inst - Solid inst
 * @returns {Object} The same inst
 */
export function finish(inst) {
  const { cols, rows, solid, sums } = inst
  const wide = cols + 1
  for (let row = 0; row < rows; row++) {
    let sum = 0
    for (let col = 0; col < cols; col++) {
      sum += solid[row * cols + col]
      sums[(row + 1) * wide + col + 1] = sums[row * wide + col + 1] + sum
    }
  }
  return inst
}

/**
 * Keeps the map for the next visit.
 * @param {Object} inst - Solid inst
 * @param {string} name - The bake's name
 */
export function keep(inst, name) {
  BakeCache.keepBytes(Layout.BAKE_SCOPE, name, inst.solid)
}

/**
 * The map kept from an earlier visit.
 * @param {string} name - The bake's name
 * @param {number} width - The picture's width (its own px)
 * @param {number} height - Its height
 * @param {number} cell - A cell's side (px)
 * @returns {Object|null} Solid inst (null: not kept)
 */
export function fromStore(name, width, height, cell) {
  const kept = BakeCache.bytes(Layout.BAKE_SCOPE, name)
  if (!kept) return null
  const inst = create(width, height, cell)
  inst.solid.set(kept)
  return finish(inst)
}

/**
 * Whether all of a rect of the picture is solid (never past its edges).
 * @param {Object} inst - Solid inst
 * @param {number} x1 - Its left (px of the picture)
 * @param {number} y1 - Its top
 * @param {number} x2 - Its right
 * @param {number} y2 - Its bottom
 * @returns {boolean}
 */
export function covers({ cell, cols, rows, sums }, x1, y1, x2, y2) {
  const left = Math.floor(x1 / cell)
  const top = Math.floor(y1 / cell)
  const right = Math.ceil(x2 / cell)
  const bottom = Math.ceil(y2 / cell)
  if (left < 0 || top < 0 || right > cols || bottom > rows) return false
  const wide = cols + 1
  return sums[bottom * wide + right] - sums[top * wide + right] - sums[bottom * wide + left] + sums[top * wide + left] === (right - left) * (bottom - top)
}
function isFilled(alpha, width, height, left, top, cell) {
  const right = Math.min(width, left + cell + REACH)
  const bottom = Math.min(height, top + cell + REACH)
  for (let y = Math.max(0, top - REACH); y < bottom; y++) {
    for (let x = Math.max(0, left - REACH); x < right; x++) {
      if (alpha[y * width + x] < SOLID) return false
    }
  }
  return true
}
