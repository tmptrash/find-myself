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
// few small ones round it (stones.group). In a seam they lie flatter
// (SEAM_TURN) and closer (SEAM_CLOSEST), in its patches only
// (strata.seamPatch). Over the joins of the soil's repeating picture (every `period`
// px across and down) lie small groups of stones along the join, their
// length along it (seamGroups, see stones.seamLen), and a heap where two
// joins cross (crossHeap, see stones.crossCount). A stone keeps a seed
// of its own (its buried line's wavering). MIDDLING is the middling
// size's index (stones.sizes).
//
const G = CAVE_CFG.earth.strata
const S = CAVE_CFG.earth.stones
const SEED = 4711
const WAVE_SEED = 4712
const CLUSTER_SEED = 4713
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
const SEAM_TURN = 0.45
const SEAM_CLOSEST = 0.95
const GRID_CELL = 48
const GRID_REACH = 2
const COPY_SPREAD = 60
const SEED_RANGE = 1e9
const HALF = 0.5
const MIDDLING = 1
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
 * How many times as dense stones lie at a depth as over the cave's top
 * (stones.depth: 1 down to `from`, eased up to `gain` at `to` and under it).
 * @param {number} y - World Y
 * @returns {number} The density multiplier, 1 or more
 */
export function depthDensity(y) {
  return 1 + (S.depth.gain - 1) * depthShare(y)
}

/**
 * How many copies of a thing (a stone looked for, a pebble) to lay at a
 * depth: the density there, its whole part always, its rest by chance.
 * @param {function(): number} rng - Seeded random
 * @param {number} y - World Y
 * @returns {number} Copies, 1 or more
 */
