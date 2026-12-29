import * as BakeCache from '../../../utils/bake-cache.js'
import * as Layout from './cave-layout.js'
import * as Platform from './cave-platform.js'
import * as Ground from './cave-ground.js'
import * as LayerScan from './cave-layer-scan.js'
import * as Scene from './cave-scene.js'
//
// Every side of the platforms — and the room's side walls and its ceiling
// — as a surface a small creature clings to (cave-runner.js): one solid
// mask of all that soil's art (the platforms' layers and the room's;
// a pixel this opaque is solid), read once per page. A ledge running into
// a wall carries on up the wall's face onto the ceiling. Rays cross it
// in any direction (raycast), and its outline — tops, sides and undersides
// alike — is traced (marching squares over a grid of CELL px) into crawl
// runs: lines of points with their outward normal and the tangent along
// the run, smoothed (SMOOTH points either side, SMOOTH_PASSES times; the
// tangent over TANGENT_SPAN points either side).
//
// A run stops where the outline leaves the world (WALL_MARGIN px inside
// its edges: the walls' and the ceiling's far sides, the roots' hole up
// through the ceiling), under the lake's water
// (WATER_MARGIN px round it), and where there is no room off the surface:
// solid again within CLEAR px along the normal (checked every CLEAR_STEP
// px) — a tight gap between two platforms, or a hole inside the soil.
// That room is measured from each point along the normal of a coarser
// outline (COARSE_SMOOTH points either side), which leans over the notches
// between the stones of a heap and the lumps of a ragged edge instead of
// into their sides, and a tight stretch of fewer than TIGHT_BRIDGE points
// does not cut it — nor one whose ends lie within TIGHT_BRIDGE_PX of each
// other (the outline round a small lump or ledge: a runner climbs over
// it). A run shorter than MIN_RUN px is dropped — for the climber's own
// runs (climbRunsOf: it climbs round every floating ledge, the smallest
// too) one shorter than CLIMB_MIN_RUN px.
//
const PAD = 64
const CELL = 2
const SMOOTH = 7
const COARSE_SMOOTH = 18
const SMOOTH_PASSES = 2
const TANGENT_SPAN = 4
const PERCH_STEP = 3
const NORMAL_PROBE = 5
const WALL_MARGIN = 6
//
// Where the soil ends under the ceiling's line (soilEndAt) is looked for from
// END_OVER px over it to END_UNDER px under it.
//
const END_OVER = 16
const END_UNDER = 60
const WATER_MARGIN = 8
//
// Nothing crawls into the pool in the chamber's pocket (Layout.POCKET_POOL) nor the
// glowing pool in the depths' floor (Layout.GLOW_POOL): every column of
// one deeper than POOL_DEEP px under its level is water, from POOL_MARGIN
// px over that level down to its floor — and POOL_MARGIN px round it along
// its shores, so what runs there turns back short of it.
//
const POOL_MARGIN = 14
const POOL_DEEP = 1
//
// The pools (waterAt): their floor, their ends and their surface. A point is in
// one down to BED_REACH px into its bed.
//
const POOLS = [Layout.POCKET_POOL, Layout.GLOW_POOL, ...Layout.DEN_WATERS].map(pool => ({ floor: Layout.PLATFORMS.find(p => p.id === pool.on), x1: pool.x1, x2: pool.x2, level: pool.level ?? pool.y }))
const BED_REACH = 6
//
// The lake's water reaches LAKE_BELOW px under its surface at most (no
// open air there: isOpenAir).
//
const LAKE_BELOW = 300
const CLEAR = 30
const CLEAR_STEP = 6
const TIGHT_BRIDGE = 24
const TIGHT_BRIDGE_PX = 40
const MIN_RUN = 120
const CLIMB_MIN_RUN = 40
//
// The upper lake's room (Layout.UPPER_LAKE: cut out of the ceiling's soil
// for the eye alone, cave-scene.js) counts as soil — nothing of the cave
// flies, crawls or climbs in there: LAKE_FILL_PAD px round it.
//
const LAKE_FILL_PAD = 20
//
// Marching squares: the outline's segments per cell case (corner bits:
// top-left 8, top-right 4, bottom-right 2, bottom-left 1), as pairs of the
// cell's edges; the two saddles keep their solid corners apart.
//
const EDGE = { T: 0, R: 1, B: 2, L: 3 }
const CASES = [
  [],
  [[EDGE.L, EDGE.B]],
  [[EDGE.B, EDGE.R]],
  [[EDGE.L, EDGE.R]],
  [[EDGE.T, EDGE.R]],
  [[EDGE.L, EDGE.T], [EDGE.B, EDGE.R]],
  [[EDGE.T, EDGE.B]],
  [[EDGE.L, EDGE.T]],
  [[EDGE.L, EDGE.T]],
  [[EDGE.T, EDGE.B]],
  [[EDGE.T, EDGE.R], [EDGE.L, EDGE.B]],
  [[EDGE.T, EDGE.R]],
  [[EDGE.L, EDGE.R]],
  [[EDGE.B, EDGE.R]],
  [[EDGE.L, EDGE.B]],
  []
]
const CORNER_TL = 8
const CORNER_TR = 4
const CORNER_BR = 2
const CORNER_BL = 1
const CORNER_ALL = 15
const HALF = 0.5
//
// A mask is a bit a world px, BITS to a byte — BIT_SHIFT its log2 —, the
// first px in the lowest bit: a byte a px, two of them stood in memory for
// 35 MB while the level was played. The level's is kept between visits as it
// is (MASK_BAKE, bake-cache.js): read from the store, no soil layer is built
// for it.
//
const MASK_BAKE = 'mask'
const BITS = 8
const BIT_SHIFT = 3
const FULL_BYTE = 255
let mask = null
let maskFromStore = false

