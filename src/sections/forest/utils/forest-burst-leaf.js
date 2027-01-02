import { TREE_LEAF_KIT } from '../../../tree-leaf-kit.js'
import { FOREST_LAYER_GRADE, applyForestLayerGradeToCanvas } from './forest-parallax-grain.js'
import { cutPicture, lazyPicture, pictureOf } from './forest-picture.js'
//
// The leaves that come down in the forest: the very ones of its trees, cut out of their pictures (scripts/pack-tree-leaves.js), as big
// as they are on the tree — the left big tree's four-leaved ones, the right one's pale rosettes, the bomb trees' leaves and the
// petals of their blossoms, the only kind a bomb bursts into. All on one picture, baked once per live k.
//
const URL = 'forest/compact/tree_leaves.webp'
const SPRITE = 'forest0-tree-leaves'
const GRAIN_SEED = 7500
export const KIND = { LEFT: 'left', RIGHT: 'right', LEAF: 'leaf', PETAL: 'petal' }
//
// World px per picture px: as each tree stands in the level.
//
const SCALE = { [KIND.LEFT]: 0.47, [KIND.RIGHT]: 0.53, [KIND.LEAF]: 0.38, [KIND.PETAL]: 0.38 }
const picture = lazyPicture(URL, graded, true)
const bakedByK = new WeakMap()
let sheet = null

/**
 * Waits for their sheet (once per page: it is small, and kept): before bake().
 * @returns {Promise<void>}
 */
export async function load() {
  sheet ??= await pictureOf(picture)
}

/**
 * Puts them on the GPU (at the level's load, so that no burst does it in the game).
 * @param {Object} k - Kaplay instance
 */
export function bake(k) {
  if (bakedByK.has(k) || !sheet) return
  k.loadSprite(SPRITE, sheet, { singular: true, filter: 'linear' })
  const { w, h, ...trees } = TREE_LEAF_KIT
  const lookOf = (kind, cell) => ({
    name: SPRITE,
    quad: k.quad(cell.x / w, cell.y / h, cell.w / w, cell.h / h),
    wide: cell.w / cell.h,
    long: cell.h * SCALE[kind]
  })
  bakedByK.set(k, Object.fromEntries(Object.entries(trees).map(([kind, cells]) => [kind, cells.map(cell => lookOf(kind, cell))])))
}

/**
 * One of a kind by lot.
 * @param {Object} k - Kaplay instance
 * @param {string} kind - KIND.*
 * @returns {{name: string, quad: Object, wide: number, long: number}|null} Its sprite and place on it, its breadth by its length, its length on the tree (px); null while their picture is not there
 */
export function pickOf(k, kind) {
  bake(k)
  const looks = bakedByK.get(k)?.[kind]
  return looks ? looks[Math.floor(Math.random() * looks.length)] : null
}
function graded(img) {
  const canvas = cutPicture(img, { x: 0, y: 0, w: TREE_LEAF_KIT.w, h: TREE_LEAF_KIT.h }, 1)
  applyForestLayerGradeToCanvas(canvas, FOREST_LAYER_GRADE.decor, GRAIN_SEED)
  return canvas
}
