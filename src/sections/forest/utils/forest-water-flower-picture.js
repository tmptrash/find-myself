import { forgetPicture, lazyPicture, pictureOf, wipePictureFringe, cutPicture } from './forest-picture.js'
import { FOREST_LAYER_GRADE, applyForestFilmGrainToCanvas, applyForestLayerGradeToCanvas } from './forest-parallax-grain.js'
import { forestFilmGrainBlockPxForTier } from './forest-pixel-density.js'
import * as MossCushion from '../../../utils/moss-cushion.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
import * as RootNet from '../../../utils/root-net.js'
import { FOREST_PAL } from './forest-palette.js'

//
// Picture of the water flower: a smooth stem rising out of two leaves on
// the ground and arching over to the right, where its leafy bell hangs open
// downwards (the picture's own arches to the left: it is mirrored), so a bubble drawn behind the picture seems to grow out of the
// bell's mouth. Cut from assets/forest/water_flower.png and baked at world
// size once per live k. The picture loads once first asked for
// (lazyPicture).
//
const URL = 'forest/compact/water_flower.webp'
const SPRITE = 'forest0-water-flower-v6'
const GRAIN_SEED = 6301
//
// On the picture (px): the plant's box, the ground line (the stem's cut
// end sinks a little below it), the stem's foot and the flower's heart,
// where the bubble hangs from: the middle of the bell's mouth between its
// lowest petals, a little up inside, so the bubble's top sits inside the
// bell. The whole plant stands GROUND_SINK world px lower than the ground
// line.
//
const PLANT = { x: 296, y: 224, w: 852, h: 829 }
const GROUND_Y = 1043
const STEM_FOOT_X = 749
const FLOWER_HEART = { x: 465, y: 505 }
const GROUND_SINK = 1
//
// A cushion of yellow moss, the ground line's own (forest-floor.js), lies in
// front of the stem's foot, between its two leaves: SPOT.w px wide, SPOT.rise
// px high, its tongues SPOT.hang px down over the soil.
//
const SPOT_SPRITE = 'forest0-water-flower-moss-v3'
const SPOT_GRAIN_SEED = 6303
const SPOT = { w: 40, rise: 6, hang: 2, seed: 6305 }
const SPOT_PAD = 3
//
// Its root: out of the stem's foot, from the ground line on — as thick as the
// stem and right under it, straight on down at first — through the soil to
// the left and out of the lake's bank, only its tip in the water, where it
// drinks what the flower drips — ROOT.main, its knots from the foot (world
// px), ROOT.w px thick at the foot to its tip, and a thinner branch
// (ROOT.side) off it staying in the soil;
// rootlets on both (ROOT_LETS), hanging free in the water at its end. In the
// inks of the stalk-eyes' roots.
//
const ROOT_SPRITE = 'forest0-water-flower-root-v3'
const ROOT_GRAIN_SEED = 6307
const ROOT_SEED = 6311
const ROOT = {
  main: { knots: [[0, 0], [0, 12], [-7, 24], [-25, 33], [-54, 29], [-86, 41], [-118, 42], [-142, 51], [-156, 57]], w: [6.6, 1.6] },
  side: { knots: [[-10, 26], [-19, 45], [-44, 60], [-62, 78], [-90, 84]], w: [4.6, 1] }
}
const ROOT_LETS = { ...RootNet.THICK.rootlets, every: [13, 26], long: [14, 40] }
const ROOT_LETS_FROM = 16
const ROOT_LETS_TOP = 7
const ROOT_PAD = 4
const ROOT_INKS = FOREST_PAL.forestEyeFlower
const image = lazyPicture(URL)
const bakedByK = new WeakMap()

/**
 * Bakes the picture once per live k, graded and grained like the forest's
 * other baked material (waits for the picture to load).
 * @param {Object} k - Kaplay instance
 * @param {number} height - World px from the picture's bottom to its top
 * @returns {Promise<Object|null>} layout(height) plus the sprite name and the
 *   stem's foot as its anchor ({ x, y } in -1..1 across the sprite), to draw
 *   it rotated round the foot, and the moss spot's sprite with its centre
 *   below the foot ({ sprite, dy }), and its root's with its top left from the
 *   foot ({ sprite, dx, dy }) (null if the picture failed to load)
 */
