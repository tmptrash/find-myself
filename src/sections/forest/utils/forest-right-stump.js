import { CFG } from '../../../cfg.js'
import { parseHex } from '../../../utils/helper.js'
import { freeCanvas } from '../../../utils/bake-cache.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
import * as ShoreTree from './forest-shore-tree.js'
//
// The right stump, before the centipede's burrow: the same trunk's foot as the left one's (forest-stump.js), but turned
// round and of another build (BUILD): taller, narrower at the cut, leaning a little, its foot spread wide; its bark is of a
// walnut brown, its wood honey yellow. Its cut is sawn as flat and even as the left one's, its fewer rings lie a little off to the
// other side. Moss hangs down from an edge of the cut.
//
// Everything is in the level's px; on the body `t` goes from 0 at the cut to 1 at the foot.
//
export const UP = 66
const TRUNK_H = 104
const BUILD = { top: 0.8, foot: 0.42, spread: 2.6, lean: 5, side: 14 }
const PAD_TOP = 22
//
// The bark's tones go over to those of its own by their light, from RAMP.from to RAMP.to; `kept` of the painting's own is left.
//
const RAMP = { from: 0.12, to: 0.56, kept: 0.16 }
const LUMA = [0.3, 0.59, 0.11]
const RGBA = 4
const SEED = 7861
//
// The cut: an even oval RY px high either side of its middle line, only the bark round it uneven by JAG; the wood RIM px inside the bark.
//
const RY = 7.6
const RIM = 3.2
const JAG = 0.6
const PTS = 72
const JAG_EVERY = 3
const TAU = Math.PI * 2
//
// Its rings as shares of the wood, their middle HEART.x px off the cut's; each goes in and out by WOBBLE of itself.
//
const RINGS = [0.83, 0.62, 0.38]
const RING_W = 1.1
const HEART = { x: 3.5, y: 0, rx: 3, ry: 1.2 }
const WOBBLE = 0.012
//
// The moss: lumps along the cut's near edge from one turn of it to the other (rad, PI / 2: at the viewer), `under` px below it, so that
// the cut's own edge is seen whole, and hanging down by `hang` px more at the most.
//
const MOSS = { from: 1.8, to: 2.85, count: 20, least: 1.3, range: 1.2, under: 2.4, hang: 9 }
const LINE_W = 1.4

/**
 * The stump on a canvas of its own, not graded.
 * @returns {{canvas: HTMLCanvasElement, dx: number, dy: number, cutX1: number, cutX2: number}|null} The canvas, its top-left
 *   and the cut's ends from its foot; null before the shore tree's picture is loaded
 */
export function paintBody() {
  const trunk = ShoreTree.cutTrunkFoot(TRUNK_H)
  if (!trunk) return null
  const colors = CFG.visual.colors.palette.rightStump
  const bodyH = UP + trunk.sunk
  const footX = Math.round(trunk.canvas.width - trunk.footX) + BUILD.side
  const canvas = document.createElement('canvas')
  canvas.width = trunk.canvas.width + BUILD.side * 2
  canvas.height = bodyH + PAD_TOP
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  rebuild(ctx, trunk, bodyH, footX)
  freeCanvas(trunk.canvas)
  tint(ctx, canvas, colors.bark)
  const { x1, x2 } = sidesAt(footX, 0)
  const cut = { x: (x1 + x2) / 2, y: PAD_TOP, rx: (x2 - x1) / 2 }
  const rng = createSeededRandom(SEED)
  paintCut(ctx, rng, cut, colors)
  paintMoss(ctx, rng, cut)
  return { canvas, dx: -footX, dy: trunk.sunk - bodyH - PAD_TOP, cutX1: x1 - footX, cutX2: x2 - footX }
}

/**
 * How far its cut reaches left and right of its foot's middle.
 * @returns {{x1: number, x2: number}|null} Null before the shore tree's picture is loaded
 */
export function cutEnds() {
  return ShoreTree.cutEnds(TRUNK_H) && sidesAt(0, 0)
}

/**
 * Its bark, for its roots (TreeRoots.bake): the shore tree's in its own tones. Give the canvas back after it.
 * @returns {{img: HTMLCanvasElement, rect: Object}} The picture and the stretch of the trunk on it
 */
