import { FOREST_LAYER_GRADE, applyForestLayerGradeToCanvas, FOREST_GRAIN_BLOCK_PX } from './forest-parallax-grain.js'
import { freeCanvas } from '../../../utils/bake-cache.js'
import { bakeForestFootPlants, paintForestFootPlants } from './forest-foot-plants.js'
import { clearPictureRect, forgetPicture, lazyPicture, pictureOf } from './forest-picture.js'
import { FOREST_PAL, forestRgb } from './forest-palette.js'
import { forestBareStones, forestGroundStones, loadForestStones } from './forest-stones.js'
import * as TreeRoots from './forest-tree-roots.js'
import * as AntPlace from './forest-ant-place.js'

//
// The left big tree of forest level 0, cut from assets/forest/left_tree.png
// (scaled): the tree above ground (a bare crown, the trunk) stands on the
// ground line, its roots, drawn by code (forest-tree-roots.js), go under
// it into the earth. The loose apple on the
// right of the picture is the one apples growing in the crown are drawn
// from (also a green copy of it for young ones); the hero knocks them loose
// from the start branch (the long low left branch). The picture loads once
// first asked for (lazyPicture); bakes are once per live k.
//
const URL = 'forest/compact/left_tree.webp'
const SCALE = 0.47
const SPRITE_PREFIX = 'forest0-left-tree-v6'
const GRAIN_SEED = 6002
//
// Parts of the picture (px): the tree above ground (TRUNK_X: its trunk's
// middle at the bottom), the loose apple and its round body.
//
const CROWN = { x: 0, y: 0, w: 1048, h: 1019 }
const TRUNK_X = 594.5
//
// The stretch of its trunk its roots' bark is taken from.
//
const BARK = { x: 520, y: 800, w: 150, h: 205 }
const APPLE = { x: 828, y: 750, w: 116, h: 136 }
const APPLE_BODY = { x: 877, y: 837, r: 45 }
//
// The loose apple sits beside the trunk inside the crown's part of the
// picture; this corner (right of the trunk, under the foliage) holds
// nothing else, so it is wiped out of the crown with the apple's faint halo.
//
const CROWN_CLEAR = { x: 680, y: 680, w: 368, h: 339 }
//
// The loose apple is drawn large on the picture; it is shrunk by this much
// so it hangs in the crown at the size of a real apple on such a tree.
//
const APPLE_SIZE = 0.37
//
// The young apple's copy: the picture's red (how far red stands above green
// and blue, in RED_SPAN steps it turns fully green) is redrawn in greens by
// its brightness (the red channel from RED_DARK to RED_LIGHT runs from the
// green shade over the body to the lit green); leaf and stem stay as they are.
//
const UNRIPE_RED_FROM = 20
const UNRIPE_RED_SPAN = 60
const UNRIPE_RED_DARK = 120
const UNRIPE_RED_LIGHT = 225
//
// The trunk's bottom overlaps the ground line by this much (world px), so
// no seam shows between it and the roots.
//
const GROUND_TUCK = 2
//
// Plants hiding the seam where the trunk meets its roots: ferns, grass tufts
// and mushrooms standing on the ground line around the trunk's foot (x from
// the foot in world px, fern size), back to front; baked once per live k
// into one sprite drawn in front of the tree.
//
const FOOT_FERNS = [
  { x: -70, size: 46 }, { x: 66, size: 50 }, { x: -40, size: 40 }, { x: 38, size: 44 },
  { x: -12, size: 34 }, { x: 16, size: 36 }
]
const FOOT_TUFT_FROM = -84
const FOOT_TUFT_TO = 84
const FOOT_TUFT_STEP = 9
const FOOT_MUSHROOMS = [-52, 54]
const FOOT_SPOTTED = [-24, 26]
const FOOT_BAKE_HALF_W = 120
const FOOT_BAKE_ABOVE = 70
const FOOT_BAKE_BELOW = 12
const FOOT_SEED = 6040
//
// Right along the trunk's bottom, by the flower and the burrow too: low grass and small stones (which of the sheet's, mossy or bare).
//
const FOOT_SEAM = { from: -48, to: 48, step: 6, size: 9, range: 11 }
const FOOT_SEAM_STONES = [
  { x: -39, w: 19, pick: 1, isMossy: true }, { x: -21, w: 11, pick: 2, isMossy: false }, { x: -4, w: 15, pick: 4, isMossy: false },
  { x: 13, w: 21, pick: 3, isMossy: true }, { x: 30, w: 12, pick: 5, isMossy: false }, { x: 43, w: 16, pick: 0, isMossy: true }
]
//
// The start branch's walkable top on the picture: its flat stretch from
// where it leaves the leafy tip on into the trunk, up to the trunk's middle.
//
const BRANCH = { x1: 284, x2: 590, y: 673 }
//
// Its trunk where it is bare, for the ants: [y, x1, x2] on the picture, top to bottom.
//
const TRUNK_ROWS = [[505, 566, 618], [550, 573, 622], [600, 580, 630], [650, 582, 628], [730, 547, 630], [810, 545, 633], [890, 545, 645], [1000, 531, 659]]
const BARK_SHARES = [0.14, 0.38, 0.62, 0.86]
//
// The smaller branches up in the crown the ants go out on (never the start branch: Valera sits there), each
// from the trunk, or from the one it grows `on` (its place in this list), to its end: [x, y] on the picture,
// a third 1 where leaves lie over it — an ant is lost to sight there and comes out again further on.
//
const TWIGS = [
  { way: [[588, 505], [560, 471], [526, 439], [492, 424], [468, 409], [452, 397, 1], [380, 362, 1]] },
  { way: [[515, 434], [504, 411], [494, 391], [485, 374, 1], [456, 312, 1]], on: 0 },
  { way: [[598, 505], [597, 460], [607, 422], [616, 392], [624, 370], [630, 350, 1], [655, 275, 1]] },
  { way: [[612, 508], [631, 482], [661, 458], [682, 434], [689, 417], [698, 399, 1], [728, 318, 1]] },
  { way: [[578, 566], [549, 556], [519, 550], [502, 542, 1], [480, 535, 1], [470, 526], [463, 507], [456, 490, 1], [446, 474, 1], [440, 461], [430, 446], [414, 430], [402, 419, 1], [352, 378, 1]] },
  { way: [[622, 578], [642, 557], [657, 535], [665, 512], [684, 497], [702, 482], [721, 466], [732, 458], [746, 449, 1], [806, 415, 1]] },
  { way: [[653, 545], [676, 541], [692, 533], [706, 526, 1], [780, 505, 1]], on: 5 },
  { way: [[625, 635], [650, 616], [668, 601], [680, 588, 1], [698, 576, 1], [711, 568], [736, 554], [748, 544, 1], [758, 534, 1], [768, 524], [789, 505], [802, 488], [814, 474, 1], [860, 424, 1]] }
]
//
// Where birds sit up there: the tops of the bare stretches of those branches (px) — but
// where an apple hangs within APPLE_CLEAR px of the bird (its middle BIRD_UP px over its feet).
//
const APPLE_CLEAR = 26
const BIRD_UP = 14
const PERCHES = [[506, 433], [546, 547], [657, 458], [692, 532], [652, 607], [768, 514]]
const ANTS = { groove: 2, twig: 2 }
const ANT_TWIG = { step: 5, half: [2, 0.8] }
//
// The branch's platform sits this much lower (world px) than its top on the
// picture, so the hero's feet rest in the bark, not on its lit edge.
//
const BRANCH_DROP = 2
//
// Where apples grow on the picture (their bodies' centres), in the order
// they come: under the foliage in the lower right of the crown, over the
// strip of ground a knocked apple drops onto.
//
const APPLE_HANGS = [
  { x: 814, y: 530 }, { x: 760, y: 470 }, { x: 870, y: 470 }, { x: 845, y: 395 }, { x: 790, y: 410 }
]
const image = lazyPicture(URL)
const bakedByK = new WeakMap()
const appleByK = new WeakMap()
let picture = null

