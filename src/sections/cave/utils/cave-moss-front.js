import * as BakeCache from '../../../utils/bake-cache.js'
import { unloadSprite } from '../../../utils/sprite-unload.js'
import * as Layout from './cave-layout.js'
//
// The moss of the tops once more, to be drawn over the hero's feet (what grows
// on ceilings and walls is behind him, as their soil is): it is painted into the
// terrain's tiles (cave-moss.js, cave-terrain.js), which lie under him. As a
// tile is baked, what of it is moss is cut out of the finished tile — so
// it is the very same moss, to the pixel — in cells of CELL px, and only
// the cells with moss in them are kept, side by side on pages PAGE px a side
// (GAP px between them: a cell never shows its neighbour's edge). The pages
// are kept between visits (bake-cache.js) with the list of their cells.
//
// The tiles' sides are whole numbers of cells, so no cell lies on two tiles.
//
const SPRITE_PREFIX = 'cave0-moss-front-v2-'
const CELLS_BAKE = 'moss-front-cells'
const CELL = 30
const GAP = 2
const PAGE = 1024
const PER_ROW = PAGE / (CELL + GAP)
const PER_PAGE = PER_ROW * PER_ROW
const COLS = Math.ceil(Layout.WORLD_W / CELL)
const RGBA = 4
const ALPHA = 3

/**
 * Starts an empty set of moss cells, filled tile by tile (takeTile) and
 * closed by finish().
 * @param {Object} k - Kaplay instance
 * @param {string} [tag=''] - Put before its sprites' names (a trial bake of the layers panel: not kept for the next visit)
 * @returns {Object} Front moss inst
 */
export function create(k, tag = '') {
  return { k, tag, isTrial: Boolean(tag), keys: [], cells: new Map(), names: [], page: null, pos: k.vec2(0, 0) }
}

/**
 * The cells kept from an earlier visit, loaded on this k.
 * @param {Object} k - Kaplay instance
 * @returns {Object|null} Front moss inst (null: not kept, they must be baked)
 */
export function fromStore(k) {
  const keys = BakeCache.json(Layout.BAKE_SCOPE, CELLS_BAKE)
  if (!keys) return null
  const inst = create(k)
  const pages = Array.from({ length: Math.ceil(keys.length / PER_PAGE) }, (_, i) => BakeCache.image(Layout.BAKE_SCOPE, nameOf(inst, i)))
  if (!pages.every(Boolean)) return null
  pages.forEach(page => {
    loadPage(inst, page)
    BakeCache.freeCanvas(page)
  })
  keys.forEach(key => addCell(inst, key))
  return inst
}

/**
 * Takes the moss of a finished tile.
 * @param {Object} inst - Front moss inst
 * @param {HTMLCanvasElement} tile - The tile as it is drawn
 * @param {HTMLCanvasElement} moss - The moss alone, as large (its pixels are used up)
 * @param {number} x - World X of the tile's left
 * @param {number} y - World Y of its top
 */
export function takeTile(inst, tile, moss, x, y) {
  const ctx = moss.getContext('2d')
  const { width, height } = moss
  const { data } = ctx.getImageData(0, 0, width, height)
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.globalCompositeOperation = 'source-in'
  ctx.drawImage(tile, 0, 0)
  for (let top = 0; top < height; top += CELL) {
    for (let left = 0; left < width; left += CELL) {
      hasMoss(data, width, height, left, top) && putCell(inst, moss, left, top, (y + top) / CELL * COLS + (x + left) / CELL)
    }
  }
}

/**
 * Loads the last page and keeps the list of the cells for the next visit.
 * @param {Object} inst - Front moss inst
 */
export function finish(inst) {
  inst.page && closePage(inst)
  inst.isTrial || BakeCache.keepJson(Layout.BAKE_SCOPE, CELLS_BAKE, inst.keys)
}

/**
 * Draws the moss round a world point and down from it, as far as `reach` px off it.
 * @param {Object} inst - Front moss inst
 * @param {number} x - World X
 * @param {number} y - World Y it is drawn from (its cell's top)
 * @param {number} reach - World px
 */
export function onDraw(inst, x, y, reach) {
  const right = Math.floor((x + reach) / CELL)
  const bottom = Math.floor((y + reach) / CELL)
  for (let row = Math.floor(y / CELL); row <= bottom; row++) {
    for (let col = Math.max(0, Math.floor((x - reach) / CELL)); col <= right && col < COLS; col++) {
      const cell = inst.cells.get(row * COLS + col)
      cell && inst.k.drawSprite({ sprite: cell.sprite, quad: cell.quad, width: CELL, height: CELL, pos: inst.pos.set(col * CELL, row * CELL) })
    }
  }
}

/**
 * Whether onDraw would draw any moss there.
 * @param {Object} inst - Front moss inst
 * @param {number} x - World X
 * @param {number} y - World Y it is drawn from
 * @param {number} reach - World px
 * @returns {boolean}
 */
export function isAt(inst, x, y, reach) {
  const right = Math.floor((x + reach) / CELL)
  const bottom = Math.floor((y + reach) / CELL)
  for (let row = Math.floor(y / CELL); row <= bottom; row++) {
    for (let col = Math.max(0, Math.floor((x - reach) / CELL)); col <= right && col < COLS; col++) {
      if (inst.cells.has(row * COLS + col)) return true
    }
  }
  return false
}

/**
 * Gives its textures back.
 * @param {Object} inst - Front moss inst
 */
export function release(inst) {
  inst.names.forEach(name => unloadSprite(inst.k, name))
}
function nameOf(inst, page) {
  return `${inst.tag}${SPRITE_PREFIX}${page}`
}
function hasMoss(data, width, height, left, top) {
  const right = Math.min(width, left + CELL)
  const bottom = Math.min(height, top + CELL)
  for (let y = top; y < bottom; y++) {
    for (let x = left; x < right; x++) {
      if (data[(y * width + x) * RGBA + ALPHA]) return true
    }
  }
  return false
}
//
// One cell put in the next free place, on a new page if the last is full.
//
function putCell(inst, moss, left, top, key) {
  const { col, row } = placeOf(inst.keys.length)
  inst.page ??= newPage()
  inst.page.getContext('2d').drawImage(moss, left, top, CELL, CELL, col * (CELL + GAP), row * (CELL + GAP), CELL, CELL)
  addCell(inst, key)
  inst.keys.length % PER_PAGE === 0 && closePage(inst)
}
function addCell(inst, key) {
  const n = inst.keys.length
  const { col, row } = placeOf(n)
  inst.keys.push(key)
  inst.cells.set(key, {
    sprite: nameOf(inst, Math.floor(n / PER_PAGE)),
    quad: { x: col * (CELL + GAP) / PAGE, y: row * (CELL + GAP) / PAGE, w: CELL / PAGE, h: CELL / PAGE }
  })
}
function placeOf(n) {
  const at = n % PER_PAGE
  return { col: at % PER_ROW, row: Math.floor(at / PER_ROW) }
}
function newPage() {
  const page = document.createElement('canvas')
  page.width = PAGE
  page.height = PAGE
  return page
}
function closePage(inst) {
  const name = loadPage(inst, inst.page)
  inst.isTrial ? BakeCache.freeCanvas(inst.page) : BakeCache.keepImage(Layout.BAKE_SCOPE, name, inst.page, true)
  inst.page = null
}
function loadPage(inst, page) {
  const name = nameOf(inst, inst.names.length)
  inst.names.push(name)
  inst.k.loadSprite(name, page, { singular: true })
  return name
}