/**
 * A ray across the platforms' solid mask: the first solid point from
 * x / y along dx / dy (a unit direction) within maxDist px, or null.
 * @param {number} x - Start X (world)
 * @param {number} y - Start Y (world)
 * @param {number} dx - Direction X
 * @param {number} dy - Direction Y
 * @param {number} maxDist - Ray length (px)
 * @returns {{x: number, y: number, dist: number}|null}
 */
export function raycast(x, y, dx, dy, maxDist) {
  return raycastIn(solidMask(), x, y, dx, dy, maxDist)
}

/**
 * Whether a world point lies in the soil (the platforms' solid mask).
 * @param {number} x - World X
 * @param {number} y - World Y
 * @returns {boolean}
 */
export function isSoil(x, y) {
  return isSolidIn(solidMask(), x, y)
}

/**
 * Where the soil over a chamber ends, coming down out of it at a world X: the
 * underside as painted, its lumps hanging past the ceiling's line too.
 * @param {number} x - World X
 * @returns {number} World Y
 */
export function soilEndAt(x) {
  const line = Layout.ceilingBottomAt(x)
  const m = solidMask()
  let y = line - END_OVER
  while (y < line + END_UNDER && isSolidIn(m, x, y + 1)) y++
  return y + 1
}

/**
 * Where a slab's soil ends at its underside at a world X, as painted.
 * @param {Object} p - PLATFORMS entry
 * @param {number} x - World X
 * @returns {number} World Y
 */
export function slabEndAt(p, x) {
  const m = solidMask()
  let y = Math.round(Platform.undersideAt(p, x)) + END_UNDER
  const top = y - END_UNDER - END_OVER
  while (y > top && !isSolidIn(m, x, y)) y--
  return y + 1
}

/**
 * The surface of the water a world point is in, or stands within `pad` px
 * over: the lake's, a pool's or one of the last hall's.
 * @param {number} x - World X
 * @param {number} y - World Y
 * @param {number} [pad=0] - Px over the surface counted in
 * @returns {number|null} World Y of the surface; null: there is none
 */
export function waterAt(x, y, pad = 0) {
  for (const { floor, x1, x2, level } of POOLS) {
    if (x > x1 && x < x2 && y > level - pad && y < Platform.surfaceAt(floor, x) + BED_REACH) return level
  }
  if (x < Layout.LAKE_X1 || x > Layout.LAKE_X2 || y <= Layout.LAKE_SURFACE_Y - pad) return null
  const { x0, tops, beds } = Ground.waterColumns()
  const i = Math.round(x) - x0
  return !Number.isNaN(tops[i] ?? NaN) && y < beds[i] + BED_REACH ? Layout.LAKE_SURFACE_Y : null
}

/**
 * Whether a world point is in the open air of the cave: neither in the
 * soil nor within `pad` px of it, nor over the lake's water within `pad`
 * px of its surface.
 * @param {number} x - World X
 * @param {number} y - World Y
 * @param {number} pad - Clearance (px)
 * @returns {boolean}
 */