/**
 * Waits for the tree picture (once per page), for drawLeftTreeToCanvas().
 * @returns {Promise<void>}
 */
export async function loadForestLeftTreePicture() {
  picture ??= await pictureOf(image)
}

/**
 * Gives the tree picture back (a level that never draws it is running);
 * loadForestLeftTreePicture loads it again.
 */
export function releaseForestLeftTreePicture() {
  forgetPicture(image)
  picture = null
}

/**
 * Paints the tree (roots, then the crown over them) into a canvas, its
 * trunk's foot at a point, at the level's size times a scale (the menu
 * backdrop). Paints nothing until loadForestLeftTreePicture() has resolved.
 * @param {CanvasRenderingContext2D} ctx - Target context
 * @param {{x: number, y: number}} foot - Where the trunk meets the ground
 * @param {number} scale - Size relative to the level's tree
 * @param {Object} room - Where its roots may grow (TreeRoots.paint)
 * @param {CanvasRenderingContext2D} low - Where the greens at its foot go, at the level's size with 0 on its ground
 * @param {Array<{x1: number, x2: number}>} clear - The spans of the ground they leave bare
 * @returns {Array<Object>} Those greens, for their sway
 */
export function drawLeftTreeToCanvas(ctx, foot, scale, room, low, clear) {
  if (!picture) return []
  const s = SCALE * scale
  const crown = document.createElement('canvas')
  crown.width = Math.ceil(CROWN.w * s)
  crown.height = Math.ceil(CROWN.h * s)
  const crownCtx = crown.getContext('2d')
  crownCtx.imageSmoothingQuality = 'high'
  crownCtx.drawImage(picture, CROWN.x, CROWN.y, CROWN.w, CROWN.h, 0, 0, crown.width, crown.height)
  clearPictureRect(crown, CROWN, CROWN_CLEAR, s)
  TreeRoots.paint(ctx, TreeRoots.TREE.LEFT, { img: picture, rect: BARK }, foot, scale, room)
  ctx.drawImage(crown, foot.x - (TRUNK_X - CROWN.x) * s, foot.y - CROWN.h * s + GROUND_TUCK * scale)
  crown.width = 0
  crown.height = 0
  return paintGreens(ctx, foot, scale, low, clear)
}

