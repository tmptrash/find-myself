import { createSeededRandom } from '../../../utils/seeded-random.js'
import { CAVE_CFG } from '../cfg.js'
import * as Atlas from './cave-atlas.js'
import * as Layout from './cave-layout.js'
import * as Ground from './cave-ground.js'
//
// The lake's bed: what grows on it, of many kinds and heights (KINDS: tufts
// of grass, leafy branched weed, broad leaves, sponges, corals, curled
// weed), low by the shores and a little taller in the deep, in clumps with open sand
// between them, and here and there a stone lying in the deep. They are
// painted over the bed's own tint (which would hide them in its dark): the
// stones into the terrain bake, the plants apart (cave-front.js: they sway) —
// into the terrain only for a still picture of the cave —, the stones pulled
// toward the deep water's dark teal (SHADE_AMOUNT), each plant in one of the water's tones (PLANT_TONES):
// darker than anything growing on dry land, yet still readable; the water
// drawn over the lake darkens them on. Placed once per page.
//
const SHADE = CAVE_CFG.water.bedShade
const SHADE_AMOUNT = 0.3
const TINT = { shade: SHADE, shadeAmount: SHADE_AMOUNT }
const SEED = 7420
const HALF = 0.5
const PLANT_TONES = ['water', 'waterOlive', 'waterGreen', 'waterLime', 'waterEmerald']
//
// The kinds of plants: the pieces of each, how often it is picked
// (`weight`), its height (world px: h..+range, `skew`: most of them near
// h) and the least depth of water it grows in.
//
const KINDS = [
  { names: ['kitLeaf12', 'kitLeaf13', 'kitLeaf21', 'kitLeaf22', 'kitLeaf27', 'kitLeaf42'], weight: 0.24, h: 12, range: 24, skew: 1.6, depth: 34 },
  { names: ['kitLeaf28', 'kitLeaf30', 'kitLeaf32', 'kitLeaf33', 'kitLeaf35', 'kitLeaf37', 'kitLeaf39'], weight: 0.26, h: 16, range: 38, skew: 1.3, depth: 70 },
  { names: ['upD8', 'upD23', 'upD16'], weight: 0.14, h: 28, range: 42, skew: 1.2, depth: 130 },
  { names: ['bush0', 'bush1', 'upD0', 'upD18', 'upD22'], weight: 0.13, h: 20, range: 34, skew: 1.4, depth: 110 },
  { names: ['upD4', 'upD19', 'upD21', 'bush3'], weight: 0.12, h: 26, range: 46, skew: 1.2, depth: 150 },
  { names: ['sproutD0', 'sproutD5', 'sproutD9', 'sproutD12', 'grow8', 'grow10'], weight: 0.11, h: 14, range: 24, skew: 1, depth: 50 }
]
const STONES = ['rock1', 'rock3', 'rock5', 'rock7', 'rock8', 'rock10', 'rock12', 'rock13', 'rock17', 'rock19', 'rock20', 'rock22']
//
// A stone is STONE_H..+RANGE px high, sunk STONE_SINK px into the soil, a
// plant UP_SINK. Something stands every GAP..+GAP_RANGE px (CLUMP_CHANCE of
// them close, CLUMP_GAP..+RANGE px); STONE_CHANCE of them stones, only from
// STONE_DEPTH px of water on (none by the shores). A plant ends TOP_CLEAR
// px under the surface at the least, and one squeezed to less than
// SQUEEZE_LEAST of its height is left out. A piece stands on the lowest
// soil under its root (ROOT_SHARE of its width either side, read every
// ROOT_STEP px).
//
const STONE_H = 11
const STONE_H_RANGE = 15
const STONE_SINK = 5
const UP_SINK = 3
const GAP = 38
const GAP_RANGE = 90
const CLUMP_CHANCE = 0.66
const CLUMP_GAP = 11
const CLUMP_GAP_RANGE = 19
const STONE_CHANCE = 0.09
const STONE_DEPTH = 190
const TOP_CLEAR = 26
const SQUEEZE_LEAST = 0.6
const ROOT_SHARE = 0.3
const ROOT_STEP = 2
const FLIP_CHANCE = 0.5
//
// Nothing of a piece shows in the soil under the bed (the lower side of a
// slope's wide foot): it is cut off BED_INTO px under the bed.
//
const BED_INTO = 2
let pieces = null

/**
 * Paints the bed's stones and plants that reach into a world rect.
 * @param {CanvasRenderingContext2D} ctx - World-translated context
 * @param {{x1: number, y1: number, x2: number, y2: number}} rect - World rect to cover
 * @param {boolean} [withPlants=true] - Its plants too, not the stones alone
 */
