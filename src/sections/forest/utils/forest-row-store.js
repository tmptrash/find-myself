import * as BakeCache from '../../../utils/bake-cache.js'
import * as LayoutRandom from './forest-layout-random.js'
//
// The rows of trees behind the forest (level0.js: bakeParallaxLayer), kept between visits in the bake store: each row's finished
// picture and what was worked out as it was painted (`facts`: where birds sit on its trees, where it is solid). A row is as wide as
// the window shows of it, so they are kept for one window's width only, the last one; and only while the forest is laid by a
// start number (forest-layout-random.js): laid by chance its trees stand otherwise at every visit.
//
const SCOPE = 'forest0-rows'
const FACTS = '-facts'

/**
 * Reads in what an earlier visit kept for a view of this width: before take().
 * @param {number} w - The view's width (world px)
 * @returns {Promise<void>}
 */
export function open(w) {
  return LayoutRandom.isFixed() ? BakeCache.open(SCOPE, false, `-${w}`) : Promise.resolve()
}

/**
 * Whether every one of these rows is kept: then nothing they are painted with has to be loaded.
 * @param {Array<string>} names - The rows' names
 * @returns {boolean}
 */
export function hasAll(names) {
  return names.every(name => BakeCache.has(SCOPE, name) && BakeCache.has(SCOPE, name + FACTS))
}

/**
 * A kept row, if it is there and of this size.
 * @param {string} name - The row's name
 * @param {number} w - Its picture's width
 * @param {number} h - And height
 * @returns {{canvas: HTMLCanvasElement, facts: Object}|null} The picture (its owner gives it back) and what goes with it
 */
export function take(name, w, h) {
  const facts = BakeCache.json(SCOPE, name + FACTS)
  const canvas = facts && BakeCache.image(SCOPE, name)
  if (!canvas) return null
  if (canvas.width === w && canvas.height === h) return { canvas, facts }
  BakeCache.freeCanvas(canvas)
  return null
}

/**
 * Keeps a row painted anew.
 * @param {string} name - The row's name
 * @param {HTMLCanvasElement} canvas - Its finished picture
 * @param {Object} facts - What goes with it: plain data
 */
export function keep(name, canvas, facts) {
  BakeCache.keepImage(SCOPE, name, canvas)
  BakeCache.keepJson(SCOPE, name + FACTS, facts)
}

/**
 * Writes what was painted anew for the next visit and lets go of the rest: once the level shows.
 */
export function settle() {
  BakeCache.release(SCOPE)
  BakeCache.save(SCOPE)
}
