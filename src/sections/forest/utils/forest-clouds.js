import { CFG } from '../../../cfg.js'
import { freeCanvas } from '../../../utils/bake-cache.js'
import { createCanvasAtlasBuilder, shuffledCopy } from '../../../utils/helper.js'
import { FOREST_LAYER_GRADE, applyForestFilmGrainToCanvas, applyParallaxPostFxToContext } from './forest-parallax-grain.js'
import { forestDepthBlurRadiusPx } from './forest-focus-depth.js'
import { cutPicture, forgetPicture, lazyPicture, pictureOf } from './forest-picture.js'
//
// Clouds of forest level 0, cut from assets/forest/clouds.png: a few of the
// sheet's clouds drifting slowly left to right along the top of the
// view, some before the parallax forest, some between its rows (DEPTH). One
// wind carries them all: those of one depth go together, none overtaking
// another. As the camera goes along the level each depth goes with the row of
// trees right behind it (`paces`), so a cloud keeps to the trees it floats
// before, and the wind alone moves it over them; they keep their height on
// the screen. Each depth is finished as the row behind which it is: the
// farther, the softer and the paler, the smaller and the slower. Each cloud
// wraps round from the right end of what the camera ever shows of its depth to
// the left one. The sheet's faint white speckle round the clouds is cut away
// (alpha under SPECK_ALPHA). The sheet loads once first asked for
// (lazyPicture); sprites are baked once per live k.
//
const URL = 'forest/compact/clouds.webp'
const GRAIN_SEED = 7900
const SPECK_ALPHA = 48
//
// The clouds on the sheet (px).
//
const CLOUDS = [
  { x: 65, y: 80, w: 477, h: 117 },
  { x: 627, y: 66, w: 434, h: 137 },
  { x: 1147, y: 105, w: 454, h: 78 },
  { x: 1703, y: 66, w: 394, h: 133 },
  { x: 82, y: 297, w: 421, h: 132 },
  { x: 606, y: 299, w: 454, h: 128 },
  { x: 1159, y: 306, w: 431, h: 112 },
  { x: 1704, y: 332, w: 385, h: 77 },
  { x: 1149, y: 568, w: 437, h: 62 },
  { x: 66, y: 550, w: 451, h: 94 },
  { x: 624, y: 516, w: 409, h: 141 },
  { x: 1703, y: 522, w: 391, h: 129 }
]
//
// Where a cloud is: behind the middle row of trees, behind the near one, before them all.
//
export const DEPTH = { FAR: 0, MID: 1, FRONT: 2 }
//
// The far row's own contrast would leave nothing of a cloud, pale as it is.
//
const FAR_CONTRAST = 0.56
//
// Each depth's: one cloud per `spacing` px, their size (world px per
// sheet px, a little random), drift speed (px/s, a little random), the
// band they float in (`band` px from its top), which of the sheet's they are, and the finish of a row of trees that far
// (`blur`: its tier; none: sharp).
//
const LAYERS = [
  { spacing: 330, scale: 0.34, speed: 2, band: 230, looks: [1, 5, 7, 9], blur: 'background', grade: { ...FOREST_LAYER_GRADE.far, contrast: FAR_CONTRAST } },
  { spacing: 400, scale: 0.38, speed: 3, band: 190, looks: [2, 4, 8, 11], blur: 'midground', grade: FOREST_LAYER_GRADE.mid },
  { spacing: 520, scale: 0.43, speed: 4, band: 150, looks: [0, 3, 6, 10] }
]
const CLOUD_SCALE_JITTER = 0.2
const CLOUD_SPEED_JITTER = 0.06
//
// Room round a blurred cloud for its soft edge (of the blur).
//
const BLUR_ROOM = 3
const VIEW_PAD = 20
//
// A view that shows less of the forest's height than this (a phone on its side) has no sky at its top: hung there the clouds would float before the trunks.
//
const LOW_VIEW = CFG.visual.forest.playfieldHeight * 0.56
const picture = lazyPicture(URL, cutSpeckle, true)
const bakedByK = new WeakMap()
let sheet = null

/**
 * Waits for the cloud sheet (once per page).
 * @returns {Promise<void>}
 */
export async function loadForestClouds() {
  sheet ??= await pictureOf(picture)
}

/**
 * Gives the cloud sheet back (a level that never draws it is running);
 * loadForestClouds loads it again.
 */
export function releaseForestClouds() {
  forgetPicture(picture)
  sheet = null
}

/**
 * Whether a view is too low for the clouds to hang from its top: they stay up in the sky then, out of sight.
 * @param {number} viewH - Its height (world px)
 * @returns {boolean}
 */
export function isLowView(viewH) {
  return viewH < LOW_VIEW
}

/**
 * Creates the drifting clouds (each depth's spread evenly along what shows of it, each a
 * random cloud of that depth's at a random height in its band).
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay inst
 * @param {number} cfg.x1 - World X of the view's left end, the camera at the level's left one
 * @param {number} cfg.x2 - World X of the view's right end there
 * @param {number} cfg.topY - World Y of the bands' top
 * @param {number} [cfg.bandShare=1] - How much of the bands' height they take (a low view: less, or they would float before the trunks)
 * @param {number} [cfg.travel=0] - How far the camera ever goes from there (px)
 * @param {number[]} [cfg.paces] - By depth which share of the camera's way it is passed by (none: the camera never moves)
 * @param {(pace: number) => number} [cfg.shiftAt] - How far what is passed by at such a pace now stands off its place (px; none: the camera never moves)
 * @param {() => number} [cfg.dropAt] - How far down from the bands' top the view has gone (px; none: it never does): they hang that much lower
 * @param {() => number} [cfg.rng=Math.random] - Random in [0, 1)
 * @returns {Object} Clouds inst
 */
