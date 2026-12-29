import * as Lake from '../../../components/lake.js'
import * as Water from '../../../components/water.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
import { CAVE_CFG } from '../cfg.js'
import * as Layout from './cave-layout.js'
import * as Ground from './cave-ground.js'
import * as LakeSand from './cave-lake-sand.js'
//
// The lake in the hall's floor: the shared water (components/water.js)
// filling the floor's bowl from the surface down to the bowl's own soil,
// so its edges run along both shores to the very bottom, and its surface
// ends exactly at the columns where the shores' soil comes up through it
// (found pixel by pixel, Ground.waterColumns). Swaying weeds of many
// heights stand all over its sandy floor (cave-lake-sand.js), drawn under
// the water.
//
const COLORS = CAVE_CFG.water
const PAINT = COLORS.paint
const WATER_KEY = 'cave0-lake'
//
// The water reaches this far under the bowl's top so no gap shows under
// the soil's lumps — but by the shores no more than it is deep there, so it
// thins out to nothing at its ends.
//
const BED_OVERLAP = 6
//
// What grows on the bed and sways: beds of weed BED..+BED_RANGE tufts wide,
// TUFT_GAP..+RANGE (shares of the lake's length) between tufts, bare stretches
// of BARE..+RANGE between the beds; TUFT_KINDS: which of the shared kinds
// they are, each picked as often as its share (they add up to 1), and
// TUFT_TALL: their height as a share of those kinds' own. Each tuft is of
// one of the cfg's waterTints.
//
const TUFT_SEED = 8161
const TUFT_BED = 3
const TUFT_BED_RANGE = 5
const TUFT_GAP = 0.008
const TUFT_GAP_RANGE = 0.011
const TUFT_BARE = 0.015
const TUFT_BARE_RANGE = 0.04
const TUFT_TALL = 0.5
const TUFT_KINDS = [{ kind: 'weed', share: 0.3 }, { kind: 'reed', share: 0.18 }, { kind: 'ribbon', share: 0.14 }, { kind: 'frond', share: 0.18 }, { kind: 'grass', share: 0.2 }]

/**
 * The lake on this k: its bowl, its water and its algae.
 * @param {Object} k - Kaplay instance
 * @returns {Object} Lake instance
 */
export function create(k) {
  const bed = bowl()
  const x1 = bed[0].x
  const x2 = bed[bed.length - 1].x + 1
  const water = Water.create({
    k,
    key: WATER_KEY,
    columns: bed,
    surfaceY: Layout.LAKE_SURFACE_Y,
    waveX1: Layout.BANK_TIP_X,
    waveX2: Layout.BANK_TIP_X2,
    palette: { water: COLORS.water, paint: PAINT },
    tune: COLORS.tune
  })
  const inst = {
    k,
    bed,
    x1,
    x2,
    water,
    waveX1: water.wave.x1,
    waveX2: water.wave.x2,
    sand: null,
    algae: null
  }
  inst.sand = LakeSand.create(k, { x1, x2, surfaceY: Layout.LAKE_SURFACE_Y, bedAt: x => bedAt(inst, x) })
  inst.algae = Lake.createAlgaeField(k, { paint: PAINT, x1: Math.max(x1, Layout.LAKE_X1), x2, surfaceY: Layout.LAKE_SURFACE_Y, rimAt: x => LakeSand.rimAt(inst.sand, x), bedAt: x => bedAt(inst, x) - BED_OVERLAP, tufts: layTufts(), tints: CAVE_CFG.plantBlades.waterTints, tall: TUFT_TALL })
  return inst
}

/**
 * The lake's water column by column (as its water fills them): from its
 * bowl's left bank to its right, each column's top and its bed, BED_OVERLAP px into the
 * soil — for Water.create and for a still picture of the lake.
 * @returns {Array<{x: number, top: number, y: number}>}
 */
export function bowl() {
  const { x0, tops, beds } = Ground.waterColumns()
  const first = tops.findIndex(y => !Number.isNaN(y))
  const last = tops.findLastIndex(y => !Number.isNaN(y))
  const cols = []
  for (let i = first; i <= last; i++) {
    const top = Number.isNaN(tops[i]) ? Layout.LAKE_SURFACE_Y : tops[i]
    cols.push({ x: x0 + i, top, y: Number.isNaN(beds[i]) ? top : beds[i] + Math.min(BED_OVERLAP, beds[i] - top) })
  }
  return cols
}

/**
 * Runs the surface's springs on by this frame's time.
 * @param {Object} inst - Lake instance
 * @param {number} [dt] - Seconds to run it on by (the frame's own when left out)
 */
export function onUpdate(inst, dt = inst.k.dt()) {
  Water.onUpdate(inst.water, dt)
}

