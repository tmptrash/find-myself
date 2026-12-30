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
// A cell with nothing at all in it, nor in the pixels next to it, is bare: it need not be drawn itself
// (`bares`: the same sums of those).
//
const REACH = 1
const SOLID = 255
const CELL = { MIXED: 0, SOLID: 1, BARE: 2 }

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
  return { cell, cols, rows, solid: new Uint8Array(cols * rows), sums: new Int32Array((cols + 1) * (rows + 1)), bares: new Int32Array((cols + 1) * (rows + 1)) }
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
      solid[(y + top) / cell * cols + (x + left) / cell] = kindOf(alpha, width, height, left, top, cell)
    }
  }
}

/**
 * Closes the map once all of the picture is read: it may be asked now.
 * @param {Object} inst - Solid inst
 * @returns {Object} The same inst
 */
export function finish(inst) {
  addUp(inst, inst.sums, CELL.SOLID)
  addUp(inst, inst.bares, CELL.BARE)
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
  return countIn(sums, cols, left, top, right, bottom) === (right - left) * (bottom - top)
}

/**
 * Whether a rect of the picture has nothing in it (past its edges nothing is).
 * @param {Object} inst - Solid inst
 * @param {number} x1 - Its left (px of the picture)
 * @param {number} y1 - Its top
 * @param {number} x2 - Its right
 * @param {number} y2 - Its bottom
 * @returns {boolean}
 */
export function isBare({ cell, cols, rows, bares }, x1, y1, x2, y2) {
  const left = Math.max(0, Math.floor(x1 / cell))
  const top = Math.max(0, Math.floor(y1 / cell))
  const right = Math.min(cols, Math.ceil(x2 / cell))
  const bottom = Math.min(rows, Math.ceil(y2 / cell))
  return left >= right || top >= bottom || countIn(bares, cols, left, top, right, bottom) === (right - left) * (bottom - top)
}

/**
 * Whether a cell has nothing in it (it may be asked as soon as its part of the picture is read).
 * @param {Object} inst - Solid inst
 * @param {number} col - Its column
 * @param {number} row - Its row
 * @returns {boolean}
 */
export function isBareCell({ cols, solid }, col, row) {
  return solid[row * cols + col] === CELL.BARE
}
//
// How many cells of a kind lie above and left of each corner.
//
function addUp({ cols, rows, solid }, sums, kind) {
  const wide = cols + 1
  for (let row = 0; row < rows; row++) {
    let sum = 0
    for (let col = 0; col < cols; col++) {
      solid[row * cols + col] === kind && sum++
      sums[(row + 1) * wide + col + 1] = sums[row * wide + col + 1] + sum
    }
  }
}
function countIn(sums, cols, left, top, right, bottom) {
  const wide = cols + 1
  return sums[bottom * wide + right] - sums[top * wide + right] - sums[bottom * wide + left] + sums[top * wide + left]
}
//
// All of its pixels are solid, or none has a thing in it, or neither.
//
function kindOf(alpha, width, height, left, top, cell) {
  const first = alpha[top * width + left]
  const right = Math.min(width, left + cell + REACH)
  const bottom = Math.min(height, top + cell + REACH)
  for (let y = Math.max(0, top - REACH); y < bottom; y++) {
    for (let x = Math.max(0, left - REACH); x < right; x++) {
      if (alpha[y * width + x] !== first) return CELL.MIXED
    }
  }
  return first === SOLID ? CELL.SOLID : first === 0 ? CELL.BARE : CELL.MIXED
}
