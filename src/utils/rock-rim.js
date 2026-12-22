import { parseHex } from './helper.js'
import { perlin2 } from './gradient-noise.js'
//
// The torn rim of a cave seen in section: broken rock and packed earth
// round its open space, as wide as widthAt says at every point — here a
// few px of soil, there a heap of slabs far out into the ground.
//
// Rock is a scatter of cells (each px belongs to the nearest of the points
// strewn over a jittered grid, the grid stretched ROCK.flat times along the
// bedding, which leans by ROCK.dip): big slabs and small rubble between
// them. A cell is a stone when its own point lies within the rim and its
// luck is under `share`; its px are lit by the way they face (its own tilt
// and its rounding to the edge), in few tones, with a dark gap to the next
// stone. What is no stone is packed earth fading out into the ground.
//
const LAYERS = [
  { size: 25, share: 0.6, reach: 1, gap: 0.055, seed: 11 },
  { size: 11, share: 0.62, reach: 1.15, gap: 0.08, seed: 23 },
  { size: 5, share: 0.36, reach: 1.45, gap: 0.12, seed: 37 }
]
const FURTHEST = Math.max(...LAYERS.map(layer => layer.reach))
const AROUND_SIDE = 3
const AROUND = AROUND_SIDE * AROUND_SIDE
//
// Stones are kept by one number: the cell's column times this, and its row.
//
const KEY_ROW = 100003
const ROCK = { flat: 1.55, dip: 0.2, jitter: 0.86, warp: 0.34, warpLen: 9 }
const LIGHT = { x: -0.5, y: -0.86 }
const TILT = 0.75
const ROUND = 0.95
const EDGE_SOFT = 0.2
const TONE = { base: 0.42, light: 0.5, grain: 0.13, grainLen: 2.6, streak: 0.1, streakLen: 3.4 }
const EARTH = { reach: 0.85, alpha: 0.92, soft: 9, wobble: 7, wobbleLen: 11 }
const CHANNELS = 4
const OPAQUE = 255
const HASH = { x: 374761393, y: 668265263, seed: 1274126177, mix: 1103515245, shift: 13, fold: 16, range: 4294967296 }

/**
 * Paints the rim into a canvas (at bake time only).
 * @param {CanvasRenderingContext2D} ctx - Canvas to draw on, in the world's px
 * @param {Object} cfg
 * @param {{x1: number, y1: number, x2: number, y2: number}} cfg.box - World rect to paint
 * @param {function(number, number): number} cfg.distanceAt - Px from a point to the open space (under 0 inside it)
 * @param {function(number, number): number} cfg.widthAt - The rim's width at a point
 * @param {number} [cfg.widest] - The most widthAt ever gives: what lies past it is not looked at (px)
 * @param {number} cfg.inside - How far its stones reach into the open space (px)
 * @param {{gap: string, earth: string, tones: Array<string>}} cfg.colors - The gaps between the stones, the
 *   packed earth, the stones' tones from their shade to their light
 * @param {number} cfg.seed - Seed
 */
export function paint(ctx, { box, distanceAt, widthAt, widest = Infinity, inside, colors, seed }) {
  const w = Math.ceil(box.x2 - box.x1)
  const h = Math.ceil(box.y2 - box.y1)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const rimCtx = canvas.getContext('2d')
  const image = rimCtx.createImageData(w, h)
  const inst = {
    distanceAt,
    widthAt,
    inside,
    seed,
    reach: FURTHEST,
    never: widest * FURTHEST + LAYERS[0].size,
    gap: parseHex(colors.gap),
    earth: parseHex(colors.earth),
    tones: colors.tones.map(parseHex),
    stones: LAYERS.map(() => new Map()),
    around: LAYERS.map(() => ({ cellX: NaN, cellY: NaN, stones: [], any: false }))
  }
  for (let py = 0; py < h; py++) {
    for (let px = 0; px < w; px++) paintPx(inst, image.data, (py * w + px) * CHANNELS, box.x1 + px, box.y1 + py)
  }
  rimCtx.putImageData(image, 0, 0)
  ctx.drawImage(canvas, box.x1, box.y1)
  canvas.width = 0
  canvas.height = 0
}

/**
 * How far from the open space the rim's last stone may reach.
 * @param {number} width - The rim's width (px)
 * @returns {number} Px
 */
export function reachOf(width) {
  return Math.max(...LAYERS.map(layer => width * layer.reach + layer.size * ROCK.flat))
}

