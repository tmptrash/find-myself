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
// the soil over it as a body STONE_VEIN px tall that spreads out to the
// sides — each side its own way: out to STONE_SPREAD times the join's half
// width, widest STONE_SPREAD_AT of the way up (eased out to there), drawn
// in over its top STONE_CAP px to a blunt point (its width falling off as
// the way up there to the power STONE_CAP_POW: rounded off as a dome, its
// top lay flat), so its top slants —, kept STONE_IN px
// inside the soil (never narrower than where the stalactite meets it),
// wandering up to STONE_WANDER px either way (over STONE_WANDER_LEN px),
// its sides bulging in lobes by up to STONE_LOBE px (over STONE_LOBE_LEN
// px), lumpy by up to STONE_LUMP px (over STONE_LUMP_LEN px), then cut
// into flat facets as a broken rock's sides are (no smooth curve: a corner
// every STONE_FACET..+RANGE rows up either side, pushed out by
// STONE_JAG_MIN..1 of STONE_JAG px — or in, STONE_IN_SHARE of the time —
// as much less as the stone is narrower there than at its widest (its
// stalactite's tip all but straight): sharp, straight between) and
// ragged by up to STONE_RAG px (over STONE_RAG_LEN px: no ruler line,
// never under STONE_LEAST_W px wide) — filled with the middles of the
// cave's stones laid in courses like a dry wall (STONE_CROP of each cut
// off round: none of their rounded edges; STONE_TILE px wide, each course
// STONE_STACK of a stone's height under the last, every other one shifted
// half a stone), washed in `crystal` (CRYSTAL_WASH), rounded by a shade
// down its sides over that (`stoneShade`, STONE_SHADE strong), lit from below
// as the pool under it lights it (LIGHT: `crystal` over its lower part, up
// to `lit` of its height from its foot, `litAlpha` strong at its foot; a
// soft highlight round its body's middle `glossAt` down it, `gloss` of its
// width round, `glossAlpha`; `stoneShade` over its upper part, down to
// `dark` of its height from its top, `darkAlpha` at its top: brightest at
// its foot, dimmest at its top), edged STONE_EDGE px in `stoneEdge` and
// lit up, whole over the dark (no see-through
// stone: baked STONE_BAKE times finer, once per live k, grained). Soil lies
// over its body in the rock (soilPatches: PATCHES.count patches of it,
// `r`..+`range` px round, lumpy by `lump` of that over `sides` points round,
// from over its top (`over` of a patch's radius) down `down` of its
// body's height to where its stalactite meets the soil — more and bigger
// of them high up, the way down to the power `skew`, shrinking to `small`
// of their size): the stone cut away there, so the cave's own soil drawn
// under it shows through — its look, and as dark as all the soil round it
// is in the dark (painted on the stone over the dark, they glowed brown,
// no soil; cut with a see-through fill, the stone stayed in them as a grey
// veil) — `stoneEdge` round each on the stone (PATCH_EDGE px). Round its
// body it breaks up into smaller stones in rings round it (CRYSTAL_RINGS:
// `count` of each in the soil, strewn all round it — overSpots: off a
// point of its sides or top, from CRYSTALS_FROM of its rows up, straight
// away from its middle, `out` px and up to `reach` px more, more of them
// near it, the way out to the power `skew`; past HUG px from its edge the
// way out stretched or shrunk round it as SPREAD says — each of its
// `waves` (times round, weight, phase) swelling and thinning it, up to
// `amp` of it either way all told, and each stone `jitter` of it more or
// less on its own: the rings' outer edge no round line but torn, some
// stones far out into the soil, some close in), each CRYSTAL_H..+RANGE px
// tall, `size` of that in its ring and out at `reach` CRYSTAL_FAR_SHRINK
// of that smaller — every one wholly inside
// the soil, CRYSTAL_IN px of it round the stone at the least on every row
// it covers (none under CRYSTAL_LEAST px), none within CRYSTAL_GAP px of
// the big stone nor within the gap of its own spot of another (seen
// through one another, their overlaps showed) — its ring's `gap`, from
// the first px at its inner edge to the second at its outer (close by it
// they lie close together, the farther out the farther apart), and that
// as much as CLUSTER has it round the stone there: its `waves` (times
// round, weight, phase) between none of it (stones all but touching) and
// all of it — some stretches of a ring packed close, some loose — any of the cave's rocks, rounded by the big stone's shade,
// washed in `crystal` (CRYSTAL_WASH) and lit up, whole over the dark
// (baked once per live k, grained), a glow round each
// (CRYSTAL_GLOW_R px, CRYSTAL_GLOW strong) — the farther out from the big
// stone the dimmer, it and its glow (its ring's `bright`: how much of it
// shows at the ring's inner edge, then at its outer — the outer ring
// fainter still; none of them lies over another, so nothing shows through
// twice); soft glows down the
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
const STONE_VEIN = 130
const STONE_SPREAD = [2.5, 3.1]
const STONE_SPREAD_AT = [0.5, 0.62]
const STONE_CAP = [38, 58]
const STONE_CAP_POW = 1.6
const STONE_IN = 3
const STONE_WANDER = 6
const STONE_WANDER_LEN = 26
const STONE_WANDER_SEED = 7841
const STONE_LUMP = 6
const STONE_LUMP_LEN = 11
const STONE_LOBE = 13
const STONE_LOBE_LEN = 34
const STONE_LUMP_SEED = 7851
const STONE_FACET = 3
const STONE_FACET_RANGE = 8
const STONE_JAG = 10
const STONE_JAG_MIN = 0.2
const STONE_IN_SHARE = 0.5
const STONE_FACET_SEED = 7853
const STONE_RAG = 2
const STONE_RAG_LEN = 2
const STONE_RAG_SEED = 7843
const STONE_LEAST_W = 1
const STONE_CROP = 0.2
const STONE_TILE = 34
const STONE_STACK = 0.75
const STONE_SHADE = 0.6
const LIGHT = { lit: 0.5, litAlpha: 0.45, glossAt: 0.6, gloss: 0.3, glossAlpha: 0.4, dark: 0.7, darkAlpha: 0.85 }
const STONE_EDGE = 1
const STONE_BAKE = 2
const STONE_SEED = 7846
const STONE_GRAIN_SEED = 7848
const PATCHES = { count: 13, r: 6, range: 12, lump: 0.22, sides: 18, over: 0.4, down: 0.6, skew: 2.2, small: 0.35, seed: 7857 }
const PATCH_EDGE = 0.8
const STONE_SPRITE = 'cave0-glow-stalactite'
const STONE_LOOK = 160
const TRANSPARENT = '00'
const BYTE_MAX = 255
const HEX = 16
const HEX_DIGITS = 2
const HEX_PAD = '0'
const CRYSTAL_RINGS = [
  { count: 40, out: 2, reach: 26, skew: 1.4, gap: [0, 3], bright: [1, 0.55], size: 1, seed: 7834 },
  { count: 54, out: 28, reach: 26, skew: 1, gap: [1, 4], bright: [0.35, 0.18], size: 0.75, seed: 7839 },
  { count: 56, out: 54, reach: 34, skew: 1, gap: [2, 7], bright: [0.16, 0.06], size: 0.6, seed: 7841 }
]
const CLUSTER = { waves: [[3, 0.6, 0.7], [7, 0.4, 3.3]] }
const HUG = 28
const SPREAD = { amp: 0.85, jitter: 0.4, waves: [[2, 0.4, 1.3], [3, 0.3, 4.1], [5, 0.2, 2.2], [8, 0.1, 5]] }
const CRYSTALS_FROM = 0.4
const CRYSTAL_TRIES = 60
const CRYSTAL_IN = 1
const CRYSTAL_GAP = 1
const CRYSTAL_LEAST = 6
const CRYSTAL_H = 18
const CRYSTAL_H_RANGE = 12
const CRYSTAL_FAR_SHRINK = 0.45
const CRYSTAL_WASH = 0.45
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
  const crystals = layCrystals(k, stone)
  const glowBox = glowBoxOf(water, spot.y, stone, crystals)
  return { k, water, x1: water.x1, x2: water.x2, y: spot.y, sand, algae, bank: Pool.bankUnder(k, water.x1, water.x2, spot.y), getView: cfg.getView, glow: getRGB(k, C.glow), time: 0, tip, stone, crystals, glowBox }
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
  k.drawSprite({ sprite: STONE_SPRITE, pos: k.vec2(stone.x, stone.y), width: stone.w, height: stone.h })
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
  const joinY = rows[rows.length - 1].y
  addVein(rows)
  const last = rows[rows.length - 1]
  const x1 = Math.floor(Math.min(...rows.map(row => row.x1)))
  const x2 = Math.ceil(Math.max(...rows.map(row => row.x2)))
  const stone = { rows, joinY, x: x1, y: last.y, w: x2 - x1, h: rows[0].y + 1 - last.y, top: { x: (last.x1 + last.x2) * HALF, y: last.y } }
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
// One row's soil round x (`look` px either way at the most); null where
// x is out of the soil.
//
function soilSpan(x, y, look = EDGE_LOOK) {
  if (!Surface.isSoil(x, y)) return null
  let a = x
  let b = x
  while (a > x - look && Surface.isSoil(a - 1, y)) a--
  while (b < x + look && Surface.isSoil(b + 1, y)) b++
  return { x1: a, x2: b + 1 }
}
//
// The stone on up into the soil over the stalactite (see STONE_VEIN): from
// the stalactite's width where it meets that soil each side spreading out
// its own way (STONE_SPREAD, STONE_SPREAD_AT), in lobes and lumps, and
// rounded in over its top (STONE_CAP), wandering from side to side, kept
// inside the soil (STONE_IN) — then every row's sides roughened.
//
function addVein(rows) {
  const join = rows[rows.length - 1]
  const mid = (join.x1 + join.x2) * HALF
  const half = (join.x2 - join.x1) * HALF
  for (let i = 1; i <= STONE_VEIN; i++) {
    const u = i / STONE_VEIN
    const x = mid + (noise1(i / STONE_WANDER_LEN, STONE_WANDER_SEED) * 2 - 1) * STONE_WANDER * u
    const row = { y: join.y - i, x1: x - sideOf(half, u, i, 0), x2: x + sideOf(half, u, i, 1) }
    keepInSoil(row, x, join)
    row.x2 - row.x1 >= STONE_LEAST_W && rows.push(row)
  }
  const rng = createSeededRandom(STONE_FACET_SEED)
  const widest = Math.max(...rows.map(row => row.x2 - row.x1))
  facet(rows, 'x1', -1, rng, widest)
  facet(rows, 'x2', 1, rng, widest)
  rows.forEach(roughen)
}
//
// One side of the stone (`key` its rows' edge, `out` the way out) cut into
// flat facets (see STONE_FACET): corners up it at uneven steps, each moved
// out or in (the less where it is narrower than its `widest`), the rows
// between laid straight from one to the next; its tip and its top stay
// where they are.
//
function facet(rows, key, out, rng, widest) {
  const last = rows.length - 1
  let from = 0
  let fromX = rows[0][key]
  while (from < last) {
    const to = Math.min(last, from + STONE_FACET + Math.floor(rng() * STONE_FACET_RANGE))
    const way = rng() < STONE_IN_SHARE ? -1 : 1
    const jag = way * (STONE_JAG_MIN + rng() * (1 - STONE_JAG_MIN)) * STONE_JAG * (rows[to].x2 - rows[to].x1) / widest
    const toX = rows[to][key] + (to < last ? out * jag : 0)
    for (let i = from + 1; i <= to; i++) rows[i][key] = fromX + (toX - fromX) * (i - from) / (to - from)
    from = to
    fromX = toX
  }
}
//
// How far one side of the stone's body reaches out from its middle `u` of
// the way up (row i): from the join's half width out to STONE_SPREAD of
// it, eased out to its widest at STONE_SPREAD_AT, then held there, in
// lobes (STONE_LOBE) and lumps (STONE_LUMP), drawn in over the top
// STONE_CAP rows of that side (see STONE_CAP_POW).
//
function sideOf(half, u, i, side) {
  const t = Math.min(1, u / STONE_SPREAD_AT[side])
  const ease = t * t * (3 - 2 * t)
  const lobe = (noise1(i / STONE_LOBE_LEN, STONE_LUMP_SEED + side) * 2 - 1) * STONE_LOBE
  const lump = (noise1(i / STONE_LUMP_LEN, STONE_LUMP_SEED + side + 2) * 2 - 1) * STONE_LUMP
  const cap = Math.max(0, (i - (STONE_VEIN - STONE_CAP[side])) / STONE_CAP[side])
  return Math.max(0, half * (1 + (STONE_SPREAD[side] - 1) * ease) + (lobe + lump) * ease) * (1 - Math.pow(cap, STONE_CAP_POW))
}
//
// A row of the stone's body cut back to STONE_IN px inside the soil's span
// round its middle (STONE_LOOK px either way at the most) — never narrower
// than the row where the stalactite meets the soil (`join`: a step in at
// the meeting showed).
//
function keepInSoil(row, x, join) {
  const run = soilSpan(Math.round(x), row.y, STONE_LOOK)
  if (!run) return
  row.x1 = Math.min(Math.max(row.x1, run.x1 + STONE_IN), Math.max(row.x1, join.x1))
  row.x2 = Math.max(Math.min(row.x2, run.x2 - STONE_IN), Math.min(row.x2, join.x2))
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
// The stone's picture (see STONE_CROP): the cave's stones' middles laid
// over its rect, cut to its outline, shaded round, edged, washed in
// `crystal`, grained.
//
function bakeStone(k, stone) {
  const s = STONE_BAKE
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(stone.w * s)
  canvas.height = Math.ceil(stone.h * s)
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = C.stoneShade
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  stackStones(ctx, canvas, s)
  const outline = stonePath(stone, s)
  ctx.globalCompositeOperation = 'destination-in'
  ctx.fill(outline)
  ctx.globalCompositeOperation = 'source-atop'
  ctx.globalAlpha = CRYSTAL_WASH
  ctx.fillStyle = C.crystal
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.globalAlpha = STONE_SHADE
  stone.rows.forEach(row => shadeRow(ctx, stone, row, s))
  lightStone(ctx, canvas, stone, s)
  ctx.globalAlpha = 1
  ctx.lineWidth = STONE_EDGE * s * 2
  ctx.strokeStyle = C.stoneEdge
  ctx.stroke(outline)
  const patches = soilPatches(stone, s)
  ctx.globalCompositeOperation = 'destination-out'
  ctx.fillStyle = C.stoneEdge
  patches.forEach(patch => ctx.fill(patch))
  ctx.globalCompositeOperation = 'source-atop'
  ctx.lineWidth = PATCH_EDGE * s * 2
  patches.forEach(patch => ctx.stroke(patch))
  ctx.globalCompositeOperation = 'source-over'
  applyForestFilmGrainToCanvas(canvas, STONE_GRAIN_SEED)
  k.loadSprite(STONE_SPRITE, canvas, { singular: true, filter: 'linear' })
}
//
// The soil's patches over the stone (see PATCHES) as paths on its picture
// (`s` picture px a world px): each a lumpy round about a spot of its body
// in the rock, under its top on its own row's span.
//
function soilPatches(stone, s) {
  const o = PATCHES
  const rng = createSeededRandom(o.seed)
  const span = (stone.joinY - stone.y) * o.down
  const patches = []
  for (let i = 0; i < o.count; i++) {
    const down = Math.pow(rng(), o.skew)
    const size = (o.r + rng() * o.range) * (1 - (1 - o.small) * down)
    const y = stone.y - size * o.over + down * (span + size * o.over)
    const row = stone.rows.find(r => r.y === Math.round(Math.max(y, stone.y))) ?? stone.rows[stone.rows.length - 1]
    const x = row.x1 + rng() * (row.x2 - row.x1)
    patches.push(lumpPath(rng, (x - stone.x) * s, (y - stone.y) * s, size * s, o))
  }
  return patches
}
//
// A lumpy round (`o.sides` points, each `o.lump` of r in or out) about
// (x, y) on a picture.
//
function lumpPath(rng, x, y, r, o) {
  const path = new Path2D()
  for (let i = 0; i < o.sides; i++) {
    const a = TAU * i / o.sides
    const d = r * (1 + (rng() * 2 - 1) * o.lump)
    i ? path.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d) : path.moveTo(x + Math.cos(a) * d, y + Math.sin(a) * d)
  }
  path.closePath()
  return path
}
//
// The stone lit from below (see LIGHT) on its picture (`s` picture px a
// world px; the canvas set to source-atop): bright up from its foot, a
// soft highlight round its body's middle, in shade down from its top.
//
function lightStone(ctx, canvas, stone, s) {
  const h = canvas.height
  const body = Math.max(...stone.rows.map(row => row.x2 - row.x1)) * s
  ctx.globalAlpha = 1
  ctx.fillStyle = fade(ctx, 0, h, h - h * LIGHT.lit, C.crystal, LIGHT.litAlpha)
  ctx.fillRect(0, 0, canvas.width, h)
  const gx = (stone.top.x - stone.x) * s
  const gy = h * LIGHT.glossAt
  const gloss = ctx.createRadialGradient(gx, gy, 0, gx, gy, body * LIGHT.gloss)
  gloss.addColorStop(0, C.crystal + alphaHex(LIGHT.glossAlpha))
  gloss.addColorStop(1, C.crystal + TRANSPARENT)
  ctx.fillStyle = gloss
  ctx.fillRect(0, 0, canvas.width, h)
  ctx.fillStyle = fade(ctx, 0, 0, h * LIGHT.dark, C.stoneShade, LIGHT.darkAlpha)
  ctx.fillRect(0, 0, canvas.width, h)
}
//
// A colour `alpha` strong at y1 fading to nothing at y2 (straight down or
// up the picture).
//
function fade(ctx, x, y1, y2, color, alpha) {
  const g = ctx.createLinearGradient(x, y1, x, y2)
  g.addColorStop(0, color + alphaHex(alpha))
  g.addColorStop(1, color + TRANSPARENT)
  return g
}
//
// An alpha (0 … 1) as the two hex digits a '#rrggbb' colour takes after it.
//
function alphaHex(alpha) {
  return Math.round(alpha * BYTE_MAX).toString(HEX).padStart(HEX_DIGITS, HEX_PAD)
}
//
// The middles of the cave's stones (STONE_CROP of each cut off round) laid
// in courses over the picture (`s` picture px a world px; its stone's
// deep shade under them, so no chink shows through) like a dry wall:
// each STONE_TILE px wide, STONE_STACK of that after the last in its
// course, each course from its top STONE_STACK of its lowest stone's
// height under the last (overlapping: no seam runs straight), every
// other one shifted half a stone.
//
function stackStones(ctx, canvas, s) {
  const rng = createSeededRandom(STONE_SEED)
  const tile = STONE_TILE * s
  for (let y = 0, course = 0; y < canvas.height; course++) {
    let lowest = Infinity
    for (let x = -(course % 2) * tile * HALF; x < canvas.width; x += tile * STONE_STACK) {
      const src = Atlas.piece(Atlas.ROCKS[Math.floor(rng() * Atlas.ROCKS.length)])
      const sw = src.width * (1 - STONE_CROP * 2)
      const sh = src.height * (1 - STONE_CROP * 2)
      const h = tile * sh / sw
      ctx.drawImage(src, src.width * STONE_CROP, src.height * STONE_CROP, sw, sh, x, y, tile, h)
      lowest = Math.min(lowest, h)
    }
    y += lowest * STONE_STACK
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
  ctx.fillStyle = sideShade(ctx, x1, x2)
  ctx.fillRect(x1, (row.y - stone.y) * s, x2 - x1, s)
}
//
// `stoneShade` at both ends of a span, none at its middle.
//
function sideShade(ctx, x1, x2) {
  const shade = ctx.createLinearGradient(x1, 0, x2, 0)
  shade.addColorStop(0, C.stoneShade)
  shade.addColorStop(HALF, C.stoneShade + TRANSPARENT)
  shade.addColorStop(1, C.stoneShade)
  return shade
}
//
// The smaller glowing stones in the soil round the stalactite's stone, ring
// by ring (see CRYSTAL_RINGS): one at each spot found for it, as long as
// it keeps clear of the big stone and of those laid before it; their
// pictures baked once per live k.
//
function layCrystals(k, stone) {
  const rng = createSeededRandom(CRYSTAL_SEED)
  const names = Atlas.ROCKS
  const crystals = []
  CRYSTAL_RINGS.forEach(ring => {
    const spots = overSpots(stone, ring)
    const most = crystals.length + ring.count
    for (let i = 0; i < spots.length && crystals.length < most; i++) {
      const crystal = crystalAt(rng, names, stone.top, spots[i], crystals.length, ring)
      const gap = (ring.gap[0] + (ring.gap[1] - ring.gap[0]) * spots[i].r) * looseAt(spots[i].a)
      crystal && isClear(crystal, crystals, stone, gap) && crystals.push(crystal)
    }
  })
  crystalsFor.has(k) || crystals.forEach(crystal => bakeCrystal(k, crystal))
  crystalsFor.add(k)
  return crystals
}
//
// Where the stones of a ring round the stalactite's stone may lie (see
// CRYSTAL_RINGS): spots off its sides and top, each `up` px over its top
// (negative: under it), `dx` px across from it, `r` of the way across the
// ring and `a` round from its middle — more than are needed, tried in
// turn.
//
function overSpots(stone, o) {
  const rng = createSeededRandom(o.seed)
  const rows = stone.rows
  const first = Math.floor(rows.length * CRYSTALS_FROM)
  const mid = { x: stone.top.x, y: (rows[first].y + stone.top.y) * HALF }
  const spots = []
  for (let n = 0; n < o.count * CRYSTAL_TRIES; n++) {
    const row = rows[first + Math.floor(rng() * (rows.length - first))]
    const ex = rng() < HALF ? row.x1 : row.x2
    const away = Math.hypot(ex - mid.x, row.y - mid.y) || 1
    const r = Math.pow(rng(), o.skew)
    const a = Math.atan2(row.y - mid.y, ex - mid.x)
    const d = torn(o.out + r * o.reach, a, rng)
    spots.push({ up: stone.top.y - (row.y + (row.y - mid.y) / away * d), dx: ex + (ex - mid.x) / away * d - stone.top.x, r, a })
  }
  return spots
}
//
// A way out from the stalactite's stone `d` px long, `a` round from its
// middle, torn (see SPREAD): past HUG px stretched or shrunk by the waves
// round it there and by a stone's own jitter.
//
function torn(d, a, rng) {
  if (d <= HUG) return d
  const wave = SPREAD.waves.reduce((sum, [times, weight, phase]) => sum + weight * Math.sin(times * a + phase), 0)
  return HUG + (d - HUG) * Math.max(0, 1 + SPREAD.amp * wave) * (1 + SPREAD.jitter * (rng() * 2 - 1))
}
//
// How loose the stones lie `a` round the stalactite's stone (see CLUSTER):
// 0 packed close … 1 as loose as their ring has them.
//
function looseAt(a) {
  const wave = CLUSTER.waves.reduce((sum, [times, weight, phase]) => sum + weight * Math.sin(times * a + phase), 0)
  return Math.max(0, Math.min(1, HALF + HALF * wave))
}
//
// Whether a stone round the stalactite's stone keeps CRYSTAL_GAP px clear
// of it and `gap` px clear of every one laid before it (their boxes).
//
function isClear(crystal, laid, stone, gap) {
  const near = crystalBox(crystal, gap)
  if (laid.some(other => overlaps(near, crystalBox(other, 0)))) return false
  const box = crystalBox(crystal, CRYSTAL_GAP)
  return stone.rows.every(row => row.y < box.y1 || row.y > box.y2 || row.x2 < box.x1 || row.x1 > box.x2)
}
function crystalBox(crystal, pad) {
  const half = crystal.h * Atlas.widthAt(crystal.name, 1) * HALF + pad
  return { x1: crystal.x - half, x2: crystal.x + half, y1: crystal.y - crystal.h * HALF - pad, y2: crystal.y + crystal.h * HALF + pad }
}
function overlaps(a, b) {
  return a.x1 < b.x2 && a.x2 > b.x1 && a.y1 < b.y2 && a.y2 > b.y1
}
//
// The world box round the pool's glow: its water, the stalactite's stone
// and the stones round it (so the stone is drawn while it alone shows).
//
function glowBoxOf(water, y, stone, crystals) {
  const boxes = crystals.map(crystal => crystalBox(crystal, 0))
  return {
    x1: Math.min(water.x1, stone.x, ...boxes.map(box => box.x1)),
    x2: Math.max(water.x2, stone.x + stone.w, ...boxes.map(box => box.x2)),
    y1: Math.min(stone.y, ...boxes.map(box => box.y1)),
    y2: y
  }
}
//
// A stone of a ring at its spot round the big stone's top (`top`), its
// ring's `size`, smaller out at its outer edge (CRYSTAL_FAR_SHRINK), as
// bright as its spot in it is (its `bright`), wholly inside the soil there
// (see CRYSTAL_IN): as big as the soil's span on every row it covers lets
// it be, kept by its spot; null where it would be smaller than
// CRYSTAL_LEAST.
//
function crystalAt(rng, names, top, spot, i, ring) {
  const name = names[Math.floor(rng() * names.length)]
  const wide = Atlas.widthAt(name, 1)
  const y = top.y - spot.up
  const cx = top.x + spot.dx
  const want = (CRYSTAL_H + rng() * CRYSTAL_H_RANGE) * ring.size * (1 - CRYSTAL_FAR_SHRINK * spot.r)
  const run = soilRun(cx, y, want)
  const h = run ? Math.min(want, (run.x2 - run.x1 - CRYSTAL_IN * 2) / wide) : 0
  if (h < CRYSTAL_LEAST) return null
  const lo = run.x1 + CRYSTAL_IN + h * wide * HALF
  const hi = run.x2 - CRYSTAL_IN - h * wide * HALF
  const x = Math.max(lo, Math.min(hi, cx))
  return { x, y, h, name, seed: i, sprite: `${CRYSTAL_SPRITE}-${i}`, bright: ring.bright[0] + (ring.bright[1] - ring.bright[0]) * spot.r }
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
// A glowing stone's picture (see CRYSTAL_WASH): the stone rounded by the
// big stone's shade down its sides, washed in the pool's glow and lit up,
// grained.
//
function bakeCrystal(k, crystal) {
  const src = Atlas.piece(crystal.name)
  const canvas = document.createElement('canvas')
  canvas.width = src.width
  canvas.height = src.height
  const ctx = canvas.getContext('2d')
  ctx.drawImage(src, 0, 0)
  ctx.globalCompositeOperation = 'source-atop'
  ctx.globalAlpha = STONE_SHADE
  ctx.fillStyle = sideShade(ctx, 0, canvas.width)
  ctx.fillRect(0, 0, canvas.width, canvas.height)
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
  Glow.drawGlow(k, crystal.x, crystal.y, CRYSTAL_GLOW_R, inst.glow, CRYSTAL_GLOW * breath * crystal.bright)
  k.drawSprite({ sprite: crystal.sprite, pos: k.vec2(crystal.x, crystal.y), anchor: 'center', height: crystal.h, width: crystal.h * Atlas.widthAt(crystal.name, 1), opacity: crystal.bright })
}
//
// Whether all of its glow lies out of sight (see glowBoxOf).
//
function isOutOfView(inst) {
  const view = inst.getView()
  const box = inst.glowBox
  return box.x2 + CULL_PAD < view.left || box.x1 - CULL_PAD > view.right || box.y1 - CULL_PAD > view.bottom || box.y2 + CULL_PAD < view.top
}
