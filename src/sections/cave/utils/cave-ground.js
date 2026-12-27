import * as BakeCache from '../../../utils/bake-cache.js'
import * as Layout from './cave-layout.js'
import * as Platform from './cave-platform.js'
import * as LayerScan from './cave-layer-scan.js'
//
// The line the hero walks: for every platform the top of its own art as
// drawn — the soil's lumpy top with the stones half sunk in it, the top of
// a small soil platform (cave-platform.js) with its pebbles — scanned once
// off its layer into one continuous line, a world Y per world column. No
// invisible platforms stand on it: the hero's feet are raycast onto this
// line (raycast()), and his body rests on its walking version
// (walkUnder()): under each column the highest point his feet span
// (WALK_HALF_W either side, so he stands on the bumps under his soles, not
// in the cracks between them), lightly evened and never steeper than
// WALK_MAX_SLOPE, so a step up a stone's edge is a quick climb, not a
// jolt. It reaches only EDGE_REACH px past the art's ends: off a
// platform's edge with his inner foot no longer over it, he falls.
// On a platform's steep stretch (its `closeFeet`: from x1 to x2) the
// support under his feet narrows as the ground steepens past
// WALK_MAX_SLOPE — by STEEP_NARROW px of half width per unit of slope (read
// STEEP_SPAN px either side), down to STEEP_HALF_W —: held on the highest
// point WALK_HALF_W away up a steep climb, he stood well over the soil
// drawn under him.
// Down a platform's `drop` there is no walking line at all, from DROP_EASE px under its lip's to DROP_FOOT px
// over its foot's: he falls there, along its face (dropFaceX), which stops him at its foot before that line ends.
//
const WALK_HALF_W = 9
const WALK_SMOOTH = 5
const EDGE_REACH = 6
//
// The walking line never climbs or drops steeper than this (px per px):
// a stone's tall edge becomes a short ramp up to it (the feet still land
// on the edge itself).
//
const WALK_MAX_SLOPE = 0.6
const WALK_SINK_MAX = 1
const STEEP_HALF_W = 3
const STEEP_SPAN = 12
const STEEP_NARROW = 12
const DROP_EASE = 8
const DROP_FOOT = 17
const DROP_BITE = 4
const DROP_NEAR = 30
//
// A falling hero is caught only with at least this much of him over the
// platform: his centre at most CATCH_OVERHANG px past a line's end.
//
const CATCH_OVERHANG = EDGE_REACH
//
// A foot lands on the highest point under its sole (this many px either
// side), like the forest's ground line.
//
const FOOT_SUPPORT_HALF = 3
//
// Holes in the scan narrower than this (px) are bridged; a pixel this
// opaque is solid.
//
const GAP_FILL = 3
const TRIM_LOOK = 30
const TRIM_DROP = 12
//
// A respawn keeps the hero this far from the ends of the line.
//
const STAND_EDGE_PAD = 28
//
// The lake's water, column by column (waterColumns): sought WATER_REACH
// px past the lake's ends and down to WATER_DEEP px under its surface; a
// column's water is its first open run under the surface at least
// WATER_MIN_RUN px tall (a speck in a ragged rim, or a sliver in a
// bank's sloping face, is none) down to the soil. From its first and its
// last such column the water runs on up either shore, ever thinner, to where
// the soil comes up through its surface (runAshore): it ended there with an
// upright edge WATER_MIN_RUN px high.
//
const WATER_REACH = 220
const WATER_DEEP = 320
const WATER_MIN_RUN = 8
//
// Every platform's line and the lake's water columns are kept between
// visits (LINES_BAKE, bake-cache.js: keepBakes): read from the store, no
// layer is scanned for them.
//
const LINES_BAKE = 'ground'
const lines = new Map()
const store = { tried: false, read: false }
let water = null
let moving = []
let gap = null

/**
 * A ray straight down onto the platforms: the highest point of any platform's
 * line under a foot's sole round x (`half` px either side: the hero's by
 * default; 0 — an animal's paw — the line right at x), between fromY and
 * fromY + depth; null when there is none (Hero.setSurfaceRay).
 * @param {number} x - World X
 * @param {number} fromY - Ray start Y
 * @param {number} depth - Ray length (px, downwards)
 * @param {boolean} [still=false] - Onto the platforms alone, past the moving lines (for a body that is one of them: a woodlouse's ball, never resting on its own top)
 * @param {number} [half=FOOT_SUPPORT_HALF] - How many px either side of x the sole reaches
 * @returns {number|null} Surface Y
 */
