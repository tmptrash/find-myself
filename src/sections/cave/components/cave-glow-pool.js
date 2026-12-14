import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { getRGB } from '../../../utils/helper.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
import { noise1 } from '../../../utils/value-noise.js'
import * as Lake from '../../../components/lake.js'
import * as Water from '../../../components/water.js'
import { CAVE_CFG } from '../cfg.js'
import * as Atlas from '../utils/cave-atlas.js'
import * as Glow from '../utils/cave-glow.js'
import * as Layout from '../utils/cave-layout.js'
import * as Platform from '../utils/cave-platform.js'
import * as Pool from '../utils/cave-pool.js'
import * as Sand from '../utils/cave-sand.js'
import * as Surface from '../utils/cave-surface.js'
//
// The glowing pool in the depths' floor (Layout.GLOW_POOL): a shallow
// bowl of the cave's own water — the big lake's, its colours and its
// look (the shared water of components/water.js) — that glows: the last
// light before the dark of the passage and the stakes' hall. Its water
// lies where the bowl's soil is under its surface, the one run of such
// columns round its middle (looked for BANK_LOOK px either side of it:
// Pool.columnsUnder), so it meets the soil at both banks, thinning out to
// nothing there — its shallowest columns too (soil SHORE px or more under
// its surface: with the muddy pool's least, its banks' steep soil left a
// gap of air by the water's top corners, cut off upright) — reaching only
// WET px into the soil under it (no wet band over its banks' soil: its
// ends are not cut off square). Its surface's springs run across all of it: the hero's
// steps, a woodlouse coming into it and the drops falling into it rock
// it (disturb). On its bed lies a little sand (cave-sand.js, of
// SAND_LOOK; its top SAND_UNDER_WATER px under the surface at the most;
// baked once per live k: Pool.bakeSand) strewn with small pebbles (PEBBLES:
// any of the cave's stones, a few px tall), and in it grow small tufts of
// the lake's grass (ALGAE): drawn behind the hero (onDrawBed), under the
// water. What of the hero goes into its banks' soil under its surface is
// hidden (drawBank: Pool.bankUnder).
//
// Over the dark it glows (onDrawGlow), luminous: its water lit by itself
// (its band and its still body drawn again, added, in `glow`, WATER_GLOW
// strong: the body alone left a line across the water where the band
// gives way to it), soft glows of `glow` along its surface, GLOWS of them, GLOW_R
// px round, GLOW_ALPHA strong, breathing GLOW_BREATH of that at GLOW_HZ,
// flat on the water (GLOW_FLAT); and it lights the cave round it — its
// lamp in the level's dark (lampOf: REACH px round, POWER strong,
// flickering FLICKER). The small stalactite over it (its tip the first
// soil over the pool at Layout.GLOW_POOL `drip`, looked for up from
// DRIP_CLEAR px over its surface, DRIP_LOOK px at the most: dripTip) is
// one big glowing stone (layStone): the stalactite's own soil from its tip
// up to where it meets the soil over it (its first row wider than
// STONE_JOIN_W px), STONE_GROW times as wide as that soil, and on up into
// the soil over it as a vein STONE_VEIN px tall,
// narrowing to STONE_VEIN_KEEP of its width there, its top rounded off
// over STONE_CAP px, wandering up to STONE_WANDER px either way (over
// STONE_WANDER_LEN px), its sides ragged by up to STONE_RAG px (over
// STONE_RAG_LEN px: no ruler line, never under STONE_LEAST_W px wide) —
// filled with the middles of the cave's stones stacked down it (STONE_CROP
// of each cut off round: none of their rounded edges; each STONE_STACK of
// its height under the last), rounded by a shade down its sides
// (`stoneShade`, STONE_SHADE strong), edged STONE_EDGE px in `stoneEdge`,
// washed in `crystal` (CRYSTAL_WASH) and lit up, STONE_SHOWN of it over
// the dark (baked STONE_BAKE times finer, once per live k, grained). Over
// the vein's top it breaks up into smaller stones: CRYSTALS_OVER.count of
// them in the soil, strewn as they would lie (overSpots: `from`..+`range`
// px over the vein's top, more of them low down — the range's share to
// the power `skew` —, `spread` px either way across and `widen` px more
// for every px higher, none within `gap` px of another), each
// CRYSTAL_H..+RANGE px tall — every one wholly inside the soil, CRYSTAL_IN
// px of it round the stone at the least on every row it covers (none
// under CRYSTAL_LEAST px) — any of the cave's stones, washed in `crystal`
// (CRYSTAL_WASH) and lit up, CRYSTAL_SHOWN of it over the dark — a faint
// glow in the rock, not lamps; baked once per live k, grained), a glow
// round each (CRYSTAL_GLOW_R px, CRYSTAL_GLOW strong); soft glows down the
// stalactite (STALACTITE_GLOWS, from its tip up STALACTITE_H px); and a
// small lamp at its tip (dripLampOf: DRIP_REACH px round, DRIP_POWER
// strong, flickering DRIP_FLICKER).
//
const C = CAVE_CFG.glowPool
const W = CAVE_CFG.water
const WATER_KEY = 'cave0-glow-pool'
const BANK_LOOK = 160
const WET = 2
const SHORE = 0
const SAND_SPRITE = 'cave0-glow-pool-sand-v1'
const SAND_LOOK = { h: 4, drift: 2, driftLen: 48, ripple: 0.7, rippleLen: 10, steep: 1.2, under: 1 }
const SAND_UNDER_WATER = 3
const SAND_SEED = 7790
const SAND_GRAIN_SEED = 7796
const PEBBLES = { count: 9, h: 4, range: 5, pad: 14 }
const ALGAE = [{ t: 0.2, kind: 'grass' }, { t: 0.46, kind: 'grass' }, { t: 0.74, kind: 'grass' }]
const GLOWS = 4
const GLOW_R = 78
const GLOW_ALPHA = 0.42
const GLOW_BREATH = 0.25
const GLOW_HZ = 0.35
const GLOW_FLAT = 0.5
const REACH = 380
const POWER = 1.5
const FLICKER = 0.08
const DRIP_REACH = 150
const DRIP_POWER = 1.2
const DRIP_FLICKER = 0.12
const DRIP_CLEAR = 4
const DRIP_LOOK = 900
const WATER_GLOW = 0.85
const STALACTITE_GLOWS = 3
const STALACTITE_H = 60
const STALACTITE_GLOW_R = 26
const STALACTITE_GLOW = 0.35
const STONE_JOIN_W = 44
const STONE_GROW = 1.6
const STONE_VEIN = 100
const STONE_VEIN_KEEP = 0.55
const STONE_CAP = 12
const STONE_WANDER = 6
const STONE_WANDER_LEN = 26
const STONE_WANDER_SEED = 7841
const STONE_RAG = 1.5
const STONE_RAG_LEN = 5
const STONE_RAG_SEED = 7843
const STONE_LEAST_W = 1
const STONE_CROP = 0.2
const STONE_STACK = 0.75
const STONE_SHADE = 0.55
const STONE_EDGE = 1
const STONE_SHOWN = 0.85
const STONE_BAKE = 2
const STONE_SEED = 7846
const STONE_GRAIN_SEED = 7848
const STONE_SPRITE = 'cave0-glow-stalactite'
const TRANSPARENT = '00'
const CRYSTALS_OVER = { count: 12, from: 4, range: 170, skew: 1.2, spread: 22, widen: 0.35, gap: 32, tries: 20, seed: 7834 }
const CRYSTAL_IN = 1
const CRYSTAL_LEAST = 4
const CRYSTAL_H = 24
const CRYSTAL_H_RANGE = 12
const CRYSTAL_WASH = 0.45
const CRYSTAL_SHOWN = 0.72
const CRYSTAL_SEED = 7820
const CRYSTAL_GRAIN_SEED = 7826
const CRYSTAL_SPRITE = 'cave0-glow-crystal'
const CRYSTAL_GLOW_R = 24
const CRYSTAL_GLOW = 0.16
const EDGE_LOOK = 60
const CULL_PAD = 120
const HALF = 0.5
const TAU = Math.PI * 2
const bakedFor = new WeakMap()
const crystalsFor = new WeakSet()
const stoneFor = new WeakSet()

