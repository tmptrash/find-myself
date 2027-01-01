import { FOREST_LAYER_GRADE, applyForestLayerGradeToCanvas, FOREST_GRAIN_BLOCK_PX } from './forest-parallax-grain.js'
import { FOREST_PAL } from './forest-palette.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
import * as RootNet from '../../../utils/root-net.js'
//
// The small roots of the grass, the ferns and the bushes standing on the
// forest's ground: a tuft of thin ones under each plant, out of its foot on
// the ground line down into the soil — more, longer and thicker the taller
// the plant (COUNT, LONG, WIDE: of its height, between their least and most),
// fanned out (FAN rad either way), each wandering a little (BEND of its
// length aside) and thinning to a hair, with a few hairs of its own (HAIRS).
// Painted in the inks of FOREST_PAL.forestPlantRoots as the other roots are.
// One with `room` under it only (px: the roof of a hollow) has them no longer than that; one with a `y` stands there, not on the ground, one that is `sunk` so many px lower than it.
// Baked in strips STRIP px wide, once per live k and place, drawn over the ground's
// uneven top, which each root starts from.
//
const SPRITE = 'forest-plant-roots'
const SEED = 50311
const GRAIN_SEED = 50321
const STRIP = 1024
const PAD = 2
const COUNT = { of: 0.1, least: 3, most: 6 }
const LONG = { of: 0.95, least: 15, most: 48 }
const WIDE = { of: 0.07, least: 1.7, most: 3.2 }
const TIP_W = 0.4
const LONG_LEAST_SHARE = 0.55
const FAN = 0.95
const FOOT_HALF = 3
const BEND = 0.16
const MID = 0.5
const HAIRS = { ...RootNet.THICK.rootlets, every: [6, 14], long: [4, 11], w: 0.6, forks: [] }
const HAIRS_FROM = 4
const LOOK = { ...RootNet.THICK.look, contour: 0.5, least: 0 }
const bakedByK = new WeakMap()

/**
 * Bakes the roots of a scene's plants (once per live k).
 * @param {Object} k - Kaplay instance
 * @param {string} scene - Whose they are: each scene has strips of its own
 * @param {Array<{x: number, size: number, y?: number, sunk?: number, room?: number}>} plants - Every plant's foot (world X) and height
 * @param {function(number): number} groundAt - The ground's Y at a world X
 * @param {number} [scale=1] - Size over the level's
 * @returns {Array<{sprite: string, x: number, y: number, w: number}>} The strips
 */
export function strips(k, scene, plants, groundAt, scale = 1) {
  const scenes = bakedByK.get(k) ?? {}
  bakedByK.set(k, scenes)
  if (scenes[scene]) return scenes[scene]
  const rows = new Map()
  growAll(plants, groundAt, scale).forEach(root => {
    const at = Math.floor(root[0][0].x / STRIP)
    rows.has(at) || rows.set(at, [])
    rows.get(at).push(...root)
  })
  const baked = [...rows].map(([at, lines]) => bakeStrip(k, `${SPRITE}-${scene}-${at}`, lines, GRAIN_SEED + at))
  scenes[scene] = baked
  return baked
}

/**
 * Paints plants' roots on a canvas as they are, not graded (the menu's
 * backdrop grains its whole picture at once).
 * @param {CanvasRenderingContext2D} ctx - Target context
 * @param {Array<{x: number, size: number, sunk?: number}>} plants - Every plant's foot X and height (canvas px)
 * @param {function(number): number} groundAt - The ground's top at a canvas X
 * @param {number} scale - Size over the level's
 */
export function paint(ctx, plants, groundAt, scale) {
  paintLines(ctx, growAll(plants, groundAt, scale).flat(), 0, 0)
}

//
// Every plant's roots, each root a line with its hairs after it; plants are
// seeded by their order.
//
function growAll(plants, groundAt, scale) {
  return plants.flatMap((plant, i) => growPlant(createSeededRandom(SEED + i), plant, (plant.y ?? groundAt(plant.x)) + (plant.sunk ?? 0), scale))
}
function growPlant(rng, { x, size, room = Infinity }, groundY, scale) {
  const tall = size / scale
  const count = Math.round(within(tall, COUNT))
  return Array.from({ length: count }, (_, i) => {
    const turn = ((i + rng()) / count * 2 - 1) * FAN
    const long = Math.min(room, within(tall, LONG)) * (LONG_LEAST_SHARE + rng() * (1 - LONG_LEAST_SHARE)) * scale
    return growRoot(rng, { x: x + turn / FAN * FOOT_HALF * scale, y: groundY }, turn, long, within(tall, WIDE) * scale)
  })
}
function growRoot(rng, foot, turn, long, wide) {
  const way = { x: Math.sin(turn), y: Math.cos(turn) }
  const aside = (rng() * 2 - 1) * BEND * long
  const knots = [
    [foot.x, foot.y],
    [foot.x + way.x * long * MID + way.y * aside, foot.y + way.y * long * MID - way.x * aside],
    [foot.x + way.x * long, foot.y + way.y * long]
  ]
  const line = RootNet.growLine(rng, knots, () => true)
  RootNet.widen(line, wide, TIP_W)
  return [line, ...RootNet.sproutAll(rng, [line], HAIRS_FROM, (px, py) => py > foot.y + 1, HAIRS)]
}
function within(tall, { of, least, most }) {
  return Math.max(least, Math.min(most, tall * of))
}
function paintLines(ctx, lines, ox, oy) {
  RootNet.paint(ctx, { lines, roots: [], rootlets: [] }, FOREST_PAL.forestPlantRoots, ox, oy, LOOK)
}
//
// One strip, cut flat at the ground line (nothing of a root shows over it).
//
function bakeStrip(k, sprite, lines, seed) {
  const box = RootNet.boxOf(lines, PAD)
  const top = Math.round(Math.min(...lines.map(line => line[0].y)))
  const canvas = document.createElement('canvas')
  canvas.width = box.x2 - box.x1
  canvas.height = box.y2 - top
  paintLines(canvas.getContext('2d'), lines, box.x1, top)
  applyForestLayerGradeToCanvas(canvas, {
    ...FOREST_LAYER_GRADE.material,
    grainBlockSize: FOREST_GRAIN_BLOCK_PX
  }, seed)
  k.loadSprite(sprite, canvas)
  return { sprite, x: box.x1, y: top, w: box.x2 - box.x1 }
}
