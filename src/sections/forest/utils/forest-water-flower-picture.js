import { freeCanvas } from '../../../utils/bake-cache.js'
import { forgetPicture, lazyPicture, pictureOf, wipePictureFringe, cutPicture } from './forest-picture.js'
import { FOREST_LAYER_GRADE, applyForestFilmGrainToCanvas, applyForestLayerGradeToCanvas, FOREST_GRAIN_BLOCK_PX } from './forest-parallax-grain.js'
import * as MossCushion from '../../../utils/moss-cushion.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
import * as RootNet from '../../../utils/root-net.js'
import * as MeasuredWay from '../../../utils/measured-way.js'
import { FOREST_PAL } from './forest-palette.js'

//
// Picture of the water flower: a stem rising out of four leaves on the ground
// and arching over to the right (the picture's own arches to the left: it is
// mirrored), its leafy bell hanging from its end open downwards, a pipette in
// it that the drop comes out of. Cut from assets/forest/water_flower.png into
// its parts, baked at world size once per live k: they are put together and
// bent by forest-water-flower-shape.js. The picture loads once first asked for
// (lazyPicture).
//
const URL = 'forest/compact/water_flower.webp'
const SPRITE = 'forest0-water-flower-v8'
const GRAIN_SEED = 6301
//
// On the picture (px): where the stem's cut end stands (GROUND_SINK world px
// under the ground line), the picture's top, the bell with its neck, the stem,
// and the pipette's mouth, where the drop hangs from.
//
const FOOT = { x: 643, y: 832 }
const TOP_Y = 36
const GROUND_SINK = 2
const BELL = { x: 38, y: 34, w: 370, h: 372 }
const STEM = { x: 388, y: 76, w: 352, h: 764 }
const MOUTH = { x: 183, y: 393 }
//
// The vein in the middle of the stem, from its foot to the bell's neck: the
// line the stem bends along, a round one through these points, VEIN_FINE to a
// gap. STEM_HALF: half the stem's breadth. The vein is not in its middle:
// SIDES, at each of these points, are how far it is from it to the stem's one
// edge and to the other.
//
const VEIN = [[643, 834], [643, 790], [645, 746], [651, 702], [662, 660], [675, 618], [688, 575], [697, 532], [702, 489], [703, 445], [700, 401], [693, 357], [682, 315], [666, 274], [646, 234], [620, 198], [590, 167], [554, 140], [515, 121], [472, 110], [428, 109], [402, 112]]
const VEIN_FINE = 6
const STEM_HALF = 38
const SIDES = [[41, 34], [41, 34], [41, 33], [40, 32], [41, 30], [41, 29], [42, 29], [42, 28], [42, 28], [41, 27], [41, 26], [41, 26], [41, 26], [41, 26], [41, 25], [40, 25], [39, 24], [38, 22], [36, 21], [34, 20], [31, 19], [30, 19]]
//
// The four leaves at the stem's foot, two to either side: each one's box and
// the end of its stalk on the picture, how far that stands from the stem's
// foot (world px), its size of the picture's, how far it is turned
// round its foot (rad), and whether it is in front of the stem: the two smaller
// ones are, their stalks lying across it. As painted, not mirrored.
//
const LEAVES = [
  { box: { x: 806, y: 114, w: 364, h: 276 }, base: { x: 1150, y: 384 }, at: { x: -2, y: 1 }, size: 0.8, tilt: 0.1, isFront: false },
  { box: { x: 1322, y: 110, w: 412, h: 280 }, base: { x: 1343, y: 383 }, at: { x: 2, y: 1 }, size: 0.78, tilt: -0.16, isFront: false },
  { box: { x: 810, y: 466, w: 372, h: 312 }, base: { x: 1161, y: 771 }, at: { x: 2.6, y: -2.5 }, size: 0.6, tilt: -0.42, isFront: true },
  { box: { x: 1338, y: 466, w: 390, h: 314 }, base: { x: 1356, y: 772 }, at: { x: -2.4, y: -1.5 }, size: 0.56, tilt: 0.36, isFront: true }
]
//
// A cushion of yellow moss, the ground line's own (forest-floor.js), lies in
// front of the stem's foot, between its leaves: SPOT.w px wide, SPOT.rise
// px high, its tongues SPOT.hang px down over the soil.
//
const SPOT_SPRITE = 'forest0-water-flower-moss-v3'
const SPOT_GRAIN_SEED = 6303
const SPOT = { w: 40, rise: 6, hang: 2, seed: 6305 }
const SPOT_PAD = 3
//
// Its root: the stem itself going on down out of its foot — as thick, in the
// same bark, the same vein in its middle — through the soil to
// the left and just out of the lake's bank, only its tip in the water, where it
// drinks what the flower drips — ROOT.main, its knots from the foot (world
// px; drawn in or out along the ground for its tip to end ROOT_PAST_SHORE px
// past the lake's shore line, where the bank is at its depth), w px thick at the
// foot (null: as the stem) to its tip, and a thinner branch (ROOT.side) off it staying in the soil;
// rootlets on both (ROOT_LETS), hanging free in the water at its end, in the
// tones of that bark.
//
const ROOT_SPRITE = 'forest0-water-flower-root-v6'
const ROOT_GRAIN_SEED = 6307
const ROOT_SEED = 6311
const ROOT = {
  main: { knots: [[0, 0], [0, 12], [-7, 24], [-25, 33], [-54, 29], [-86, 41], [-118, 42], [-150, 40], [-180, 33], [-206, 32], [-227, 29]], w: [null, 3.4] },
  side: { knots: [[-10, 26], [-19, 45], [-44, 60], [-62, 78], [-90, 84]], w: [5.4, 1.4] }
}
const ROOT_REACH = 227
const ROOT_PAST_SHORE = 59
const ROOT_LETS = { ...RootNet.THICK.rootlets, every: [13, 26], long: [14, 40] }
const ROOT_LETS_FROM = 16
const ROOT_LETS_TOP = 7
const ROOT_PAD = 4
const COLORS = FOREST_PAL.waterFlower
const ROOT_INKS = { rootContour: COLORS.barkRim, root: COLORS.bark, rootLight: COLORS.barkLight }
//
// The bark is laid along a root in cuts across it, one a px of its way, each
// lapping BARK_LAP px over its neighbours: read off the stem to and fro between
// BARK_FROM and BARK_TO px of its vein. SMOOTH: a root's line is taken every
// so many of its points, a round line through them. Each cut is laid by
// halves, from the stem's vein to its edge on the root's middle to its edge:
// so the painted vein itself runs down the middle of the root, thinner as it is.
// The side branch has none: its halves are both the bark past BARE_FROM px of
// the vein on its wider side. EDGE_SOFT px past a root's edge the painted edge
// fades out.
//
const BARK_LAP = 0.7
const BARK_FROM = 40
const BARK_TO = 900
const BARK_CUT = 14
const SMOOTH = 3
const BARE_FROM = 14
const EDGE_SOFT = 0.5
const HALF = 0.5
const image = lazyPicture(URL)
const bakedByK = new WeakMap()
const rootsByK = new WeakMap()

