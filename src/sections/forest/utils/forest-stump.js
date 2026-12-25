import { CFG } from '../../../cfg.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
import * as PlantSway from './forest-plant-sway.js'
import { bakeForestFootPlants, paintForestFootPlants } from './forest-foot-plants.js'
import { freeCanvas } from '../../../utils/bake-cache.js'
import { FOREST_LAYER_GRADE, applyForestLayerGradeToCanvas, FOREST_GRAIN_BLOCK_PX } from './forest-parallax-grain.js'
import * as ShoreTree from './forest-shore-tree.js'
import * as TreeRoots from './forest-tree-roots.js'
import * as AntPlace from './forest-ant-place.js'
//
// A felled tree's stump: the foot of the shore tree's trunk (the same
// painting as the trees round it), a flat sawn cut on top in the bark's own
// warm browns with its growth rings and greens at its foot. The hero stands on
// the cut, over the centipede's reach (the level gives it its collider).
// Baked once per live k; needs ShoreTree.loadForestShoreTree() resolved.
//
// STUMP_H: the cut over the ground line — well over the centipede's back
// (under 40 px), well under a plain jump's top (about 130 px at the feet).
// The trunk's foot is taken as it stands TRUNK_H px tall and only its
// bottom STUMP_H kept, so the stump is squat, not a narrower trunk.
//
export const STUMP_H = 58
const TRUNK_H = 92
const SPRITE_NAME = 'forest0-stump'
const GRAIN_SEED = 7820
//
// The cut: an uneven oval CUT_RY px high either side of its middle line (the
// walk surface), RIM_PTS points round it moved by up to RIM_JITTER; the pale
// wood RIM_W inside the bark; its rings as shares of it, off centre by
// RING_SHIFT px.
//
const CUT_RY = 7.5
const RIM_PTS = 26
const RIM_JITTER = 0.9
const RIM_W = 3.5
const RINGS = [0.8, 0.6, 0.4, 0.2]
const RING_SHIFT = 2.5
const RING_W = 1.1
const HEART_SHARE = 0.08
const CONTOUR_W = 1.4
const PAD_TOP = 14
const SOLID_ALPHA = 128
const RGBA = 4
//
// The ants' ways: up the grooves of its bark, so far across it, and along the near half of
// the cut's edge, ANT_RIM of the cut wide and deep (px): ANT_RIM.pts points of it.
//
const BARK_SHARES = [0.12, 0.36, 0.64, 0.88]
const ANTS = { groove: 1, rim: 3 }
const ANT_RIM = { wide: 0.88, deep: 0.55, pts: 14, half: 0.8 }
//
// Greens at its foot (world px from its middle).
//
const PLANTS_HALF_W = 70
const PLANTS_ABOVE = 34
const PLANTS_BELOW = 10
const PLANTS_DZ = 0.1
const PLANTS_FERNS = [{ x: -58, size: 22 }, { x: 60, size: 26 }]
const PLANTS_TUFTS = { from: -62, to: 62, step: 31 }
const PLANTS_MUSHROOMS = [-64]
const PLANTS_SPOTTED = []
const PLANTS = {
  halfW: PLANTS_HALF_W,
  above: PLANTS_ABOVE,
  below: PLANTS_BELOW,
  seed: GRAIN_SEED,
  ferns: PLANTS_FERNS,
  tufts: PLANTS_TUFTS,
  mushrooms: PLANTS_MUSHROOMS,
  spotted: PLANTS_SPOTTED
}
const bakedByK = new WeakMap()

/**
 * Stands the stump on the ground line.
 * @param {Object} cfg - Configuration
 * @param {Object} cfg.k - Kaplay inst
 * @param {number} cfg.x - World x of its trunk's middle
 * @param {number} cfg.floorY - Ground line Y
 * @param {Object} cfg.sway - The level's swaying plants (forest-plant-sway.js)
 * @param {number} cfg.z - Draw layer of the stump (its greens just over it)
 * @returns {{x1: number, x2: number, y: number}|null} The cut the hero may
 *   stand on, null if the trunk's picture failed to load
 */
export function create(cfg) {
  const { k, x, floorY, sway, z } = cfg
  const look = bake(k)
  if (!look) return null
  k.add([k.sprite(look.stump.sprite), k.pos(Math.round(x + look.stump.dx), floorY + look.stump.dy), k.z(z)])
  const greens = PlantSway.addFootPlants(sway, look.plants, x, floorY, z + PLANTS_DZ)
  k.add([k.z(z + PLANTS_DZ), { draw() { PlantSway.drawRow(greens) } }])
  return { x1: Math.round(x + look.cutX1), x2: Math.round(x + look.cutX2), y: floorY - STUMP_H }
}

