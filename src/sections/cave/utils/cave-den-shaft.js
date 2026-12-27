import { noise1 } from '../../../utils/value-noise.js'
import * as Earth from './cave-earth.js'
import * as Ground from './cave-ground.js'
import * as Layout from './cave-layout.js'
import * as Platform from './cave-platform.js'
//
// The way down out of the cave (Layout.DEN_HOLE) as it lies in the soil: a shaft cut through the last
// hall's floor down out of the world, the far wall seen in it as anywhere in the cave, its walls edged as
// the platforms' free ends are (the soil kit's ragged pieces). It is cut out of
// the painted soil alone: the floor's own layer, which the walking line and all that crawls are read off,
// stays whole (cave-den.js opens the floor there once the stalk-eye is out).
//
// Its half width by depth (share of the way down, px): wide at the mouth, narrow under it, opening out
// again at its lower end.
//
const HALF_BY_DEPTH = [[0, 88], [0.08, 64], [0.2, 53], [0.36, 47], [0.5, 49], [0.68, 54], [0.84, 78], [1, 124]]
const STEP = 6
//
// Its walls wander by two waves of noise (px a wave, px aside), calm over the first CALM px.
//
const WAVES = [{ len: 46, px: 15 }, { len: 15, px: 5 }]
const CALM = 26
const SEED = 9811
//
// The soil's block ends CORE px short of the edge, under its pieces; nothing of them reaches more than OUT px past it.
//
const CORE = 6
const OUT = 5
const OVER = 24
const UNDER = 40
const REACH = HALF_BY_DEPTH[HALF_BY_DEPTH.length - 1][1] + 60
const HALF = 0.5
let shape = null
let patch = null

/**
 * The shaft's shape: the soil's line over its middle, both walls from the mouth down.
 * @returns {{ground: number, left: Array<{x: number, y: number}>, right: Array<{x: number, y: number}>}}
 */
export function shapeOf() {
  const ground = groundAt(Layout.DEN_HOLE.x)
  shape ??= { ground, left: wall(-1, ground), right: wall(1, ground) }
  return shape
}

/**
 * Cuts the shaft out of the painted ground.
 * @param {CanvasRenderingContext2D} ctx - World-translated context, the platforms painted on it
 * @param {{x1: number, y1: number, x2: number, y2: number}} rect - World rect it covers
 */
export function paint(ctx, rect) {
  if (rect.y2 < Layout.DEN_FROM_Y || Math.abs(Layout.DEN_HOLE.x - (rect.x1 + rect.x2) * HALF) > (rect.x2 - rect.x1) * HALF + REACH) return
  const box = boxOf()
  patch ??= dig(box)
  ctx.clearRect(box.x1, box.y1, box.x2 - box.x1, box.y2 - box.y1)
  ctx.drawImage(patch.canvas, patch.x, patch.y)
}

/**
 * Cuts the shaft out of a picture of roots running through the soil.
 * @param {CanvasRenderingContext2D} ctx - The picture's context
 * @param {number} ox - World X of its left
 * @param {number} oy - World Y of its top
 */
export function cutOut(ctx, ox, oy) {
  ctx.save()
  ctx.globalCompositeOperation = 'destination-out'
  ctx.beginPath()
  outline(0).forEach(pt => ctx.lineTo(pt.x - ox, pt.y - oy))
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

/**
 * Lets go of the shaft's own picture (a bake input).
 */
export function release() {
  patch && (patch.canvas.width = 0)
  patch = null
}
function groundAt(x) {
  return Ground.topAt(floor(), x)
}
function floor() {
  return Layout.PLATFORMS.find(p => p.id === Layout.DEN_HOLE.on)
}
//
// The piece of the floor the shaft is cut in.
//
function boxOf() {
  const { x } = Layout.DEN_HOLE
  return { x1: x - REACH, x2: x + REACH, y1: Math.floor(shapeOf().ground) - OVER, y2: Layout.WORLD_H + UNDER }
}
//
// That piece copied off the floor's layer, the shaft cut out of it and edged.
//
function dig(box) {
  const layer = Platform.layerOf(floor())
  const canvas = document.createElement('canvas')
  canvas.width = box.x2 - box.x1
  canvas.height = box.y2 - box.y1
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.translate(-box.x1, -box.y1)
  ctx.drawImage(layer.canvas, layer.x, layer.y)
  const { left, right } = shapeOf()
  Earth.digThrough({ canvas, ctx }, {
    first: outline(CORE),
    last: outline(-OUT),
    edges: [{ name: 'edgeB', pts: [...left].reverse() }, { name: 'edgeB', pts: right }]
  }, SEED)
  return { canvas, x: box.x1, y: box.y1 }
}
//
// The shaft's outline `out` px wider either side, open at the soil's top.
//
function outline(out) {
  const { left, right } = shapeOf()
  const top = pts => ({ x: pts[0].x, y: pts[0].y - OVER })
  return [
    ...[top(left), ...left].map(pt => ({ x: pt.x - out, y: pt.y })),
    ...[top(right), ...right].reverse().map(pt => ({ x: pt.x + out, y: pt.y }))
  ]
}
function wall(side, ground) {
  const { x } = Layout.DEN_HOLE
  const deep = Layout.WORLD_H + UNDER - ground
  const mouth = x + side * HALF_BY_DEPTH[0][1]
  const pts = [{ x: mouth, y: groundAt(mouth) }]
  for (let down = STEP; down <= deep; down += STEP) {
    const calm = Math.min(1, down / CALM)
    const aside = WAVES.reduce((sum, wave, i) => sum + (noise1(down / wave.len, SEED + side + i * 2) - HALF) * 2 * wave.px, 0)
    pts.push({ x: x + side * (halfAt(down / deep) + aside * calm), y: Math.max(pts[0].y, ground) + down })
  }
  return pts
}
//
// The half width a share of the way down, no corner where one stretch meets the next.
//
function halfAt(share) {
  const i = Math.max(1, HALF_BY_DEPTH.findIndex(([at]) => at >= share))
  const [a, from] = HALF_BY_DEPTH[i - 1]
  const [b, to] = HALF_BY_DEPTH[i]
  const u = Math.max(0, Math.min(1, (share - a) / (b - a)))
  return from + (to - from) * u * u * (3 - 2 * u)
}