/**
 * Bakes the picture's parts once per live k, graded and grained like the
 * forest's other baked material (waits for the picture to load).
 * @param {Object} k - Kaplay instance
 * @param {number} height - World px from the stem's foot to the picture's top
 * @returns {Promise<Object|null>} layout(height) plus the parts (`stem`, `bell`,
 *   `leaves`: { sprite, x, y, w, h } from the stem's foot, world px; a leaf's
 *   `base`, `tilt`, `isFront` too), the `vein` ({ x, y } from the foot up), the stem's half
 *   width (`half`) and the moss spot's sprite with its centre below the foot
 *   ({ sprite, dy }) (null if the picture failed to load)
 */
export async function load(k, height) {
  const cached = bakedByK.get(k)
  if (cached) return cached
  const img = await pictureOf(image)
  if (!img) return null
  const scale = scaleFor(height)
  const clean = wipePictureFringe(img)
  bakeSpot(k)
  const out = {
    ...layout(height),
    stem: bakePart(k, clean, STEM, scale, 'stem', GRAIN_SEED),
    bell: bakePart(k, clean, BELL, scale, 'bell', GRAIN_SEED + 1),
    leaves: LEAVES.map((leaf, i) => bakeLeaf(k, clean, leaf, scale, i)),
    vein: veinLine().map(({ x, y }) => fromFoot(x, y, scale)),
    half: (STEM_HALF + 1) * scale,
    spot: { sprite: SPOT_SPRITE, dy: 0 },
    bark: { picture: barkOf(clean), scale }
  }
  clean.width = 0
  clean.height = 0
  bakedByK.set(k, out)
  return out
}