function paintPx(inst, data, i, x, y) {
  const far = inst.distanceAt(x, y)
  if (far < -inst.inside || far > inst.never) return
  const width = inst.widthAt(x, y)
  if (far > width * inst.reach + LAYERS[0].size) return
  for (let n = 0; n < LAYERS.length; n++) {
    if (paintStone(inst, n, data, i, x, y)) return
  }
  if (far < 0) return
  const edge = width * EARTH.reach + perlin2(x / EARTH.wobbleLen, y / EARTH.wobbleLen, inst.seed) * EARTH.wobble
  const alpha = Math.min(1, Math.max(0, (edge - far) / EARTH.soft)) * EARTH.alpha
  alpha > 0 && put(data, i, inst.earth, 1 + toneNoise(inst, x, y), alpha)
}
//
// The stone of a layer at a point, if one lies there: false where none does.
//
function paintStone(inst, n, data, i, x, y) {
  const layer = LAYERS[n]
  const seed = inst.seed + layer.seed
  const bend = perlin2(x / ROCK.warpLen, y / ROCK.warpLen, seed) * ROCK.warp
  const u = (x + y * ROCK.dip) / (layer.size * ROCK.flat) + bend
  const v = (y - x * ROCK.dip) / layer.size + bend
  const { stones, any } = stonesAround(inst, n, Math.floor(u), Math.floor(v), seed)
  if (!any) return false
  let near = null
  let first = Infinity
  let second = Infinity
  for (let s = 0; s < stones.length; s++) {
    const du = u - stones[s].u
    const dv = v - stones[s].v
    const d = Math.sqrt(du * du + dv * dv)
    if (d < first) {
      second = first
      first = d
      near = stones[s]
    } else if (d < second) second = d
  }
  if (!near.lies) return false
  const edge = (second - first) * 0.5
  if (edge < layer.gap) {
    put(data, i, inst.gap, 1, 1)
    return true
  }
  const round = Math.max(0, 1 - (edge - layer.gap) / EDGE_SOFT) * ROUND
  const face = near.tilt + ((u - near.u) * LIGHT.x + (v - near.v) * LIGHT.y) / (first || 1) * round
  const tone = TONE.base + face * TONE.light + toneNoise(inst, x, y)
  put(data, i, inst.tones[Math.max(0, Math.min(inst.tones.length - 1, Math.floor(tone * inst.tones.length)))], 1, 1)
  return true
}
//
// The nine cells' stones round a cell and whether any of them is one: kept
// for the px next to it, which mostly lie in the same cell.
//
function stonesAround(inst, n, cellX, cellY, seed) {
  const around = inst.around[n]
  if (around.cellX === cellX && around.cellY === cellY) return around
  around.cellX = cellX
  around.cellY = cellY
  around.any = false
  for (let i = 0; i < AROUND; i++) {
    const stone = stoneAt(inst, n, cellX - 1 + i % AROUND_SIDE, cellY - 1 + Math.floor(i / AROUND_SIDE), seed)
    around.stones[i] = stone
    around.any ||= stone.lies
  }
  return around
}
//
// A grid cell's stone: where its middle lies (grid units), whether it is one
// (its middle in the rim, and its luck) and how much its face looks to the
// light. Kept, as every px round it asks.
//
function stoneAt(inst, n, cx, cy, seed) {
  const layer = LAYERS[n]
  const key = cx * KEY_ROW + cy
  const kept = inst.stones[n].get(key)
  if (kept) return kept
  const u = cx + 0.5 + (hash(cx, cy, seed) - 0.5) * ROCK.jitter
  const v = cy + 0.5 + (hash(cx, cy, seed + 1) - 0.5) * ROCK.jitter
  const across = u * layer.size * ROCK.flat
  const down = v * layer.size
  const y = (down + across * ROCK.dip) / (1 + ROCK.dip * ROCK.dip)
  const x = across - y * ROCK.dip
  const far = inst.distanceAt(x, y)
  const lies = hash(cx, cy, seed + 2) < layer.share && far > -inst.inside * 0.5 && far + layer.size * 0.3 < inst.widthAt(x, y) * layer.reach
  const stone = { u, v, lies, tilt: (hash(cx, cy, seed + 3) - 0.5) * TILT }
  inst.stones[n].set(key, stone)
  return stone
}
//
// The fine grain of rock and earth: specks, and thin streaks along the bedding.
//
function toneNoise(inst, x, y) {
  return perlin2(x / TONE.grainLen, y / TONE.grainLen, inst.seed + 5) * TONE.grain +
    perlin2((x + y * ROCK.dip) / (TONE.streakLen * 5), (y - x * ROCK.dip) / TONE.streakLen, inst.seed + 7) * TONE.streak
}
function put(data, i, color, light, alpha) {
  data[i] = color[0] * light
  data[i + 1] = color[1] * light
  data[i + 2] = color[2] * light
  data[i + 3] = alpha * OPAQUE
}
function hash(x, y, seed) {
  let h = Math.imul(x, HASH.x) ^ Math.imul(y, HASH.y) ^ Math.imul(seed, HASH.seed)
  h = Math.imul(h ^ (h >>> HASH.shift), HASH.mix)
  return ((h ^ (h >>> HASH.fold)) >>> 0) / HASH.range
}