export function paint(ctx, rect, withPlants = true) {
  pieces ??= place()
  ctx.save()
  clipOverBed(ctx)
  pieces.forEach(pc => (pc.stone || withPlants) && meets(pc.box, rect) && paintPiece(ctx, pc))
  ctx.restore()
}

/**
 * The bed's plants, in the order they are painted.
 * @returns {Array<{name: string, x: number, y: number, h: number, box: Object, paint: (ctx: CanvasRenderingContext2D) => void}>} Each with its foot, its world box and what paints it (world-translated context)
 */
export function plants() {
  pieces ??= place()
  return pieces.filter(pc => !pc.stone).map(pc => ({ ...pc, paint: ctx => paintAlone(ctx, pc) }))
}
function paintAlone(ctx, pc) {
  ctx.save()
  clipOverBed(ctx)
  paintPiece(ctx, pc)
  ctx.restore()
}
function paintPiece(ctx, pc) {
  Atlas.drawPiece(ctx, pc.name, pc.x, pc.y, pc.h, { flip: pc.flip, ...(pc.stone ? TINT : { tone: pc.tone }) })
}
function clipOverBed(ctx) {
  const { x0, beds } = Ground.waterColumns()
  const top = Layout.LAKE_SURFACE_Y
  ctx.beginPath()
  ctx.moveTo(x0, top)
  beds.forEach((bed, i) => ctx.lineTo(x0 + i, (Number.isNaN(bed) ? top : bed) + BED_INTO))
  ctx.lineTo(x0 + beds.length, top)
  ctx.closePath()
  ctx.clip()
}
function meets(box, rect) {
  return box.x2 >= rect.x1 && box.x1 <= rect.x2 && box.y2 >= rect.y1 && box.y1 <= rect.y2
}
//
// Along the bed: clumps and open stretches, stones first in the paint
// order and then the tallest plants, so the low ones stand in front.
//
function place() {
  const rng = createSeededRandom(SEED)
  const water = Ground.waterColumns()
  const out = []
  for (let x = Layout.BANK_TIP_X; x < Layout.BANK_TIP_X2; x += nextGap(rng)) {
    const depth = bedOf(water, x) - Layout.LAKE_SURFACE_Y
    const stone = rng() < STONE_CHANCE && depth >= STONE_DEPTH
    const pc = stone ? stoneAt(rng, water, x) : plantAt(rng, water, x, depth)
    pc && out.push(pc)
  }
  return out.sort((a, b) => Number(b.stone) - Number(a.stone) || b.h - a.h)
}
function nextGap(rng) {
  return rng() < CLUMP_CHANCE ? CLUMP_GAP + rng() * CLUMP_GAP_RANGE : GAP + rng() * GAP_RANGE
}
function stoneAt(rng, water, x) {
  return stand(rng, water, x, STONES, STONE_H + rng() * STONE_H_RANGE, true)
}
//
// A plant of one of the kinds that grow so deep (null: none does, or it
// has no room under the surface).
//
function plantAt(rng, water, x, depth) {
  const kinds = KINDS.filter(kind => depth >= kind.depth)
  if (!kinds.length) return null
  let roll = rng() * kinds.reduce((sum, kind) => sum + kind.weight, 0)
  const kind = kinds.find(one => (roll -= one.weight) < 0) ?? kinds[0]
  const full = kind.h + rng() ** kind.skew * kind.range
  const h = Math.min(full, depth - TOP_CLEAR)
  return h < full * SQUEEZE_LEAST ? null : stand(rng, water, x, kind.names, h, false)
}
//
// One of the pieces `h` px high standing on the soil at x.
//
function stand(rng, water, x, names, h, stone) {
  const name = names[Math.floor(rng() * names.length)]
  const w = Atlas.widthAt(name, h)
  const y = lowestUnder(water, x, w * ROOT_SHARE) + (stone ? STONE_SINK : UP_SINK)
  return { name, x, y, h, stone, flip: rng() < FLIP_CHANCE, tone: PLANT_TONES[Math.floor(rng() * PLANT_TONES.length)], box: { x1: x - w * HALF, y1: y - h, x2: x + w * HALF, y2: y } }
}
function lowestUnder(water, x, half) {
  let y = -Infinity
  for (let dx = -half; dx <= half; dx += ROOT_STEP) {
    const bed = bedOf(water, x + dx)
    Number.isNaN(bed) || (y = Math.max(y, bed))
  }
  return y
}
function bedOf(water, x) {
  return water.beds[Math.round(x) - water.x0] ?? NaN
}