export async function load(k, height) {
  const cached = bakedByK.get(k)
  if (cached) return cached
  const img = await pictureOf(image)
  if (!img) return null
  const scale = height / PLANT.h
  const clean = wipePictureFringe(img)
  const canvas = bakePart(k, clean, PLANT, scale, SPRITE, GRAIN_SEED)
  clean.width = 0
  clean.height = 0
  const place = layout(height)
  bakeSpot(k)
  const spot = { sprite: SPOT_SPRITE, dy: 0 }
  const out = { ...place, sprite: SPRITE, anchor: footAnchor(place, canvas), spot, root: bakeRoot(k) }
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
 * Where the picture sits round the stem's foot on the ground line (no
 * picture needed, so the level can plan around it before the bake).
 * @param {number} height - World px from the picture's bottom to its top
 * @returns {Object} Width, top-left and the flower's heart from the stem's
 *   foot, world px ({ w, dx, dy, heart: { x, y } })
 */
export function layout(height) {
  const scale = height / PLANT.h
  return {
    w: PLANT.w * scale,
    dx: (STEM_FOOT_X - PLANT.x - PLANT.w) * scale,
    dy: (PLANT.y - GROUND_Y) * scale + GROUND_SINK,
    heart: { x: (STEM_FOOT_X - FLOWER_HEART.x) * scale, y: (FLOWER_HEART.y - GROUND_Y) * scale + GROUND_SINK }
  }
}
//
// One part of the picture at world size, mirrored, graded and grained like the
// forest's other baked material.
//
function bakePart(k, src, rect, scale, sprite, seed) {
  const canvas = mirrored(cutPicture(src, rect, scale))
  applyForestLayerGradeToCanvas(canvas, {
    ...FOREST_LAYER_GRADE.material,
    grainBlockSize: forestFilmGrainBlockPxForTier('gameplay')
  }, seed)
  k.loadSprite(sprite, canvas)
  return canvas
}
function mirrored(src) {
  const canvas = document.createElement('canvas')
  canvas.width = src.width
  canvas.height = src.height
  const ctx = canvas.getContext('2d')
  ctx.translate(src.width, 0)
  ctx.scale(-1, 1)
  ctx.drawImage(src, 0, 0)
  src.width = 0
  src.height = 0
  return canvas
}
//
// The root (see ROOT), its sprite's top left from the stem's foot.
//
function bakeRoot(k) {
  const rng = createSeededRandom(ROOT_SEED)
  const lines = [ROOT.side, ROOT.main].map(spec => growRoot(rng, spec))
  const rootlets = RootNet.sproutAll(rng, lines, ROOT_LETS_FROM, isUnderGround, ROOT_LETS)
  const box = RootNet.boxOf([...lines, ...rootlets], ROOT_PAD)
  const canvas = document.createElement('canvas')
  canvas.width = box.x2 - box.x1
  canvas.height = box.y2 - box.y1
  RootNet.paint(canvas.getContext('2d'), { lines, roots: [], rootlets }, ROOT_INKS, box.x1, box.y1, RootNet.THICK.look)
  applyForestLayerGradeToCanvas(canvas, {
    ...FOREST_LAYER_GRADE.material,
    grainBlockSize: forestFilmGrainBlockPxForTier('gameplay')
  }, ROOT_GRAIN_SEED)
  k.loadSprite(ROOT_SPRITE, canvas)
  return { sprite: ROOT_SPRITE, dx: box.x1, dy: box.y1 }
}
function growRoot(rng, { knots, w }) {
  const line = RootNet.growLine(rng, knots, isUnderGround)
  RootNet.widen(line, w[0], w[1])
  return line
}
function isUnderGround(x, y) {
  return y >= ROOT_LETS_TOP || x > -ROOT_LETS_TOP
}
//
// The moss at the stem's foot, the ground line in the canvas' middle.
//
function bakeSpot(k) {
  const canvas = document.createElement('canvas')
  canvas.width = SPOT.w + SPOT_PAD * 2
  canvas.height = (Math.max(SPOT.rise, SPOT.hang) + SPOT_PAD) * 2
  MossCushion.paint(canvas.getContext('2d'), {
    x1: SPOT_PAD,
    x2: SPOT_PAD + SPOT.w,
    y: canvas.height / 2,
    rise: SPOT.rise,
    hang: SPOT.hang,
    tones: FOREST_PAL.forestFloor.rimDry,
    seed: SPOT.seed
  })
  applyForestFilmGrainToCanvas(canvas, SPOT_GRAIN_SEED)
  k.loadSprite(SPOT_SPRITE, canvas)
}
//
// Measured on the baked canvas, so the picture drawn at the stem's foot
// with this anchor lands on the same pixels as at its top-left.
//
function footAnchor(place, canvas) {
  return { x: -place.dx / canvas.width * 2 - 1, y: -place.dy / canvas.height * 2 - 1 }
}