/**
 * Creates the glowing pool on this k.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {() => {left: number, top: number, right: number, bottom: number}} cfg.getView - Visible world rect
 * @returns {Object} Glow pool inst
 */
export function create(cfg) {
  const { k } = cfg
  const spot = Layout.GLOW_POOL
  const floor = Layout.PLATFORMS.find(p => p.id === spot.on)
  const columns = runAround(Pool.columnsUnder(spot.x - BANK_LOOK, spot.x + BANK_LOOK, spot.y, WET, SHORE), spot.x)
  const water = Water.create({
    k,
    key: WATER_KEY,
    columns,
    surfaceY: spot.y,
    waveX1: columns[0].x,
    waveX2: columns[columns.length - 1].x + 1,
    palette: { water: W.water, paint: W.paint },
    tune: W.tune
  })
  const look = { ...SAND_LOOK, least: spot.y + SAND_UNDER_WATER }
  const bedAt = x => Platform.surfaceAt(floor, x)
  const pebbles = { ...PEBBLES, names: [...Atlas.ROCKS, ...Atlas.FIELD_STONES] }
  const sand = bakedFor.get(k) ?? Pool.bakeSand(k, { sprite: SAND_SPRITE, seed: SAND_SEED, grainSeed: SAND_GRAIN_SEED, look, bedAt, x1: water.x1, x2: water.x2 - 1, level: spot.y, pebbles })
  bakedFor.set(k, sand)
  const algae = Lake.createAlgaeField(k, { paint: W.paint, x1: water.x1, x2: water.x2, surfaceY: spot.y, bedAt: x => Sand.topAt(look, bedAt, x), tufts: ALGAE })
  Glow.create(k)
  const tip = dripTip(spot.drip.x, spot.y)
  const stone = layStone(k, tip)
  const crystals = layCrystals(k, stone.top)
  return { k, water, x1: water.x1, x2: water.x2, y: spot.y, sand, algae, bank: Pool.bankUnder(k, water.x1, water.x2, spot.y), getView: cfg.getView, glow: getRGB(k, C.glow), time: 0, tip, stone, crystals }
}