export function isOpenAir(x, y, pad) {
  if (x > Layout.LAKE_X1 - pad && x < Layout.LAKE_X2 + pad && y > Layout.LAKE_SURFACE_Y - pad && y < Layout.LAKE_SURFACE_Y + LAKE_BELOW) return false
  const m = solidMask()
  return !isSolidIn(m, x, y) && !isSolidIn(m, x - pad, y) && !isSolidIn(m, x + pad, y) && !isSolidIn(m, x, y - pad) && !isSolidIn(m, x, y + pad)
}

/**
 * Keeps the level's mask for the next visit (see MASK_BAKE) — once it is
 * built, and not when it was read from the store itself.
 * @param {string} scope - The bake store's folder (Layout.BAKE_SCOPE)
 */
export function keepBakes(scope) {
  mask && !maskFromStore && BakeCache.keepBytes(scope, MASK_BAKE, mask.bits)
}

/**
 * A mask of the level's size (maskWith's) as bits, to keep (see MASK_BAKE).
 * @param {Object} m - Mask
 * @returns {Uint8Array}
 */
export function bitsOf(m) {
  return m.bits
}

/**
 * A mask of the level's size from its bits as kept (bitsOf), as maskWith
 * gives it.
 * @param {Uint8Array} bits - Kept bits
 * @returns {Object} Mask for climbRunsOf / isSoilIn
 */
export function maskOfBits(bits) {
  const w = Layout.WORLD_W + PAD * 2
  const h = Layout.WORLD_H + PAD * 2
  return { bits, w, h, ox: 0, oy: 0, roomW: Layout.WORLD_W, roomH: Layout.WORLD_H, lake: true, runs: null, climb: null }
}

/**
 * The crawl runs over every side of the platforms (traced once per page).
 * @returns {Array<{pts: Array<{x: number, y: number, nx: number, ny: number, tx: number, ty: number}>, s: Float32Array, len: number, closed: boolean}>}
 */
export function crawlRuns() {
  return crawlRunsOf(solidMask())
}

/**
 * The platforms' solid mask with more solid things on it (the climber's:
 * the stones and the mushroom standing on the platforms): the layers'
 * opaque pixels added to a copy of the soil's. Built when called: keep it.
 * @param {Array<{canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, x: number, y: number}>} layers - What else is solid, at its world top-left
 * @returns {Object} Mask for climbRunsOf / isSoilIn
 */
export function maskWith(layers) {
  const soil = solidMask()
  const data = unpackBits(soil.bits, soil.w * soil.h)
  layers.forEach(layer => stampLayer(data, soil.w, soil.h, layer))
  return { ...soil, bits: packBits(data), runs: null, climb: null }
}

/**
 * The runs a climber climbs round a mask's solids, the small floating
 * ledges too (traced once per mask).
 * @param {Object} m - Mask (maskWith)
 * @returns {Array<Object>} Runs, as crawlRuns()
 */
export function climbRunsOf(m) {
  m.climb ??= traceRuns(m, CLIMB_MIN_RUN)
  return m.climb
}

/**
 * The crawl runs round a mask's solids (traced once per mask).
 * @param {Object} m - Mask (the level's)
 * @returns {Array<Object>} Crawl runs, as crawlRuns()
 */
export function crawlRunsOf(m) {
  m.runs ??= traceRuns(m, MIN_RUN)
  return m.runs
}

/**
 * As raycast, across a mask's solids.
 * @param {Object} m - Mask
 * @param {number} x - Start X
 * @param {number} y - Start Y
 * @param {number} dx - Direction X
 * @param {number} dy - Direction Y
 * @param {number} maxDist - Ray length (px)
 * @returns {{x: number, y: number, dist: number}|null}
 */
export function raycastIn(m, x, y, dx, dy, maxDist) {
  for (let t = 0; t <= maxDist; t++) {
    const px = x + dx * t
    const py = y + dy * t
    if (isSolidIn(m, px, py)) return { x: px, y: py, dist: t }
  }
  return null
}

/**
 * Whether a point lies in a mask's solids.
 * @param {Object} m - Mask
 * @param {number} x - X
 * @param {number} y - Y
 * @returns {boolean}
 */
