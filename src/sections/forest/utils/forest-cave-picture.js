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
// The cave at the forest's right end, drawn by code: a burrow that goes down from its mouth in the
// ground, aslant to the right under the bank past it, into a hollow with a nest (forest-den-nest.js); its back
// goes off into the dark in uneven steps. Its edge is the edge of the cave
// level's grounds (forest-soil-edge.js).
//
// Everything here is laid from a point of the level's ground line (x right,
// y down) over the hollow's right half (originX in components/forest-cave.js). OUTLINE is the open's edge from the
// mouth's right side round under the rock, its left side and its bottom well in the soil; the floor is a line of
// its own (floorRise), as is the mouth's far edge.
//
export const DEPTH = 158
export const MOUTH = { x1: -197, x2: -88 }
//
// To the left of its mouth the picture goes on this far, running out over `soft` px: the level's hills begin there, its moss would
// lie along the flat line under them.
//
const BEFORE_MOUTH = { px: 27, soft: 3 }
const SKY = -60
const DEEP = 60
const OUTLINE = [
  [-214, SKY], [-214, DEPTH + DEEP], [80, DEPTH + DEEP], [85, 139], [77, 125], [82, 108], [79, 93], [68, 80], [53, 73], [36, 63], [17, 64], [-3, 60], [-19, 61],
  [-31, 54], [-45, 53], [-52, 46], [-64, 45], [-69, 37], [-80, 34], [-81, 24], [-90, 15], [MOUTH.x2, 2], [MOUTH.x2, SKY]
]
//
// The floor's way down ([x, y]), its bends rounded over FLOOR_ROUND px to either side, and the slow and
// quick waves on it (px high, px long): none by the mouth's lip, all of them WAVES_FROM.over px on.
//
const FLOOR_WAY = [
  [-214, 0], [-184, 0], [-173, 14], [-159, 29], [-148, 53], [-131, 72], [-118, 97], [-101, 113], [-85, 131], [-67, 138], [-49, 146], [-30, 148], [-8, 151], [20, 154], [42, 152],
  [58, 147], [73, 136], [88, 117]
]
const FLOOR_ROUND = 7
const WAVES = { slow: 5, slowLen: 47, quick: 2.6, quickLen: 14 }
const WAVES_FROM = { x: -180, over: 40 }
//
// Seeds of the noises, one each.
//
const SEED = { slow: 3, quick: 7, streak: 29, step: 31, lip: 41, grit: 43, soil: 59 }
const floorLine = makeFloorLine()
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
// The hollow for the roots: a box from each of these places of its floor's way to the right.
//
const ROOT_BOXES = [-184, -148, -118, -85, -49, -8]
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
//
// Over the floor the back goes dark later: its first step lies there FLOOR_LIGHT px nearer.
//
const FLOOR_LIGHT = 16
const STREAK = { across: 0.32, along: 0.035, amount: 0.12 }
const FAR_LIP = { y: 3, wave: 5, len: 27, quick: 1.6, quickLen: 6 }
const GRIT = 0.1
const RGBA = 4
const OPAQUE = 255
const BOX_LEFT = -340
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
const PLANTS = [{ x: 66, size: 28, seed: 5116, sink: 4 }]
const LOW_PLANTS = [
  { x: -156, size: 17, seed: 5114, sink: 3 }, { x: -125, size: 13, seed: 5117, sink: 2 }, { x: -107, size: 19, seed: 5115, sink: 3 },
  { x: -74, size: 14, seed: 5120, sink: 2 }, { x: -52, size: 15, seed: 5121, sink: 3 }, { x: 55, size: 13, seed: 5124, sink: 2 }
]
const FAR_MOSS = [{ x1: -188, x2: -166 }, { x1: -152, x2: -138 }, { x1: -124, x2: -100 }]
const STONES = [{ x: -139, r: 6 }, { x: -92, r: 8 }, { x: -42, r: 6 }, { x: -24, r: 5 }, { x: 64, r: 11 }]
const FRONT_STONES = [{ x: -115, r: 5 }, { x: -63, r: 6 }, { x: -36, r: 4 }, { x: 52, r: 5 }]
const STONE_SINK = 0.35
const HAIRS = [{ x: -77, y: 35, len: 13 }, { x: -58, y: 45, len: 16 }, { x: -38, y: 53, len: 14 }, { x: -10, y: 60, len: 18 }, { x: 15, y: 63, len: 13 }, { x: 40, y: 65, len: 16 }, { x: 64, y: 78, len: 14 }]
const HAIR = { w: 1.7, sway: 7, side: 0.45, fork: 0.55 }

