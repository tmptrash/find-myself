import { createSeededRandom } from '../../../utils/seeded-random.js'
import { FOREST_CFG } from '../cfg.js'
//
// The luck by which the level's things are placed: the bomb trees, the stalk-eyes, the stones, the mushrooms, the clouds,
// the rows of trees behind. All of it comes of one start number (FOREST_CFG.layout.seed): the same number lays the same
// forest at every load. Each kind has a run of its own, so that one of them changed does not move the others, nor does it matter which
// is laid first. With no number the page draws one for itself: another forest at every load.
//
const SEED_RANGE = 0x7fffffff
const HASH_START = 2166136261
const HASH_STEP = 16777619
const PAGE_SEED = Math.floor(Math.random() * SEED_RANGE)

/**
 * The luck for one kind of things, from its beginning.
 * @param {string} kind - What is placed by it
 * @returns {() => number} Random in [0, 1)
 */
export function create(kind) {
  let hash = HASH_START ^ (FOREST_CFG.layout.seed ?? PAGE_SEED)
  for (let i = 0; i < kind.length; i++) hash = Math.imul(hash ^ kind.charCodeAt(i), HASH_STEP)
  return createSeededRandom(hash)
}