/**
 * Bakes the tree's parts once per live k (waits for the picture to load).
 * @param {Object} k - Kaplay instance
 * @param {{x: number, y: number}} foot - World point where the trunk meets the ground
 * @param {Array<{x1: number, x2: number}>} [clear] - World ground spans the foot plants leave bare
 * @param {Array<Object>} [shut] - World boxes its roots keep out of (TreeRoots.bake)
 * @returns {Promise<{crown: Object, roots: Object, plants: Object, apple: Object}|null>} Each
 *   part's sprite and world top-left (plants: the greens over the trunk's foot, as bakeForestFootPlants gives them); the apple's
 *   sprite, its young green copy's sprite, its canvas, size and offset of its top-left from
 *   its body's centre (null if the picture failed to load)
 */
export async function bakeLeftTree(k, foot, clear = null, shut = []) {
  const cached = bakedByK.get(k)
  if (cached) return cached
  const img = await pictureOf(image)
  if (!img) return null
  await loadForestStones()
  const crown = bakePart(k, img, CROWN, 'crown', CROWN_CLEAR).name
  const out = {
    plants: bakeFootPlants(k, foot, clear),
    crown: { sprite: crown, x: Math.round(foot.x - (TRUNK_X - CROWN.x) * SCALE), y: Math.round(foot.y - CROWN.h * SCALE + GROUND_TUCK) },
    roots: TreeRoots.bake(k, { id: TreeRoots.TREE.LEFT, tree: TreeRoots.TREE.LEFT, bark: { img, rect: BARK }, foot, shut }),
    apple: await bakeLeftTreeApple(k)
  }
  bakedByK.set(k, out)
  return out
}

/**
 * Bakes only the tree's apple (ripe and young) once per live k, for a scene
 * that paints the tree itself (the menu backdrop).
 * @param {Object} k - Kaplay instance
 * @returns {Promise<Object|null>} The apple's sprite, its young green copy's sprite, its
 *   canvas, size and offset of its top-left from its body's centre (null if the picture
 *   failed to load)
 */
export async function bakeLeftTreeApple(k) {
  const cached = appleByK.get(k)
  if (cached) return cached
  const img = await pictureOf(image)
  if (!img) return null
  const apple = bakePart(k, img, APPLE, 'apple')
  const out = {
    sprite: apple.name,
    unripe: bakeUnripeApple(k, apple.canvas),
    canvas: apple.canvas,
    w: APPLE.w * SCALE * APPLE_SIZE,
    h: APPLE.h * SCALE * APPLE_SIZE,
    dx: (APPLE.x - APPLE_BODY.x) * SCALE * APPLE_SIZE,
    dy: (APPLE.y - APPLE_BODY.y) * SCALE * APPLE_SIZE
  }
  appleByK.set(k, out)
  return out
}