export function raycast(x, fromY, depth, still = false, half = FOOT_SUPPORT_HALF) {
  const platforms = Layout.PLATFORMS
  const from = Math.round(x) - half
  const to = Math.round(x) + half
  let best = null
  for (let i = 0; i < platforms.length; i++) {
    if (isGap(platforms[i], x)) continue
    const line = lineOf(platforms[i])
    for (let c = from; c <= to; c++) best = higher(best, line.raw[c - line.x0], fromY, depth)
  }
  for (let i = 0; i < moving.length && !still; i++) {
    const span = moving[i].span()
    if (!span || to < span.x1 || from > span.x2) continue
    for (let c = from; c <= to; c++) best = higher(best, moving[i].at(c), fromY, depth)
  }
  return best
}

/**
 * The surfaces that are no platform's art: lines laid along the top of
 * something that moves or floats (the lurker's jaws, the pad plant's
 * leaves), each `{ moving: true, id, span(): {x1, x2}|null (null: not
 * there now), at(x): its top's Y at X (null off it) }` — walked and stood
 * on like the platforms' lines (the hero's feet rayed onto their own top,
 * his body on their highest point under his soles). Replaces the last set
 * (one level's).
 * @param {Array<Object>} list - The lines
 */
export function setMovingLines(list) {
  moving = list
}

/**
 * A hole through a platform that was not there from the start: nothing of it bears anything between
 * its ends (null: none).
 * @param {{on: string, x1: number, x2: number}|null} span - The platform's id and the hole's ends
 */
export function setGap(span) {
  gap = span
}

/**
 * Where a falling hero's body comes to rest at X: the highest walking line
 * point of any platform between fromY and toY (his centre no farther than
 * CATCH_OVERHANG past its ends), with that line's ends.
 * @param {number} x - Hero X
 * @param {number} fromY - Highest Y that counts
 * @param {number} toY - Lowest Y that counts
 * @param {boolean} [still=false] - Of the platforms alone, the moving lines left out (the floor under what moves)
 * @returns {{platform: Object, y: number, x1: number, x2: number}|null}
 */
export function walkUnder(x, fromY, toY, still = false) {
  let best = null
  Layout.PLATFORMS.forEach(p => {
    const line = lineOf(p)
    const y = isGap(p, x) ? undefined : line.walk[Math.round(x) - line.walkX0]
    if (x < line.x1 - CATCH_OVERHANG || x > line.x2 + CATCH_OVERHANG) return
    if (y === undefined || Number.isNaN(y) || y < fromY || y > toY || (best && y >= best.y)) return
    best = { platform: p, y, x1: line.x1, x2: line.x2 }
  })
  still || moving.forEach(line => {
    const span = line.span()
    const y = span && walkOnMoving(line, x)
    if (!span || y === null || y < fromY || y > toY || (best && y >= best.y)) return
    best = { platform: line, y, x1: span.x1, x2: span.x2 }
  })
  return best
}

/**
 * The walking line of a platform at X (null past its ends).
 * @param {Object} p - PLATFORMS entry
 * @param {number} x - Hero X
 * @returns {number|null}
 */
export function walkOn(p, x) {
  if (p.moving) return walkOnMoving(p, x)
  if (isGap(p, x)) return null
  const line = lineOf(p)
  const y = line.walk[Math.round(x) - line.walkX0]
  return y === undefined || Number.isNaN(y) ? null : y
}

/**
 * The art's top of a platform at X (its line; the knots off its ends).
 * @param {Object} p - PLATFORMS entry
 * @param {number} x - World X
 * @returns {number}
 */
export function topAt(p, x) {
  const line = lineOf(p)
  const y = line.raw[Math.round(x) - line.x0]
  return y === undefined || Number.isNaN(y) ? Layout.topAt(p, x) : y
}

/**
 * The face of a platform's drop (its `drop`) by a body at x with its feet at `feet`, on the drop or
 * right by its foot: the soil's last X that stands over those feet; -Infinity anywhere else.
 * @param {number} x - World X of its middle
 * @param {number} feet - World Y of its feet
 * @returns {number}
 */
export function dropFaceX(x, feet) {
  for (let i = 0; i < Layout.PLATFORMS.length; i++) {
    const p = Layout.PLATFORMS[i]
    if (!p.drop || x < p.drop.x1 || x > p.drop.x2 + DROP_NEAR || feet > topAt(p, p.drop.x2) + DROP_NEAR) continue
    let face = -Infinity
    for (let at = p.drop.x1; at <= p.drop.x2 && topAt(p, at) < feet - DROP_BITE; at++) face = at
    return face
  }
  return -Infinity
}