/**
 * The tip of the stalactite over it (see DRIP_CLEAR): where its drop
 * gathers.
 * @param {Object} inst - Glow pool inst
 * @returns {{x: number, y: number}} World point
 */
export function dripTipOf(inst) {
  return inst.tip
}

/**
 * Whether a world point lies in its water: under its surface between its
 * banks (a ball's lowest point, the hero's foot).
 * @param {Object} inst - Glow pool inst
 * @param {number} x - World X
 * @param {number} y - World Y
 * @returns {boolean}
 */
export function holds(inst, x, y) {
  return x >= inst.x1 && x < inst.x2 && y > Water.surfaceAt(inst.water, x)
}

/**
 * Something broke the surface at a world X (the waves run off from it).
 * @param {Object} inst - Glow pool inst
 * @param {number} x - World X
 * @param {number} strength - How hard (1: a full splash)
 */
export function disturb(inst, x, strength) {
  x >= inst.x1 && x < inst.x2 && Water.disturb(inst.water, x, strength)
}

/**
 * Its lamp in the level's dark (Darkness.makeLight's cfg).
 * @param {Object} inst - Glow pool inst
 * @returns {{x: number, y: number, r: number, power: number, color: string, flicker: number}}
 */
export function lampOf(inst) {
  return { x: (inst.x1 + inst.x2) * HALF, y: inst.y, r: REACH, power: POWER, color: C.glow, flicker: FLICKER }
}

/**
 * The small lamp of the drop gathering on the stalactite over it (see
 * DRIP_REACH), at the stalactite's tip.
 * @param {number} x - The tip (world X)
 * @param {number} y - The tip (world Y)
 * @returns {{x: number, y: number, r: number, power: number, color: string, flicker: number}}
 */
export function dripLampOf(x, y) {
  return { x, y, r: DRIP_REACH, power: DRIP_POWER, color: C.glow, flicker: DRIP_FLICKER }
}