/**
 * Sync read of the apple bakeLeftTreeApple() made on this k.
 * @param {Object} k - Kaplay instance
 * @returns {Object|null}
 */
export function leftTreeApplePicture(k) {
  return appleByK.get(k) ?? null
}

/**
 * The start branch in the world, in the shape the level's branch platform
 * takes (one flat walkable top).
 * @param {{x: number, y: number}} foot - World point where the trunk meets the ground
 * @param {number} [scale=1] - Size of the tree relative to the level's (the menu paints it scaled)
 * @returns {{x1: number, x2: number, y: number, physY: number, platSegs: Array<{x1: number, x2: number, y: number}>}}
 */
export function leftTreeBranch(foot, scale = 1) {
  const a = toWorld(foot, BRANCH.x1, BRANCH.y, scale)
  const b = toWorld(foot, BRANCH.x2, BRANCH.y, scale)
  const x1 = Math.round(a.x)
  const x2 = Math.round(b.x)
  const y = Math.round(a.y + BRANCH_DROP * scale)
  return { x1, x2, y, physY: y, platSegs: [{ x1, x2, y }] }
}

/**
 * What of it the forest's ants crawl over: its trunk and the smaller branches in its crown.
 * @param {{x: number, y: number}} foot - World point where the trunk meets the ground
 * @param {number} z - The tree's draw z
 * @param {number} [scale=1] - Size of the tree relative to the level's
 * @param {() => boolean} [isShown] - Whether it shows now
 * @returns {Array<Object>} Places (forest-ant-place.js)
 */
export function antPlaces(foot, z, scale = 1, isShown) {
  const from = { x: TRUNK_X, y: CROWN.y + CROWN.h }
  const trunk = AntPlace.onBark({ rows: TRUNK_ROWS, shares: BARK_SHARES, at: from, foot, scale: SCALE * scale, z, ants: ANTS.groove, isShown })
  const twigs = TWIGS.map(({ way }) => AntPlace.onLine({
    ...AntPlace.underLeaves(way.map(([x, y, isUnder]) => ({ ...toWorld(foot, x, y, scale), isUnder: Boolean(isUnder) })), ANT_TWIG.step * scale),
    half: ANT_TWIG.half.map(half => half * scale), z, ants: ANTS.twig, isAloft: true, isShown
  }))
  TWIGS.forEach(({ on }, i) => (on === undefined ? trunk : [twigs[on]]).forEach(from => AntPlace.link(from, twigs[i])))
  return [...trunk, ...twigs]
}

/**
 * Where birds sit on it.
 * @param {{x: number, y: number}} foot - World point where the trunk meets the ground
 * @param {() => boolean} [isShown] - Whether it shows now
 * @returns {Array<{x: number, y: number, isShown: Function}>}
 */
export function birdPerches(foot, isShown) {
  const apples = leftTreeApples(foot)
  return PERCHES.map(([x, y]) => ({ ...toWorld(foot, x, y), isShown })).filter(({ x, y }) => apples.every(apple => Math.hypot(apple.x - x, apple.y - y + BIRD_UP) > apple.r + APPLE_CLEAR))
}

/**
 * Where apples grow in the world (their bodies' centres, in the order they
 * come) and their bodies' radius.
 * @param {{x: number, y: number}} foot - World point where the trunk meets the ground
 * @param {number} [scale=1] - Size of the tree relative to the level's (the menu paints it scaled)
 * @returns {Array<{x: number, y: number, r: number}>}
 */