/**
 * The lake's water column by column, scanned off the lake floor's art once
 * per page: where it starts (the surface) and the soil under it (its bed); NaN where a column has none.
 * @returns {{x0: number, tops: Float32Array, beds: Float32Array}}
 */
export function waterColumns() {
  water || store.tried || readStore()
  water ??= scanWater(Platform.layerOf(Layout.lakeFloor()))
  return water
}

/**
 * Scans every platform's line not scanned yet, so none asks for its
 * platform's layer later (Scene.releaseSoil).
 */
export function scanLines() {
  Layout.PLATFORMS.forEach(lineOf)
}

/**
 * Keeps every platform's line and the lake's water for the next visit
 * (see LINES_BAKE) — those not scanned yet scanned now (call it while the
 * platforms' layers are still in memory) —, not when they were read from
 * the store itself.
 * @param {string} scope - The bake store's folder (Layout.BAKE_SCOPE)
 */
export function keepBakes(scope) {
  if (store.read) return
  Layout.PLATFORMS.forEach(lineOf)
  waterColumns()
  BakeCache.keepJson(scope, LINES_BAKE, { lines: [...lines.entries()].map(([id, line]) => ({ id, ...line, raw: listOf(line.raw), walk: listOf(line.walk) })), water: { x0: water.x0, tops: listOf(water.tops), beds: listOf(water.beds) } })
}

/**
 * Respawn pose standing on a platform, kept clear of its ends and the
 * walls, his body on its walking line.
 * @param {Object} p - PLATFORMS entry
 * @param {number} x - Preferred X
 * @returns {{x: number, y: number}}
 */