export function create(cfg) {
  const { k, x1, x2, topY, bandShare = 1, travel = 0, paces = [], shiftAt = null, dropAt = null, rng = Math.random } = cfg
  const maxW = Math.max(...CLOUDS.map(c => c.w)) * Math.max(...LAYERS.map(layer => layer.scale)) * (1 + CLOUD_SCALE_JITTER)
  const layers = LAYERS.map((layer, depth) => {
    const pace = paces[depth] ?? 0
    const span = x2 - x1 + travel * pace + maxW * 2
    return { pace, span, clouds: cloudsOf(layer, span, topY, bandShare, rng) }
  })
  return { k, layers, shiftAt, dropAt, start: x1 - maxW, posScratch: k.vec2(0, 0) }
}

/**
 * Draws one depth's clouds on screen where they have drifted to in the world
 * (nothing before the sheet has loaded).
 * @param {Object} inst - Clouds inst
 * @param {number} depth - DEPTH.*
 */
export function onDraw(inst, depth) {
  const k = inst.k
  const sprites = bakeSprites(k)
  if (!sprites) return
  const { pace, span, clouds } = inst.layers[depth]
  const shift = inst.shiftAt?.(pace) ?? 0
  const drop = inst.dropAt?.() ?? 0
  const camX = k.getCamPos().x
  const halfView = k.width() / 2 / (k.getCamScale().x || 1) + VIEW_PAD
  const minX = camX - halfView
  const maxX = camX + halfView
  const t = k.time()
  const pos = inst.posScratch
  for (let i = 0; i < clouds.length; i++) {
    const cloud = clouds[i]
    const s = sprites[cloud.look]
    const w = s.tileW * cloud.scale
    const x = shift + inst.start + ((cloud.offset + cloud.speed * t) % span)
    if (x + w < minX || x > maxX) continue
    pos.x = x
    pos.y = cloud.y + drop
    k.drawSprite({
      sprite: s.name,
      quad: s.quad,
      pos,
      width: w,
      height: s.tileH * cloud.scale
    })
  }
}
//
// A depth's clouds along its span. Those of a finished row are baked at their usual size, the sharp ones at the sheet's.
//
function cloudsOf({ spacing, scale, speed, band, looks, blur }, span, topY, bandShare, rng) {
  const count = Math.max(1, Math.round(span / spacing))
  let left = []
  return Array.from({ length: count }, (_, i) => {
    left.length || (left = shuffledCopy(looks, rng))
    return {
      look: left.pop(),
      scale: (blur ? 1 : scale) * (1 + (rng() * 2 - 1) * CLOUD_SCALE_JITTER),
      speed: speed * (1 + (rng() * 2 - 1) * CLOUD_SPEED_JITTER),
      offset: (i + rng() * 0.5) / count * span,
      y: topY + rng() * band * bandShare
    }
  })
}
//
// Every cloud of the sheet packed into one grained atlas sprite per live k
// so all visible clouds submit in a single GPU batch.
//
function bakeSprites(k) {
  const cached = bakedByK.get(k)
  if (cached) return cached
  if (!sheet) return null
  const atlas = createCanvasAtlasBuilder()
  const out = CLOUDS.map((rect, i) => {
    const layer = LAYERS.find(({ looks }) => looks.includes(i))
    return atlas.register(layer.blur ? softCloud(rect, layer, GRAIN_SEED + i) : sharpCloud(rect, GRAIN_SEED + i))
  })
  atlas.build(k)
  bakedByK.set(k, out)
  return out
}
function sharpCloud(rect, seed) {
  const canvas = cutPicture(sheet, rect, 1)
  applyForestFilmGrainToCanvas(canvas, seed)
  return canvas
}
//
// A cloud finished as the row of trees it goes with.
//
function softCloud(rect, { scale, blur, grade }, seed) {
  const blurRadius = forestDepthBlurRadiusPx(blur)
  const room = Math.ceil(blurRadius * BLUR_ROOM)
  const cut = cutPicture(sheet, rect, scale)
  const canvas = document.createElement('canvas')
  canvas.width = cut.width + room * 2
  canvas.height = cut.height + room * 2
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(cut, room, room)
  freeCanvas(cut)
  applyParallaxPostFxToContext(ctx, canvas.width, canvas.height, { blurRadius, grade, grainSeedOffset: seed })
  return canvas
}
//
// Copy of the sheet without its faint speckle (one pixel read of the loaded
// image, never of a drawn GPU canvas).
//
function cutSpeckle(img) {
  const canvas = document.createElement('canvas')
  canvas.width = img.width
  canvas.height = img.height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(img, 0, 0)
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height)
  for (let p = 3; p < data.data.length; p += 4) data.data[p] < SPECK_ALPHA && (data.data[p] = 0)
  ctx.putImageData(data, 0, 0)
  return canvas
}
