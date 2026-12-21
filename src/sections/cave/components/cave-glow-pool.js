import * as Water from '../../../components/water.js'
import { CAVE_CFG } from '../cfg.js'
import * as Atlas from '../utils/cave-atlas.js'
import * as Layout from '../utils/cave-layout.js'
import * as Platform from '../utils/cave-platform.js'
import * as Pool from '../utils/cave-pool.js'
//
// The pool in the depths' floor (Layout.GLOW_POOL): a shallow
// bowl of the cave's water — the big lake's look (the shared water of
// components/water.js, its depth as the lake's) tinted a deep red
// (CAVE_CFG.redPool). Its water
// lies where the bowl's soil is under its surface, the one run of such
// columns round its middle (looked for BANK_LOOK px either side of it:
// Pool.columnsUnder), so it meets the soil at both banks, thinning out to
// nothing there — its shallowest columns too (soil SHORE px or more under
// its surface: with the muddy pool's least, its banks' steep soil left a
// gap of air by the water's top corners, cut off upright), and its surface,
// drawn a few px thick, over the soil up to LIP px higher (on a gentle bank
// it ended short of the soil, cut off upright too) — reaching only
// WET px into the soil under it (no wet band over its banks' soil: its
// ends are not cut off square). Its surface's springs run across all of it: the hero's
// steps and a woodlouse coming into it rock it (disturb). On its bed lies a little sand (cave-sand.js, of
// SAND_LOOK; its top SAND_UNDER_WATER px under the surface at the most;
// baked once per live k: Pool.bakeSand) strewn with small pebbles (PEBBLES:
// any of the cave's stones, a few px tall) — nothing grows in it: drawn
// behind the hero (onDrawBed), under the water. What of the hero goes into its banks' soil under its surface is
// hidden (drawBank: Pool.bankUnder). Once the red stalk-eye is dead its
// red goes out of it (setClear): the same water again in the cave's own
// colours (CAVE_CFG.water, on the same springs), the one coming in over the
// other as the red fades.
//
const W = CAVE_CFG.water
const CLEAR_KEY = 'cave0-glow-pool-clear'
const RED = CAVE_CFG.redPool
const WATER_KEY = 'cave0-glow-pool'
const BANK_LOOK = 160
const WET = 2
const SHORE = 0
const LIP = 4
const SAND_SPRITE = 'cave0-glow-pool-sand-v1'
const SAND_LOOK = { h: 4, drift: 2, driftLen: 48, ripple: 0.7, rippleLen: 10, steep: 1.2, under: 1 }
const SAND_UNDER_WATER = 3
const SAND_SEED = 7790
const SAND_GRAIN_SEED = 7796
const PEBBLES = { count: 9, h: 4, range: 5, pad: 14 }
const bakedFor = new WeakMap()

/**
 * Creates the depths' pool on this k.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @returns {Object} Glow pool inst
 */
export function create(cfg) {
  const { k } = cfg
  const spot = Layout.GLOW_POOL
  const floor = Layout.PLATFORMS.find(p => p.id === spot.on)
  const columns = runAround(Pool.columnsUnder(spot.x - BANK_LOOK, spot.x + BANK_LOOK, spot.y, WET, SHORE, LIP), spot.x)
  const water = Water.create({
    k,
    key: WATER_KEY,
    columns,
    surfaceY: spot.y,
    waveX1: columns[0].x,
    waveX2: columns[columns.length - 1].x + 1,
    palette: { water: RED.water, paint: RED.paint },
    tune: W.tune
  })
  const clear = Water.create({ k, key: CLEAR_KEY, columns, surfaceY: spot.y, waveX1: water.wave.x1, waveX2: water.wave.x2, wave: water.wave, palette: { water: W.water, paint: W.paint }, tune: W.tune })
  const look = { ...SAND_LOOK, least: spot.y + SAND_UNDER_WATER }
  const bedAt = x => Platform.surfaceAt(floor, x)
  const pebbles = { ...PEBBLES, names: [...Atlas.ROCKS, ...Atlas.FIELD_STONES] }
  const sand = bakedFor.get(k) ?? Pool.bakeSand(k, { sprite: SAND_SPRITE, seed: SAND_SEED, grainSeed: SAND_GRAIN_SEED, look, bedAt, x1: water.x1, x2: water.x2 - 1, level: spot.y, pebbles })
  bakedFor.set(k, sand)
  return { k, water, clear, cleared: 0, x1: water.x1, x2: water.x2, y: spot.y, sand, bank: Pool.bankUnder(k, water.x1, water.x2, spot.y) }
}

/**
 * How far its red has gone out of it, the cave's ordinary water come in.
 * @param {Object} inst - Glow pool inst
 * @param {number} share - 0 (red) … 1 (ordinary water)
 */
export function setClear(inst, share) {
  inst.cleared = share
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
 * How deep under its surface a world point lies (px; 0 out of its water).
 * @param {Object} inst - Glow pool inst
 * @param {number} x - World X
 * @param {number} y - World Y
 * @returns {number}
 */
export function depthAt(inst, x, y) {
  return holds(inst, x, y) ? y - Water.surfaceAt(inst.water, x) : 0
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
 * Runs its water's springs on. Call once per frame.
 * @param {Object} inst - Glow pool inst
 * @param {number} dt - Frame time (s)
 */
export function onUpdate(inst, dt) {
  Water.onUpdate(inst.water, dt)
}

/**
 * Draws its bed's sand (behind the hero, under the water).
 * @param {Object} inst - Glow pool inst
 * @param {{left: number, right: number, top: number, bottom: number}} view - Visible world rect
 */
export function onDrawBed(inst, view) {
  const box = inst.sand
  if (view.right < box.x1 || view.left > box.x2 || view.bottom < box.y1 || view.top > box.y2) return
  inst.k.drawSprite({ sprite: SAND_SPRITE, pos: inst.k.vec2(box.x1, box.y1) })
}

/**
 * Draws its water (its band and body), then the surface's highlights: the
 * red, fading out as it clears, and the ordinary water coming in over it.
 * @param {Object} inst - Glow pool inst
 * @param {{left: number, right: number}} view - Visible world rect
 */
export function onDraw(inst, view) {
  const share = inst.cleared * inst.cleared * (3 - 2 * inst.cleared)
  share < 1 && Water.onDraw(inst.water, view, 1 - share) && Water.onDrawHighlights(inst.water)
  share > 0 && Water.onDraw(inst.clear, view, share) && Water.onDrawHighlights(inst.clear)
}

/**
 * Draws the soil of its banks under its surface: where the hero in it is
 * hidden.
 * @param {Object} inst - Glow pool inst
 */
export function drawBank(inst) {
  inst.k.drawPolygon(inst.bank)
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
