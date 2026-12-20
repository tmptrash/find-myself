import { CFG } from '../../../cfg.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
import { bakeForestFootPlants } from './forest-foot-plants.js'
import { FOREST_LAYER_GRADE, applyForestLayerGradeToCanvas } from './forest-parallax-grain.js'
import { forestFilmGrainBlockPxForTier } from './forest-pixel-density.js'
import * as ShoreTree from './forest-shore-tree.js'
//
// A broken-off stump: the foot of the shore tree's trunk (the same painting
// as the trees round it), a splintered cut with its growth rings on top and
// greens hiding its seam with the ground. The hero stands on the cut, over
// the centipede's reach (the level gives it its collider). Baked once per
// live k; needs ShoreTree.loadForestShoreTree() resolved.
//
// STUMP_H: the cut over the ground line — well over the centipede's back
// (under 40 px), well under a plain jump's top (about 130 px at the feet).
//
const STUMP_H = 92
const SPRITE_NAME = 'forest0-stump'
const GRAIN_SEED = 7820
//
// The cut: an uneven oval CUT_RY px high either side of its middle line (the
// walk surface), RIM_PTS points round it moved by up to RIM_JITTER; the pale
// wood RIM_W inside the bark; its rings as shares of it, off centre by
// RING_SHIFT px, and a crack from the heart to the rim.
//
const CUT_RY = 6
const RIM_PTS = 26
const RIM_JITTER = 1.1
const RIM_W = 3
const RINGS = [0.68, 0.38]
const RING_SHIFT = 2.5
const RING_W = 1.2
const HEART_SHARE = 0.1
const CRACK = [[0, 0], [0.3, 0.15], [0.45, -0.1], [0.72, 0.05], [1, -0.12]]
const CONTOUR_W = 1.3
//
// Splinters of the broken trunk left standing on the far edge of the cut:
// where along it (-1 its left end .. 1 its right), how wide and how tall.
// SPLINTER is a splinter's outline as shares of its width (from its left)
// and height: a broken-off shard, not a point; its pale torn side lies along
// SPLINTER_TORN.
//
const SPLINTERS = [{ at: -0.74, w: 14, h: 9 }, { at: -0.36, w: 9, h: 3 }, { at: 0.8, w: 10, h: 5 }]
const SPLINTER = [[0, 0], [0.12, 0.72], [0.34, 1], [0.52, 0.58], [0.72, 0.68], [1, 0]]
const SPLINTER_TORN = [[0.34, 1], [0.52, 0.58], [0.46, 0.05], [0.28, 0.1]]
const SPLINTER_CONTOUR_W = 1
const PAD_TOP = 14
//
// Greens at its foot (world px from its middle).
//
const PLANTS_HALF_W = 52
const PLANTS_ABOVE = 34
const PLANTS_BELOW = 10
const PLANTS_DZ = 0.1
const PLANTS_FERNS = [{ x: -34, size: 24 }, { x: 33, size: 28 }, { x: 10, size: 16 }]
const PLANTS_TUFTS = { from: -44, to: 44, step: 8 }
const PLANTS_MUSHROOMS = [-44]
const PLANTS_SPOTTED = [-14]
const bakedByK = new WeakMap()

/**
 * Stands the stump on the ground line.
 * @param {Object} cfg - Configuration
 * @param {Object} cfg.k - Kaplay inst
 * @param {number} cfg.x - World x of its trunk's middle
 * @param {number} cfg.floorY - Ground line Y
 * @param {number} cfg.z - Draw layer of the stump (its greens just over it)
 * @returns {{x1: number, x2: number, y: number}|null} The cut the hero may
 *   stand on, null if the trunk's picture failed to load
 */
