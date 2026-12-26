import * as SoilDetail from '../../cave/utils/cave-soil-detail.js'
import * as DistanceField from '../../../utils/distance-field.js'
import { perlin2 } from '../../../utils/gradient-noise.js'
import * as MossCushion from '../../../utils/moss-cushion.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
import { FOREST_PAL, forestRgb } from './forest-palette.js'
import { drawForestPlant, measureForestPlant } from './forest-plants.js'
import * as SoilEdge from './forest-soil-edge.js'
import { forestBareStones } from './forest-stones.js'
//
// The cave at the forest's right end, drawn by code: a hollow washed out
// under the ground, open to the sky through a hole in its roof. Its left
// side lies under a lip of earth, its right one under a big rock; its back
// goes off into the dark in uneven steps. Its edge is the edge of the cave
// level's grounds (forest-soil-edge.js).
//
// Everything here is laid from a point of the level's ground line (x right,
// y down) over the hollow's right half (originX in components/forest-cave.js). OUTLINE is the hollow's edge from the
// lip round to the rock; the floor is a line of its own (floorRise), as is the
// hole's far edge.
//
export const DEPTH = 256
export const MOUTH = { x1: -245, x2: -88 }
export const WALK = { x1: -344, x2: 78 }
const SKY = -60
const DEEP = 60
const OUTLINE = [
  [MOUTH.x1, SKY], [MOUTH.x1, 1], [-239, 7], [-238, 14], [-246, 23], [-262, 30], [-284, 34], [-300, 41], [-321, 43], [-343, 50],
  [-358, 59], [-366, 74], [-381, 85], [-386, 102], [-376, 118], [-380, 136], [-391, 153], [-393, 171], [-382, 187], [-384, 206], [-372, 222], [-366, 242],
  [-352, DEPTH + DEEP], [104, DEPTH + DEEP], [112, 214], [99, 190], [107, 163], [112, 140], [101, 122], [106, 100], [90, 80], [70, 61], [42, 50], [20, 38], [-6, 37], [-28, 30], [-50, 31], [-68, 24],
  [-84, 19], [-92, 9], [MOUTH.x2, 3], [MOUTH.x2, SKY]
]
//
// The floor over the ground the hero's body stands on (px up): slow and
// quick waves, never over FLOOR_MAX where he walks, and a heap of scree
// against the left wall.
//
const FLOOR = { rise: 5.5, slow: 7, slowLen: 47, quick: 2.6, quickLen: 14 }
const FLOOR_MAX = 13
const SCREE = { from: -332, to: -376, rise: 30 }
//
// Seeds of the noises, one each.
//
const SEED = { slow: 3, quick: 7, streak: 29, step: 31, lip: 41, grit: 43, soil: 59 }
//
// The soil round the hollow is painted by forest-soil-edge.js, its floor torn
// by ROUGH_FLOOR of the rest; the back goes on BACK_UNDER px under it. Roots
// keep ROOTS_OFF px off its bottom, LIP_KEEP px off the mouth's lip.
//
const CELL = 2
const ROOTS_OFF = 23
const ROUGH_FLOOR = 0.25
const BACK_UNDER = 6
const LIP_KEEP = 12
//
// The back: STEPS px into the hollow its next, darker layer begins, its edge
// wandering by STEP_WARP and nicked by STEP_NICK; an edge has a thin lit line,
// here and there, and throws a shade SHADE px wide on the layer behind it.
//
const STEPS = [0, 28, 62, 98]
const STEP_WARP = [7, 13, 15, 16]
const STEP_LEN = 41
const STEP_LINE = { w: 1.8, lit: 0.55, len: 23 }
const STEP_NICK = { px: 5, len: 9 }
const SHADE = 9
const STREAK = { across: 0.32, along: 0.035, amount: 0.12 }
const FAR_LIP = { y: 3, wave: 5, len: 27, quick: 1.6, quickLen: 6 }
const GRIT = 0.1
const RGBA = 4
const OPAQUE = 255
const BOX_LEFT = -440
const BOX_TOP = -14
const BOX_BOTTOM = DEPTH + 66
//
// Little things in it: stones on the floor (radius, px), roots hanging from
// its roof; and what grows in front of the hero: ferns by its walls and the
// low growth between them (`seed`: which of the forest's plants it is, `sink`:
// px of its foot under the floor's line). Each stands square to the floor there,
// its foot along it, over FOOT_HALF of its size to either side.
//
const FOOT_HALF = 0.4
const PLANTS = [{ x: -362, size: 38, seed: 5113, sink: 3 }, { x: 90, size: 34, seed: 5116, sink: 3 }]
const LOW_PLANTS = [
  { x: -339, size: 25, seed: 5114, sink: 3 }, { x: -92, size: 24, seed: 5115, sink: 3 }, { x: -222, size: 17, seed: 5117, sink: 3 },
  { x: -262, size: 12, seed: 5118, sink: 2 }, { x: -184, size: 11, seed: 5119, sink: 2 }, { x: -128, size: 14, seed: 5120, sink: 2 },
  { x: -66, size: 15, seed: 5121, sink: 2 }, { x: -26, size: 12, seed: 5122, sink: 2 },
  { x: 20, size: 15, seed: 5123, sink: 2 }, { x: 66, size: 22, seed: 5124, sink: 3 }
]
const FAR_MOSS = [{ x1: -236, x2: -204 }, { x1: -186, x2: -166 }, { x1: -150, x2: -108 }]
const STONES = [{ x: -348, r: 9 }, { x: -243, r: 5 }, { x: -168, r: 7 }, { x: -76, r: 6 }, { x: 4, r: 11 }, { x: 60, r: 14 }]
const FRONT_STONES = [{ x: -318, r: 6 }, { x: -205, r: 5 }, { x: -139, r: 4 }, { x: -18, r: 6 }, { x: 44, r: 5 }]
const STONE_SINK = 0.35
const HAIRS = [{ x: -262, y: 27, len: 28 }, { x: -281, y: 31, len: 19 }, { x: -309, y: 39, len: 32 }, { x: -336, y: 45, len: 21 }, { x: -72, y: 23, len: 17 }, { x: -16, y: 31, len: 19 }, { x: 34, y: 45, len: 26 }, { x: 61, y: 57, len: 18 }]
const HAIR = { w: 1.7, sway: 7, side: 0.45, fork: 0.55 }

