import { FOREST_CFG } from '../cfg.js'
import * as Plan from './forest-anthill-plan.js'
import * as MoundPaint from './forest-anthill-mound.js'
import { FOREST_LAYER_GRADE, FOREST_GRAIN_BLOCK_PX, applyForestLayerGradeToCanvas } from './forest-parallax-grain.js'
import { parseHex } from '../../../utils/helper.js'
import { perlin2 } from '../../../utils/gradient-noise.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
//
// The pictures of the anthill, painted by code once per live k: the nest cut open in the soil (its
// passages and chambers with walls of crumbs, like the apple bug's burrow, and what is kept in
// them), its mound (forest-anthill-mound.js) and the queen.
// Painted DENSITY px to a world px: what lies in the chambers is tiny.
//
export const DENSITY = 2
const SPRITE = { nest: 'forest0-anthill-nest-v2', mound: 'forest0-anthill-mound-v2', queen: 'forest0-anthill-queen-v1' }
const GRAIN_SEED = 8311
const SEED = { rough: 71, crumbs: 83, wall: 97, things: 5209 }
//
// The openings' edge wanders by these ([px, over how many px]).
//
const ROUGH = [[1.7, 17], [0.55, 5]]
//
// The walls: crumbs RIM px deep (their depth wandering by RIM_WAVE), then a soft shade
// SHADE px into the soil. In the open it darkens to the roof (ROOF px under it) and
// lightens over the floor (FLOOR px).
//
const RIM = 3.4
const RIM_WAVE = 1.3
const CRUMB = 2.3
const SHADE = 4
const SHADE_ALPHA = 0.55
const ROOF = 9
const FLOOR = 3
const EDGE_SOFT = 0.7
//
// What lies in a chamber: how many, over how much of its floor, how high the heap, the
// half sizes of one, how much they vary, how it is turned at the most (rad).
//
const THINGS = {
  [Plan.HOLDS.SEEDS]: { count: 96, wide: 0.72, high: 0.52, rx: 1.75, ry: 1.25, vary: 0.45, turn: 1.5 },
  [Plan.HOLDS.COCOONS]: { count: 44, wide: 0.68, high: 0.42, rx: 2.9, ry: 1.45, vary: 0.2, turn: 0.7 },
  [Plan.HOLDS.GRUBS]: { count: 34, wide: 0.66, high: 0.34, rx: 2.4, ry: 1.15, vary: 0.35, turn: 0.9, bend: 0.8 },
  [Plan.HOLDS.EGGS]: { count: 120, wide: 0.62, high: 0.5, rx: 1.2, ry: 0.75, vary: 0.15, turn: 1.4 },
  [Plan.HOLDS.QUEEN]: { count: 26, wide: 0.26, high: 0.26, off: 0.27, rx: 1.2, ry: 0.75, vary: 0.15, turn: 1.4, colors: Plan.HOLDS.EGGS },
  [Plan.HOLDS.RUBBISH]: { count: 40, wide: 0.8, high: 0.5, rx: 1.5, ry: 0.7, vary: 0.6, turn: 1.5 },
  [Plan.HOLDS.REST]: { count: 6, wide: 0.8, high: 0.08, rx: 1, ry: 0.7, vary: 0.5, turn: 1.5, colors: Plan.HOLDS.RUBBISH }
}
const LINE_WIDE = 0.35
//
// The queen, headed right: three times a worker, most of her a long striped hind body
// (px from the picture's middle).
//
const QUEEN = { w: 28, h: 14 }
const QUEEN_BANDS = 5
const bakedFor = new WeakMap()

/**
 * Bakes the anthill's pictures.
 * @param {Object} k - Kaplay instance
 * @returns {{nest: Object, mound: Object, queen: Object}} Each { sprite, x, y, w, h }: world px from the mound's middle on the ground's line (the queen's: from her own middle)
 */