/**
 * The flower's root, reaching the lake's bank, baked once per live k and
 * distance (its picture loaded first).
 * @param {Object} k - Kaplay instance
 * @param {number} toShore - World px from the stem's foot left to the lake's shore line
 * @returns {{sprite: string, dx: number, dy: number, way: Array<{x: number, y: number, w: number}>}} Its sprite, its top left from the foot, and its middle line from the foot to its tip
 */
export function rootTo(k, toShore) {
  const roots = rootsByK.get(k) ?? new Map()
  rootsByK.set(k, roots)
  const reach = Math.round(toShore) + ROOT_PAST_SHORE
  roots.has(reach) || roots.set(reach, bakeRoot(k, reach, bakedByK.get(k).bark))
  return roots.get(reach)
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
 * @param {number} height - World px from the stem's foot to the picture's top
 * @returns {Object} Width, its left end and the pipette's mouth from the stem's
 *   foot, world px ({ w, dx, heart: { x, y } })
 */
export function layout(height) {
  const scale = scaleFor(height)
  const leaves = LEAVES.map(leaf => leafBox(leaf, scale))
  const dx = Math.min(...leaves.map(box => box.x))
  const right = Math.max(...leaves.map(box => box.x + box.w), fromFoot(BELL.x, 0, scale).x)
  return { w: right - dx, dx, heart: fromFoot(MOUTH.x, MOUTH.y, scale) }
}
function scaleFor(height) {
  return height / (FOOT.y - TOP_Y)
}
//
// A point of the picture's stem and bell from the stem's foot (world px),
// mirrored.
//
function fromFoot(x, y, scale) {
  return { x: (FOOT.x - x) * scale, y: (y - FOOT.y) * scale + GROUND_SINK }
}
function leafBox({ box, base, at, size }, scale) {
  const own = scale * size
  return { x: at.x + (box.x - base.x) * own, y: at.y + (box.y - base.y) * own, w: box.w * own, h: box.h * own }
}
//
// One part of the stem and bell at world size, mirrored, and where it lies.
//
function bakePart(k, src, rect, scale, name, seed) {
  const { x, y } = fromFoot(rect.x + rect.w, rect.y, scale)
  const sprite = `${SPRITE}-${name}`
  bakeGraded(k, mirrored(cutPicture(src, rect, scale)), sprite, seed)
  return { sprite, x, y, w: rect.w * scale, h: rect.h * scale }
}
function bakeLeaf(k, src, leaf, scale, i) {
  const sprite = `${SPRITE}-leaf-${i}`
  bakeGraded(k, cutPicture(src, leaf.box, scale * leaf.size), sprite, GRAIN_SEED + LEAVES.length + i)
  return { sprite, ...leafBox(leaf, scale), base: leaf.at, tilt: leaf.tilt, isFront: leaf.isFront }
}
//
// Graded and grained like the forest's other baked material, on the GPU; the
// canvas is given back.
//
function bakeGraded(k, canvas, sprite, seed) {
  applyForestLayerGradeToCanvas(canvas, {
    ...FOREST_LAYER_GRADE.material,
    grainBlockSize: FOREST_GRAIN_BLOCK_PX
  }, seed)
  k.loadSprite(sprite, canvas)
  freeCanvas(canvas)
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
// The stem alone, kept for the roots to be laid with its bark: they are baked
// once the level says how far the lake is.
//
function barkOf(src) {
  return cutPicture(src, STEM, 1)
}
//
// The root (see ROOT), its sprite's top left from the stem's foot.
//
function bakeRoot(k, reach, bark) {
  const rng = createSeededRandom(ROOT_SEED)
  const main = { knots: ROOT.main.knots.map(([x, y]) => [x * reach / ROOT_REACH, y]), w: [STEM_HALF * 2 * bark.scale, ROOT.main.w[1]] }
  const lines = [ROOT.side, main].map(spec => growRoot(rng, spec))
  const sprite = `${ROOT_SPRITE}-${reach}`
  const rootlets = RootNet.sproutAll(rng, lines, ROOT_LETS_FROM, isUnderGround, ROOT_LETS)
  const box = RootNet.boxOf([...lines, ...rootlets], ROOT_PAD)
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(box.x2 - box.x1)
  canvas.height = Math.ceil(box.y2 - box.y1)
  const ctx = canvas.getContext('2d')
  RootNet.paint(ctx, { lines: [], roots: [], rootlets }, ROOT_INKS, box.x1, box.y1, RootNet.THICK.look)
  const ways = lines.map(smoothed)
  ctx.translate(-box.x1, -box.y1)
  layBark(ctx, bark.picture, ways[0], false)
  layBark(ctx, bark.picture, ways[1], true)
  bakeGraded(k, canvas, sprite, ROOT_GRAIN_SEED)
  return { sprite, dx: box.x1, dy: box.y1, way: ways[1] }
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
// A root's line made round, a point a px or so.
//
function smoothed(line) {
  const knots = line.filter((_, i) => i % SMOOTH === 0 || i === line.length - 1)
  const count = Math.ceil(line.at(-1).s)
  const w = knots.map(p => ({ x: p.w, y: 0 }))
  return MeasuredWay.measured(Array.from({ length: count + 1 }, (_, i) => {
    const at = i / count * (knots.length - 1)
    return { ...MeasuredWay.flowing(knots, at), w: MeasuredWay.through(w, at).x }
  }))
}
//
// The vein as a smooth line on the picture, each point with the stem's SIDES
// there.
//
function veinLine() {
  const knots = VEIN.map(([x, y]) => ({ x, y }))
  const sides = SIDES.map(([x, y]) => ({ x, y }))
  const count = (VEIN.length - 1) * VEIN_FINE
  return Array.from({ length: count + 1 }, (_, i) => {
    const at = i / VEIN_FINE
    const { x: left, y: right } = MeasuredWay.through(sides, at)
    return { ...MeasuredWay.flowing(knots, at), left, right }
  })
}
//
// The stem's bark along a line (see BARK_LAP), as wide as the line is, with the
// vein in it or without.
//
function layBark(ctx, picture, way, hasVein) {
  const vein = MeasuredWay.measured(veinLine().map(p => ({ ...p, x: p.x - STEM.x, y: p.y - STEM.y })))
  let gone = 0
  for (let i = way.length - 1; i > 0; i--) {
    const [a, b] = [way[i], way[i - 1]]
    const long = Math.abs(b.s - a.s)
    const size = a.w / (STEM_HALF * 2)
    gone += long / size
    const cut = { a, b, long, size, at: toAndFro(gone) }
    const { left, right } = sidesAt(vein, cut.at)
    layHalf(ctx, picture, vein, cut, -1, { from: hasVein ? 0 : -BARE_FROM, to: -left })
    layHalf(ctx, picture, vein, cut, 1, hasVein ? { from: 0, to: right } : { from: -BARE_FROM, to: -left })
  }
}
function sidesAt(vein, s) {
  return vein.find(p => p.s >= s) ?? vein.at(-1)
}
//
// Half of a cut, on the root's one side (`side`: -1, 1): the picture turned so
// that its vein there runs along the line, its bark from `from` to `to` px off the
// vein stretched from the root's middle to its edge.
//
function layHalf(ctx, picture, vein, { a, b, long, size, at }, side, { from, to }) {
  const here = MeasuredWay.pointAt(vein, at)
  const next = MeasuredWay.pointAt(vein, at + BARK_CUT)
  const half = a.w * HALF * side
  ctx.save()
  ctx.translate(a.x, a.y)
  ctx.rotate(Math.atan2(b.y - a.y, b.x - a.x))
  ctx.beginPath()
  ctx.rect(-BARK_LAP, 0, long + BARK_LAP * 2, half + side * EDGE_SOFT)
  ctx.clip()
  ctx.scale(size, half / (to - from))
  ctx.translate(0, -from)
  ctx.rotate(-Math.atan2(next.y - here.y, next.x - here.x))
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(picture, -here.x, -here.y)
  ctx.restore()
}
function toAndFro(gone) {
  const long = BARK_TO - BARK_FROM
  const at = gone % (long * 2)
  return BARK_FROM + (at > long ? long * 2 - at : at)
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
  freeCanvas(canvas)
}