export function depthCopies(rng, y) {
  const m = depthDensity(y)
  const whole = Math.floor(m)
  return whole + (rng() < m - whole ? 1 : 0)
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
  const found = []
  seamGroups(rng, names, grid, inside, out, period, box)
  for (let i = 0; i < tries; i++) tryDeep(rng, names, found, box.x1 + rng() * box.w, box.y1 + rng() * box.h)
  //
  // The big ones first: laid as they were found, the small ones took all
  // the room deep down and hardly a big one fitted between them.
  //
  found.sort((a, b) => a.stone.size - b.stone.size).forEach(({ stone, layer }) => {
    if (!keep(grid, stone, inside, layer)) return
    out.push(stone)
    stone.size === MIDDLING && gather(rng, names, stone, grid, inside, out)
  })
  return out.sort((a, b) => b.size - a.size)
}
//
// How deep a world Y is for the stones (stones.depth): 0 down to `from`,
// eased to 1 at `to` and under it.
//
function depthShare(y) {
  const t = Math.max(0, Math.min(1, (y - S.depth.from) / (S.depth.to - S.depth.from)))
  return t * t * (3 - 2 * t)
}
//
// A spot looked at, and at depth looked at again (see depthDensity): the
// first time at the spot itself, the rest within COPY_SPREAD px of it.
//
function tryDeep(rng, names, found, x, y) {
  for (let copy = depthCopies(rng, y); copy > 0; copy--) {
    const jitter = copy > 1 ? COPY_SPREAD : 0
    tryAt(rng, names, found, x + (rng() - HALF) * jitter, y + (rng() - HALF) * jitter)
  }
}
//
// A spot looked at: a stone found there as likely as the rock is (its
// layer's and the clusters'; the deeper, the more so everywhere:
// stones.depth.fill), of a size — the deeper, the bigger.
//
function tryAt(rng, names, found, x, y) {
  const layer = layerAt(x, y)
  const deep = depthShare(y)
  const own = rockOf(layer, x) * clusterAt(x, y)
  const rock = own + (1 - own) * S.depth.fill * deep
  if (rng() >= rock) return
  const size = sizeOf(rng() * (1 - S.depth.bigger * deep), rock)
  found.push({ stone: lay(rng, names, size, x, y, layer), layer })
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
// see strata.lens), a seam's whole in its patches (strata.seamPatch) and
// none between them.
//
function rockOf(layer, x) {
  if (layer.kind === KIND.SEAM) return layer.rock * seamPatch(layer, x)
  return Math.min(1, layer.rock * (G.lensLeast + noise1(x / G.lens, layer.seed) * 2 * (1 - G.lensLeast)))
}
function seamPatch(layer, x) {
  const t = Math.max(0, Math.min(1, (noise1(x / G.seamPatch, layer.seed) - G.seamPatchLo) / (G.seamPatchHi - G.seamPatchLo)))
  return t * t * (3 - 2 * t)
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
// Stones over the joins of the soil's picture in a box: a heap at every
// crossing in it (see stones.crossCount), small groups (see stones.seamLen)
// down every join across it (closer set the deeper) and along every join down it.
//
function seamGroups(rng, names, grid, inside, out, period, box) {
  for (let x = Math.ceil(box.x1 / period) * period; x <= box.x1 + box.w; x += period) {
    for (let cy = Math.ceil(box.y1 / period) * period; cy <= box.y1 + box.h; cy += period) crossHeap(rng, names, grid, inside, out, x, cy)
    let y = box.y1 + rng() * S.seamGap[1]
    while (y <= box.y1 + box.h) y += groupOn(rng, names, grid, inside, out, x, y, true)
  }
  for (let y = Math.ceil(box.y1 / period) * period; y <= box.y1 + box.h; y += period) {
    let x = box.x1 + rng() * S.seamGap[1]
    while (x <= box.x1 + box.w) x += groupOn(rng, names, grid, inside, out, x, y, false)
  }
}
//
// A heap of stones where two joins cross at (x, y) (see stones.crossCount):
// each along one of the two or any way (layAlong), the middling ones
// first (the small ones keep clear of them); more of them the deeper it is.
//
function crossHeap(rng, names, grid, inside, out, x, y) {
  const n = Math.round((S.crossCount[0] + Math.floor(rng() * (S.crossCount[1] + 1))) * depthDensity(y))
  for (let i = 0; i < n; i++) {
    const down = rng() < HALF
    const a = rng() * Math.PI * 2
    const d = S.crossReach * Math.sqrt(rng())
    layAlong(rng, names, grid, inside, out, x + Math.cos(a) * d, y + Math.sin(a) * d, i < n * S.crossMiddling ? MIDDLING : S.sizes.length - 1, down)
  }
}
//
// One group starting at (x, y) on a join (down it: `down`), its stones
// along it; how far on the next one starts.
//
function groupOn(rng, names, grid, inside, out, x, y, down) {
  const len = S.seamLen[0] + rng() * S.seamLen[1]
  const n = S.seamCount[0] + Math.floor(rng() * (S.seamCount[1] + 1))
  const shift = (rng() * 2 - 1) * S.seamShift
  for (let i = 0; i < n; i++) {
    const along = len * rng()
    const across = shift + (rng() + rng() - 1) * S.seamAcross
    layAlong(rng, names, grid, inside, out, down ? x + across : x + along, down ? y + along : y + across, rng() < S.seamMiddling ? MIDDLING : S.sizes.length - 1, down)
  }
  return len + (S.seamGap[0] + rng() * S.seamGap[1]) / depthDensity(y)
}
//
// A stone of a size over a join at (x, y): stones.seamAligned of the
// time its length along it (down it: `down`; turned up to
// stones.seamTurn off it), else turned any way; sunk only
// stones.seamBurial — kept where it is clear.
//
function layAlong(rng, names, grid, inside, out, x, y, size, down) {
  const layer = layerAt(x, y)
  const stone = lay(rng, names, size, x, y, layer)
  const along = (down ? Math.PI * HALF : 0) + (rng() * 2 - 1) * S.seamTurn
  stone.angle = rng() < S.seamAligned ? along : rng() * Math.PI
  stone.burial = S.seamBurial[0] + rng() * S.seamBurial[1]
  keep(grid, stone, inside, layer) && out.push(stone)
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