export function load(k) {
  bakedFor.has(k) || bakedFor.set(k, { nest: bakeNest(k), mound: bakeMound(k), queen: bakeQueen(k) })
  return bakedFor.get(k)
}
function bakeNest(k) {
  const { x1, y1, x2, y2 } = Plan.BOX
  const canvas = newCanvas(x2 - x1, y2 - y1)
  const ctx = canvas.getContext('2d')
  paintOpenings(ctx, canvas, x1, y1)
  ctx.setTransform(DENSITY, 0, 0, DENSITY, -x1 * DENSITY, -y1 * DENSITY)
  const rng = createSeededRandom(SEED.things)
  Plan.CHAMBERS.forEach(chamber => paintThings(ctx, chamber, rng))
  return finish(k, canvas, SPRITE.nest, x1, y1, GRAIN_SEED)
}
function bakeMound(k) {
  const { x1, y1, x2, y2 } = MoundPaint.BOX
  const canvas = newCanvas(x2 - x1, y2 - y1)
  const ctx = canvas.getContext('2d')
  ctx.setTransform(DENSITY, 0, 0, DENSITY, -x1 * DENSITY, -y1 * DENSITY)
  MoundPaint.paint(ctx)
  return finish(k, canvas, SPRITE.mound, x1, y1, GRAIN_SEED + 1)
}
function bakeQueen(k) {
  const canvas = newCanvas(QUEEN.w, QUEEN.h)
  const ctx = canvas.getContext('2d')
  ctx.setTransform(DENSITY, 0, 0, DENSITY, QUEEN.w / 2 * DENSITY, QUEEN.h / 2 * DENSITY)
  paintQueen(ctx, FOREST_CFG.anthill.queen)
  return finish(k, canvas, SPRITE.queen, -QUEEN.w / 2, -QUEEN.h / 2, GRAIN_SEED + 2)
}
function newCanvas(w, h) {
  const canvas = document.createElement('canvas')
  canvas.width = w * DENSITY
  canvas.height = h * DENSITY
  return canvas
}
function finish(k, canvas, sprite, x, y, seed) {
  const [w, h] = [canvas.width / DENSITY, canvas.height / DENSITY]
  applyForestLayerGradeToCanvas(canvas, { ...FOREST_LAYER_GRADE.material, grainBlockSize: FOREST_GRAIN_BLOCK_PX }, seed)
  k.loadSprite(sprite, canvas, { singular: true, filter: 'linear' })
  canvas.width = 0
  return { sprite, x, y, w, h }
}
//
// The openings and their walls, pixel by pixel: how far each is from the open is worked
// out on a grid of whole px and read between them.
//
function paintOpenings(ctx, canvas, x0, y0) {
  const { width, height } = canvas
  const field = depthField(x0, y0, width / DENSITY, height / DENSITY)
  const image = ctx.createImageData(width, height)
  const colors = Object.fromEntries(Object.entries(FOREST_CFG.anthill.nest).map(([name, hex]) => [name, parseHex(hex)]))
  for (let j = 0; j < height; j++) {
    for (let i = 0; i < width; i++) {
      const x = x0 + (i + 0.5) / DENSITY
      const y = y0 + (j + 0.5) / DENSITY
      const depth = field(x, y)
      depth < RIM + RIM_WAVE + SHADE && setPixel(image.data, (j * width + i) * 4, colorAt(field, colors, x, y, depth))
    }
  }
  ctx.putImageData(image, 0, 0)
}
function depthField(x0, y0, w, h) {
  const cols = w + 2
  const rows = h + 2
  const far = new Float32Array(cols * rows)
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const x = x0 + i
      const y = y0 + j
      far[j * cols + i] = Plan.depthAt(x, y) + ROUGH.reduce((sum, [px, len], n) => sum + perlin2(x / len, y / len, SEED.rough + n) * px, 0)
    }
  }
  return (x, y) => {
    const u = Math.max(0, Math.min(cols - 1.001, x - x0))
    const v = Math.max(0, Math.min(rows - 1.001, y - y0))
    const at = Math.floor(v) * cols + Math.floor(u)
    const [a, b] = [u % 1, v % 1]
    return (far[at] * (1 - a) + far[at + 1] * a) * (1 - b) + (far[at + cols] * (1 - a) + far[at + cols + 1] * a) * b
  }
}
//
// A pixel by its depth: the open's back wall, a crumb of the wall, the shade round it.
//
function colorAt(field, colors, x, y, depth) {
  const lump = perlin2(x / CRUMB, y / CRUMB, SEED.crumbs)
  const open = openColor(field, colors, x, y, lump)
  if (depth < 0) return [...open, 1]
  const rim = RIM + perlin2(x / 6, y / 6, SEED.wall) * RIM_WAVE * 2
  const lit = clamp01(0.5 + lump * 0.7 + (field(x, y - 1.5) - field(x, y + 1.5)) * 0.12)
  const wall = lit < 0.5 ? mix(colors.crumbDark, colors.crumb, lit * 2) : mix(colors.crumb, colors.crumbLight, lit * 2 - 1)
  if (depth < rim) return [...mix(open, wall, clamp01(depth / EDGE_SOFT)), 1]
  const gone = clamp01((depth - rim) / SHADE)
  return [...mix(wall, colors.shade, clamp01((depth - rim) / EDGE_SOFT)), depth - rim < EDGE_SOFT ? 1 - (1 - SHADE_ALPHA) * (depth - rim) / EDGE_SOFT : SHADE_ALPHA * (1 - gone) * (1 - gone)]
}
function openColor(field, colors, x, y, lump) {
  const roof = clamp01(1 + field(x, y - ROOF) / ROOF)
  const floor = clamp01(1 + field(x, y + FLOOR) / FLOOR)
  const back = mix(colors.back, colors.deep, clamp01(roof * 0.85 + lump * 0.25))
  return mix(back, colors.floor, floor * 0.8)
}
function setPixel(data, at, [r, g, b, a]) {
  data[at] = r
  data[at + 1] = g
  data[at + 2] = b
  data[at + 3] = a * 255
}
function mix(a, b, u) {
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]
}
function clamp01(v) {
  return Math.max(0, Math.min(1, v))
}
//
// The heap on a chamber's floor, the farther ones first.
//
function paintThings(ctx, { holds, x, y, w, h }, rng) {
  const kind = THINGS[holds]
  const colors = FOREST_CFG.anthill.things[kind.colors ?? holds]
  const things = Array.from({ length: kind.count }, () => {
    const u = (rng() + rng()) - 1
    const up = rng() * (1 - u * u) * h * kind.high
    return { x: x + (kind.off ?? 0) * w + u * w * kind.wide / 2, y: y - 1.6 - up, size: 1 + (rng() - 0.5) * 2 * kind.vary, turn: (rng() - 0.5) * 2 * kind.turn, color: colors[Math.floor(rng() * colors.length)] }
  }).sort((a, b) => a.y - b.y)
  things.forEach(thing => (kind.bend ? paintGrub(ctx, thing, kind) : paintGrain(ctx, thing, kind)))
}
function paintGrain(ctx, { x, y, size, turn, color }, { rx, ry }) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(turn)
  ctx.beginPath()
  ctx.ellipse(0, 0, rx * size, ry * size, 0, 0, Math.PI * 2)
  fillLined(ctx, color)
  ctx.fillStyle = FOREST_CFG.anthill.glint
  ctx.beginPath()
  ctx.ellipse(-rx * size * 0.2, -ry * size * 0.35, rx * size * 0.45, ry * size * 0.25, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}