/**
 * Runs its water's springs and its glow's breath on. Call once per frame.
 * @param {Object} inst - Glow pool inst
 * @param {number} dt - Frame time (s)
 */
export function onUpdate(inst, dt) {
  inst.time += dt
  Water.onUpdate(inst.water, dt)
}

/**
 * Draws its bed's sand and grass (behind the hero, under the water).
 * @param {Object} inst - Glow pool inst
 * @param {{left: number, right: number, top: number, bottom: number}} view - Visible world rect
 */
export function onDrawBed(inst, view) {
  const box = inst.sand
  if (view.right < box.x1 || view.left > box.x2 || view.bottom < box.y1 || view.top > box.y2) return
  inst.k.drawSprite({ sprite: SAND_SPRITE, pos: inst.k.vec2(box.x1, box.y1) })
  Lake.drawAlgaeField(inst.k, inst.algae)
}

/**
 * Draws its water (its band and body), then the surface's highlights.
 * @param {Object} inst - Glow pool inst
 * @param {{left: number, right: number}} view - Visible world rect
 */
export function onDraw(inst, view) {
  Water.onDraw(inst.water, view) && Water.onDrawHighlights(inst.water)
}

/**
 * Draws the soil of its banks under its surface: where the hero in it is
 * hidden.
 * @param {Object} inst - Glow pool inst
 */
export function drawBank(inst) {
  inst.k.drawPolygon(inst.bank)
}

/**
 * Draws its glow over the dark.
 * @param {Object} inst - Glow pool inst
 */
