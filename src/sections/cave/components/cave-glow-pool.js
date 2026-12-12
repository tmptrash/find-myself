import { getRGB } from '../../../utils/helper.js'
import * as Lake from '../../../components/lake.js'
import * as Water from '../../../components/water.js'
import { CAVE_CFG } from '../cfg.js'
import * as Glow from '../utils/cave-glow.js'
import * as Layout from '../utils/cave-layout.js'
import * as Platform from '../utils/cave-platform.js'
import * as Pool from '../utils/cave-pool.js'
import * as Sand from '../utils/cave-sand.js'
//
// The glowing pool in the depths' floor (Layout.GLOW_POOL): a shallow
// bowl of the cave's own water — the big lake's, its colours and its
// look (the shared water of components/water.js) — that glows: the last
// light before the dark of the passage and the stakes' hall. Its water
// lies where the bowl's soil is under its surface, the one run of such
// columns round its middle (looked for BANK_LOOK px either side of it:
// Pool.columnsUnder), so it meets the soil at both banks, thinning out to
// nothing there. Its surface's springs run across all of it: the hero's
// steps, a woodlouse coming into it and the drops falling into it rock
// it (disturb). On its bed lies a little sand (cave-sand.js, of
// SAND_LOOK; its top SAND_UNDER_WATER px under the surface at the most;
// baked once per live k: Pool.bakeSand), and in it grow small tufts of
// the lake's grass (ALGAE): drawn behind the hero (onDrawBed), under the
// water. What of the hero goes into its banks' soil under its surface is
// hidden (drawBank: Pool.bankUnder).
//
// Over the dark it glows (onDrawGlow): soft glows of `glow` along it,
// GLOWS of them, GLOW_R px round, GLOW_ALPHA strong, breathing GLOW_BREATH
// of that at GLOW_HZ, flat on the water (GLOW_FLAT); and it lights the
// cave round it — its lamp in the level's dark (lampOf: REACH px round,
// POWER strong, flickering FLICKER). The drop gathering on the stalactite
// over it glows of it too (dripLampOf: a small lamp DRIP_REACH px round,
// DRIP_POWER strong, flickering DRIP_FLICKER): the stalactite's tip is
// seen in the dark.
//
const C = CAVE_CFG.glowPool
const W = CAVE_CFG.water
const WATER_KEY = 'cave0-glow-pool'
const BANK_LOOK = 160
const SAND_SPRITE = 'cave0-glow-pool-sand-v1'
const SAND_LOOK = { h: 4, drift: 2, driftLen: 48, ripple: 0.7, rippleLen: 10, steep: 1.2, under: 1 }
const SAND_UNDER_WATER = 3
const SAND_SEED = 7790
const SAND_GRAIN_SEED = 7796
const ALGAE = [{ t: 0.2, kind: 'grass' }, { t: 0.46, kind: 'grass' }, { t: 0.74, kind: 'grass' }]
const GLOWS = 4
const GLOW_R = 78
const GLOW_ALPHA = 0.3
const GLOW_BREATH = 0.25
const GLOW_HZ = 0.35
const GLOW_FLAT = 0.5
const REACH = 380
const POWER = 1.5
const FLICKER = 0.08
const DRIP_REACH = 120
const DRIP_POWER = 0.9
const DRIP_FLICKER = 0.12
const CULL_PAD = 120
const HALF = 0.5
const TAU = Math.PI * 2
const bakedFor = new WeakMap()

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
  const columns = runAround(Pool.columnsUnder(spot.x - BANK_LOOK, spot.x + BANK_LOOK, spot.y), spot.x)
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
  const sand = bakedFor.get(k) ?? Pool.bakeSand(k, { sprite: SAND_SPRITE, seed: SAND_SEED, grainSeed: SAND_GRAIN_SEED, look, bedAt, x1: water.x1, x2: water.x2 - 1, level: spot.y })
  bakedFor.set(k, sand)
  const algae = Lake.createAlgaeField(k, { paint: W.paint, x1: water.x1, x2: water.x2, surfaceY: spot.y, bedAt: x => Sand.topAt(look, bedAt, x), tufts: ALGAE })
  Glow.create(k)
  return { k, water, x1: water.x1, x2: water.x2, y: spot.y, sand, algae, bank: Pool.bankUnder(k, water.x1, water.x2, spot.y), getView: cfg.getView, glow: getRGB(k, C.glow), time: 0 }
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
 * Its surface at a world X this moment.
 * @param {Object} inst - Glow pool inst
 * @param {number} x - World X
 * @returns {number} World Y
 */
export function surfaceAt(inst, x) {
  return Water.surfaceAt(inst.water, x)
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
  const breath = 1 - GLOW_BREATH * (HALF + HALF * Math.sin(inst.time * GLOW_HZ * TAU))
  for (let i = 0; i < GLOWS; i++) {
    const x = inst.x1 + (inst.x2 - inst.x1) * (i + HALF) / GLOWS
    Glow.drawGlow(inst.k, x, inst.y, GLOW_R, inst.glow, GLOW_ALPHA * breath, GLOW_FLAT)
  }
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
// Whether all of it lies out of sight.
//
function isOutOfView(inst) {
  const view = inst.getView()
  return inst.x2 + CULL_PAD < view.left || inst.x1 - CULL_PAD > view.right || inst.y - CULL_PAD > view.bottom || inst.y + CULL_PAD < view.top
}
