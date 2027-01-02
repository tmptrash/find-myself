import { createSeededRandom, textSeed } from '../../../utils/seeded-random.js'
import { FOREST_CFG } from '../cfg.js'
//
// The luck by which the level's things are placed: the bomb trees, the stalk-eyes, the stones, the mushrooms, the clouds,
// the rows of trees behind. All of it comes of one start number (FOREST_CFG.layout.seed): the same number lays the same
// forest at every load. Each kind has a run of its own, so that one of them changed does not move the others, nor does it matter which
// is laid first. With no number the page draws one for itself: another forest at every load.
//
const SEED_RANGE = 0x7fffffff
const HASH_START = 2166136261
const PAGE_SEED = Math.floor(Math.random() * SEED_RANGE)

/**
 * The luck for one kind of things, from its beginning.
 * @param {string} kind - What is placed by it
 * @returns {() => number} Random in [0, 1)
 */
export function create(kind) {
  return createSeededRandom(textSeed(kind, HASH_START ^ (FOREST_CFG.layout.seed ?? PAGE_SEED)))
}

/**
 * Whether the forest is laid by a start number: then it is the same at every load, and what is painted of it can be kept.
 * @returns {boolean}
 */
export function isFixed() {
  return FOREST_CFG.layout.seed !== null
}
