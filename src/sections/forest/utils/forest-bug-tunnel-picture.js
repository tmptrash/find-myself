import { forgetPicture, lazyPicture, pictureOf, wipePictureFringe, cutPicture } from './forest-picture.js'
import { FOREST_LAYER_GRADE, applyForestLayerGradeToCanvas } from './forest-parallax-grain.js'
import { forestFilmGrainBlockPxForTier } from './forest-pixel-density.js'

//
// Picture of the apple bug's burrow: a shaft going down from its mouth on
// the ground into a cave dug in the soil, with crumbly earth edges, a ribbed
// back wall and a pebbly floor running from its narrow left end (under the
// shaft) down to the wide right end, ferns, mushrooms and stones along its
// back, cut from assets/forest/tunnel.png and baked at world size once per
// live k.
//
const URL = 'forest/compact/tunnel.webp'
const SPRITE = 'forest0-bug-tunnel-v5'
const GRAIN_SEED = 6417
//
// On the picture (px): the part kept (the whole burrow), the anchor it is
// placed by (the middle of the shaft's mouth across, the flat top of the
// mouth's earth lip down: it lies on the ground line), the mouth's inner
// span and its lip's outer span, the line the bug's feet walk along the
// cave's floor from the left end to the right end (between the back wall's
// foot and the floor's front edge, past the pebbles), where it rests in the
// cave (clear of the shaft's foot, where the cave is tall enough for it)
// and where the apples it stores lie at the right end.
//
const PICTURE = { x: 24, y: 61, w: 1701, h: 746 }
const ANCHOR = { x: 196, y: 78 }
const MOUTH = { x1: 125, x2: 268 }
const LIP = { x1: 27, x2: 371 }
const REST_X = 450
const FLOOR = [
  { x: 150, y: 470 },
  { x: 200, y: 490 },
  { x: 300, y: 520 },
  { x: 400, y: 555 },
  { x: 500, y: 590 },
  { x: 600, y: 625 },
  { x: 700, y: 648 },
  { x: 800, y: 660 },
  { x: 900, y: 665 },
  { x: 1000, y: 668 },
  { x: 1100, y: 665 },
  { x: 1200, y: 660 },
  { x: 1300, y: 656 },
  { x: 1400, y: 655 },
  { x: 1500, y: 650 },
  { x: 1580, y: 645 }
]
const PILE_X = 1460
const image = lazyPicture(URL)
const bakedByK = new WeakMap()

/**
 * Bakes the tunnel once per live k, graded and grained like the forest's
 * other baked material (waits for the picture to load).
 * @param {Object} k - Kaplay instance
 * @param {number} width - World px across the picture
 * @param {number} [depthShare=1] - Height of the picture as a share of its natural height (see layout)
 * @returns {Promise<Object|null>} layout(width, depthShare) plus the picture's sprite
 *   name (null if the picture failed to load)
 */
export async function load(k, width, depthShare = 1) {
  const cached = bakedByK.get(k)
  if (cached) return cached
  const img = await pictureOf(image)
  if (!img) return null
  const place = layout(width, depthShare)
  const clean = wipePictureFringe(img)
  const canvas = cutPicture(clean, PICTURE, place.scale, place.scaleY)
  clean.width = 0
  clean.height = 0
  applyForestLayerGradeToCanvas(canvas, {
    ...FOREST_LAYER_GRADE.material,
    grainBlockSize: forestFilmGrainBlockPxForTier('gameplay')
  }, GRAIN_SEED)
  k.loadSprite(SPRITE, canvas)
  const out = { ...place, sprite: SPRITE }
  bakedByK.set(k, out)
  return out
}

/**
 * Gives the picture back (a level that never draws it is running): what is
 * baked of it stays; load takes it anew for a k it has not baked for.
 */
export function release() {
  forgetPicture(image)
}

/**
 * Where the burrow sits round its anchor (the middle of its mouth on the
 * ground line; no picture needed, so the level can plan around it).
 * @param {number} width - World px across the picture
 * @param {number} [depthShare=1] - Height of the picture as a share of its natural
 *   height: the whole burrow is pressed down to it, so the cave lies higher
 *   under the ground and a low screen shows all of it
 * @returns {Object} Scale (across and down), size, the picture's top-left, the mouth's span
 *   and its earth lip's span on the ground, the feet's walking line in the
 *   cave, where the bug rests there and the apples' spot at the far end,
 *   all world px from the anchor
 *   ({ scale, scaleY, w, h, dx, dy, mouth: {x1, x2}, lip: {x1, x2}, floor: [{x, y}], restX, pileX })
 */
export function layout(width, depthShare = 1) {
  const scale = width / PICTURE.w
  const scaleY = scale * depthShare
  const across = x => (x - ANCHOR.x) * scale
  return {
    scale,
    scaleY,
    w: width,
    h: PICTURE.h * scaleY,
    dx: across(PICTURE.x),
    dy: (PICTURE.y - ANCHOR.y) * scaleY,
    mouth: { x1: across(MOUTH.x1), x2: across(MOUTH.x2) },
    lip: { x1: across(LIP.x1), x2: across(LIP.x2) },
    floor: FLOOR.map(p => ({ x: across(p.x), y: (p.y - ANCHOR.y) * scaleY })),
    restX: across(REST_X),
    pileX: across(PILE_X)
  }
}
