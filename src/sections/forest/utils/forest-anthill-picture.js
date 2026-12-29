import * as Plan from './forest-anthill-plan.js'
import { FOREST_LAYER_GRADE, FOREST_GRAIN_BLOCK_PX, applyForestLayerGradeToCanvas } from './forest-parallax-grain.js'
import { cutPicture, forgetPicture, lazyPicture, pictureOf } from './forest-picture.js'
//
// The pictures of the anthill, cut from assets/forest/anthill.png once per live k: the nest cut open in the
// soil with what is kept in it, its mound and the queen, no ants (these live: components/ants.js).
//
const URL = 'forest/compact/anthill.webp'
//
// Baked DENSITY px to a world px: what lies in the chambers is tiny.
//
export const DENSITY = 2.5
//
// Each piece's rect on the sheet, and where its corner was in the picture the plan is traced off.
//
const NEST = { rect: { x: 4, y: 4, w: 936, h: 807 }, at: { x: 56, y: 549 } }
const MOUND = { rect: { x: 4, y: 819, w: 472, h: 212 }, at: { x: 262, y: 356 } }
const QUEEN = { rect: { x: 500, y: 819, w: 148, h: 72 }, at: { x: 0, y: 0 } }
//
// The queen is drawn a little smaller than painted: a worker here is smaller beside her.
//
const QUEEN_SCALE = 0.72
const SPRITE = { nest: 'forest0-anthill-nest-v3', mound: 'forest0-anthill-mound-v3', queen: 'forest0-anthill-queen-v2' }
const GRAIN_SEED = 8311
const image = lazyPicture(URL)
const bakedFor = new WeakMap()

/**
 * Bakes the anthill's pictures (waits for the sheet to load). Each k cuts pieces of its own: a phone going fullscreen while the menu
 * loads has two engines waiting here at once, and the pieces they shared came to the second one emptied by the first.
 * @param {Object} k - Kaplay instance
 * @returns {Promise<Object|null>} What `get` gives (null if the picture failed to load)
 */
export async function load(k) {
  if (bakedFor.has(k)) return bakedFor.get(k)
  const img = await pictureOf(image)
  if (bakedFor.has(k)) return bakedFor.get(k)
  if (!img) return null
  const pieces = cutPieces(img)
  bakedFor.set(k, {
    nest: finish(k, pieces.nest, SPRITE.nest, NEST, GRAIN_SEED),
    mound: finish(k, pieces.mound, SPRITE.mound, MOUND, GRAIN_SEED + 1),
    queen: finish(k, pieces.queen, SPRITE.queen, QUEEN, GRAIN_SEED + 2)
  })
  forgetPicture(image)
  return bakedFor.get(k)
}

/**
 * The pictures baked for a k.
 * @param {Object} k - Kaplay instance
 * @returns {{nest: Object, mound: Object, queen: Object}|null} Each { sprite, x, y, w, h }: world px from the mound's middle on the ground's line (the queen's x and y mean nothing), null: not baked
 */
export function get(k) {
  return bakedFor.get(k) ?? null
}
function cutPieces(img) {
  const scale = Plan.SCALE * DENSITY
  return { nest: cutPicture(img, NEST.rect, scale), mound: cutPicture(img, MOUND.rect, scale), queen: cutPicture(img, QUEEN.rect, scale * QUEEN_SCALE) }
}
function finish(k, canvas, sprite, { at }, seed) {
  const [w, h] = [canvas.width / DENSITY, canvas.height / DENSITY]
  applyForestLayerGradeToCanvas(canvas, { ...FOREST_LAYER_GRADE.material, grainBlockSize: FOREST_GRAIN_BLOCK_PX }, seed)
  k.loadSprite(sprite, canvas, { singular: true, filter: 'linear' })
  canvas.width = 0
  return { sprite, x: (at.x - Plan.MIDDLE.x) * Plan.SCALE, y: (at.y - Plan.MIDDLE.y) * Plan.SCALE, w, h }
}
