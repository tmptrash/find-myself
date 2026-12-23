import { createSeededRandom } from '../../../utils/seeded-random.js'
import { CAVE_CFG } from '../cfg.js'
import * as Ground from './cave-ground.js'
import * as Layout from './cave-layout.js'
import * as Platform from './cave-platform.js'
//
// Thin blades drawn by code: sedge at the lake's edges (from
// the land by them down into the shallows, its tips over the water: SHORES,
// world X from / to) and a little low weed on the lake's
// bed (most of what grows there is alive and sways: cave-lake.js). Both grow in irregular groups — a group from..+range px wide, tufts
// a step apart, the tallest in its middle —, with bare stretches between
// them. A tuft is a few blades fanning out of one foot, each a tapering
// bent leaf BLADE_W px wide at its foot. The weeds are colder and duller
// than what grows in the air (cfg plantBlades).
//
const COLORS = CAVE_CFG.plantBlades
const SHORES = [{ x1: Layout.BANK_TIP_X - 200, x2: Layout.BANK_TIP_X + 85 }, { x1: Layout.BANK_TIP_X2 - 80, x2: Layout.BANK_TIP_X2 + 190 }]
const SEDGE = { colors: COLORS.sedge, h: 24, hRange: 46, half: 14, halfRange: 26, step: 7, bare: 14, bareRange: 48, blades: 4, bladesRange: 5 }
const WEED = { colors: COLORS.weed, h: 18, hRange: 34, half: 12, halfRange: 22, step: 9, bare: 60, bareRange: 150, blades: 3, bladesRange: 3 }
const SEED = 8140
//
// Weeds only where the water over the bed is this deep, their tips this far
// under the surface.
//
const WEED_MIN_DEPTH = 40
const WEED_CLEAR = 20
const SINK = 3
const BLADE_W = 3.2
const FAN = 0.42
const BEND = 0.5
const BLADE_LEAST = 0.5
const EDGE_SHRINK = 0.55
const ALPHA = 0.9
let placed = null

/**
 * Paints the blades that reach into a world rect (placed once per page).
 * @param {CanvasRenderingContext2D} ctx - World-translated context
 * @param {{x1: number, y1: number, x2: number, y2: number}} rect - World rect
 */
export function paint(ctx, rect) {
  placed ??= place()
  placed.forEach(tuft => meets(tuft, rect) && paintTuft(ctx, tuft))
}

/**
 * The tufts, in the order they are painted (cave-front.js draws them: they
 * sway).
 * @returns {Array<{x: number, y: number, h: number, box: Object, paint: (ctx: CanvasRenderingContext2D) => void}>} Each with its foot, its world box and what paints it (world-translated context)
 */
export function tufts() {
  placed ??= place()
  return placed.map(tuft => ({ x: tuft.x, y: tuft.y, h: tuft.h, box: boxOf(tuft), paint: ctx => paintTuft(ctx, tuft) }))
}
function paintTuft(ctx, tuft) {
  ctx.save()
  ctx.globalAlpha = ALPHA
  tuft.blades.forEach(blade => paintBlade(ctx, tuft, blade))
  ctx.restore()
}
function boxOf({ x, y, h, blades }) {
  const tips = blades.map(blade => tipX(x, h * blade.size, blade))
  return { x1: Math.min(x, ...tips) - BLADE_W, y1: y - h, x2: Math.max(x, ...tips) + BLADE_W, y2: y }
}
function meets({ x, y, h }, rect) {
  return x + h >= rect.x1 && x - h <= rect.x2 && y >= rect.y1 && y - h <= rect.y2
}
function place() {
  const rng = createSeededRandom(SEED)
  const floor = Layout.lakeFloor()
  const shore = SHORES.flatMap(({ x1, x2 }) => groups(rng, x1, x2, SEDGE, x => ({ y: Platform.surfaceAt(floor, x), most: Infinity })))
  return [...shore, ...groups(rng, Layout.LAKE_X1, Layout.LAKE_X2, WEED, bedAt)]
}
//
// The lake's bed at x and how tall a weed may stand there.
//
function bedAt(x) {
  const water = Ground.waterColumns()
  const i = Math.round(x) - water.x0
  const deep = water.beds[i] - Layout.LAKE_SURFACE_Y
  return { y: water.beds[i], most: deep >= WEED_MIN_DEPTH ? deep - WEED_CLEAR : 0 }
}
function groups(rng, from, to, kind, footAt) {
  const out = []
  for (let x = from + rng() * kind.bare; x < to;) {
    const half = kind.half + rng() * kind.halfRange
    const size = kind.h + rng() ** 2 * kind.hRange
    const middle = x + half
    for (let at = x; at < Math.min(to, x + half * 2); at += kind.step * (BLADE_LEAST + rng())) {
      const foot = footAt(at)
      const h = Math.min(foot.most, size * (1 - EDGE_SHRINK * Math.abs(at - middle) / half) * (BLADE_LEAST + rng()))
      h >= kind.h * BLADE_LEAST && out.push({ x: at, y: foot.y + SINK, h, blades: bladesOf(rng, kind) })
    }
    x += half * 2 + kind.bare + rng() ** 2 * kind.bareRange
  }
  return out
}
function bladesOf(rng, kind) {
  return Array.from({ length: kind.blades + Math.floor(rng() * kind.bladesRange) }, () => ({
    lean: (rng() * 2 - 1) * FAN,
    bend: (rng() * 2 - 1) * BEND,
    size: BLADE_LEAST + rng() * (1 - BLADE_LEAST),
    color: kind.colors[Math.floor(rng() * kind.colors.length)]
  }))
}
//
// One blade: from its foot along its lean, its tip bent on over.
//
function paintBlade(ctx, { x, y, h }, blade) {
  const { lean, size, color } = blade
  const len = h * size
  const midX = x + lean * len / 2
  const midY = y - len / 2
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(x - BLADE_W / 2, y)
  ctx.quadraticCurveTo(midX - BLADE_W / 2, midY, tipX(x, len, blade), y - len)
  ctx.quadraticCurveTo(midX + BLADE_W / 2, midY, x + BLADE_W / 2, y)
  ctx.fill()
}
function tipX(x, len, { lean, bend }) {
  return x + (lean + bend * Math.sign(lean) * Math.sign(bend)) * len
}
