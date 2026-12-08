import { createSeededRandom } from '../../../utils/seeded-random.js'
import { fbm2, noise1 } from '../../../utils/value-noise.js'
import { CAVE_CFG } from '../cfg.js'
import * as Atlas from './cave-atlas.js'
import * as Layout from './cave-layout.js'
//
// The cave's geology and where its stones lie in it — where, not how they
// look (cave-earth.js buries them in the soil).
// Layers: horizontal bands of soil down the whole cave, laid once per page
// from SEED (the same every load), each of a kind (strata.kinds: clay,
// plain soil, stony soil; between two now and then a thin stony seam) with
// its rockiness and its own slight warmth or coolness (strata.tone); their
// boundaries waver (a noise lifts and drops every point by up to
// strata.waveAmp px, WAVE_Y of its scale across: no boundary is straight
// and no layer evenly thick).
// Stones: in a box, spots are looked at (stones.density); each is kept as
// likely as the rock there — its layer's rockiness times the clusters (a
// smooth noise thresholded: dense groups, clean stretches) — and given a
// size by the sizes' shares (a big one only in rock enough for it, else a
// size smaller), a picture, a turn, a mirror, how deep it is buried (most
// shallow, now and then — the product of two draws — nearly all), its
// colouring (warm: toward the soil, else cool), and kept only clear of
// the others laid (by their sizes' `closest`); a middling one gathers a
// few small ones round it (stones.group). In a seam they lie flat, packed
// tight. Along the joins of the soil's repeating picture (every `period`
// px across and down) the rock rises toward stones.seamRock (seamAt), and
// more spots are looked at there — every stones.seamStep px along each
// join, off it by up to its reach —: groups of stones lie over the joins. A stone keeps a seed of its own
// (its buried line's wavering).
//
const G = CAVE_CFG.earth.strata
const S = CAVE_CFG.earth.stones
const SEED = 4711
const WAVE_SEED = 4712
const CLUSTER_SEED = 4713
const SEAM_SEED = 4714
const WAVE_Y = 3
const KIND = { CLAY: 'clay', SOIL: 'soil', STONY: 'stony', SEAM: 'seam' }
//
// How a stone is coloured: toward the soil's own colour (warm), or toward
// the cool shade.
//
export const TINT = { SOIL: 'soil', COOL: 'cool' }
const KINDS = [KIND.CLAY, KIND.SOIL, KIND.STONY]
const AREA_UNIT = 10000
const RADIUS_SHARE = 0.46
const TURN = 0.35
const SEAM_TURN = 0.12
const SEAM_CLOSEST = 0.7
const GRID_CELL = 48
const GRID_REACH = 2
const SEED_RANGE = 1e9
const HALF = 0.5
let layers = null

/**
 * The layer of soil at a world point.
 * @param {number} x - World X
 * @param {number} y - World Y
 * @returns {{kind: string, rock: number, tone: number, y1: number, y2: number, seed: number}} Its kind, rockiness (0 … 1, before its lenses), tone (-1 cool … 1 warm, of strata.tone), depth span (unwavered) and seed
 */
export function layerAt(x, y) {
  layers ??= layOut()
  const d = y + (fbm2(x / G.wave, y / (G.wave * WAVE_Y), WAVE_SEED) * 2 - 1) * G.waveAmp
  let lo = 0
  let hi = layers.length - 1
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    layers[mid].y2 <= d ? (lo = mid + 1) : (hi = mid)
  }
  return layers[lo]
}

/**
 * The stones of a box (see the module's notes), the smallest first.
 * @param {{x1: number, y1: number, w: number, h: number}} box - World area
 * @param {(x: number, y: number, r: number) => boolean} inside - Whether a stone of radius r may lie at (x, y)
 * @param {Array<string>} names - Stone pieces to pick from
 * @param {number} seed - The box's seed
 * @param {number} period - How far apart the soil picture's joins lie, across and down (px)
 * @returns {Array<{name: string, x: number, y: number, h: number, r: number, flip: boolean, angle: number, burial: number, tint: string, tintAmount: number, size: number, seed: number}>} Its stones; `size` the index of its size (0: big), `tint` one of TINT
 */