export function bark() {
  const { img, rect } = ShoreTree.trunkBark()
  const canvas = document.createElement('canvas')
  canvas.width = rect.w
  canvas.height = rect.h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(img, rect.x, rect.y, rect.w, rect.h, 0, 0, rect.w, rect.h)
  tint(ctx, canvas, CFG.visual.colors.palette.rightStump.bark)
  return { img: canvas, rect: { x: 0, y: 0, w: rect.w, h: rect.h } }
}
//
// Its left and right side at a height, the trunk's own sides (turned round) drawn in or out and pushed aside as it leans.
//
function sidesAt(footX, t) {
  const { x1, x2 } = trunkSides(t)
  return { x1: footX + leanAt(t) - x2 * widthAt(t), x2: footX + leanAt(t) - x1 * widthAt(t) }
}
function widthAt(t) {
  return BUILD.top + BUILD.foot * Math.pow(t, BUILD.spread)
}
function leanAt(t) {
  return BUILD.lean * (1 - t) * (1 - t)
}
//
// The sides of the trunk's foot as it is painted, from its middle: they widen evenly from its top row to the ground.
//
function trunkSides(t) {
  const from = 1 - UP / TRUNK_H
  const down = from + (1 - from) * t
  const top = ShoreTree.cutEnds(TRUNK_H)
  const foot = ShoreTree.footEnds(TRUNK_H)
  return { x1: top.x1 + (foot.x1 - top.x1) * down, x2: top.x2 + (foot.x2 - top.x2) * down }
}
//
// The trunk's foot laid anew row by row, turned round.
//
function rebuild(ctx, { canvas: from, footX: fromX }, bodyH, footX) {
  const top = from.height - bodyH
  for (let row = 0; row < bodyH; row++) {
    const t = row / bodyH
    const wide = widthAt(t)
    ctx.setTransform(-wide, 0, 0, 1, footX + leanAt(t) + fromX * wide, 0)
    ctx.drawImage(from, 0, top + row, from.width, 1, 0, PAD_TOP + row, from.width, 1)
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0)
}
//
// Every tone of the bark to its own one of the same light.
//
function tint(ctx, { width, height }, ramp) {
  const [low, middle, high] = ramp.map(parseHex)
  const image = ctx.getImageData(0, 0, width, height)
  const { data } = image
  for (let i = 0; i < data.length; i += RGBA) {
    if (!data[i + 3]) continue
    const light = (data[i] * LUMA[0] + data[i + 1] * LUMA[1] + data[i + 2] * LUMA[2]) / 255
    const t = Math.max(0, Math.min(1, (light - RAMP.from) / (RAMP.to - RAMP.from))) * 2
    const from = t < 1 ? low : middle
    const to = t < 1 ? middle : high
    for (let c = 0; c < 3; c++) {
      const tone = from[c] + (to[c] - from[c]) * (t < 1 ? t : t - 1)
      data[i + c] = tone + (data[i + c] - tone) * RAMP.kept
    }
  }
  ctx.putImageData(image, 0, 0)
}
//
// The cut: the bark's rim, the even wood in it, its rings and heart.
//
function paintCut(ctx, rng, cut, colors) {
  const knots = Array.from({ length: PTS / JAG_EVERY }, () => (rng() - 0.5) * 2 * JAG)
  const edge = Array.from({ length: PTS }, (_, i) => between(knots, i / JAG_EVERY))
  traceOval(ctx, cut.x, cut.y, i => cut.rx + edge[i], i => RY + edge[i] * 0.5)
  ctx.fillStyle = colors.rim
  ctx.fill()
  ctx.lineWidth = LINE_W
  ctx.strokeStyle = colors.rimLine
  ctx.stroke()
  const wood = { rx: cut.rx - RIM, ry: RY - RIM * 0.55 }
  ctx.beginPath()
  ctx.ellipse(cut.x, cut.y, wood.rx, wood.ry, 0, 0, TAU)
  ctx.fillStyle = colors.wood
  ctx.fill()
  ctx.lineWidth = RING_W
  ctx.strokeStyle = colors.ring
  RINGS.forEach((share, n) => {
    const swell = i => share * (1 + WOBBLE * Math.sin(i / PTS * TAU * 3 + n))
    traceOval(ctx, cut.x + HEART.x * (1 - share), cut.y + HEART.y * (1 - share), i => wood.rx * swell(i), i => wood.ry * swell(i))
    ctx.stroke()
  })
  ctx.beginPath()
  ctx.ellipse(cut.x + HEART.x, cut.y + HEART.y, HEART.rx, HEART.ry, 0, 0, TAU)
  ctx.fillStyle = colors.ring
  ctx.fill()
}
//
// A place among values set round a circle, eased from one to the next.
//
function between(values, at) {
  const n = Math.floor(at)
  const t = (1 - Math.cos((at - n) * Math.PI)) / 2
  return values[n] * (1 - t) + values[(n + 1) % values.length] * t
}
function traceOval(ctx, x, y, rxAt, ryAt) {
  ctx.beginPath()
  for (let i = 0; i < PTS; i++) {
    const a = i / PTS * TAU
    const px = x + Math.cos(a) * rxAt(i)
    const py = y + Math.sin(a) * ryAt(i)
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)
  }
  ctx.closePath()
}
//
// Moss over the cut's edge: lumps in the ground moss's tones, the dark ones under, the lit ones on top.
//
function paintMoss(ctx, rng, cut) {
  const { from, to, count, least, range, under, hang } = MOSS
  const tones = CFG.visual.colors.palette.forestFloor.rimMoss
  const lumps = Array.from({ length: count }, (_, i) => {
    const share = i / (count - 1)
    const turn = from + (to - from) * share
    const thick = Math.sin(share * Math.PI)
    return { x: cut.x + Math.cos(turn) * cut.rx, y: cut.y + Math.sin(turn) * RY + under + rng() * rng() * hang * thick, r: least + rng() * range * (0.5 + thick / 2) }
  })
  tones.forEach((tone, n) => {
    const up = n * 0.55
    const size = 1.25 - n * 0.22
    ctx.fillStyle = tone
    lumps.forEach(({ x, y, r }, i) => {
      if (n > 2 && (i + n) % 3 === 0) return
      ctx.beginPath()
      ctx.ellipse(x - up * 0.3, y - up, r * size * 1.15, r * size, 0, 0, TAU)
      ctx.fill()
    })
  })
}