export function isSoilIn(m, x, y) {
  return isSolidIn(m, x, y)
}

/**
 * A run over something not of the soil (a dead stalk-eye: grasshoppers
 * land on it) through points with their outward normals: laid a point
 * every PERCH_STEP px (its normals eased between), its tangents at right
 * angles to them, a `box` round it — open, as a crawl run.
 * @param {Array<{x: number, y: number, nx: number, ny: number}>} pts - Its points, in turn, each normal a quarter turn back from the way on (as StalkEye.perchOf lays them)
 * @returns {{pts: Array<Object>, s: Float32Array, len: number, closed: boolean, box: {x1: number, y1: number, x2: number, y2: number}}}
 */
export function openRunOf(pts) {
  const laid = []
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]
    const b = pts[i]
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / PERCH_STEP))
    for (let j = 0; j < n; j++) laid.push(perchPoint(a, b, j / n))
  }
  laid.push(perchPoint(pts[pts.length - 2], pts[pts.length - 1], 1))
  const box = { x1: Math.min(...laid.map(p => p.x)), y1: Math.min(...laid.map(p => p.y)), x2: Math.max(...laid.map(p => p.x)), y2: Math.max(...laid.map(p => p.y)) }
  return { ...runOf(laid, false), box }
}

/**
 * A run's point at arc length s (clamped on an open run, wrapped round a
 * closed one), its normal and tangent eased between the points round it.
 * @param {Object} run - Crawl run
 * @param {number} s - Arc length along the run (px)
 * @param {Object} out - Filled with x, y, nx, ny, tx, ty (and seg: the piece of the run found, tried first the next time)
 * @returns {Object} out
 */
