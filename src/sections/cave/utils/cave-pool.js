import * as Water from '../../../components/water.js'
import { CAVE_CFG } from '../cfg.js'
import * as Layout from './cave-layout.js'
import * as Platform from './cave-platform.js'
//
// The water in the pocket past the chamber's crest (Layout.POCKET_POOL):
// the shared water (components/water.js) of the lake's own colours and
// springs, filling every column of the pocket whose soil's top lies under
// the pool's level (deeper than SHALLOW px: no film of water over the
// pocket's mouth), from that level down to the soil, BED_OVERLAP px into
// it so no gap shows under the soil's lumps. Its surface's springs run
// across all of it: the drops falling into it and the hero wading in it
// break it (disturb). It is shallow: the hero walks on its floor, the
// water over his feet (holds).
//
const COLORS = CAVE_CFG.water
const WATER_KEY = 'cave0-pool'
const SHALLOW = 1
const BED_OVERLAP = 4

/**
 * The pool on this k.
 * @param {Object} k - Kaplay instance
 * @returns {Object} Pool instance
 */
export function create(k) {
  const spec = Layout.POCKET_POOL
  const floor = Layout.PLATFORMS.find(p => p.id === spec.on)
  const columns = []
  for (let x = Math.floor(spec.x1); x <= spec.x2; x++) {
    const bed = Platform.surfaceAt(floor, x)
    bed - spec.level > SHALLOW && columns.push({ x, top: spec.level, y: bed + BED_OVERLAP })
  }
  const water = Water.create({
    k,
    key: WATER_KEY,
    columns,
    surfaceY: spec.level,
    waveX1: columns[0].x,
    waveX2: columns[columns.length - 1].x + 1,
    palette: { water: COLORS.water, paint: COLORS.paint },
    tune: COLORS.tune
  })
  return { k, water, x1: water.x1, x2: water.x2, level: spec.level, floor }
}

/**
 * Runs the surface's springs on by this frame's time.
 * @param {Object} inst - Pool instance
 */
export function onUpdate(inst) {
  Water.onUpdate(inst.water)
}

/**
 * Something broke the surface at a world X: the water there is pushed
 * down and the waves run off from it.
 * @param {Object} inst - Pool instance
 * @param {number} x - World X
 * @param {number} strength - How hard (1: a full splash)
 */
export function disturb(inst, x, strength) {
  x >= inst.x1 && x < inst.x2 && Water.disturb(inst.water, x, strength)
}

/**
 * Whether a point lies in the water (a foot wading in it).
 * @param {Object} inst - Pool instance
 * @param {number} x - World X
 * @param {number} y - World Y
 * @returns {boolean}
 */
export function holds(inst, x, y) {
  return x >= inst.x1 && x < inst.x2 && y > Water.surfaceAt(inst.water, x)
}

/**
 * The surface at a world X this moment (where a drop meets it).
 * @param {Object} inst - Pool instance
 * @param {number} x - World X
 * @returns {number} World Y
 */
export function surfaceAt(inst, x) {
  return Water.surfaceAt(inst.water, x)
}

/**
 * Draws the water (its band and body), then the surface's highlights.
 * @param {Object} inst - Pool instance
 * @param {{left: number, right: number}} view - Visible world rect
 */
export function onDraw(inst, view) {
  Water.onDraw(inst.water, view) && Water.onDrawHighlights(inst.water)
}