export function standPoseOn(p, x) {
  const line = lineOf(p)
  const minX = Math.max(line.x1, p.x1, Layout.WALL_COLLIDE_W) + STAND_EDGE_PAD
  const maxX = Math.min(line.x2, p.x2, Layout.WORLD_W - Layout.WALL_COLLIDE_W) - STAND_EDGE_PAD
  const sx = Math.round(Math.max(minX, Math.min(maxX, x)))
  const y = line.walk[sx - line.walkX0]
  return { x: sx, y: (Number.isNaN(y) ? topAt(p, sx) : y) - Layout.HERO_FEET_DY }
}
function isGap(p, x) {
  return gap !== null && p.id === gap.on && x >= gap.x1 && x <= gap.x2
}
//
// The higher of a best point so far and y, y counted only within the ray
// (fromY .. fromY + depth).
//
function higher(best, y, fromY, depth) {
  if (y === undefined || y === null || Number.isNaN(y) || y < fromY || y > fromY + depth) return best
  return best === null ? y : Math.min(best, y)
}
//
// A moving line's walking height at X: the highest point of it under the
// hero's soles (WALK_HALF_W either side); null off it.
//
function walkOnMoving(line, x) {
  const span = line.span()
  if (!span || x < span.x1 - EDGE_REACH || x > span.x2 + EDGE_REACH) return null
  let best = null
  for (let d = -WALK_HALF_W; d <= WALK_HALF_W; d += FOOT_SUPPORT_HALF) {
    const y = line.at(x + d)
    y !== null && (best = best === null ? y : Math.min(best, y))
  }
  return best
}
//
// A platform's line, scanned once per page: the raw top, then its
// walking version.
//
function lineOf(p) {
  lines.has(p.id) || store.tried || readStore()
  if (lines.has(p.id)) return lines.get(p.id)
  const layer = Platform.layerOf(p)
  const raw = { x0: layer.x, tops: Float32Array.from(LayerScan.create(layer).tops) }
  clipToSpan(raw, p)
  trimEnds(raw.tops)
  bridgeGaps(raw.tops)
  const walk = walkLine(raw.tops, c => halfUnder(p, raw, c))
  p.drop && cutDrop(walk, raw.x0 - WALK_HALF_W, p.drop)
  const first = raw.tops.findIndex(y => !Number.isNaN(y))
  const last = raw.tops.findLastIndex(y => !Number.isNaN(y))
  const line = { x0: raw.x0, raw: raw.tops, x1: raw.x0 + first, x2: raw.x0 + last, walkX0: raw.x0 - WALK_HALF_W, walk }
  lines.set(p.id, line)
  return line
}
//
// The lines and the water as kept (see LINES_BAKE), the first time either
// is asked for; NaN, which JSON has not, kept as null.
//
function readStore() {
  store.tried = true
  const kept = BakeCache.json(Layout.BAKE_SCOPE, LINES_BAKE)
  if (!kept) return
  kept.lines.forEach(line => lines.set(line.id, { x0: line.x0, raw: arrayOf(line.raw), x1: line.x1, x2: line.x2, walkX0: line.walkX0, walk: arrayOf(line.walk) }))
  water = { x0: kept.water.x0, tops: arrayOf(kept.water.tops), beds: arrayOf(kept.water.beds) }
  store.read = true
}
function listOf(values) {
  return Array.from(values, y => (Number.isNaN(y) ? null : y))
}
function arrayOf(list) {
  return Float32Array.from(list, y => y ?? NaN)
}
//
// Each column's first open run under the surface (WATER_MIN_RUN px or
// more) and the soil it stands on.
//
function scanWater(layer) {
  const { width: w, height: h } = layer.canvas
  const x0 = Layout.LAKE_X1 - WATER_REACH
  const n = Layout.LAKE_X2 - Layout.LAKE_X1 + WATER_REACH * 2
  const from = Math.max(0, Math.round(Layout.LAKE_SURFACE_Y - layer.y))
  const to = Math.min(h, from + WATER_DEEP)
  const cells = soilUnder(layer, x0 - layer.x, n, from)
  const tops = new Float32Array(n).fill(NaN)
  const beds = new Float32Array(n).fill(NaN)
  const solid = (c, y) => c < 0 || c >= w || cells[(y - from) * n + c - x0 + layer.x] === 1
  for (let i = 0; i < n; i++) {
    const c = x0 + i - layer.x
    for (let y = from; y < to; y++) {
      if (solid(c, y)) continue
      let end = y
      while (end < h && !solid(c, end)) end++
      if (end - y < WATER_MIN_RUN && end < to) {
        y = end
        continue
      }
      tops[i] = layer.y + y
      beds[i] = layer.y + end
      break
    }
  }
  const top = layer.y + from
  const depthAt = i => openRun(solid, x0 + i - layer.x, from, to)
  runAshore(tops, beds, top, depthAt, tops.findIndex(y => !Number.isNaN(y)), -1)
  runAshore(tops, beds, top, depthAt, tops.findLastIndex(y => !Number.isNaN(y)), 1)
  return { x0, tops, beds }
}
//
// How far down a column is open from a row on.
//
function openRun(solid, c, from, to) {
  let y = from
  while (y < to && !solid(c, y)) y++
  return y - from
}
//
// The water's columns on from one of its ends up the shore (`step`: which
// way), each from the surface down to the soil, till there is none.
//
function runAshore(tops, beds, top, depthAt, end, step) {
  for (let i = end + step; end >= 0 && i >= 0 && i < tops.length; i += step) {
    const depth = depthAt(i)
    if (depth <= 0) return
    tops[i] = top
    beds[i] = top + depth
  }
}
//
// A layer's solid pixels in `n` columns from column c0, from row `from` to
// its last one: a cell a pixel (1: solid), laid from its runs.
//
function soilUnder(layer, c0, n, from) {
  const { runs } = LayerScan.create(layer)
  const cells = new Uint8Array(n * (layer.canvas.height - from))
  for (let i = 0; i < runs.row.length; i++) {
    if (runs.row[i] < from) continue
    const row = (runs.row[i] - from) * n
    const x1 = Math.max(0, runs.from[i] - c0)
    const x2 = Math.min(n, runs.to[i] - c0)
    x2 > x1 && cells.fill(1, row + x1, row + x2)
  }
  return cells
}
//
// Only the platform's own span is walked: art past its ends (a ledge's
// soil running on under the mass beside it) is not — but for as far as
// it says the hero walks on past its right end (`walkTo`: on under the
// mass it runs into, so the mass's face stops him, and he never falls
// through a gap short of it).
//
function clipToSpan(raw, p) {
  const x2 = p.walkTo ?? p.x2
  raw.tops.forEach((_, c) => (raw.x0 + c < p.x1 || raw.x0 + c > x2) && (raw.tops[c] = NaN))
}
//
// A line's ends where its side drops away (a free end's rounded corner,
// the sides of a stone platform): columns more than TRIM_DROP under the
// top TRIM_LOOK px further in are cut off, from each end inward.
//
function trimEnds(tops) {
  const first = tops.findIndex(y => !Number.isNaN(y))
  const last = tops.findLastIndex(y => !Number.isNaN(y))
  for (let c = first; c <= last && tops[c] > (tops[c + TRIM_LOOK] ?? Infinity) + TRIM_DROP; c++) tops[c] = NaN
  for (let c = last; c >= first && tops[c] > (tops[c - TRIM_LOOK] ?? Infinity) + TRIM_DROP; c--) tops[c] = NaN
}
//
// Narrow holes in a scanned line take the higher of their two sides.
//
function bridgeGaps(tops) {
  for (let c = 1; c < tops.length; c++) {
    if (!Number.isNaN(tops[c]) || Number.isNaN(tops[c - 1])) continue
    let end = c
    while (end < tops.length && Number.isNaN(tops[end])) end++
    if (end < tops.length && end - c <= GAP_FILL) tops.fill(Math.min(tops[c - 1], tops[end]), c, end)
    c = end
  }
}
//
// The walking line over the raw one: the highest point within the support's
// half width (halfAt: WALK_HALF_W but on a steep stretch, see the header)
// either side, then evened over WALK_SMOOTH either side and its slope
// limited — but never more than WALK_SINK_MAX px under the highest point
// under his feet (so it never sinks into the ground before a drop, the
// lake's bank); nothing farther than EDGE_REACH past the art's ends.
//
function walkLine(tops, halfAt) {
  const n = tops.length + WALK_HALF_W * 2
  const high = new Float32Array(n).fill(NaN)
  for (let c = 0; c < n; c++) {
    const half = halfAt(c - WALK_HALF_W)
    for (let d = -half; d <= half; d++) {
      const y = tops[c - WALK_HALF_W + d]
      if (y === undefined || Number.isNaN(y)) continue
      high[c] = Number.isNaN(high[c]) ? y : Math.min(high[c], y)
    }
  }
  const walk = new Float32Array(n).fill(NaN)
  for (let c = 0; c < n; c++) {
    if (Number.isNaN(high[c])) continue
    let sum = 0
    let count = 0
    for (let d = -WALK_SMOOTH; d <= WALK_SMOOTH; d++) {
      const y = high[c + d]
      if (y === undefined || Number.isNaN(y)) continue
      sum += y
      count++
    }
    walk[c] = sum / count
  }
  limitSlope(walk)
  walk.forEach((y, c) => Number.isNaN(y) || (walk[c] = Math.min(y, high[c] + WALK_SINK_MAX)))
  clipToReach(walk, tops)
  return walk
}
//
// No walking line down a drop's face (see DROP_EASE).
//
function cutDrop(walk, x0, { x1, x2 }) {
  const lip = walk[x1 - x0] + DROP_EASE
  const foot = walk[x2 - x0] - DROP_FOOT
  for (let c = x1 - x0; c <= x2 - x0; c++) walk[c] > lip && walk[c] < foot && (walk[c] = NaN)
}
//
// The half width of the support under his feet at a platform's raw column c
// (see the header's steep stretch).
//
function halfUnder(p, raw, c) {
  const x = raw.x0 + c
  if (!p.closeFeet || x < p.closeFeet.x1 || x > p.closeFeet.x2) return WALK_HALF_W
  const rise = Math.abs(raw.tops[c + STEEP_SPAN] - raw.tops[c - STEEP_SPAN]) / (STEEP_SPAN * 2)
  if (!(rise > WALK_MAX_SLOPE)) return WALK_HALF_W
  return Math.max(STEEP_HALF_W, Math.round(WALK_HALF_W - (rise - WALK_MAX_SLOPE) * STEEP_NARROW))
}
//
// The walking line only over the art and EDGE_REACH px past it (walk
// column c lies over raw column c - WALK_HALF_W).
//
function clipToReach(walk, tops) {
  for (let c = 0; c < walk.length; c++) {
    let near = false
    for (let d = -EDGE_REACH; d <= EDGE_REACH && !near; d++) {
      const y = tops[c - WALK_HALF_W + d]
      near = y !== undefined && !Number.isNaN(y)
    }
    near || (walk[c] = NaN)
  }
}
//
// Lowers the walking line where it climbs steeper than WALK_MAX_SLOPE,
// coming from either side.
//
function limitSlope(walk) {
  for (let c = 1; c < walk.length; c++) {
    Number.isNaN(walk[c]) || Number.isNaN(walk[c - 1]) || (walk[c] = Math.max(walk[c], walk[c - 1] - WALK_MAX_SLOPE))
  }
  for (let c = walk.length - 2; c >= 0; c--) {
    Number.isNaN(walk[c]) || Number.isNaN(walk[c + 1]) || (walk[c] = Math.max(walk[c], walk[c + 1] - WALK_MAX_SLOPE))
  }
}
