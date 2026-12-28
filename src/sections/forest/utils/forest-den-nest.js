import { createSeededRandom } from '../../../utils/seeded-random.js'
import { FOREST_PAL } from './forest-palette.js'
import * as StaticBake from './forest-static-bake.js'
//
// The nest of the centipede in the forest's cave (den-centipede.js lies curled round it): a heap of its
// eggs on a bed of rootlets, laid from the middle of its foot on the floor (x right, y down).
//
// The eggs from the far ones to the near ones, so that each lies over those behind it: where
// (px), how big (of EGG).
//
const EGGS = [
  [3, -29, 0.88], [-8, -24, 0.94], [13, -23, 1], [-19, -16, 0.9], [23, -16, 0.86], [2, -20, 1], [-26, -6, 0.84], [30, -6, 0.92], [-10, -13, 1.05], [16, -12, 1.06],
  [4, -9, 0.92], [-17, -3, 1], [25, 0, 0.82], [-4, -1, 1.08], [9, 1, 0.98]
]
const EGG = { w: 7.6, h: 6, tilt: 1.7 }
//
// What an egg is painted with, in shares of its own size: the shade it lies in below, the light on it,
// the young one dimly seen through its skin.
//
const RIM = 1.1
const SHADE = { x: 0.1, y: 0.3, w: 0.86, h: 0.68 }
const LIGHT = { x: -0.28, y: -0.36, w: 0.42, h: 0.26 }
const YOUNG = { x: 0.14, y: 0.08, r: 0.44, w: 1.5, from: 0.5, to: 4.6, alpha: 0.5 }
//
// The bed: rootlets lying across under the heap, each bowed.
//
const BED = { count: 46, half: 36, down: 6, up: 9, len: [12, 26], bow: 5, w: [0.9, 2] }
const BOUNDS = { half: 50, up: 46, down: 8 }
const SEED = 8219
const GRAIN = 8231
const BAKE_ID = 'forest-den-nest'
const BAKE_KEY = 'v3'
const TAU = Math.PI * 2
const HALF = 0.5

/**
 * Bakes the nest (once per live k).
 * @param {Object} k - Kaplay instance
 * @param {number} x - World X of its middle
 * @param {number} y - World Y of the floor there
 * @returns {Object} Its picture, for StaticBake.drawStaticDecorSprite
 */
export function bake(k, x, y) {
  const bounds = { x1: x - BOUNDS.half, y1: y - BOUNDS.up, x2: x + BOUNDS.half, y2: y + BOUNDS.down }
  return StaticBake.ensureStaticDecorSprite(k, StaticBake.staticBakeHolder(k, BAKE_ID), BAKE_ID, BAKE_KEY, bounds, ctx => paint(ctx, x, y), GRAIN)
}

/**
 * Paints the nest (at bake time only).
 * @param {CanvasRenderingContext2D} ctx - Context
 * @param {number} x - X of its middle
 * @param {number} y - Y of the floor there
 */
export function paint(ctx, x, y) {
  const rng = createSeededRandom(SEED)
  ctx.save()
  ctx.translate(x, y)
  paintBed(ctx, rng)
  EGGS.forEach(([ex, ey, size]) => paintEgg(ctx, rng, ex, ey, size))
  ctx.restore()
}
function paintBed(ctx, rng) {
  const { bed } = FOREST_PAL.forestCave
  ctx.lineCap = 'round'
  for (let i = 0; i < BED.count; i++) {
    const x = (rng() - HALF) * 2 * BED.half
    const y = BED.down - rng() * BED.up * (1 - Math.abs(x) / BED.half)
    const half = between(rng, BED.len) * HALF
    ctx.strokeStyle = bed[Math.floor(rng() * bed.length)]
    ctx.lineWidth = between(rng, BED.w)
    ctx.beginPath()
    ctx.moveTo(x - half, y + rng() * 2)
    ctx.quadraticCurveTo(x, y - rng() * BED.bow, x + half, y + rng() * 2)
    ctx.stroke()
  }
}
function paintEgg(ctx, rng, x, y, size) {
  const { contour, shade, base, light, young } = FOREST_PAL.forestCave.egg
  const { w, h } = EGG
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate((rng() - HALF) * EGG.tilt)
  ctx.scale(size, size)
  fillOval(ctx, contour, 0, 0, w + RIM, h + RIM)
  fillOval(ctx, shade, 0, 0, w, h)
  ctx.clip()
  fillOval(ctx, base, -SHADE.x * w, -SHADE.y * h, w * (SHADE.w + SHADE.x), h * (SHADE.h + SHADE.y))
  ctx.globalAlpha = YOUNG.alpha
  ctx.strokeStyle = young
  ctx.lineWidth = YOUNG.w
  ctx.beginPath()
  ctx.arc(YOUNG.x * w, YOUNG.y * h, YOUNG.r * h, YOUNG.from, YOUNG.to)
  ctx.stroke()
  ctx.globalAlpha = 1
  fillOval(ctx, light, LIGHT.x * w, LIGHT.y * h, LIGHT.w * w, LIGHT.h * h)
  ctx.restore()
}
function fillOval(ctx, color, x, y, w, h) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.ellipse(x, y, w, h, 0, 0, TAU)
  ctx.fill()
}
function between(rng, [least, most]) {
  return least + rng() * (most - least)
}