export function onDrawGlow(inst) {
  if (isOutOfView(inst)) return
  const k = inst.k
  const breath = 1 - GLOW_BREATH * (HALF + HALF * Math.sin(inst.time * GLOW_HZ * TAU))
  Water.onDrawTinted(inst.water, inst.glow, WATER_GLOW * breath, k.BlendMode.Add)
  for (let i = 0; i < GLOWS; i++) {
    const x = inst.x1 + (inst.x2 - inst.x1) * (i + HALF) / GLOWS
    Glow.drawGlow(k, x, inst.y, GLOW_R, inst.glow, GLOW_ALPHA * breath, GLOW_FLAT)
  }
  for (let i = 0; i < STALACTITE_GLOWS; i++) Glow.drawGlow(k, inst.tip.x, inst.tip.y - STALACTITE_H * i / STALACTITE_GLOWS, STALACTITE_GLOW_R, inst.glow, STALACTITE_GLOW * breath)
  const stone = inst.stone
  k.drawSprite({ sprite: STONE_SPRITE, pos: k.vec2(stone.x, stone.y), width: stone.w, height: stone.h, opacity: STONE_SHOWN })
  for (let i = 0; i < inst.crystals.length; i++) drawCrystal(inst, inst.crystals[i], breath)
}
//
// The one run of side by side columns that holds a world X (its water
// from bank to bank; columns elsewhere under its level — over the floor
// beyond its banks — left out).
//
function runAround(columns, x) {
  const mid = Math.max(0, columns.findIndex(column => column.x >= x))
  let a = mid
  let b = mid
  while (a > 0 && columns[a - 1].x === columns[a].x - 1) a--
  while (b < columns.length - 1 && columns[b + 1].x === columns[b].x + 1) b++
  return columns.slice(a, b + 1)
}
//
// The stalactite's tip: the first soil over the pool's surface under the
// drip's X (see DRIP_CLEAR).
//
function dripTip(x, level) {
  const from = level - DRIP_CLEAR
  return { x, y: Surface.raycast(x, from, 0, -1, DRIP_LOOK)?.y ?? from - DRIP_LOOK }
}
//
// The stalactite's glowing stone (see STONE_JOIN_W): its rows from its tip
// up through its vein, the world rect round them, the vein's top (where
// the smaller stones start); its picture baked once per live k.
//
function layStone(k, tip) {
  const rows = stalactiteRows(tip)
  addVein(rows)
  const last = rows[rows.length - 1]
  const x1 = Math.floor(Math.min(...rows.map(row => row.x1)))
  const x2 = Math.ceil(Math.max(...rows.map(row => row.x2)))
  const stone = { rows, x: x1, y: last.y, w: x2 - x1, h: rows[0].y + 1 - last.y, top: { x: (last.x1 + last.x2) * HALF, y: last.y } }
  stoneFor.has(k) || bakeStone(k, stone)
  stoneFor.add(k)
  return stone
}
//
// The stalactite's soil row by row from its tip up (each row's span,
// looked for round the middle of the one under it), till the row that is
// the soil over it (wider than STONE_JOIN_W px, or none); its tip at the
// least — each row grown to the stone's width (STONE_GROW).
//
function stalactiteRows(tip) {
  const rows = []
  let cx = Math.round(tip.x)
  for (let y = Math.round(tip.y); rows.length < DRIP_LOOK; y--) {
    const run = soilSpan(cx, y)
    if (!run || run.x2 - run.x1 > STONE_JOIN_W) break
    rows.push({ y, x1: run.x1, x2: run.x2 })
    cx = Math.round((run.x1 + run.x2) * HALF)
  }
  rows.length || rows.push({ y: Math.round(tip.y), x1: cx, x2: cx + 1 })
  rows.forEach(grow)
  return rows
}
//
// A row of the stone STONE_GROW times as wide as the soil it is cut from,
// about its middle.
//
function grow(row) {
  const mid = (row.x1 + row.x2) * HALF
  const half = (row.x2 - row.x1) * HALF * STONE_GROW
  row.x1 = mid - half
  row.x2 = mid + half
}
//
// One row's soil round x (EDGE_LOOK px either way at the most); null where
// x is out of the soil.
//
function soilSpan(x, y) {
  if (!Surface.isSoil(x, y)) return null
  let a = x
  let b = x
  while (a > x - EDGE_LOOK && Surface.isSoil(a - 1, y)) a--
  while (b < x + EDGE_LOOK && Surface.isSoil(b + 1, y)) b++
  return { x1: a, x2: b + 1 }
}
//
// The stone on up into the soil over the stalactite (see STONE_VEIN): as
// wide as the stalactite where it meets that soil, narrowing to
// STONE_VEIN_KEEP of that, its top rounded off over STONE_CAP rows,
// wandering from side to side — then every row's sides roughened.
//
function addVein(rows) {
  const join = rows[rows.length - 1]
  const mid = (join.x1 + join.x2) * HALF
  const half = (join.x2 - join.x1) * HALF
  for (let i = 1; i <= STONE_VEIN; i++) {
    const u = i / STONE_VEIN
    const cap = Math.max(0, (i - (STONE_VEIN - STONE_CAP)) / STONE_CAP)
    const w = half * (1 - (1 - STONE_VEIN_KEEP) * u) * Math.sqrt(1 - cap * cap)
    const x = mid + (noise1(i / STONE_WANDER_LEN, STONE_WANDER_SEED) * 2 - 1) * STONE_WANDER * u
    rows.push({ y: join.y - i, x1: x - w, x2: x + w })
  }
  rows.forEach(roughen)
}
//
// A row's sides moved in or out by up to STONE_RAG px (each side its own
// way, over STONE_RAG_LEN rows), never narrower than STONE_LEAST_W px.
//
function roughen(row) {
  const x1 = row.x1 + (noise1(row.y / STONE_RAG_LEN, STONE_RAG_SEED) * 2 - 1) * STONE_RAG
  const x2 = row.x2 + (noise1(row.y / STONE_RAG_LEN, STONE_RAG_SEED + 1) * 2 - 1) * STONE_RAG
  const mid = (row.x1 + row.x2) * HALF
  row.x1 = Math.min(x1, mid - STONE_LEAST_W * HALF)
  row.x2 = Math.max(x2, mid + STONE_LEAST_W * HALF)
}
//
// The stone's picture (see STONE_CROP): the cave's stones' middles
// stacked down its rect, cut to its outline, shaded round, edged, washed
// in `crystal`, grained.
//
function bakeStone(k, stone) {
  const s = STONE_BAKE
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(stone.w * s)
  canvas.height = Math.ceil(stone.h * s)
  const ctx = canvas.getContext('2d')
  stackStones(ctx, canvas)
  const outline = stonePath(stone, s)
  ctx.globalCompositeOperation = 'destination-in'
  ctx.fill(outline)
  ctx.globalCompositeOperation = 'source-atop'
  ctx.globalAlpha = STONE_SHADE
  stone.rows.forEach(row => shadeRow(ctx, stone, row, s))
  ctx.globalAlpha = CRYSTAL_WASH
  ctx.fillStyle = C.crystal
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.globalAlpha = 1
  ctx.lineWidth = STONE_EDGE * s * 2
  ctx.strokeStyle = C.stoneEdge
  ctx.stroke(outline)
  ctx.globalCompositeOperation = 'source-over'
  applyForestFilmGrainToCanvas(canvas, STONE_GRAIN_SEED)
  k.loadSprite(STONE_SPRITE, canvas, { singular: true, filter: 'linear' })
}
//
// The middles of the cave's stones (STONE_CROP of each cut off round)
// drawn as wide as the picture, one under the other from its top, each
// STONE_STACK of its height under the last (overlapping it).
//
function stackStones(ctx, canvas) {
  const rng = createSeededRandom(STONE_SEED)
  for (let y = 0; y < canvas.height;) {
    const src = Atlas.piece(Atlas.ROCKS[Math.floor(rng() * Atlas.ROCKS.length)])
    const sw = src.width * (1 - STONE_CROP * 2)
    const sh = src.height * (1 - STONE_CROP * 2)
    const h = canvas.width * sh / sw
    ctx.drawImage(src, src.width * STONE_CROP, src.height * STONE_CROP, sw, sh, 0, y, canvas.width, h)
    y += h * STONE_STACK
  }
}
//
// The stone's outline on its picture (`s` picture px a world px): up its
// left side from the tip, down its right.
//
function stonePath(stone, s) {
  const path = new Path2D()
  const rows = stone.rows
  rows.forEach((row, i) => (i ? path.lineTo((row.x1 - stone.x) * s, (row.y + 1 - stone.y) * s) : path.moveTo((row.x1 - stone.x) * s, (row.y + 1 - stone.y) * s)))
  for (let i = rows.length - 1; i >= 0; i--) path.lineTo((rows[i].x2 - stone.x) * s, (rows[i].y + 1 - stone.y) * s)
  path.closePath()
  return path
}
//
// One row of the stone shaded at its sides (`stoneShade` there, none down
// its middle): it reads round.
//
function shadeRow(ctx, stone, row, s) {
  const x1 = (row.x1 - stone.x) * s
  const x2 = (row.x2 - stone.x) * s
  if (x2 - x1 < 1) return
  const shade = ctx.createLinearGradient(x1, 0, x2, 0)
  shade.addColorStop(0, C.stoneShade)
  shade.addColorStop(HALF, C.stoneShade + TRANSPARENT)
  shade.addColorStop(1, C.stoneShade)
  ctx.fillStyle = shade
  ctx.fillRect(x1, (row.y - stone.y) * s, x2 - x1, s)
}
//
// The smaller glowing stones in the soil over the stalactite's stone (see
// CRYSTALS_OVER), from its vein's top (`top`) up; their pictures baked
// once per live k.
//
function layCrystals(k, top) {
  const rng = createSeededRandom(CRYSTAL_SEED)
  const names = [...Atlas.ROCKS, ...Atlas.FIELD_STONES]
  const crystals = overSpots().map((spot, i) => crystalAt(rng, names, top, spot, i)).filter(Boolean)
  crystalsFor.has(k) || crystals.forEach(crystal => bakeCrystal(k, crystal))
  crystalsFor.add(k)
  return crystals
}
//
// Where the stones in the soil over the stalactite's stone lie (see
// CRYSTALS_OVER): each `up` px over its vein's top, `dx` px across.
//
function overSpots() {
  const o = CRYSTALS_OVER
  const rng = createSeededRandom(o.seed)
  const spots = []
  for (let n = 0; n < o.count * o.tries && spots.length < o.count; n++) {
    const up = o.from + Math.pow(rng(), o.skew) * o.range
    const dx = (rng() * 2 - 1) * (o.spread + (up - o.from) * o.widen)
    spots.every(spot => Math.hypot(spot.up - up, spot.dx - dx) >= o.gap) && spots.push({ up, dx })
  }
  return spots
}
//
// A stone at its spot over the vein's top (`top`), wholly inside the soil
// there (see CRYSTAL_IN): as big as the soil's span on every row it covers
// lets it be, kept by its spot; null where it would be smaller than
// CRYSTAL_LEAST.
//
function crystalAt(rng, names, top, spot, i) {
  const name = names[Math.floor(rng() * names.length)]
  const wide = Atlas.widthAt(name, 1)
  const y = top.y - spot.up
  const cx = top.x + spot.dx
  const want = CRYSTAL_H + rng() * CRYSTAL_H_RANGE
  const run = soilRun(cx, y, want)
  const h = run ? Math.min(want, (run.x2 - run.x1 - CRYSTAL_IN * 2) / wide) : 0
  if (h < CRYSTAL_LEAST) return null
  const lo = run.x1 + CRYSTAL_IN + h * wide * HALF
  const hi = run.x2 - CRYSTAL_IN - h * wide * HALF
  const x = Math.max(lo, Math.min(hi, cx))
  return { x, y, h, name, seed: i, sprite: `${CRYSTAL_SPRITE}-${i}` }
}
//
// The soil's span round cx on every row a stone h px tall about y covers
// (looked for EDGE_LOOK px either way at the most): the narrowest of
// them; null where cx is out of the soil on any of them.
//
function soilRun(cx, y, h) {
  const run = { x1: cx - EDGE_LOOK, x2: cx + EDGE_LOOK }
  const x = Math.round(cx)
  for (let row = Math.floor(y - h * HALF) - CRYSTAL_IN; row <= Math.ceil(y + h * HALF) + CRYSTAL_IN; row++) {
    if (!Surface.isSoil(x, row)) return null
    let a = x
    let b = x
    while (a > run.x1 && Surface.isSoil(a - 1, row)) a--
    while (b < run.x2 && Surface.isSoil(b + 1, row)) b++
    run.x1 = Math.max(run.x1, a)
    run.x2 = Math.min(run.x2, b + 1)
  }
  return run
}
//
// A glowing stone's picture (see CRYSTAL_WASH): the stone washed in the
// pool's glow and lit up, grained.
//
function bakeCrystal(k, crystal) {
  const src = Atlas.piece(crystal.name)
  const canvas = document.createElement('canvas')
  canvas.width = src.width
  canvas.height = src.height
  const ctx = canvas.getContext('2d')
  ctx.drawImage(src, 0, 0)
  ctx.globalCompositeOperation = 'source-atop'
  ctx.globalAlpha = CRYSTAL_WASH
  ctx.fillStyle = C.crystal
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.globalCompositeOperation = 'source-over'
  ctx.globalAlpha = 1
  applyForestFilmGrainToCanvas(canvas, CRYSTAL_GRAIN_SEED + crystal.seed)
  k.loadSprite(crystal.sprite, canvas, { singular: true, filter: 'linear' })
}
//
// A glowing stone over the dark: its glow, then itself (lit by itself).
//
function drawCrystal(inst, crystal, breath) {
  const k = inst.k
  Glow.drawGlow(k, crystal.x, crystal.y, CRYSTAL_GLOW_R, inst.glow, CRYSTAL_GLOW * breath)
  k.drawSprite({ sprite: crystal.sprite, pos: k.vec2(crystal.x, crystal.y), anchor: 'center', height: crystal.h, width: crystal.h * Atlas.widthAt(crystal.name, 1), opacity: CRYSTAL_SHOWN })
}
//
// Whether all of it lies out of sight.
//
function isOutOfView(inst) {
  const view = inst.getView()
  return inst.x2 + CULL_PAD < view.left || inst.x1 - CULL_PAD > view.right || inst.y - CULL_PAD > view.bottom || inst.y + CULL_PAD < view.top
}