/**
 * How high the cave's floor stands over the flat ground the hero's body
 * rests on.
 * @param {number} x - X from the point the cave is laid from
 * @returns {number} Px up, never under 0
 */
export function floorRise(x) {
  const waves = FLOOR.rise + perlin2(x / FLOOR.slowLen, 0.5, SEED.slow) * FLOOR.slow * 2 + perlin2(x / FLOOR.quickLen, 0.5, SEED.quick) * FLOOR.quick
  return Math.max(0, Math.min(FLOOR_MAX, waves)) + smooth((SCREE.from - x) / (SCREE.from - SCREE.to)) * SCREE.rise
}

/**
 * The hollow as boxes no root may grow into.
 * @returns {Array<{x1: number, y1: number, x2: number, y2: number}>} From the point the cave is laid from
 */
export function boxes() {
  return [
    { x1: -400, y1: 52, x2: 0, y2: DEPTH + ROOTS_OFF },
    { x1: -356, y1: 36, x2: 0, y2: DEPTH },
    { x1: -310, y1: 22, x2: 0, y2: DEPTH },
    { x1: MOUTH.x1 - LIP_KEEP, y1: 0, x2: 0, y2: DEPTH }
  ]
}

/**
 * World rect the cave's picture covers.
 * @param {number} right - How far past the point the cave is laid from it goes
 * @returns {{x1: number, y1: number, x2: number, y2: number}} From the point the cave is laid from
 */
export function bounds(right) {
  return { x1: BOX_LEFT, y1: BOX_TOP, x2: right, y2: BOX_BOTTOM }
}

