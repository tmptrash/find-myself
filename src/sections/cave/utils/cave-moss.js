import { createSeededRandom } from '../../../utils/seeded-random.js'
import { CAVE_CFG } from '../cfg.js'
import * as Ground from './cave-ground.js'
import * as Layout from './cave-layout.js'
//
// Moss along the edges of the ground — tops, walls, ceilings — but not in
// the water: none grows on the lake's bed. It is what moss is seen close by:
// cushions of tiny plants standing side by side, each a stem with whorls of
// needle leaves up it and a pale star of the youngest ones on top; tall in a
// cushion's middle, short toward its rim, bare ground between the cushions.
// Out of the thickest of them a few thin rust-brown stalks stand with a spore
// capsule nodding on each. On a wall the plants bend up toward the light;
// under a ceiling they hang, thin and few.
//
// Where it grows is a field of soft hills over the world (PATCH px across,
// roughened by TUFT): moss where it stands over a height — BARE for a share
// of 0 (cfg earth.moss.share), COVERED for 1 —, all of it FULL_AT over that. What kind of cushion it
// is goes by another, slower one (KIND_PATCH): haircap, tall and open, or a
// low velvety one. How much of it is left goes by the depth (cfg
// earth.moss.kept), and the deeper the smaller its plants (earth.moss.size).
//
// All of it comes from the ground's own picture (its opaque edge, read once
// as the picture is baked) and from world coordinates: two pictures beside
// each other grow the same plants where they meet.
//
const MOSS = CAVE_CFG.earth.moss
const PATCH = 74
const TUFT = 17
const TUFT_SHARE = 0.3
const KIND_PATCH = 260
const BARE = 0.95
const COVERED = 0.28
const FULL_AT = 0.2
//
// The ground's way at a point of its edge: what of a ring round it is solid
// (RING directions, RADII px off). A plant needs ROOM px of air ahead. Facing
// up more than TOP_FACE (the way's share) is a top, down more than HANG_FACE a
// ceiling.
//
const RING = 12
const RADII = [4, 8]
const ROOM = 5
const TOP_FACE = 0.45
const HANG_FACE = 0.35
//
// Plants: one on so many of the edge's pixels (ODDS), in ROWS from the back
// one (dark, tallest) to the front one, each rooted up to `deep` px down in
// the ground's face; HIGH px [low cushion, haircap] in a cushion's middle, LEAST
// of that at its rim. A wall's are WALL of that, a ceiling's HANG, and as
// often as HANG_ODDS, only where the cushion is over HANG_FROM thick (else the
// whole ceiling was outlined with it). Each leans by up to LEAN rad and follows the ground's
// way by FOLLOW.
//
const ODDS = 0.44
const ROWS = [
  { deep: 0, high: 1.12, tone: 1 },
  { deep: 2.5, high: 0.9, tone: 2 },
  { deep: 5, high: 0.66, tone: 3 }
]
const HIGH = [5.5, 11]
const LEAST = 0.4
const WALL = 0.62
const HANG = 0.8
const HANG_ODDS = 0.35
const HANG_FROM = 0.45
const LEAN = 0.3
const FOLLOW = 0.55
//
// One plant: its stem in pieces of WHORL px, a pair of leaves LEAF px long at
// each (shorter to its tip), standing out LEAF_OUT rad off the stem; the star
// of STAR leaves on its top.
//
const WHORL = 1.9
const LEAF = [1.7, 2.9]
const LEAF_OUT = 0.85
const STAR = [-1, -0.45, 0.05, 0.5, 1]
const STEM_W = 0.8
const LEAF_W = 0.9
//
// The dark felt they stand in: dabs of FELT px along the edge.
//
const FELT = { r: [1.6, 3.4], deep: 2.2, alpha: 0.95 }
//
// The spore stalks: out of one plant in SPORE.odds where the cushion is at
// least SPORE.from thick, `more` px over the plants, bent over at the top.
//
const SPORE = { odds: 0.05, from: 0.55, more: [4, 9], bend: 0.5, w: 0.7, capsule: [1.1, 2.1] }
const UP = { x: 0, y: -1 }
const SOLID_ALPHA = 128
const RGBA = 4
const TAU = Math.PI * 2
const SEED = 611
//
// Over the bed of the lake and of the pools (POOLS: whose floor, from /
// to X, the water's surface) the moss is wiped away from the water's surface
// down to BED_UNDER px under the bed, the first SHORE_FADE px of it thinning
// out. Nor where the last hall's hole opens later, nor round the shelf newt's burrow's mouth (MOUTH_BARE px either side, from MOUTH_FROM_Y down).
//
const MOUTH_BARE = 44
const MOUTH_FROM_Y = 585
const BED_UNDER = 44
const SHORE_FADE = 14
const POOLS = [
  { on: Layout.POCKET_POOL.on, x1: Layout.POCKET_POOL.from, x2: Layout.POCKET_POOL.x2, y: Layout.POCKET_POOL.level },
  { on: Layout.GLOW_POOL.on, x1: Layout.GLOW_POOL.x1, x2: Layout.GLOW_POOL.x2, y: Layout.GLOW_POOL.y },
  ...Layout.DEN_WATERS.map(({ on, x1, x2, level }) => ({ on, x1, x2, y: level })),
  { on: Layout.DEN_HOLE.on, x1: Layout.DEN_HOLE.x - Layout.DEN_HOLE.bare, x2: Layout.DEN_HOLE.x + Layout.DEN_HOLE.bare, y: Layout.DEN_FROM_Y },
  { on: Layout.HALL_FLOOR_ID, x1: Layout.SHELF_BURROW_X - MOUTH_BARE, x2: Layout.SHELF_BURROW_X + MOUTH_BARE, y: MOUTH_FROM_Y }
]
//
// The small hanging stones with no moss on them (`bare`), and how far from one's middle a spot is still on it (its tip hangs STONE_DEEP px down).
//
const BARE_STONES = Layout.PLATFORMS.filter(p => p.bare)
const STONE_REACH = 60
const STONE_DEEP = 110