export function sample(run, s, out) {
  const len = run.len
  const at = run.closed ? ((s % len) + len) % len : Math.max(0, Math.min(len, s))
  const lo = segmentAt(run.s, at, out.seg)
  const hi = Math.min(lo + 1, run.s.length - 1)
  out.seg = lo
  const a = run.pts[lo]
  const b = run.pts[hi]
  const span = run.s[hi] - run.s[lo]
  const u = span > 0 ? (at - run.s[lo]) / span : 0
  out.x = a.x + (b.x - a.x) * u
  out.y = a.y + (b.y - a.y) * u
  setUnit(out, 'nx', 'ny', a.nx + (b.nx - a.nx) * u, a.ny + (b.ny - a.ny) * u)
  setUnit(out, 'tx', 'ty', a.tx + (b.tx - a.tx) * u, a.ty + (b.ty - a.ty) * u)
  return out
}
//
// The piece of a run that holds arc length `at`: the one found the last time (`last`), if it still
// does — an animal is on one piece for many frames —, else looked for by halves.
//
function segmentAt(s, at, last) {
  const end = s.length - 1
  if (last < end && s[last] <= at && (last === end - 1 || at < s[last + 1])) return last
  let lo = 0
  let hi = end
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    s[mid] <= at ? (lo = mid) : (hi = mid)
  }
  return lo
}
//
// The solid mask of every platform's art, built once per page (or read
// from the store, MASK_BAKE), PAD px past the world on every side.
//
function solidMask() {
  if (mask) return mask
  const w = Layout.WORLD_W + PAD * 2
  const h = Layout.WORLD_H + PAD * 2
  const kept = BakeCache.bytes(Layout.BAKE_SCOPE, MASK_BAKE)
  maskFromStore = Boolean(kept)
  mask = { bits: kept ?? packBits(soilMask(w, h)), w, h, ox: 0, oy: 0, roomW: Layout.WORLD_W, roomH: Layout.WORLD_H, lake: true, runs: null }
  return mask
}
//
// The same built, a byte a px while it is put together.
//
function soilMask(w, h) {
  const data = new Uint8Array(w * h)
  Layout.PLATFORMS.forEach(p => stampLayer(data, w, h, Platform.layerOf(p)))
  Scene.roomLayers().forEach(layer => stampLayer(data, w, h, layer))
  fillUpperLake(data, w, h)
  return data
}
function packBits(data) {
  const out = new Uint8Array(Math.ceil(data.length / BITS))
  for (let i = 0; i < data.length; i++) data[i] && (out[i >> BIT_SHIFT] |= 1 << (i & (BITS - 1)))
  return out
}
function unpackBits(bits, n) {
  const data = new Uint8Array(n)
  for (let i = 0; i < bits.length; i++) {
    const byte = bits[i]
    //
    // Most bytes are all air or all soil
    //
    if (byte === 0) continue
    if (byte === FULL_BYTE) {
      data.fill(1, i << BIT_SHIFT, (i + 1) << BIT_SHIFT)
      continue
    }
    for (let b = 0; b < BITS; b++) data[(i << BIT_SHIFT) + b] = (byte >> b) & 1
  }
  return data
}
//
// Marks a layer's solid pixels in the mask.
//
function stampLayer(data, w, h, layer) {
  const { from, to, row } = LayerScan.create(layer).runs
  const ox = Math.round(layer.x) + PAD
  const oy = Math.round(layer.y) + PAD
  for (let i = 0; i < row.length; i++) {
    const y = oy + row[i]
    const x1 = Math.max(0, ox + from[i])
    const x2 = Math.min(w, ox + to[i])
    y >= 0 && y < h && x2 > x1 && data.fill(1, y * w + x1, y * w + x2)
  }
}
//
// The upper lake's room made solid in the mask (see LAKE_FILL_PAD).
//
function fillUpperLake(data, w, h) {
  const lake = Layout.UPPER_LAKE
  for (let x = Math.floor(lake.x1 - LAKE_FILL_PAD); x <= lake.x2 + LAKE_FILL_PAD; x++) fillColumn(data, w, h, x, -PAD, Layout.upperBedAt(x) + LAKE_FILL_PAD)
}
function fillColumn(data, w, h, x, y1, y2) {
  const mx = x + PAD
  if (mx < 0 || mx >= w) return
  for (let my = Math.max(0, Math.round(y1) + PAD); my <= Math.min(h - 1, Math.round(y2) + PAD); my++) data[my * w + mx] = 1
}
function isSolidIn(m, x, y) {
  const mx = Math.round(x - m.ox) + PAD
  const my = Math.round(y - m.oy) + PAD
  return mx >= 0 && my >= 0 && mx < m.w && my < m.h && bitAt(m, my * m.w + mx) === 1
}
function bitAt({ bits }, i) {
  return (bits[i >> BIT_SHIFT] >> (i & (BITS - 1))) & 1
}
//
// The mask's outline as crawl runs: traced loops, smoothed, given their
// normals, cut where a creature may not go; none shorter than minRun px.
//
function traceRuns(m, minRun) {
  const out = []
  outlineLoops(m, minRun).forEach(loop => {
    const pts = smoothLoop(loop, SMOOTH)
    const coarse = smoothLoop(loop, COARSE_SMOOTH)
    const flip = orientLoop(m, pts)
    setNormals(coarse, flip)
    splitLoop(m, pts, coarse).forEach(run => run.len >= minRun && out.push(run))
  })
  return out
}
//
// Marching squares over a grid of mask samples CELL px apart (one empty
// cell all round, so every outline closes): each cell's segments join the
// midpoints of its edges; linked edge to edge they make closed loops of
// world points.
//
function outlineLoops(m, minRun) {
  const gw = Math.ceil(m.w / CELL) + 2
  const gh = Math.ceil(m.h / CELL) + 2
  const grid = new Uint8Array(gw * gh)
  for (let j = 1; j < gh - 1; j++) {
    for (let i = 1; i < gw - 1; i++) grid[j * gw + i] = bitAt(m, Math.min(m.h - 1, (j - 1) * CELL) * m.w + Math.min(m.w - 1, (i - 1) * CELL))
  }
  const links = new Map()
  for (let j = 0; j < gh - 1; j++) {
    for (let i = 0; i < gw - 1; i++) {
      const cell = j * gw + i
      const kind = (grid[cell] ? CORNER_TL : 0) | (grid[cell + 1] ? CORNER_TR : 0) | (grid[cell + gw + 1] ? CORNER_BR : 0) | (grid[cell + gw] ? CORNER_BL : 0)
      if (kind === 0 || kind === CORNER_ALL) continue
      CASES[kind].forEach(([a, b]) => link(links, edgeKey(gw, i, j, a), edgeKey(gw, i, j, b)))
    }
  }
  return walkLoops(links, minRun).map(keys => keys.map(key => edgePoint(m, gw, key)))
}
//
// A cell edge's key: horizontal edges even, vertical ones odd.
//
function edgeKey(gw, i, j, edge) {
  if (edge === EDGE.T) return (j * gw + i) * 2
  if (edge === EDGE.B) return ((j + 1) * gw + i) * 2
  if (edge === EDGE.L) return (j * gw + i) * 2 + 1
  return (j * gw + i + 1) * 2 + 1
}
//
// The world point at an edge's midpoint.
//
function edgePoint(m, gw, key) {
  const idx = key >> 1
  const i = idx % gw
  const j = Math.floor(idx / gw)
  const vertical = key & 1
  return { x: (i + (vertical ? 0 : HALF) - 1) * CELL - PAD + m.ox, y: (j + (vertical ? HALF : 0) - 1) * CELL - PAD + m.oy }
}
function link(links, a, b) {
  links.has(a) ? links.get(a).push(b) : links.set(a, [b])
  links.has(b) ? links.get(b).push(a) : links.set(b, [a])
}
//
// Follows the links from every edge not yet walked round to where it
// started; a loop shorter than minRun px is left out.
//
function walkLoops(links, minRun) {
  const seen = new Set()
  const loops = []
  links.forEach((_, start) => {
    if (seen.has(start)) return
    const keys = []
    let prev = -1
    let cur = start
    while (cur !== undefined && !seen.has(cur)) {
      seen.add(cur)
      keys.push(cur)
      const next = links.get(cur).find(key => key !== prev && !seen.has(key))
      prev = cur
      cur = next
    }
    keys.length * CELL >= minRun && loops.push(keys)
  })
  return loops
}
//
// A closed loop's points evened out (a moving mean over `reach` points
// either side, wrapping round).
//
function smoothLoop(loop, reach) {
  let pts = loop
  const n = pts.length
  for (let pass = 0; pass < SMOOTH_PASSES; pass++) {
    pts = pts.map((_, i) => {
      let x = 0
      let y = 0
      for (let d = -reach; d <= reach; d++) {
        const q = pts[(i + d + n) % n]
        x += q.x
        y += q.y
      }
      return { x: x / (reach * 2 + 1), y: y / (reach * 2 + 1) }
    })
  }
  return pts
}
//
// Tangents along the loop and normals at right angles to them, turned so
// they point out of the solid (by a vote of probes either side); returns
// whether they had to be turned.
//
function orientLoop(m, pts) {
  setNormals(pts, false)
  let votes = 0
  pts.forEach(p => {
    const outside = !isSolidIn(m, p.x + p.nx * NORMAL_PROBE, p.y + p.ny * NORMAL_PROBE)
    const inside = isSolidIn(m, p.x - p.nx * NORMAL_PROBE, p.y - p.ny * NORMAL_PROBE)
    votes += (outside && inside ? 1 : 0) - (!outside && !inside ? 1 : 0)
  })
  if (votes >= 0) return false
  pts.forEach(p => {
    p.nx = -p.nx
    p.ny = -p.ny
  })
  return true
}
//
// Tangents along a loop and its normals at right angles to them (turned
// the other way round when flip).
//
function setNormals(pts, flip) {
  const n = pts.length
  const side = flip ? -1 : 1
  pts.forEach((p, i) => {
    const a = pts[(i - TANGENT_SPAN + n) % n]
    const b = pts[(i + TANGENT_SPAN) % n]
    setUnit(p, 'tx', 'ty', b.x - a.x, b.y - a.y)
    p.nx = p.ty * side
    p.ny = -p.tx * side
  })
}
//
// The loop cut into the stretches a creature may walk; a loop walkable
// all round stays one closed run.
//
function splitLoop(m, pts, coarse) {
  const n = pts.length
  const tight = pts.map((p, i) => isTight(m, p.x, p.y, coarse[i].nx, coarse[i].ny))
  bridgeTight(tight, pts)
  const ok = pts.map((p, i) => !tight[i] && isInRoom(m, p))
  const firstBad = ok.indexOf(false)
  if (firstBad < 0) return [runOf(pts, true)]
  const out = []
  let cur = []
  for (let k = 1; k <= n; k++) {
    const i = (firstBad + k) % n
    if (ok[i]) {
      cur.push(pts[i])
      continue
    }
    cur.length > 1 && out.push(runOf(cur, false))
    cur = []
  }
  return out
}
//
// Whether a point lies inside the mask's room (WALL_MARGIN px in from its
// edges) and not in the lake's water nor the pool's (where it has them).
//
function isInRoom(m, p) {
  if (p.x - m.ox < WALL_MARGIN || p.x - m.ox > m.roomW - WALL_MARGIN) return false
  if (p.y - m.oy < WALL_MARGIN || p.y - m.oy > m.roomH - WALL_MARGIN) return false
  return !m.lake || !isUnderWater(p)
}
//
// No room off the surface here: solid again along the normal.
//
function isTight(m, x, y, nx, ny) {
  for (let d = CLEAR_STEP; d <= CLEAR; d += CLEAR_STEP) {
    if (isSolidIn(m, x + nx * d, y + ny * d)) return true
  }
  return false
}
//
// Tight stretches shorter than TIGHT_BRIDGE points round the loop, or
// with their ends close together, are let through.
//
function bridgeTight(tight, pts) {
  const n = tight.length
  const start = tight.indexOf(false)
  if (start < 0) return
  for (let k = 1; k <= n; k++) {
    const i = (start + k) % n
    if (!tight[i] || tight[(i - 1 + n) % n]) continue
    let len = 0
    while (len < n && tight[(i + len) % n]) len++
    const a = pts[(i - 1 + n) % n]
    const b = pts[(i + len) % n]
    if (len >= TIGHT_BRIDGE && Math.hypot(a.x - b.x, a.y - b.y) >= TIGHT_BRIDGE_PX) continue
    for (let d = 0; d < len; d++) tight[(i + d) % n] = false
  }
}
function isUnderWater(p) {
  if (isInPool(p, Layout.POCKET_POOL, Layout.POCKET_POOL.level) || isInPool(p, Layout.GLOW_POOL, Layout.GLOW_POOL.y)) return true
  if (Layout.DEN_WATERS.some(water => isInPool(p, water, water.level))) return true
  const { x0, tops, beds } = Ground.waterColumns()
  for (let c = Math.round(p.x) - WATER_MARGIN; c <= Math.round(p.x) + WATER_MARGIN; c++) {
    const i = c - x0
    if (!Number.isNaN(tops[i] ?? NaN) && p.y > Math.min(tops[i], Layout.LAKE_SURFACE_Y) - WATER_MARGIN && p.y < beds[i] + WATER_MARGIN) return true
  }
  return false
}
//
// Whether a point lies in a pool's water (its ends x1..x2 on its floor
// `on`, its surface at `level`) or by it (see POOL_MARGIN).
//
function isInPool(p, pool, level) {
  if (p.x < pool.x1 - POOL_MARGIN || p.x > pool.x2 + POOL_MARGIN || p.y < level - POOL_MARGIN) return false
  const floor = Layout.PLATFORMS.find(f => f.id === pool.on)
  for (let c = Math.max(pool.x1, Math.round(p.x) - POOL_MARGIN); c <= Math.min(pool.x2, Math.round(p.x) + POOL_MARGIN); c++) {
    const bed = Platform.surfaceAt(floor, c)
    if (bed - level > POOL_DEEP && p.y < bed + POOL_MARGIN) return true
  }
  return false
}
//
// A run over a stretch of points: arc length to each point, the whole
// length (round a closed one back to its start).
//
function runOf(pts, closed) {
  const s = new Float32Array(pts.length + (closed ? 1 : 0))
  for (let i = 1; i < s.length; i++) {
    const a = pts[i - 1]
    const b = pts[i % pts.length]
    s[i] = s[i - 1] + Math.hypot(b.x - a.x, b.y - a.y)
  }
  return { pts: closed ? [...pts, pts[0]] : pts, s, len: s[s.length - 1], closed }
}
//
// A perch run's point `u` of the way from a to b (see openRunOf): its
// normal eased between theirs, its tangent at right angles to it — the way
// the points go on, as a crawl run's (the other way, a walker on it went
// backwards).
//
function perchPoint(a, b, u) {
  const p = { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, nx: 0, ny: 0, tx: 0, ty: 0 }
  setUnit(p, 'nx', 'ny', a.nx + (b.nx - a.nx) * u, a.ny + (b.ny - a.ny) * u)
  p.tx = p.ny
  p.ty = -p.nx
  return p
}
function setUnit(o, kx, ky, x, y) {
  const len = Math.hypot(x, y) || 1
  o[kx] = x / len
  o[ky] = y / len
}