//
// A grub: a fat little sickle with rings across it.
//
function paintGrub(ctx, { x, y, size, turn, color }, { rx, ry, bend }) {
  const r = rx * size
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(turn)
  ctx.lineCap = 'round'
  for (const [wide, tone] of [[ry * 2 * size + LINE_WIDE * 2, FOREST_CFG.anthill.line], [ry * 2 * size, color]]) {
    ctx.strokeStyle = tone
    ctx.lineWidth = wide
    ctx.beginPath()
    ctx.moveTo(-r * 0.6, 0)
    ctx.quadraticCurveTo(0, -r * bend, r * 0.6, 0)
    ctx.stroke()
  }
  ctx.strokeStyle = FOREST_CFG.anthill.line
  ctx.lineWidth = LINE_WIDE / 2
  ctx.beginPath()
  for (const at of [-0.4, 0, 0.4]) {
    ctx.moveTo(at * r, -r * bend * 0.45 - ry * size * 0.7)
    ctx.lineTo(at * r, -r * bend * 0.45 + ry * size * 0.7)
  }
  ctx.stroke()
  ctx.restore()
}
function fillLined(ctx, color) {
  ctx.fillStyle = color
  ctx.fill()
  ctx.strokeStyle = FOREST_CFG.anthill.line
  ctx.lineWidth = LINE_WIDE
  ctx.stroke()
}
function paintQueen(ctx, colors) {
  ctx.strokeStyle = colors.leg
  ctx.lineWidth = 0.7
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ;[[3.2, -1.8], [4.4, 0.4], [5.6, 2.4]].forEach(([x, out]) => [-1, 1].forEach(side => {
    ctx.moveTo(x, side)
    ctx.lineTo(x + out * 0.6, side * 3.6)
    ctx.lineTo(x + out * 1.3, side * 5.4)
  }))
  ;[-1, 1].forEach(side => {
    ctx.moveTo(9.4, side * 0.6)
    ctx.lineTo(11, side * 2.6)
    ctx.lineTo(12.8, side * 2.8)
  })
  ctx.stroke()
  part(ctx, colors.body, 4.4, 0, 2.7, 1.9)
  part(ctx, colors.body, 8.5, 0, 1.9, 1.7)
  part(ctx, colors.body, 1.5, 0, 0.9, 0.9)
  part(ctx, colors.belly, -5.6, 0, 7, 3.9)
  ctx.save()
  ctx.beginPath()
  ctx.ellipse(-5.6, 0, 6.8, 3.7, 0, 0, Math.PI * 2)
  ctx.clip()
  ctx.fillStyle = colors.band
  for (let i = 0; i < QUEEN_BANDS; i++) {
    ctx.beginPath()
    ctx.ellipse(-0.6 - i * 2.6, 0, 0.42, 4.4, 0, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.fillStyle = colors.shine
  ctx.beginPath()
  ctx.ellipse(-5.2, -1.7, 4.6, 0.7, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
  ctx.fillStyle = colors.shine
  ctx.beginPath()
  ctx.ellipse(4.2, -0.7, 1.4, 0.35, 0, 0, Math.PI * 2)
  ctx.ellipse(8.4, -0.6, 0.9, 0.3, 0, 0, Math.PI * 2)
  ctx.fill()
}
function part(ctx, color, x, y, rx, ry) {
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  fillLined(ctx, color)
}