/**
 * Grows the moss over a painted ground.
 * @param {HTMLCanvasElement} ground - The ground, its light already taken off
 * @param {number} x - World X of its left
 * @param {number} y - World Y of its top
 * @param {CanvasRenderingContext2D|null} [apart=null] - World-translated context the moss of the tops alone is painted on too
 * @param {boolean} [isDry=false] - Nowhere near water: none of it is cleared off under a lake's surface
 */
export function paint(ground, x, y, apart = null, isDry = false) {
  const spots = spotsOf(ground, x, y).filter(spot => isDry || !isOnBareStone(spot))
  if (!spots.length) return
  const moss = grow(spots, ground, x, y, isDry)
  const out = ground.getContext('2d')
  out.save()
  out.setTransform(1, 0, 0, 1, 0, 0)
  out.drawImage(moss, 0, 0)
  out.restore()
  moss.width = 0
  if (!apart) return
  const tops = grow(spots.filter(spot => spot.way.y < -TOP_FACE), ground, x, y, isDry)
  apart.drawImage(tops, x, y)
  tops.width = 0
}
//
// The moss of these spots on a canvas of its own, as large as the ground's.
//
function grow(spots, ground, x, y, isDry) {
  const moss = document.createElement('canvas')
  moss.width = ground.width
  moss.height = ground.height
  const ctx = moss.getContext('2d')
  ctx.translate(-x, -y)
  ctx.lineCap = 'round'
  spots.forEach(spot => paintFelt(ctx, spot))
  ROWS.forEach((row, n) => spots.forEach(spot => paintRow(ctx, spot, row, n)))
  isDry || clearWaters(ctx, x, y)
  return moss
}
//
// The edge's pixels moss grows at: where in the world, the way out of the
// ground there, how thick the cushion is (0 … 1) and what kind (0 low, 1
// haircap).
//
function spotsOf(ground, x0, y0) {
  const { width, height } = ground
  const { data } = ground.getContext('2d').getImageData(0, 0, width, height)
  const solid = (x, y) => x >= 0 && y >= 0 && x < width && y < height && data[(y * width + x) * RGBA + RGBA - 1] >= SOLID_ALPHA
  const reach = Math.max(...RADII)
  const spots = []
  for (let y = reach; y < height - reach; y++) {
    for (let x = reach; x < width - reach; x++) {
      if (!solid(x, y) || (solid(x, y - 1) && solid(x, y + 1) && solid(x - 1, y) && solid(x + 1, y))) continue
      const thick = thickAt(x + x0, y + y0)
      const way = thick > 0 && wayOut(solid, x, y)
      way && (way.y < HANG_FACE || thick > HANG_FROM) && spots.push({ x: x + x0, y: y + y0, way, thick, kind: smooth(noise(x + x0, y + y0, KIND_PATCH, 3), 0.4, 0.6) })
    }
  }
  return spots
}
function wayOut(solid, x, y) {
  let nx = 0
  let ny = 0
  for (const r of RADII) {
    for (let i = 0; i < RING; i++) {
      const dx = Math.cos(i / RING * TAU)
      const dy = Math.sin(i / RING * TAU)
      solid(Math.round(x + dx * r), Math.round(y + dy * r)) && (nx -= dx, ny -= dy)
    }
  }
  const long = Math.hypot(nx, ny)
  if (long < 1) return null
  const way = { x: nx / long, y: ny / long }
  return solid(Math.round(x + way.x * ROOM), Math.round(y + way.y * ROOM)) ? null : way
}
function isOnBareStone({ x, y }) {
  return BARE_STONES.some(stone => Math.abs(stone.x - x) < STONE_REACH && y > stone.y - STONE_REACH && y < stone.y + STONE_DEEP)
}
//
// How thick the moss is at a world point (0: none).
//
function thickAt(x, y) {
  const high = noise(x, y, PATCH, 1) * (1 - TUFT_SHARE) + noise(x, y, TUFT, 2) * TUFT_SHARE
  const least = BARE + (COVERED - BARE) * MOSS.share * atDepth(MOSS.kept, y)
  return Math.max(0, Math.min(1, (high - least) / FULL_AT))
}
//
// A share that goes with the depth (cfg earth.moss.kept, size: [world Y,
// share] knots from the top down) at a world Y.
//
function atDepth(knots, y) {
  const i = knots.findIndex(([at]) => at > y)
  if (i === 0) return knots[0][1]
  if (i < 0) return knots[knots.length - 1][1]
  const [y1, a] = knots[i - 1]
  const [y2, b] = knots[i]
  return a + (b - a) * (y - y1) / (y2 - y1)
}
function paintFelt(ctx, { x, y, way, thick }) {
  const rng = createSeededRandom(hashOf(x, y, SEED))
  const r = between(rng, FELT.r) * (LEAST + (1 - LEAST) * thick)
  ctx.globalAlpha = FELT.alpha
  ctx.fillStyle = MOSS.tones[0]
  ctx.beginPath()
  ctx.arc(x - way.x * FELT.deep * rng(), y - way.y * FELT.deep * rng(), r, 0, TAU)
  ctx.fill()
  ctx.globalAlpha = 1
}
//
// The plant of one row at a spot, if one stands there.
//
function paintRow(ctx, { x, y, way, thick, kind }, { deep, high, tone }, n) {
  const rng = createSeededRandom(hashOf(x, y, SEED + 1 + n))
  const hangs = way.y > HANG_FACE
  if (rng() > ODDS * (hangs ? HANG_ODDS : 1)) return
  const size = hangs ? HANG : (way.y < -TOP_FACE ? 1 : WALL)
  const tall = (HIGH[0] + (HIGH[1] - HIGH[0]) * kind) * (LEAST + (1 - LEAST) * thick) * high * size * atDepth(MOSS.size, y) * (0.75 + rng() * 0.5)
  const root = rng() * deep
  const from = { x: x + 0.5 - way.x * root, y: y + 0.5 - way.y * root }
  const lean = (rng() - 0.5) * 2 * LEAN
  const start = turned(way, lean)
  const end = hangs ? { x: lean, y: 1 } : unit(way.x * FOLLOW + UP.x + lean, way.y * FOLLOW + UP.y)
  const lit = Math.min(MOSS.tones.length - 1, tone + (rng() < 0.3 ? 1 : 0))
  const top = paintPlant(ctx, rng, from, start, end, tall, MOSS.tones[lit], n === 0 ? MOSS.tones[lit] : MOSS.tip)
  !hangs && n === 0 && thick > SPORE.from && rng() < SPORE.odds && paintSpore(ctx, rng, top, end)
}
//
// One plant from its root along its bending stem; where its top is.
//
function paintPlant(ctx, rng, from, start, end, tall, tone, tip) {
  const pieces = Math.max(2, Math.round(tall / WHORL))
  const step = tall / pieces
  const leaf = between(rng, LEAF)
  let { x, y } = from
  let way = start
  ctx.strokeStyle = tone
  ctx.lineWidth = STEM_W
  ctx.beginPath()
  ctx.moveTo(x, y)
  const joints = []
  for (let i = 1; i <= pieces; i++) {
    const u = i / pieces
    way = unit(start.x + (end.x - start.x) * u, start.y + (end.y - start.y) * u)
    x += way.x * step
    y += way.y * step
    ctx.lineTo(x, y)
    joints.push({ x, y, way, long: leaf * (1.1 - u * 0.5) })
  }
  ctx.stroke()
  ctx.lineWidth = LEAF_W
  ctx.beginPath()
  joints.slice(0, -1).forEach(joint => {
    leafAt(ctx, joint, LEAF_OUT)
    leafAt(ctx, joint, -LEAF_OUT)
  })
  ctx.stroke()
  ctx.strokeStyle = tip
  ctx.beginPath()
  STAR.forEach(turn => leafAt(ctx, joints[pieces - 1], turn))
  ctx.stroke()
  return { x, y }
}
function leafAt(ctx, { x, y, way, long }, turn) {
  const to = turned(way, turn)
  ctx.moveTo(x, y)
  ctx.lineTo(x + to.x * long, y + to.y * long)
}
function paintSpore(ctx, rng, from, way) {
  const long = between(rng, SPORE.more)
  const side = rng() < 0.5 ? -1 : 1
  const mid = { x: from.x + way.x * long, y: from.y + way.y * long }
  const nod = turned(way, side * SPORE.bend * 3)
  const top = { x: mid.x + nod.x * 2, y: mid.y + nod.y * 2 }
  ctx.strokeStyle = MOSS.stalk
  ctx.lineWidth = SPORE.w
  ctx.beginPath()
  ctx.moveTo(from.x, from.y)
  ctx.quadraticCurveTo(mid.x, mid.y, top.x, top.y)
  ctx.stroke()
  ctx.fillStyle = MOSS.capsule
  ctx.beginPath()
  ctx.ellipse(top.x + nod.x, top.y + nod.y, SPORE.capsule[1], SPORE.capsule[0], Math.atan2(nod.y, nod.x), 0, TAU)
  ctx.fill()
}
//
// No moss in the lake nor in the pools (see BED_UNDER).
//
function clearWaters(ctx, x, y) {
  const { x0, tops, beds } = Ground.waterColumns()
  clearWater(ctx, x, y, { x0, from: Layout.LAKE_SURFACE_Y, beds: beds.map((bed, i) => (bed > tops[i] ? bed : NaN)) })
  POOLS.forEach(pool => {
    const floor = Layout.PLATFORMS.find(p => p.id === pool.on)
    const under = Array.from({ length: pool.x2 - pool.x1 }, (_, i) => Layout.topAt(floor, pool.x1 + i))
    clearWater(ctx, x, y, { x0: pool.x1, from: pool.y, beds: under.map(bed => (bed > pool.y ? bed : NaN)) })
  })
}
//
// Wiped out of one water's columns, a px each from x0 (`beds`: the bed's Y,
// NaN where there is no water).
//
function clearWater(ctx, x, y, { x0, from: surface, beds }) {
  const from = surface - SHORE_FADE / 2
  if (y + ctx.canvas.height < from || y > Math.max(...beds.filter(bed => bed)) + BED_UNDER || x > x0 + beds.length || x + ctx.canvas.width < x0) return
  const fade = ctx.createLinearGradient(0, from, 0, from + SHORE_FADE)
  fade.addColorStop(0, `${MOSS.tones[0]}00`)
  fade.addColorStop(1, MOSS.tones[0])
  ctx.save()
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = 'destination-out'
  ctx.fillStyle = fade
  beds.forEach((bed, i) => Number.isNaN(bed) || ctx.fillRect(x0 + i, from, 1, bed + BED_UNDER - from))
  ctx.restore()
}
//
// Smooth noise over the world (0 … 1), its hills `cell` px apart.
//
function noise(x, y, cell, layer) {
  const gx = Math.floor(x / cell)
  const gy = Math.floor(y / cell)
  const u = smooth(x / cell - gx, 0, 1)
  const v = smooth(y / cell - gy, 0, 1)
  const at = (i, j) => hashOf(gx + i, gy + j, SEED * 7 + layer) / 0xffffffff
  const top = at(0, 0) * (1 - u) + at(1, 0) * u
  const low = at(0, 1) * (1 - u) + at(1, 1) * u
  return top * (1 - v) + low * v
}
function hashOf(x, y, seed) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1274126177)
  h = Math.imul(h ^ (h >>> 13), 1103515245)
  h = Math.imul(h ^ (h >>> 15), 2246822519)
  return (h ^ (h >>> 16)) >>> 0
}
function smooth(v, from, to) {
  const u = Math.max(0, Math.min(1, (v - from) / (to - from)))
  return u * u * (3 - 2 * u)
}
function turned({ x, y }, by) {
  const c = Math.cos(by)
  const s = Math.sin(by)
  return { x: x * c - y * s, y: x * s + y * c }
}
function unit(x, y) {
  const long = Math.hypot(x, y) || 1
  return { x: x / long, y: y / long }
}
function between(rng, [from, to]) {
  return from + (to - from) * rng()
}