/**
 * What of it the forest's ants crawl over: the grooves of its bark and the edge of its cut.
 * @param {{x1: number, x2: number}} cut - Its cut's ends (world px)
 * @param {number} floorY - Ground line Y
 * @param {number} z - Its draw layer
 * @param {number} [scale=1] - Its size over the level's
 * @returns {Array<Object>} Places (forest-ant-place.js)
 */
export function antPlaces({ x1, x2 }, floorY, z, scale = 1) {
  const middle = (x1 + x2) / 2
  const rx = (x2 - x1) / 2 * ANT_RIM.wide
  const cutY = floorY - STUMP_H * scale
  const line = Array.from({ length: ANT_RIM.pts }, (_, i) => {
    const turn = Math.PI * (1 - i / (ANT_RIM.pts - 1))
    return { x: middle + Math.cos(turn) * rx, y: cutY + Math.sin(turn) * CUT_RY * ANT_RIM.deep * scale }
  })
  const rim = AntPlace.onLine({ line, half: [ANT_RIM.half * scale], z, ants: ANTS.rim, isAloft: true })
  const grooves = AntPlace.onBark({ rows: [[cutY + CUT_RY * scale, x1, x2], [floorY, x1, x2]], shares: BARK_SHARES, at: { x: 0, y: 0 }, foot: { x: 0, y: 0 }, scale: 1, z, ants: ANTS.groove })
  grooves.forEach(groove => AntPlace.link(rim, groove, 1))
  return [rim, ...grooves]
}

/**
 * The cut's ends of a stump painted on a canvas (paintOnCanvas()).
 * @param {number} x - Its trunk's middle there
 * @param {number} scale - Canvas px per level px
 * @returns {{x1: number, x2: number}|null} Null before the shore tree's picture is loaded
 */
export function cutOnCanvas(x, scale) {
  const ends = ShoreTree.cutEnds(TRUNK_H)
  return ends && { x1: x + ends.x1 * scale, x2: x + ends.x2 * scale }
}

/**
 * The stump's roots (forest-tree-roots.js) as a static layer for the merged
 * earth sprite: under the apple bug's burrow, which hides where they pass
 * behind it.
 * @param {Object} k - Kaplay inst
 * @param {number} x - World x of its trunk's middle
 * @param {number} floorY - Ground line Y
 * @returns {Array<{sprite: string, x: number, y: number}>}
 */
export function undergroundLayers(k, x, floorY) {
  return [TreeRoots.bake(k, { id: TreeRoots.TREE.STUMP, tree: TreeRoots.TREE.STUMP, bark: ShoreTree.trunkBark(), foot: { x, y: floorY } })]
}

/**
 * Paints the stump, its roots and its greens onto a canvas, its trunk's foot at a
 * point, at the level's size times a scale (the menu's backdrop: not
 * graded, the backdrop grains its whole picture at once). Needs
 * ShoreTree.loadForestShoreTree() resolved; nothing is painted before.
 * @param {CanvasRenderingContext2D} ctx - Canvas context
 * @param {{x: number, y: number}} foot - Trunk's foot on the ground line
 * @param {number} scale - Size over the level's
 * @param {CanvasRenderingContext2D} low - The layer of the small plants that sway, at the level's size, 0 on the ground line
 * @returns {Array<Object>} Its greens on that layer (forest-plant-sway.js's plants, X in the level's px from the layer's left)
 */
export function paintOnCanvas(ctx, foot, scale, low) {
  const body = paintBody()
  if (!body) return []
  const plants = paintForestFootPlants(PLANTS)
  TreeRoots.paint(ctx, TreeRoots.TREE.STUMP, ShoreTree.trunkBark(), foot, scale)
  ctx.drawImage(body.canvas, foot.x + body.dx * scale, foot.y + body.dy * scale, body.canvas.width * scale, body.canvas.height * scale)
  ctx.drawImage(plants.canvas, foot.x + plants.dx * scale, foot.y + plants.dy * scale, plants.canvas.width * scale, plants.canvas.height * scale)
  const x = foot.x / scale
  low.drawImage(plants.front, x + plants.dx, plants.dy)
  freeCanvas(body.canvas)
  freeCanvas(plants.canvas)
  freeCanvas(plants.front)
  return plants.low.map(plant => ({ ...plant, x: x + plant.x }))
}

/**
 * The grass and ferns at its foot, for their roots (the menu's backdrop).
 * @returns {Array<{x: number, size: number}>} Their feet from the trunk's middle and heights (the level's px)
 */