/**
 * Something broke the surface at a world X: the water there is pushed
 * down and the waves run off from it.
 * @param {Object} inst - Lake instance
 * @param {number} x - World X
 * @param {number} strength - How hard (1: a full splash)
 */
export function disturb(inst, x, strength) {
  Water.disturb(inst.water, x, strength)
}

/**
 * Lets what swims or wades through its algae bend them.
 * @param {Object} inst - Lake instance
 * @param {Array<Object>} bodies - The fish, the hero (Lake.brushAlgae's)
 * @param {number} dt - Frame time (s)
 */
export function brush(inst, bodies, dt) {
  Lake.brushAlgae(inst.algae, bodies, dt)
}

/**
 * Draws the sandy floor (over the soil, under the algae).
 * @param {Object} inst - Lake instance
 * @param {{left: number, right: number, top: number, bottom: number}} view - Visible world rect
 */
export function onDrawSand(inst, view) {
  LakeSand.onDraw(inst.sand, view)
}

/**
 * Draws the swaying algae (under the water).
 * @param {Object} inst - Lake instance
 */
export function onDrawAlgae(inst) {
  Lake.drawAlgaeField(inst.k, inst.algae)
}

/**
 * Draws the water (its band and body), then its surface's highlights.
 * @param {Object} inst - Lake instance
 * @param {{left: number, right: number}} view - Visible world rect
 */
export function onDraw(inst, view) {
  Water.onDraw(inst.water, view) && Water.onDrawHighlights(inst.water)
}

/**
 * The water's top line at a world X this moment (its springs), for what
 * rides on it.
 * @param {Object} inst - Lake instance
 * @param {number} x - World X
 * @returns {number} World Y of the surface
 */
export function surfaceAt(inst, x) {
  return Water.surfaceAt(inst.water, x)
}

/**
 * The water's top at a world X this moment: its surface, or the soil's
 * lump over the water there.
 * @param {Object} inst - Lake instance
 * @param {number} x - World X
 * @returns {number} World Y
 */
export function waterTopAt(inst, x) {
  const col = colAt(inst, x)
  return col.top > Layout.LAKE_SURFACE_Y ? col.top : surfaceAt(inst, x)
}

/**
 * The water's depth gradient at a world Y (Water.depthTintAt): how much
 * of its light and then of its dark colour (COLORS.paint.depthLight,
 * depthDark) lies over what is in the water there.
 * @param {Object} inst - Lake instance
 * @param {number} y - World Y
 * @param {{light: number, dark: number}} out - Written: the two colours' opacity there
 * @returns {{light: number, dark: number}} out
 */
export function depthTintAt(inst, y, out) {
  return Water.depthTintAt(inst.water, y, out)
}

/**
 * The lake's bed under a world X (the bowl's soil top).
 * @param {Object} inst - Lake instance
 * @param {number} x - World X
 * @returns {number} World Y of the bed
 */
export function bottomAt(inst, x) {
  return bedAt(inst, x)
}

/**
 * The bed's visible top under a world X (the soil's own top, where the
 * water reaches BED_OVERLAP px under it).
 * @param {Object} inst - Lake instance
 * @param {number} x - World X
 * @returns {number} World Y of the soil's top
 */
export function bedTopAt(inst, x) {
  return Math.max(Layout.LAKE_SURFACE_Y, bedAt(inst, x) - BED_OVERLAP)
}

/**
 * The water's span (its ends where the banks' soil drops under it).
 * @param {Object} inst - Lake instance
 * @returns {{x1: number, x2: number}}
 */
export function span(inst) {
  return { x1: inst.x1, x2: inst.x2 }
}

/**
 * The span of the water open to the hall: what lives on the surface or over it keeps to it.
 * @param {Object} inst - Lake instance
 * @returns {{x1: number, x2: number}}
 */
export function openSpan(inst) {
  return { x1: inst.waveX1, x2: inst.waveX2 }
}
function colAt(inst, x) {
  return inst.bed[Math.min(inst.bed.length - 1, Math.max(0, Math.round(x - inst.x1)))]
}
function bedAt(inst, x) {
  return colAt(inst, x).y
}
//
// The swaying plants' tufts along the lake (see TUFT_BED).
//
function layTufts() {
  const rng = createSeededRandom(TUFT_SEED)
  const tufts = []
  let t = rng() * TUFT_BARE
  while (t < 1) {
    const count = TUFT_BED + Math.floor(rng() * (TUFT_BED_RANGE + 1))
    for (let i = 0; i < count && t < 1; i++) {
      tufts.push({ t, kind: tuftKind(rng()) })
      t += TUFT_GAP + rng() * TUFT_GAP_RANGE
    }
    t += TUFT_BARE + rng() * TUFT_BARE_RANGE
  }
  return tufts
}
function tuftKind(roll) {
  return (TUFT_KINDS.find(({ share }) => (roll -= share) < 0) ?? TUFT_KINDS[0]).kind
}
