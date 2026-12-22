import { forgetPicture, lazyPicture, pictureOf, wipePictureFringe, cutPicture } from './forest-picture.js'
import { FOREST_LAYER_GRADE, applyForestLayerGradeToCanvas } from './forest-parallax-grain.js'
import { forestFilmGrainBlockPxForTier } from './forest-pixel-density.js'
import { FOREST_PAL } from './forest-palette.js'
import * as DistanceField from '../../../utils/distance-field.js'
import * as RockRim from '../../../utils/rock-rim.js'
import { fbm2 } from '../../../utils/gradient-noise.js'

//
// Picture of the apple bug's burrow: a shaft going down from its mouth on
// the ground into a cave dug in the soil, with edges of broken rock, a ribbed
// back wall and a pebbly floor running from its narrow left end (under the
// shaft) down to the wide right end, ferns, mushrooms and stones along its
// back, cut from assets/forest/tunnel.png and baked at world size once per
// live k.
//
const URL = 'forest/compact/tunnel.webp'
const SPRITE = 'forest0-bug-tunnel-v7'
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
//
// The painted edge of the burrow — a band of even beads RIM.band px wide
// round it — is cut away and broken rock and packed earth laid there
// (utils/rock-rim.js): RIM.thin px wide for a stretch, up to RIM.wide px
// where slabs lie in the wall (noise RIM.len px long), its stones standing up
// to RIM.inside px into the burrow. The sprite is RIM.pad px larger than the
// picture to the sides and down for it; nothing of it over the ground line,
// and the mouth stays open down to RIM.mouth px under that.
//
const RIM = { band: 11, thin: 9, wide: 54, power: 1.6, gain: 1.1, len: 84, octaves: 3, inside: 4, pad: 96, mouth: 9, seed: 6421 }
const RGBA = 4
const SOLID_ALPHA = 128
const image = lazyPicture(URL)
const bakedByK = new WeakMap()

/**
 * Bakes the tunnel once per live k, graded and grained like the forest's
 * other baked material (waits for the picture to load).
 * @param {Object} k - Kaplay instance
 * @param {number} width - World px across the picture
 * @param {number} [depthShare=1] - Height of the picture as a share of its natural height (see layout)
 * @returns {Promise<Object|null>} layout(width, depthShare) plus the picture's sprite
 *   name, its left and width moved out to the rim's (null if the picture failed to load)
 */
export async function load(k, width, depthShare = 1) {
  const cached = bakedByK.get(k)
  if (cached) return cached
  const img = await pictureOf(image)
  if (!img) return null
  const place = layout(width, depthShare)
  const clean = wipePictureFringe(img)
  const canvas = layRim(cutPicture(clean, PICTURE, place.scale, place.scaleY), place)
  clean.width = 0
  clean.height = 0
  applyForestLayerGradeToCanvas(canvas, {
    ...FOREST_LAYER_GRADE.material,
    grainBlockSize: forestFilmGrainBlockPxForTier('gameplay')
  }, GRAIN_SEED)
  k.loadSprite(SPRITE, canvas)
  const out = { ...place, dx: place.dx - RIM.pad, w: place.w + RIM.pad * 2, sprite: SPRITE }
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
//
// The picture with its painted edge replaced by the rock rim (see RIM), on a
// canvas RIM.pad px larger to the sides and down. Gives the picture back.
//
function layRim(picture, place) {
  const { width, height } = picture
  const canvas = document.createElement('canvas')
  canvas.width = width + RIM.pad * 2
  canvas.height = height + RIM.pad
  const ctx = canvas.getContext('2d')
  ctx.drawImage(picture, RIM.pad, 0)
  picture.width = 0
  picture.height = 0
  const ground = Math.round(-place.dy)
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const field = hollowField(image, place, ground)
  for (let y = ground; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      DistanceField.at(field, x, y) > 1 && (image.data[(y * canvas.width + x) * RGBA + RGBA - 1] = 0)
    }
  }
  ctx.putImageData(image, 0, 0)
  RockRim.paint(ctx, {
    box: { x1: 0, y1: ground, x2: canvas.width, y2: canvas.height },
    distanceAt: (x, y) => DistanceField.at(field, x, y),
    widthAt: rimWidthAt,
    widest: RIM.wide,
    inside: RIM.inside,
    colors: FOREST_PAL.burrowRim,
    seed: RIM.seed
  })
  return canvas
}
//
// The burrow's open space: the picture's shape less its band of beads, and
// by the ground only between the mouth's walls.
//
function hollowField({ data, width, height }, place, ground) {
  const x1 = RIM.pad - place.dx + place.mouth.x1
  const x2 = RIM.pad - place.dx + place.mouth.x2
  const solid = (x, y) => data[(Math.max(y, ground) * width + x) * RGBA + RGBA - 1] >= SOLID_ALPHA
  const shape = DistanceField.create({ x: 0, y: 0, cell: 1, cols: width, rows: height, isIn: solid })
  const isOpen = (x, y) => {
    if (y < ground + RIM.mouth) return x >= x1 && x <= x2
    return DistanceField.at(shape, x, y) < -RIM.band
  }
  return DistanceField.create({ x: 0, y: 0, cell: 1, cols: width, rows: height, isIn: isOpen })
}
function rimWidthAt(x, y) {
  const swell = Math.max(0, Math.min(1, 0.5 + fbm2(x / RIM.len, y / RIM.len, RIM.seed, RIM.octaves) * RIM.gain))
  return RIM.thin + (RIM.wide - RIM.thin) * Math.pow(swell, RIM.power)
}