/**
 * Paints the cave behind the hero, over the soil (at bake time only).
 * @param {CanvasRenderingContext2D} ctx - Context whose origin is the point the cave is laid from
 * @param {number} right - How far past that point to paint
 * @param {{x: number, y: number}} origin - That point in the level's world (the soil is painted by it)
 */
export function paint(ctx, right, origin) {
  const box = bounds(right)
  const field = openField(box)
  const back = boxCanvas(box)
  shadePixels(back, box, (out, x, y, inks) => shadeBackAt(out, inks, field, x, y))
  layOver(ctx, back, box)
  const { moss } = FOREST_PAL.forestCave
  FAR_MOSS.forEach((run, i) => MossCushion.paint(ctx, { ...run, y: farLipAt((run.x1 + run.x2) / 2) + 1, rise: 4, hang: 5, tones: moss, seed: SEED.lip + i }))
  HAIRS.forEach((hair, i) => paintHair(ctx, hair, i))
  STONES.forEach(stone => paintStone(ctx, stone))
  layOver(ctx, paintGround(box, field, origin), box)
}

/**
 * Paints the ferns standing on its floor in front of the hero.
 * @param {CanvasRenderingContext2D} ctx - As paint's
 */
export function paintPlants(ctx) {
  PLANTS.forEach(plant => paintPlant(ctx, plant))
}

/**
 * What grows in front of the hero, for its sway (forest-plant-sway.js).
 * @param {boolean} isLow - The small plants (else the ferns)
 * @returns {Array<{x: number, size: number, half: number}>} Feet (X from the point the cave is laid from), heights, half widths
 */
export function plantsOf(isLow) {
  return (isLow ? LOW_PLANTS : PLANTS).map(({ x, size, seed }) => measureForestPlant({ x, size, rng: createSeededRandom(seed) })).filter(Boolean)
}

/**
 * Paints the stones lying on its floor in front of the hero.
 * @param {CanvasRenderingContext2D} ctx - As paint's
 */
export function paintFront(ctx) {
  FRONT_STONES.forEach(stone => paintStone(ctx, stone, true))
}

/**
 * Paints the small plants on its floor in front of the hero.
 * @param {CanvasRenderingContext2D} ctx - As paint's
 */
