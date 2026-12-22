import { createSeededRandom } from '../../../utils/seeded-random.js'
import { CAVE_CFG } from '../cfg.js'
import * as Atlas from './cave-atlas.js'
//
// The big painted roots lying in the soil (soil_roots.png), each laid by
// hand: its piece, the world point of its middle, its size (world px a px
// of its sheet), its turn (rad), whether it is mirrored and how deep it lies
// (DEPTH) — clear of the burrows, the lake, the stalk-eyes' roots and the
// earthworms' tunnels. Painted over the ground once its light is taken off,
// only where there is ground.
//
// How a root looks goes by its depth (cfg earth.roots): the deeper, the
// fainter and the thinner; the soil lies over a part of each (COVER: soft
// spots strewn over it by its own seed take it back), so it comes and goes in
// the earth and its ends are lost in it; a soft shade under it (SHADE_DROP px
// down) seats it. By some of them lies a far one, hardly seen: the same root
// turned and moved aside (FAR).
//
export const DEPTH = { NEAR: 'near', MIDDLE: 'middle', FAR: 'far' }
const TONE = 'soilRoot'
const SHADE_DROP = 2
const COVER = { spots: 11, r: 16, range: 46, reach: 0.85 }
const FAR = { off: 46, range: 60, turn: 0.7, scale: 0.8 }
const SWELL_TURNS = 5
const SEED = 6300
const HALF = 0.5
const TAU = Math.PI * 2
const ROOTS = [
  { name: 'soilRoot1', x: 118, y: 148, scale: 0.70, angle: 0.35, flip: true, depth: DEPTH.NEAR },
  { name: 'soilRoot5', x: 789, y: 144, scale: 0.72, angle: -0.66, flip: true, depth: DEPTH.NEAR },
  { name: 'soilRoot5', x: 1529, y: 223, scale: 0.80, angle: 0.50, flip: false, depth: DEPTH.NEAR },
  { name: 'soilRoot3', x: 2326, y: 145, scale: 0.80, angle: -0.06, flip: true, depth: DEPTH.NEAR },
  { name: 'soilRoot3', x: 3102, y: 105, scale: 0.78, angle: -0.02, flip: true, depth: DEPTH.NEAR },
  { name: 'soilRoot1', x: 3522, y: 78, scale: 0.68, angle: 0.16, flip: true, depth: DEPTH.MIDDLE },
  { name: 'soilRoot0', x: 304, y: 1393, scale: 0.71, angle: 0.11, flip: true, depth: DEPTH.NEAR },
  { name: 'soilRoot0', x: 832, y: 1406, scale: 0.85, angle: 0.10, flip: true, depth: DEPTH.NEAR },
  { name: 'soilRoot0', x: 1586, y: 1482, scale: 0.79, angle: 0.60, flip: false, depth: DEPTH.NEAR },
  { name: 'soilRoot1', x: 1945, y: 1312, scale: 0.61, angle: -0.03, flip: false, depth: DEPTH.MIDDLE },
  { name: 'soilRoot1', x: 2281, y: 1388, scale: 0.69, angle: -0.70, flip: true, depth: DEPTH.MIDDLE },
  { name: 'soilRoot4', x: 2555, y: 1050, scale: 0.81, angle: -0.15, flip: false, depth: DEPTH.NEAR },
  { name: 'soilRoot2', x: 3856, y: 1435, scale: 0.52, angle: 0.36, flip: true, depth: DEPTH.MIDDLE },
  { name: 'soilRoot5', x: 3144, y: 1737, scale: 0.87, angle: -0.50, flip: true, depth: DEPTH.NEAR },
  { name: 'soilRoot0', x: 3693, y: 1838, scale: 0.76, angle: -0.00, flip: false, depth: DEPTH.NEAR },
  { name: 'soilRoot3', x: 4245, y: 1520, scale: 0.84, angle: -0.37, flip: true, depth: DEPTH.NEAR },
  { name: 'soilRoot5', x: 439, y: 2314, scale: 0.73, angle: 0.50, flip: false, depth: DEPTH.NEAR },
  { name: 'soilRoot4', x: 1165, y: 2023, scale: 0.56, angle: 0.44, flip: false, depth: DEPTH.MIDDLE },
  { name: 'soilRoot1', x: 1654, y: 2044, scale: 0.60, angle: -0.46, flip: false, depth: DEPTH.MIDDLE },
  { name: 'soilRoot1', x: 2712, y: 2040, scale: 0.62, angle: -0.31, flip: false, depth: DEPTH.MIDDLE },
  { name: 'soilRoot2', x: 2937, y: 2176, scale: 0.60, angle: -0.57, flip: true, depth: DEPTH.MIDDLE },
  { name: 'soilRoot2', x: 4236, y: 2044, scale: 0.56, angle: -0.01, flip: false, depth: DEPTH.MIDDLE },
  { name: 'soilRoot3', x: 174, y: 2782, scale: 0.73, angle: -0.14, flip: true, depth: DEPTH.NEAR },
  { name: 'soilRoot2', x: 574, y: 2803, scale: 0.57, angle: 0.65, flip: false, depth: DEPTH.MIDDLE },
  { name: 'soilRoot2', x: 770, y: 2492, scale: 0.62, angle: 0.12, flip: true, depth: DEPTH.NEAR },
  { name: 'soilRoot5', x: 2090, y: 2812, scale: 0.58, angle: 0.35, flip: true, depth: DEPTH.NEAR },
  { name: 'soilRoot4', x: 2335, y: 2841, scale: 0.83, angle: 0.00, flip: false, depth: DEPTH.NEAR },
  { name: 'soilRoot4', x: 2786, y: 2831, scale: 0.68, angle: 0.65, flip: true, depth: DEPTH.MIDDLE },
  { name: 'soilRoot2', x: 3255, y: 2857, scale: 0.69, angle: 0.05, flip: true, depth: DEPTH.MIDDLE },
  { name: 'soilRoot4', x: 4292, y: 2848, scale: 0.76, angle: 0.16, flip: false, depth: DEPTH.NEAR }
]