export function placeStones(box, inside, names, seed, period) {
  const rng = createSeededRandom(seed)
  const grid = new Map()
  const out = []
  const tries = Math.round(box.w * box.h / AREA_UNIT * S.density)
  for (let i = 0; i < tries; i++) tryAt(rng, names, grid, inside, out, period, box.x1 + rng() * box.w, box.y1 + rng() * box.h)
  for (let x = Math.ceil(box.x1 / period) * period; x <= box.x1 + box.w; x += period) {
    for (let y = box.y1; y <= box.y1 + box.h; y += S.seamStep) tryAt(rng, names, grid, inside, out, period, x + (rng() * 2 - 1) * S.seamReach, y + rng() * S.seamStep)
  }
  for (let y = Math.ceil(box.y1 / period) * period; y <= box.y1 + box.h; y += period) {
    for (let x = box.x1; x <= box.x1 + box.w; x += S.seamStep) tryAt(rng, names, grid, inside, out, period, x + rng() * S.seamStep, y + (rng() * 2 - 1) * S.seamReach)
  }
  return out.sort((a, b) => b.size - a.size)
}
//
// A spot looked at: a stone kept there as likely as the rock is (its
// layer's and the clusters', or a join's), of a size, clear of the rest.
//
function tryAt(rng, names, grid, inside, out, period, x, y) {
  const layer = layerAt(x, y)
  const rock = Math.max(rockOf(layer, x) * clusterAt(x, y), seamAt(x, y, period) * S.seamRock)
  if (rng() >= rock) return
  const size = sizeOf(rng(), rock)
  const stone = lay(rng, names, size, x, y, layer)
  if (!keep(grid, stone, inside, layer)) return
  out.push(stone)
  size === 1 && gather(rng, names, stone, grid, inside, out)
}
//
// The layers top to bottom over the whole cave (see strata).
//
function layOut() {
  const rng = createSeededRandom(SEED)
  const out = []
  let y = -G.waveAmp * 2
  while (y < Layout.WORLD_H + G.waveAmp * 2) {
    const seam = out.length > 0 && rng() < G.seamChance
    const kind = seam ? KIND.SEAM : pick(rng(), KINDS, G.kinds)
    const thick = seam ? G.seamThick[0] + rng() * G.seamThick[1] : G.thick[0] + rng() * G.thick[1]
    const rock = seam ? G.rock.seam : G.rock[kind][0] + rng() * G.rock[kind][1]
    out.push({ kind, rock, tone: (rng() * 2 - 1) * G.tone, y1: y, y2: y + thick, seed: Math.floor(rng() * SEED_RANGE) })
    y += thick
  }
  return out
}
function pick(u, items, shares) {
  let at = u * shares.reduce((a, b) => a + b, 0)
  for (let i = 0; i < items.length; i++) {
    at -= shares[i]
    if (at <= 0) return items[i]
  }
  return items[items.length - 1]
}
//
// A layer's rockiness at x: more or less of it along the layer (lenses,
// see strata.lens), a seam's whole all along.
//
function rockOf(layer, x) {
  if (layer.kind === KIND.SEAM) return layer.rock
  return Math.min(1, layer.rock * (G.lensLeast + noise1(x / G.lens, layer.seed) * 2 * (1 - G.lensLeast)))
}
//
// The clusters (see stones.cluster): stones.clusterFloor in the clean
// stretches, 1 in a group's heart.
//
function clusterAt(x, y) {
  const n = fbm2(x / S.cluster, y / S.cluster, CLUSTER_SEED)
  const t = Math.max(0, Math.min(1, (n - S.clusterLo) / (S.clusterHi - S.clusterLo)))
  return S.clusterFloor + (1 - S.clusterFloor) * t * t * (3 - 2 * t)
}
//
// How near a join of the soil's picture a point lies (0 … 1: on it; see
// stones.seamReach), patchy along it.
//
function seamAt(x, y, period) {
  const ex = period * HALF - Math.abs((((x % period) + period) % period) - period * HALF)
  const ey = period * HALF - Math.abs((((y % period) + period) % period) - period * HALF)
  const d = Math.min(ex, ey)
  if (d >= S.seamReach) return 0
  const t = 1 - d / S.seamReach
  return t * t * (S.seamLeast + (1 - S.seamLeast) * fbm2(x / S.seamPatch, y / S.seamPatch, SEAM_SEED))
}
//
// A size by the sizes' shares — a smaller one where the rock is too thin
// for it.
//
function sizeOf(u, rock) {
  let at = u
  let size = S.sizes.length - 1
  for (let i = 0; i < S.sizes.length; i++) {
    at -= S.sizes[i].share
    if (at > 0) continue
    size = i
    break
  }
  while (size < S.sizes.length - 1 && rock < S.sizes[size].rock) size++
  return size
}
//
// A stone of a size at a spot: picture, height, turn, mirror, burial,
// colouring (see stones.warm), seed.
//
function lay(rng, names, size, x, y, layer) {
  const s = S.sizes[size]
  const name = names[Math.floor(rng() * names.length)]
  const h = Math.min(Atlas.naturalHeight(name), s.h[0] + rng() * s.h[1])
  const warm = rng() < S.warm
  const seam = layer.kind === KIND.SEAM
  return {
    name,
    x,
    y,
    h,
    r: Math.min(h, Atlas.widthAt(name, h)) * RADIUS_SHARE,
    flip: rng() < HALF,
    angle: (rng() * 2 - 1) * (seam ? SEAM_TURN : TURN),
    burial: s.burial[0] + rng() * rng() * s.burial[1],
    tint: warm ? TINT.SOIL : TINT.COOL,
    tintAmount: warm ? s.blend + S.warmBlend * (HALF + rng() * HALF) : s.cool * (HALF + rng()),
    size,
    seed: Math.floor(rng() * SEED_RANGE)
  }
}
//
// Kept if it lies inside and clear of the stones laid (closer in a seam).
//
function keep(grid, stone, inside, layer) {
  const closest = layer.kind === KIND.SEAM ? SEAM_CLOSEST : S.sizes[stone.size].closest
  if (!inside(stone.x, stone.y, stone.r) || crowds(grid, stone, closest)) return false
  add(grid, stone)
  return true
}
//
// A middling stone's small companions round it (see stones.group).
//
function gather(rng, names, stone, grid, inside, out) {
  const small = S.sizes.length - 1
  const n = S.group[0] + Math.floor(rng() * (S.group[1] + 1))
  for (let i = 0; i < n; i++) {
    const a = rng() * Math.PI * 2
    const d = stone.r * (S.groupReach[0] + rng() * S.groupReach[1])
    const x = stone.x + Math.cos(a) * d
    const y = stone.y + Math.sin(a) * d
    const layer = layerAt(x, y)
    const near = lay(rng, names, small, x, y, layer)
    keep(grid, near, inside, layer) && out.push(near)
  }
}
function crowds(grid, stone, closest) {
  const cx = Math.floor(stone.x / GRID_CELL)
  const cy = Math.floor(stone.y / GRID_CELL)
  for (let gx = cx - GRID_REACH; gx <= cx + GRID_REACH; gx++) {
    for (let gy = cy - GRID_REACH; gy <= cy + GRID_REACH; gy++) {
      const cell = grid.get(gx * SEED_RANGE + gy)
      if (cell && cell.some(o => Math.hypot(o.x - stone.x, o.y - stone.y) < (o.r + stone.r) * closest)) return true
    }
  }
  return false
}
function add(grid, stone) {
  const key = Math.floor(stone.x / GRID_CELL) * SEED_RANGE + Math.floor(stone.y / GRID_CELL)
  grid.has(key) || grid.set(key, [])
  grid.get(key).push(stone)
}
