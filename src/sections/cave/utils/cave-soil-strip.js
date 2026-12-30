import * as BakeCache from '../../../utils/bake-cache.js'
import * as StripPage from '../../../utils/strip-page.js'
import * as Layout from './cave-layout.js'
import * as Solid from './cave-solid.js'
//
// The terrain's tiles (cave-terrain.js) as they lie on the GPU: without the air of the cave's halls, a fifth of
// them. Of each finished tile only the strips with anything in them are taken (strip-page.js): rows of ROW_CELLS cells of its map
// (cave-solid.js), each from its first cell that is not bare to its last one with no bare one between.
// The pages are kept between visits (bake-cache.js) with the list of their strips.
//
const SPRITE_PREFIX = 'cave0-soil-strips-'
const STRIPS_BAKE = 'soil-strips'
const ROW_CELLS = 2

/**
 * Starts an empty set of strips, filled tile by tile (takeTile) and closed by finish().
 * @param {Object} k - Kaplay instance
 * @param {string} [tag=''] - Put before its sprites' names (a trial bake of the layers panel: not kept for the next visit)
 * @returns {Object} Strip pages inst
 */
export function create(k, tag = '') {
  return StripPage.create(k, tag + SPRITE_PREFIX, tag ? {} : { keep: keepPage })
}

/**
 * The strips kept from an earlier visit, loaded on this k.
 * @param {Object} k - Kaplay instance
 * @returns {Object|null} Strip pages inst (null: not kept, the tiles must be baked)
 */
export function fromStore(k) {
  const kept = BakeCache.json(Layout.BAKE_SCOPE, STRIPS_BAKE)
  return kept && StripPage.fromKept(k, SPRITE_PREFIX, kept, takePage)
}

/**
 * Takes the strips of a finished tile.
 * @param {Object} inst - Strip pages inst
 * @param {HTMLCanvasElement} tile - The tile
 * @param {{x: number, y: number, w: number, h: number}} at - Its place in the world
 * @param {Object} solid - The terrain's map, this tile read into it
 */
export function takeTile(inst, tile, at, solid) {
  StripPage.take(inst, tile, at, stripsOf(at, solid))
}

/**
 * Loads the last page and keeps the list of the strips for the next visit.
 * @param {Object} inst - Strip pages inst (`keep`: it is no trial)
 */
export function finish(inst) {
  StripPage.finish(inst)
  inst.keep && BakeCache.keepJson(Layout.BAKE_SCOPE, STRIPS_BAKE, StripPage.listOf(inst))
}
function keepPage(name, page) {
  BakeCache.keepImage(Layout.BAKE_SCOPE, name, page, true)
}
function takePage(name) {
  return BakeCache.image(Layout.BAKE_SCOPE, name)
}
//
// Where a tile has anything, as strips of world px, none past its sides.
//
function stripsOf({ x, y, w, h }, solid) {
  const { cell } = solid
  const longest = Math.floor(StripPage.longestOf(Layout.WORLD_W) / cell)
  const strips = []
  const right = Math.ceil((x + w) / cell)
  const bottom = Math.ceil((y + h) / cell)
  for (let row = y / cell; row < bottom; row += ROW_CELLS) {
    const end = Math.min(bottom, row + ROW_CELLS)
    let from = -1
    for (let col = x / cell; col <= right; col++) {
      const isInked = col < right && !isBareColumn(solid, col, row, end)
      if (from >= 0 && (!isInked || col - from === longest)) {
        strips.push({ x: from * cell, y: row * cell, w: Math.min(x + w, col * cell) - from * cell, h: Math.min(y + h, end * cell) - row * cell })
        from = -1
      }
      from < 0 && isInked && (from = col)
    }
  }
  return strips
}
function isBareColumn(solid, col, from, to) {
  for (let row = from; row < to; row++) {
    if (!Solid.isBareCell(solid, col, row)) return false
  }
  return true
}