/**
 * Paints the roots that reach into a world rect over the ground there, the
 * far ones first.
 * @param {CanvasRenderingContext2D} ctx - World-translated context of the ground
 * @param {{x1: number, y1: number, x2: number, y2: number}} rect - World rect painted
 * @param {Array<Object>} [roots=ROOTS] - The roots laid (another ground's own)
 */
export function paint(ctx, rect, roots = ROOTS) {
  const looks = CAVE_CFG.earth.roots
  const all = roots.map((root, i) => ({ ...root, seed: SEED + i }))
  const far = all.map(farBy).filter(root => root.roll < looks.far.share)
  ctx.save()
  ctx.globalCompositeOperation = 'source-atop'
  far.concat(all).forEach(root => looks[root.depth].alpha > 0 && reachOf(root, rect) && paintRoot(ctx, root, looks[root.depth]))
  ctx.restore()
}

//
// The far root by a root; `roll`: its own draw, whether there is one.
//
function farBy(root) {
  const rng = createSeededRandom(root.seed * 31)
  const way = rng() * TAU
  const off = FAR.off + rng() * FAR.range
  return { ...root, x: root.x + Math.cos(way) * off, y: root.y + Math.sin(way) * off * HALF, scale: root.scale * FAR.scale, angle: root.angle + (rng() - HALF) * 2 * FAR.turn, flip: !root.flip, depth: DEPTH.FAR, seed: root.seed * 7, roll: rng() }
}
//
// How far a root reaches from its middle (0: not into the rect).
//
function reachOf({ name, x, y, scale }, rect) {
  const h = Atlas.naturalHeight(name) * scale
  const reach = Math.hypot(Atlas.widthAt(name, h), h) * HALF
  return x + reach > rect.x1 && x - reach < rect.x2 && y + reach > rect.y1 && y - reach < rect.y2 ? reach : 0
}
//
// A root made ready on a canvas of its own — swelled, a part of it taken
// back by the soil —, then its shade and itself laid on the ground.
//
function paintRoot(ctx, root, look) {
  const h = Atlas.naturalHeight(root.name) * root.scale
  const reach = Math.ceil(Math.hypot(Atlas.widthAt(root.name, h), h) * HALF) + SHADE_DROP
  const canvas = newCanvas(reach * 2)
  const own = canvas.getContext('2d')
  own.translate(reach, reach)
  own.rotate(root.angle)
  for (let i = 0; look.thick > 0 && i < SWELL_TURNS; i++) {
    const way = i / SWELL_TURNS * TAU
    drawWhole(own, root, h, Math.cos(way) * look.thick * HALF, Math.sin(way) * look.thick * HALF)
  }
  drawWhole(own, root, h, 0, 0)
  coverPart(own, root, reach, look.cover)
  const x = root.x - reach
  const y = root.y - reach
  if (look.shade > 0) {
    const shade = newCanvas(reach * 2)
    const sctx = shade.getContext('2d')
    sctx.drawImage(canvas, 0, 0)
    sctx.globalCompositeOperation = 'source-in'
    sctx.fillStyle = CAVE_CFG.earth.shade
    sctx.fillRect(0, 0, reach * 2, reach * 2)
    ctx.globalAlpha = look.shade
    ctx.drawImage(shade, x, y + SHADE_DROP)
    shade.width = 0
  }
  ctx.globalAlpha = look.alpha
  ctx.drawImage(canvas, x, y)
  canvas.width = 0
}
function drawWhole(ctx, { name, flip }, h, x, y) {
  Atlas.drawPiece(ctx, name, x, h * HALF + y, h, { flip, tone: TONE })
}
function coverPart(ctx, { seed }, reach, cover) {
  const rng = createSeededRandom(seed)
  ctx.globalCompositeOperation = 'destination-out'
  for (let i = 0; i < COVER.spots; i++) {
    const way = rng() * TAU
    const off = Math.sqrt(rng()) * reach * COVER.reach
    const x = Math.cos(way) * off
    const y = Math.sin(way) * off
    const r = COVER.r + rng() * COVER.range
    const spot = ctx.createRadialGradient(x, y, 0, x, y, r)
    spot.addColorStop(0, CAVE_CFG.earth.shade)
    spot.addColorStop(1, `${CAVE_CFG.earth.shade}00`)
    ctx.globalAlpha = Math.min(1, cover * 2 * rng())
    ctx.fillStyle = spot
    ctx.fillRect(x - r, y - r, r * 2, r * 2)
  }
}
function newCanvas(side) {
  const canvas = document.createElement('canvas')
  canvas.width = side
  canvas.height = side
  return canvas
}