export function rootedPlants() {
  return PLANTS_FERNS
}
//
// The stump and its greens as sprites, with their places from its foot.
//
function bake(k) {
  const cached = bakedByK.get(k)
  if (cached) return cached
  const body = paintBody()
  if (!body) return null
  applyForestLayerGradeToCanvas(body.canvas, {
    ...FOREST_LAYER_GRADE.material,
    grainBlockSize: FOREST_GRAIN_BLOCK_PX
  }, GRAIN_SEED)
  k.loadSprite(SPRITE_NAME, body.canvas)
  const plants = bakeForestFootPlants(k, { ...PLANTS, name: `${SPRITE_NAME}-plants` })
  const out = {
    stump: { sprite: SPRITE_NAME, dx: body.dx, dy: body.dy },
    plants,
    cutX1: body.cutX1,
    cutX2: body.cutX2
  }
  bakedByK.set(k, out)
  return out
}
//
// The stump on a canvas of its own, its sawn cut painted, not graded: its
// top-left and the cut's ends from its foot (null before the shore tree's
// picture is loaded).
//
function paintBody() {
  const trunk = ShoreTree.cutTrunkFoot(TRUNK_H)
  if (!trunk) return null
  const bodyH = STUMP_H + trunk.sunk
  const canvas = document.createElement('canvas')
  canvas.width = trunk.canvas.width
  canvas.height = bodyH + PAD_TOP
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(trunk.canvas, 0, trunk.canvas.height - bodyH, trunk.canvas.width, bodyH, 0, PAD_TOP, trunk.canvas.width, bodyH)
  freeCanvas(trunk.canvas)
  const ends = endsOfRow(ctx, PAD_TOP + 1, canvas.width)
  const cut = { x: (ends.x1 + ends.x2) / 2, y: PAD_TOP, rx: (ends.x2 - ends.x1) / 2 }
  paintCut(ctx, cut)
  return { canvas, dx: -trunk.footX, dy: trunk.sunk - bodyH - PAD_TOP, cutX1: ends.x1 - trunk.footX, cutX2: ends.x2 - trunk.footX }
}
//
// The trunk's left and right ends along a row of the canvas.
//
function endsOfRow(ctx, y, w) {
  const data = ctx.getImageData(0, y, w, 1).data
  let x1 = 0
  let x2 = w - 1
  while (x1 < x2 && data[x1 * RGBA + 3] < SOLID_ALPHA) x1++
  while (x2 > x1 && data[x2 * RGBA + 3] < SOLID_ALPHA) x2--
  return { x1, x2 }
}
//
// The cut itself: the bark's rim round the sawn wood, its rings and heart.
//
function paintCut(ctx, cut) {
  const colors = CFG.visual.colors.palette.stumpCut
  const rng = createSeededRandom(GRAIN_SEED)
  traceUneven(ctx, cut, rng)
  ctx.fillStyle = colors.rim
  ctx.fill()
  ctx.lineWidth = CONTOUR_W
  ctx.strokeStyle = colors.rimLine
  ctx.stroke()
  ctx.fillStyle = colors.wood
  ctx.beginPath()
  ctx.ellipse(cut.x, cut.y, cut.rx - RIM_W, CUT_RY - RIM_W / 2, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = colors.ring
  ctx.lineWidth = RING_W
  const heartX = cut.x - RING_SHIFT
  RINGS.forEach(share => {
    ctx.beginPath()
    ctx.ellipse(heartX, cut.y, (cut.rx - RIM_W) * share, (CUT_RY - RIM_W / 2) * share, 0, 0, Math.PI * 2)
    ctx.stroke()
  })
  ctx.fillStyle = colors.ring
  ctx.beginPath()
  ctx.ellipse(heartX, cut.y, cut.rx * HEART_SHARE, CUT_RY * HEART_SHARE * 2, 0, 0, Math.PI * 2)
  ctx.fill()
}
//
// The cut's outline: an oval with its points moved a little, so it reads
// broken and grown, not drawn with compasses.
//
function traceUneven(ctx, cut, rng) {
  ctx.beginPath()
  for (let i = 0; i < RIM_PTS; i++) {
    const a = i / RIM_PTS * Math.PI * 2
    const x = cut.x + Math.cos(a) * cut.rx + (rng() - 0.5) * 2 * RIM_JITTER
    const y = cut.y + Math.sin(a) * CUT_RY + (rng() - 0.5) * RIM_JITTER
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)
  }
  ctx.closePath()
}