export function create(cfg) {
  const { k, x, floorY, z } = cfg
  const look = bake(k)
  if (!look) return null
  k.add([k.sprite(look.stump.sprite), k.pos(Math.round(x + look.stump.dx), floorY + look.stump.dy), k.z(z)])
  k.add([k.sprite(look.plants.sprite), k.pos(Math.round(x + look.plants.dx), floorY + look.plants.dy), k.z(z + PLANTS_DZ)])
  return { x1: Math.round(x + look.cutX1), x2: Math.round(x + look.cutX2), y: floorY - STUMP_H }
}
//
// The stump and its greens as sprites, with their places from its foot.
//
function bake(k) {
  const cached = bakedByK.get(k)
  if (cached) return cached
  const trunk = ShoreTree.cutTrunkFoot(STUMP_H)
  if (!trunk) return null
  const canvas = document.createElement('canvas')
  canvas.width = trunk.canvas.width
  canvas.height = trunk.canvas.height + PAD_TOP
  const ctx = canvas.getContext('2d')
  ctx.drawImage(trunk.canvas, 0, PAD_TOP)
  const cut = { x: (trunk.cutX1 + trunk.cutX2) / 2, y: PAD_TOP, rx: (trunk.cutX2 - trunk.cutX1) / 2 }
  paintSplinters(ctx, cut)
  paintCut(ctx, cut)
  applyForestLayerGradeToCanvas(canvas, {
    ...FOREST_LAYER_GRADE.material,
    grainBlockSize: forestFilmGrainBlockPxForTier('gameplay')
  }, GRAIN_SEED)
  k.loadSprite(SPRITE_NAME, canvas)
  const plants = bakeForestFootPlants(k, {
    name: `${SPRITE_NAME}-plants`,
    halfW: PLANTS_HALF_W,
    above: PLANTS_ABOVE,
    below: PLANTS_BELOW,
    seed: GRAIN_SEED,
    ferns: PLANTS_FERNS,
    tufts: PLANTS_TUFTS,
    mushrooms: PLANTS_MUSHROOMS,
    spotted: PLANTS_SPOTTED
  })
  const out = {
    stump: { sprite: SPRITE_NAME, dx: -trunk.footX, dy: trunk.sunk - trunk.canvas.height - PAD_TOP },
    plants,
    cutX1: trunk.cutX1 - trunk.footX,
    cutX2: trunk.cutX2 - trunk.footX
  }
  bakedByK.set(k, out)
  return out
}
//
// The broken splinters on the cut's far edge (see SPLINTERS), their feet
// hidden under the cut painted over them.
//
function paintSplinters(ctx, cut) {
  const colors = CFG.visual.colors.palette.stumpCut
  SPLINTERS.forEach(splinter => {
    const left = cut.x + splinter.at * (cut.rx - splinter.w / 2) - splinter.w / 2
    const base = cut.y - CUT_RY * Math.sqrt(Math.max(0, 1 - splinter.at * splinter.at))
    traceShare(ctx, SPLINTER, left, base, splinter)
    ctx.fillStyle = colors.splinter
    ctx.fill()
    ctx.lineWidth = SPLINTER_CONTOUR_W
    ctx.strokeStyle = colors.contour
    ctx.stroke()
    traceShare(ctx, SPLINTER_TORN, left, base, splinter)
    ctx.fillStyle = colors.wood
    ctx.fill()
  })
}
//
// An outline given in shares of a splinter's width and height, stood on its
// foot (left, base).
//
function traceShare(ctx, shares, left, base, size) {
  ctx.beginPath()
  shares.forEach(([u, v], i) => {
    const x = left + u * size.w
    const y = base - v * size.h
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)
  })
  ctx.closePath()
}
//
// The cut itself: the bark's rim round the pale wood, its rings, heart and
// crack.
//
function paintCut(ctx, cut) {
  const colors = CFG.visual.colors.palette.stumpCut
  const rng = createSeededRandom(GRAIN_SEED)
  traceUneven(ctx, cut, rng)
  ctx.fillStyle = colors.bark
  ctx.fill()
  ctx.lineWidth = CONTOUR_W
  ctx.strokeStyle = colors.contour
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
  ctx.fillStyle = colors.bark
  ctx.beginPath()
  ctx.ellipse(heartX, cut.y, cut.rx * HEART_SHARE, CUT_RY * HEART_SHARE * 2, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = colors.bark
  ctx.beginPath()
  CRACK.forEach(([u, v], i) => {
    const px = heartX + u * (cut.x + cut.rx - heartX)
    const py = cut.y + v * CUT_RY
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)
  })
  ctx.stroke()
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