export function paintLow(ctx) {
  LOW_PLANTS.forEach(plant => paintPlant(ctx, plant))
}
//
// The soil round the hollow with its torn edge and the moss on it, on a
// canvas of its own: the level's own soil, the hollow cut out of it, loose
// earth along its floor and under its roof, nothing over the ground line but
// moss; it runs out into the level's.
//
function paintGround(box, field, origin) {
  const inWorld = pointAt => (x, y) => pointAt(x - origin.x, y - origin.y)
  return SoilEdge.paint({
    box: { x1: box.x1 + origin.x, y1: box.y1 + origin.y, x2: box.x2 + origin.x, y2: box.y2 + origin.y },
    openAt: inWorld((x, y) => (y < 0 ? 1 : SoilEdge.openBy(edgeAt(field, x, y)))),
    paintEdges: layer => edgeLines(layer, box, field, origin).forEach((edge, i) => SoilDetail.paintEdge(layer, edge, SEED.soil + i)),
    keepAt: inWorld((x, y) => SoilEdge.beltAt(edgeAt(field, x, y), x, y))
  })
}
//
// The hollow's floor and roof a column of the soil's layer, in the world.
//
function edgeLines(layer, box, field, origin) {
  const w = layer.canvas.width
  const floor = { line: new Float32Array(w).fill(NaN), open: new Float32Array(w).fill(1), way: 1 }
  const roof = { line: new Float32Array(w).fill(NaN), open: new Float32Array(w).fill(1), way: -1 }
  for (let col = 0; col < w; col++) {
    const x = box.x1 + col
    let from = 0
    while (from < DEPTH && edgeAt(field, x, from) > 0) from++
    if (from >= DEPTH) continue
    let to = from
    while (to < box.y2 && edgeAt(field, x, to) <= 0) to++
    from > 0 && (roof.line[col] = from + origin.y)
    floor.line[col] = to + origin.y
  }
  return [floor, roof]
}
//
// How far a point lies in the soil round the hollow (px, under 0 in the open).
//
function edgeAt(field, x, y) {
  const deep = y - (DEPTH - floorRise(x))
  const far = DistanceField.at(field, x, y)
  const torn = SoilEdge.tornBy(x, y)
  if (deep > 0) return (far > 0 ? Math.hypot(far, deep) : deep) + torn * ROUGH_FLOOR
  return Math.max(far + torn, deep + torn * ROUGH_FLOOR)
}
function boxCanvas(box) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(box.x2 - box.x1)
  canvas.height = box.y2 - box.y1
  return canvas
}
function layOver(ctx, canvas, box) {
  ctx.drawImage(canvas, box.x1, box.y1)
  canvas.width = 0
  canvas.height = 0
}
//
// Every pixel of a canvas over the box by `shade` (out, x, y, inks).
//
function shadePixels(canvas, box, shade) {
  const ctx = canvas.getContext('2d')
  const { width, height } = canvas
  const image = ctx.createImageData(width, height)
  const { data } = image
  const inks = inksOf(FOREST_PAL.forestCave)
  const out = { r: 0, g: 0, b: 0, a: 0 }
  for (let row = 0; row < height; row++) {
    for (let col = 0; col < width; col++) {
      shade(out, box.x1 + col, box.y1 + row, inks)
      if (out.a <= 0) continue
      const i = (row * width + col) * RGBA
      data[i] = out.r
      data[i + 1] = out.g
      data[i + 2] = out.b
      data[i + 3] = out.a * OPAQUE
    }
  }
  ctx.putImageData(image, 0, 0)
}
//
// One pixel of the back: none past the hollow (but BACK_UNDER px under the
// soil's torn edge) and none over the hole's far lip.
//
function shadeBackAt(out, inks, field, x, y) {
  out.a = 0
  if (y < (x > MOUTH.x1 && x < MOUTH.x2 ? farLipAt(x) : 0)) return
  const far = DistanceField.at(field, x, y)
  if (far > BACK_UNDER || y > DEPTH - floorRise(x) + BACK_UNDER) return
  shadeBack(out, inks, Math.max(0, -far), x, y)
  const grit = 1 + perlin2(x / 2.3, y / 2.3, SEED.grit) * GRIT
  out.r *= grit
  out.g *= grit
  out.b *= grit
}
//
// The back wall by its layers, each darker than the one before.
//
function shadeBack(out, inks, deep, x, y) {
  let layer = 0
  let past = deep
  let left = Infinity
  for (let i = 1; i < STEPS.length; i++) {
    const edge = STEPS[i] + perlin2(x / STEP_LEN, y / STEP_LEN * 1.4, SEED.step + i) * STEP_WARP[i] * 1.5 + perlin2(x / STEP_NICK.len, y / STEP_NICK.len, SEED.step + i) * STEP_NICK.px
    if (deep < edge) {
      left = edge - deep
      break
    }
    layer = i
    past = deep - edge
  }
  const shade = Math.min(1, past / SHADE)
  const line = Math.max(0, 1 - left / STEP_LINE.w) * STEP_LINE.lit * Math.max(0, 0.4 + perlin2(x / STEP_LINE.len, y / STEP_LINE.len, SEED.lip) * 1.6)
  const lit = 0.3 + shade * 0.3 + streakAt(x, y, deep) * (1 - layer / STEPS.length) + line
  mixTones(out, inks.back[layer], lit)
  out.a = 1
}
//
// Fibres of the earth lying along the hollow's edge.
//
function streakAt(x, y, along) {
  return perlin2((x + y) * STREAK.along, along * STREAK.across, SEED.streak) * STREAK.amount * 2
}
//
// The hole's far edge: the ground line behind it, uneven.
//
function farLipAt(x) {
  return FAR_LIP.y + perlin2(x / FAR_LIP.len, 0.5, SEED.lip + 1) * FAR_LIP.wave + perlin2(x / FAR_LIP.quickLen, 0.5, SEED.lip + 2) * FAR_LIP.quick
}
function mixTones(out, tones, lit) {
  const at = Math.max(0, Math.min(0.999, lit)) * (tones.length - 1)
  const i = Math.floor(at)
  const u = at - i
  const a = tones[i]
  const b = tones[i + 1]
  out.r = a.r + (b.r - a.r) * u
  out.g = a.g + (b.g - a.g) * u
  out.b = a.b + (b.b - a.b) * u
}
//
// The distances to the hollow's edge, its floor left out (it goes on down).
//
function openField(box) {
  const cols = Math.ceil((box.x2 - box.x1) / CELL) + 1
  const rows = Math.ceil((box.y2 - box.y1) / CELL) + 1
  const path = new Path2D()
  OUTLINE.forEach(([x, y], i) => i ? path.lineTo(x, y) : path.moveTo(x, y))
  path.closePath()
  const canvas = document.createElement('canvas')
  canvas.width = cols
  canvas.height = rows
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.scale(1 / CELL, 1 / CELL)
  ctx.translate(-box.x1, -box.y1)
  ctx.fill(path)
  const { data } = ctx.getImageData(0, 0, cols, rows)
  canvas.width = 0
  canvas.height = 0
  return DistanceField.create({ x: box.x1, y: box.y1, cell: CELL, cols, rows, isIn: (col, row) => data[(row * cols + col) * RGBA + 3] > OPAQUE / 2 })
}
function inksOf(pal) {
  return { back: pal.back.map(tones => tones.map(forestRgb)) }
}
//
// A stone sunk in the floor; one in front of the hero is cut off at the
// floor's line (one behind has the soil laid over its foot).
//
function paintStone(ctx, { x, r }, isCut = false) {
  const stones = forestBareStones()
  if (!stones.length) return
  const { canvas } = stones[Math.abs(x) % stones.length]
  const w = r * 2
  const h = w * canvas.height / canvas.width
  ctx.save()
  isCut && clipOverFloor(ctx, x - r, x + r)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(canvas, x - r, DEPTH - floorRise(x) - h * (1 - STONE_SINK), w, h)
  ctx.restore()
}
function clipOverFloor(ctx, x1, x2) {
  ctx.beginPath()
  ctx.moveTo(x1, 0)
  for (let x = x1; x <= x2; x++) ctx.lineTo(x, DEPTH - floorRise(x))
  ctx.lineTo(x2, 0)
  ctx.clip()
}
function paintPlant(ctx, { x, size, seed, sink }) {
  const half = size * FOOT_HALF
  const left = floorRise(x - half)
  const right = floorRise(x + half)
  drawForestPlant(ctx, { x, baseY: DEPTH - (left + right) / 2 + sink, size, turn: Math.atan2(left - right, half * 2), rng: createSeededRandom(seed) })
}
//
// A thin root out of the roof, forking once.
//
function paintHair(ctx, { x, y, len }, i) {
  const lean = perlin2(i * 1.7, 0.5, SEED.grit) * HAIR.sway * 2
  ctx.save()
  ctx.strokeStyle = FOREST_PAL.forestCave.hair
  ctx.lineCap = 'round'
  ctx.lineWidth = HAIR.w
  strokeCurve(ctx, x, y, x + lean, y + len)
  ctx.lineWidth = HAIR.w * HAIR.fork
  strokeCurve(ctx, x + lean * 0.35, y + len * HAIR.side, x - lean * 0.9, y + len * (HAIR.side + 0.4))
  ctx.restore()
}
function strokeCurve(ctx, x1, y1, x2, y2) {
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.quadraticCurveTo(x1 - (x2 - x1) * 0.5, (y1 + y2) / 2, x2, y2)
  ctx.stroke()
}
function smooth(u) {
  const t = Math.max(0, Math.min(1, u))
  return t * t * (3 - 2 * t)
}