export function leftTreeApples(foot, scale = 1) {
  return APPLE_HANGS.map(hang => ({ ...toWorld(foot, hang.x, hang.y, scale), r: APPLE_BODY.r * SCALE * APPLE_SIZE }))
}
//
// One part of the picture on its own canvas at world size (minus an
// optional wiped rect of the picture), graded and grained like the forest's
// other baked material.
//
function bakePart(k, img, part, id, clear = null) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(part.w * SCALE)
  canvas.height = Math.ceil(part.h * SCALE)
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, part.x, part.y, part.w, part.h, 0, 0, canvas.width, canvas.height)
  clear && clearPictureRect(canvas, part, clear, SCALE)
  applyForestLayerGradeToCanvas(canvas, {
    ...FOREST_LAYER_GRADE.material,
    grainBlockSize: FOREST_GRAIN_BLOCK_PX
  }, GRAIN_SEED)
  const name = `${SPRITE_PREFIX}-${id}`
  k.loadSprite(name, canvas)
  return { name, canvas }
}
//
// The young apple: a copy of the baked (graded, grained) apple with its red
// redrawn in palette greens, so its grain stays.
//
function bakeUnripeApple(k, src) {
  const canvas = document.createElement('canvas')
  canvas.width = src.width
  canvas.height = src.height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(src, 0, 0)
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const ramp = ['unripeShade', 'unripe', 'unripeLight'].map(key => forestRgb(FOREST_PAL.forestTreeFruit[key]))
  const px = image.data
  for (let i = 0; i < px.length; i += 4) {
    const w = clamp01((px[i] - Math.max(px[i + 1], px[i + 2]) - UNRIPE_RED_FROM) / UNRIPE_RED_SPAN)
    if (w <= 0) continue
    const green = rampColor(ramp, clamp01((px[i] - UNRIPE_RED_DARK) / (UNRIPE_RED_LIGHT - UNRIPE_RED_DARK)))
    px[i] += (green.r - px[i]) * w
    px[i + 1] += (green.g - px[i + 1]) * w
    px[i + 2] += (green.b - px[i + 2]) * w
  }
  ctx.putImageData(image, 0, 0)
  const name = `${SPRITE_PREFIX}-apple-unripe`
  k.loadSprite(name, canvas)
  return name
}
//
// A colour along three stops (dark, middle, light) at t in 0..1.
//
function rampColor(ramp, t) {
  const u = t * (ramp.length - 1)
  const i = Math.min(ramp.length - 2, Math.floor(u))
  const f = u - i
  const a = ramp[i]
  const b = ramp[i + 1]
  return { r: a.r + (b.r - a.r) * f, g: a.g + (b.g - a.g) * f, b: a.b + (b.b - a.b) * f }
}
function clamp01(v) {
  return Math.max(0, Math.min(1, v))
}
//
// The plants over the trunk's foot on one canvas (ground line at its
// FOOT_BAKE_ABOVE row), graded and grained like the forest floor; in the clear spans
// only the seam's.
//
function bakeFootPlants(k, foot, clear) {
  return bakeForestFootPlants(k, { name: `${SPRITE_PREFIX}-foot-plants`, ...footPlants(foot, 1, clear) })
}
function footPlants(foot, scale, clear) {
  return {
    halfW: FOOT_BAKE_HALF_W,
    above: FOOT_BAKE_ABOVE,
    below: FOOT_BAKE_BELOW,
    seed: FOOT_SEED,
    ferns: FOOT_FERNS,
    tufts: { from: FOOT_TUFT_FROM, to: FOOT_TUFT_TO, step: FOOT_TUFT_STEP },
    mushrooms: FOOT_MUSHROOMS,
    spotted: FOOT_SPOTTED,
    seam: { ...FOOT_SEAM, stones: seamStones() },
    clear: clear && clear.map(span => ({ x1: (span.x1 - foot.x) / scale, x2: (span.x2 - foot.x) / scale }))
  }
}
//
// The same greens on a canvas.
//
function paintGreens(ctx, foot, scale, low, clear) {
  const greens = paintForestFootPlants(footPlants(foot, scale, clear))
  const { canvas, front, dx, dy } = greens
  const x = foot.x / scale
  ctx.drawImage(canvas, foot.x + dx * scale, foot.y + dy * scale, canvas.width * scale, canvas.height * scale)
  low.drawImage(front, x + dx, dy)
  freeCanvas(canvas)
  freeCanvas(front)
  return greens.low.map(plant => ({ ...plant, x: x + plant.x }))
}
function seamStones() {
  return FOOT_SEAM_STONES.flatMap(({ x, w, pick, isMossy }) => {
    const sheet = isMossy ? forestGroundStones() : forestBareStones()
    const canvas = sheet[pick % sheet.length]?.canvas
    return canvas ? [{ x, canvas, w, h: w * canvas.height / canvas.width }] : []
  })
}
//
// World point of a point on the picture (above the ground line: the trunk's
// bottom on the picture is the foot).
//
function toWorld(foot, px, py, scale = 1) {
  const s = SCALE * scale
  return { x: foot.x + (px - TRUNK_X) * s, y: foot.y + (py - (CROWN.y + CROWN.h)) * s }
}
