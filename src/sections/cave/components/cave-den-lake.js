import * as Lake from '../../../components/lake.js'
import * as Water from '../../../components/water.js'
import { CAVE_CFG } from '../cfg.js'
import * as CaveLake from '../utils/cave-lake.js'
import * as Layout from '../utils/cave-layout.js'
import * as Platform from '../utils/cave-platform.js'
import * as Pool from '../utils/cave-pool.js'
import * as Atlas from '../utils/cave-atlas.js'
import * as Sand from '../utils/cave-sand.js'
//
// The small lake of the last hall (Layout.DEN_LAKE): the cave's own water
// (components/water.js in the big lake's colours) between its two banks,
// too deep to wade, a little sand with pebbles and a few tufts of the big lake's
// grass on its bed, water striders on it (cave-strider.js). The flies of the muddy pool
// by it carry the hero over (Layout.FLY_SWARMS).
//
const W = CAVE_CFG.water
const WATER_KEY = 'cave0-den-lake'
const SAND_SPRITE = 'cave0-den-lake-sand-v1'
const SAND_LOOK = { h: 5, drift: 2, driftLen: 54, ripple: 0.8, rippleLen: 11, steep: 1.2, under: 1 }
const SAND_UNDER_WATER = 3
const SAND_SEED = 9211
const SAND_GRAIN_SEED = 9217
const PEBBLES = { count: 12, h: 4, range: 6, pad: 18 }
const ALGAE = [{ t: 0.2, kind: 'grass' }, { t: 0.36, kind: 'grass' }, { t: 0.63, kind: 'grass' }, { t: 0.81, kind: 'grass' }]
const BANK_LOOK = 60
const WET = 2
const SHORE = 0
const LIP = 4
//
// How far down under its surface it reaches at the most (px).
//
const DEEP = 160
const bakedFor = new WeakMap()

/**
 * Creates the lake.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @returns {Object} Den lake inst
 */
export function create(cfg) {
  const { k } = cfg
  const spot = Layout.DEN_LAKE
  const floor = Layout.PLATFORMS.find(p => p.id === spot.on)
  const columns = Pool.runAround(Pool.columnsUnder(spot.x1 - BANK_LOOK, spot.x2 + BANK_LOOK, spot.level, WET, SHORE, LIP), (spot.x1 + spot.x2) / 2)
  const waveX1 = columns[0].x
  const waveX2 = columns[columns.length - 1].x + 1
  const water = Water.create({ k, key: WATER_KEY, columns, surfaceY: spot.level, waveX1, waveX2, palette: { water: W.water, paint: W.paint }, tune: W.tune })
  const look = { ...SAND_LOOK, least: spot.level + SAND_UNDER_WATER }
  const bedAt = x => Platform.surfaceAt(floor, x)
  const sand = bakedFor.get(k) ?? Pool.bakeSand(k, { sprite: SAND_SPRITE, seed: SAND_SEED, grainSeed: SAND_GRAIN_SEED, look, bedAt, x1: water.x1, x2: water.x2 - 1, level: spot.level, pebbles: { ...PEBBLES, names: Atlas.SOIL_STONES } })
  bakedFor.set(k, sand)
  return {
    k,
    water,
    waveX1,
    waveX2,
    level: spot.level,
    sand,
    algae: Lake.createAlgaeField(k, { paint: W.paint, x1: water.x1, x2: water.x2, surfaceY: spot.level, rimAt: x => Sand.topAt(look, bedAt, x), bedAt, tufts: ALGAE })
  }
}

/**
 * Runs its water on.
 * @param {Object} inst - Den lake inst
 * @param {number} dt - Frame time (s)
 */
export function onUpdate(inst, dt) {
  Water.onUpdate(inst.water, dt)
}

/**
 * Whether a world point is in its water.
 * @param {number} x - World X
 * @param {number} y - World Y
 * @returns {boolean}
 */
export function holds(x, y) {
  const lake = Layout.DEN_LAKE
  return x > lake.x1 && x < lake.x2 && y > lake.level && y < lake.level + DEEP
}

/**
 * Something fell into it: a wave.
 * @param {Object} inst - Den lake inst
 * @param {number} x - World X
 * @param {number} strength - How hard (1: a full splash)
 */
export function splash(inst, x, strength) {
  CaveLake.disturb(inst, x, strength)
}

/**
 * Draws its bed's sand and grass (behind all that is in the water).
 * @param {Object} inst - Den lake inst
 * @param {{left: number, right: number, top: number, bottom: number}} view - Visible world rect
 */
export function onDrawBed(inst, view) {
  const { sand } = inst
  if (view.right < sand.x1 || view.left > sand.x2 || view.bottom < sand.y1 || view.top > sand.y2) return
  inst.k.drawSprite({ sprite: SAND_SPRITE, pos: inst.k.vec2(sand.x1, sand.y1) })
  Lake.drawAlgaeField(inst.k, inst.algae)
}

/**
 * Draws its water, its surface's highlights.
 * @param {Object} inst - Den lake inst
 * @param {{left: number, right: number, top: number, bottom: number}} view - Visible world rect
 */
export function onDraw(inst, view) {
  Water.onDraw(inst.water, view) && Water.onDrawHighlights(inst.water)
}
