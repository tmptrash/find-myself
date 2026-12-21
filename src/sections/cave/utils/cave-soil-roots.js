import { CAVE_CFG } from '../cfg.js'
import * as Atlas from './cave-atlas.js'
//
// The big painted roots lying in the soil (soil_roots.png), each laid by
// hand: its piece, the world point of its middle, its size (world px a px
// of its sheet), its turn (rad) and whether it is mirrored — clear of the
// burrows, the lake, the stalk-eyes' roots and the earthworms' tunnels.
// Painted over the ground once its light is taken off, only where there is
// ground; a faint shade under each (SHADE_DROP px down) seats it in the
// soil, and it is a little see-through (ALPHA): part of the earth, never as
// clear as what the hero meets.
//
const ALPHA = 0.8
const TONE = 'soilRoot'
const SHADE_ALPHA = 0.5
const SHADE_DROP = 2
const HALF = 0.5
const ROOTS = [
  { name: 'soilRoot1', x: 118, y: 148, scale: 0.70, angle: 0.35, flip: true },
  { name: 'soilRoot5', x: 789, y: 144, scale: 0.72, angle: -0.66, flip: true },
  { name: 'soilRoot5', x: 1529, y: 223, scale: 0.80, angle: 0.50, flip: false },
  { name: 'soilRoot3', x: 2326, y: 145, scale: 0.80, angle: -0.06, flip: true },
  { name: 'soilRoot3', x: 3102, y: 105, scale: 0.78, angle: -0.02, flip: true },
  { name: 'soilRoot1', x: 3522, y: 78, scale: 0.68, angle: 0.16, flip: true },
  { name: 'soilRoot0', x: 304, y: 1393, scale: 0.71, angle: 0.11, flip: true },
  { name: 'soilRoot0', x: 832, y: 1406, scale: 0.85, angle: 0.10, flip: true },
  { name: 'soilRoot0', x: 1586, y: 1482, scale: 0.79, angle: 0.60, flip: false },
  { name: 'soilRoot1', x: 1945, y: 1312, scale: 0.61, angle: -0.03, flip: false },
  { name: 'soilRoot1', x: 2281, y: 1388, scale: 0.69, angle: -0.70, flip: true },
  { name: 'soilRoot4', x: 2555, y: 1050, scale: 0.81, angle: -0.15, flip: false },
  { name: 'soilRoot2', x: 3856, y: 1435, scale: 0.52, angle: 0.36, flip: true },
  { name: 'soilRoot5', x: 3144, y: 1737, scale: 0.87, angle: -0.50, flip: true },
  { name: 'soilRoot0', x: 3693, y: 1838, scale: 0.76, angle: -0.00, flip: false },
  { name: 'soilRoot3', x: 4245, y: 1520, scale: 0.84, angle: -0.37, flip: true },
  { name: 'soilRoot5', x: 439, y: 2314, scale: 0.73, angle: 0.50, flip: false },
  { name: 'soilRoot4', x: 1165, y: 2023, scale: 0.56, angle: 0.44, flip: false },
  { name: 'soilRoot1', x: 1654, y: 2044, scale: 0.60, angle: -0.46, flip: false },
  { name: 'soilRoot1', x: 2712, y: 2040, scale: 0.62, angle: -0.31, flip: false },
  { name: 'soilRoot2', x: 2937, y: 2176, scale: 0.60, angle: -0.57, flip: true },
  { name: 'soilRoot2', x: 4236, y: 2044, scale: 0.56, angle: -0.01, flip: false },
  { name: 'soilRoot3', x: 174, y: 2782, scale: 0.73, angle: -0.14, flip: true },
  { name: 'soilRoot2', x: 574, y: 2803, scale: 0.57, angle: 0.65, flip: false },
  { name: 'soilRoot2', x: 855, y: 2521, scale: 0.70, angle: 0.12, flip: true },
  { name: 'soilRoot5', x: 1131, y: 2824, scale: 0.78, angle: -0.31, flip: true },
  { name: 'soilRoot4', x: 2335, y: 2841, scale: 0.83, angle: 0.00, flip: false },
  { name: 'soilRoot4', x: 2786, y: 2831, scale: 0.68, angle: 0.65, flip: true },
  { name: 'soilRoot2', x: 3255, y: 2857, scale: 0.69, angle: 0.05, flip: true },
  { name: 'soilRoot4', x: 4292, y: 2848, scale: 0.76, angle: 0.16, flip: false }
]

/**
 * Paints the roots that reach into a world rect over the ground there.
 * @param {CanvasRenderingContext2D} ctx - World-translated context of the ground
 * @param {{x1: number, y1: number, x2: number, y2: number}} rect - World rect painted
 */
export function paint(ctx, rect) {
  ctx.save()
  ctx.globalCompositeOperation = 'source-atop'
  ROOTS.forEach(root => reaches(root, rect) && paintRoot(ctx, root))
  ctx.restore()
}

function reaches({ name, x, y, scale }, rect) {
  const h = Atlas.naturalHeight(name) * scale
  const reach = Math.hypot(Atlas.widthAt(name, h), h) * HALF
  return x + reach > rect.x1 && x - reach < rect.x2 && y + reach > rect.y1 && y - reach < rect.y2
}
function paintRoot(ctx, { name, x, y, scale, angle, flip }) {
  const h = Atlas.naturalHeight(name) * scale
  ctx.save()
  ctx.translate(x, y + SHADE_DROP)
  ctx.rotate(angle)
  Atlas.drawPiece(ctx, name, 0, h * HALF, h, { flip, alpha: SHADE_ALPHA, shade: CAVE_CFG.earth.shade, shadeAmount: 1 })
  ctx.restore()
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  Atlas.drawPiece(ctx, name, 0, h * HALF, h, { flip, alpha: ALPHA, tone: TONE })
  ctx.restore()
}