/**
 * How high the cave's floor stands at an X over its deepest (DEPTH under the ground's line).
 * @param {number} x - X from the point the cave is laid from
 * @returns {number} Px up: DEPTH at the mouth's lip … 0
 */
export function floorRise(x) {
  const at = Math.max(0, Math.min(floorLine.length - 1.001, x - FLOOR_WAY[0][0]))
  const i = Math.floor(at)
  return DEPTH - floorLine[i] - (floorLine[i + 1] - floorLine[i]) * (at - i)
}

/**
 * The hollow as boxes no root may grow into.
 * @returns {Array<{x1: number, y1: number, x2: number, y2: number}>} From the point the cave is laid from
 */
export function boxes() {
  return ROOT_BOXES.map(x => ({ x1: x - LIP_KEEP, y1: 0, x2: 0, y2: DEPTH - floorRise(x) + ROOTS_OFF }))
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
// moss; it runs out into the level's. To the right of the mouth the ground goes on over the line (forest-floor.js), so no edge is there.
//
function paintGround(box, field, origin) {
  const inWorld = pointAt => (x, y) => pointAt(x - origin.x, y - origin.y)
  return SoilEdge.paint({
    box: { x1: box.x1 + origin.x, y1: box.y1 + origin.y, x2: box.x2 + origin.x, y2: box.y2 + origin.y },
    openAt: inWorld((x, y) => (y < 0 && x <= MOUTH.x2 ? 1 : SoilEdge.openBy(edgeAt(field, x, Math.max(0, y))))),
    paintEdges: layer => edgeLines(layer, box, field, origin).forEach((edge, i) => SoilDetail.paintEdge(layer, edge, SEED.soil + i)),
    keepAt: inWorld((x, y) => (y < 0 && x > MOUTH.x2 ? 0 : SoilEdge.beltAt(edgeAt(field, x, y), x, y) * smooth((x - MOUTH.x1 + BEFORE_MOUTH.px) / BEFORE_MOUTH.soft)))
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
  const deep = floorDeep(x, y)
  const far = DistanceField.at(field, x, y)
  const torn = SoilEdge.tornBy(x, y)
  if (deep > 0) return (far > 0 ? Math.hypot(far, deep) : deep) + torn * ROUGH_FLOOR
  return Math.max(far + torn, deep + torn * ROUGH_FLOOR)
}
//
// How deep under the floor's line a point lies, square to it (px, under 0 over it).
//
function floorDeep(x, y) {
  return (y - DEPTH + floorRise(x)) / Math.hypot(1, floorRise(x + 1) - floorRise(x))
}
//
// The floor's Y at every whole X of its way.
//
function makeFloorLine() {
  const [x1] = FLOOR_WAY[0]
  const [x2] = FLOOR_WAY[FLOOR_WAY.length - 1]
  return Array.from({ length: x2 - x1 + 1 }, (_, i) => {
    const x = x1 + i
    let sum = 0
    for (let by = -FLOOR_ROUND; by <= FLOOR_ROUND; by++) sum += wayAt(x + by)
    const waves = perlin2(x / WAVES.slowLen, 0.5, SEED.slow) * WAVES.slow * 2 + perlin2(x / WAVES.quickLen, 0.5, SEED.quick) * WAVES.quick
    return Math.max(0, Math.min(DEPTH, sum / (FLOOR_ROUND * 2 + 1) + waves * smooth((x - WAVES_FROM.x) / WAVES_FROM.over)))
  })
}
function wayAt(x) {
  const i = Math.max(1, FLOOR_WAY.findIndex(([at], n) => at >= x || n === FLOOR_WAY.length - 1))
  const [ax, ay] = FLOOR_WAY[i - 1]
  const [bx, by] = FLOOR_WAY[i]
  return ay + (by - ay) * Math.max(0, Math.min(1, (x - ax) / (bx - ax)))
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
  const down = floorDeep(x, y)
  if (far > BACK_UNDER || down > BACK_UNDER) return
  shadeBack(out, inks, Math.max(0, Math.min(-far, FLOOR_LIGHT - down)), x, y)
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
