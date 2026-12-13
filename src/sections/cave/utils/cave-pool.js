import { createSeededRandom } from '../../../utils/seeded-random.js'
import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { seamFringeOffset } from '../../forest/utils/forest-soil-seam.js'
import { getRGB } from '../../../utils/helper.js'
import * as Lake from '../../../components/lake.js'
import * as Water from '../../../components/water.js'
import { CAVE_CFG } from '../cfg.js'
import * as Atlas from './cave-atlas.js'
import * as CaveGlow from './cave-glow.js'
import * as Layout from './cave-layout.js'
import * as Platform from './cave-platform.js'
import * as Sand from './cave-sand.js'
import * as Surface from './cave-surface.js'
//
// The water in the pocket past the chamber's crest (Layout.POCKET_POOL):
// the shared water (components/water.js) — muddy, of its own colours
// (CAVE_CFG.pool) — and the lake's springs, filling every column of the pocket — looked for from `from`
// on, the crest's top — whose soil's top as drawn (its lumps too: the first soil
// under the level, BED_LOOK px down at the most) lies under the pool's
// level (deeper than SHALLOW px: no film of water over the pocket's mouth;
// none over the soil of the wall it lies against, whose face comes down
// past its floor's top): the water thins out to nothing at its shore,
// never cut off upright. It fills from that level down into the soil
// there — WET px or so, its lower edge torn as the forest's soil seams are
// (seamFringeOffset, WET_SEAM of its seam index; BED_OVERLAP px at the
// least: no gap under the soil's lumps, and the sand on its floor — down
// to Sand's own depth in the soil — always under it), never deeper there
// than the water over it (it thins out with the water toward the shore):
// the wet soil under it reads as a torn band, no smooth line. Its
// surface's springs run
// across all of it: the drops falling into it and the hero wading in it
// break it (disturb). It is shallow: the hero walks on its floor, the
// water over his feet (holds: only within BED_LOOK px under its level —
// the depths' floor lies right under it, far down, and is no water).
// What of the hero goes into its banks' soil under its level is hidden
// (drawBank: the soil from BANK_MARGIN px either side of it, every
// BANK_STEP px, from where it starts under the level down BANK_DEEP px;
// its shape found once).
// On its floor lies a little sand (cave-sand.js, of SAND_LOOK; under its
// water only: its top SAND_UNDER_WATER px under its level at the most;
// baked once per live k with its grains, grained, SAND_PAD px round), and
// in it grow two small tufts of the big lake's grass (ALGAE): drawn behind
// the hero (onDrawBed), under the water.
//
const COLORS = CAVE_CFG.pool
const WATER_KEY = 'cave0-pool'
const SHALLOW = 1
const BED_LOOK = 200
const WET = 10
const WET_SEAM = 23
const BANK_MARGIN = 40
const BANK_STEP = 2
const BANK_DEEP = 140
const BED_OVERLAP = 7
const SAND_LOOK = { h: 5, drift: 2, driftLen: 60, ripple: 0.8, rippleLen: 11, steep: 1.3, under: 1 }
const SAND_UNDER_WATER = 3
const SAND_PAD = 8
const SAND_SEED = 7750
const SAND_GRAIN_SEED = 7760
const SAND_SPRITE = 'cave0-pool-sand-v1'
const PEBBLE_SINK = 0.3
const ALGAE = [{ t: 0.3, kind: 'grass' }, { t: 0.78, kind: 'grass' }]
//
// It glows a little (the silt stirring in it): in the dark a faint lamp
// every LAMP_GAP px along it (LAMP_UP px over its level, LAMP_REACH px
// round, LAMP_POWER strong, flickering LAMP_FLICKER of it), and over the
// dark a flat sheen on the water — HALO_WIDE of its width across,
// HALO_SQUASH as tall, HALO_DOWN px under its level, HALO_ALPHA, breathing
// BREATH of that at BREATH_HZ.
//
const LAMP_GAP = 110
const LAMP_UP = 4
const LAMP_REACH = 230
const LAMP_POWER = 1.2
const LAMP_FLICKER = 0.1
const HALO_WIDE = 0.65
const HALO_SQUASH = 0.28
const HALO_DOWN = 10
const HALO_ALPHA = 0.24
const BREATH = 0.3
const BREATH_HZ = 0.25
const HALF = 0.5
const TAU = Math.PI * 2
const bakedFor = new WeakMap()

/**
 * The pool on this k.
 * @param {Object} k - Kaplay instance
 * @returns {Object} Pool instance
 */
export function create(k) {
  const spec = Layout.POCKET_POOL
  const floor = Layout.PLATFORMS.find(p => p.id === spec.on)
  const columns = columnsUnder(spec.from, spec.x2, spec.level)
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
  const look = { ...SAND_LOOK, least: spec.level + SAND_UNDER_WATER }
  const bedAt = x => Platform.surfaceAt(floor, x)
  const sand = bakedFor.get(k) ?? bakeSand(k, { sprite: SAND_SPRITE, seed: SAND_SEED, grainSeed: SAND_GRAIN_SEED, look, bedAt, x1: water.x1, x2: water.x2 - 1, level: spec.level })
  bakedFor.set(k, sand)
  const algae = Lake.createAlgaeField(k, { paint: COLORS.paint, x1: water.x1, x2: water.x2, surfaceY: spec.level, bedAt: x => Sand.topAt(look, bedAt, x), tufts: ALGAE })
  return { k, water, x1: water.x1, x2: water.x2, level: spec.level, floor, sand, algae, bank: bankUnder(k, water.x1, water.x2, spec.level), under: { pos: k.vec2(water.x1, spec.level), width: water.x2 - water.x1, height: BED_LOOK }, halo: getRGB(k, COLORS.glowHalo), glow: CaveGlow.create(k) }
}

/**
 * A pool's floor's sand baked into one picture over its span (Sand's
 * `look`; its grains, grained, SAND_PAD px round) on this k — shared by
 * the pools of the cave.
 * @param {Object} k - Kaplay instance
 * @param {Object} cfg
 * @param {string} cfg.sprite - Its sprite's name
 * @param {number} cfg.seed - Its grains' seed
 * @param {number} cfg.grainSeed - Its film grain's seed
 * @param {Object} cfg.look - Sand's look (cave-sand.js)
 * @param {(x: number) => number} cfg.bedAt - The bed's world Y at a world X
 * @param {number} cfg.x1 - Its left end (world X)
 * @param {number} cfg.x2 - Its right end (world X)
 * @param {number} cfg.level - The water's surface over it (world Y)
 * @param {{names: Array<string>, count: number, h: number, range: number, pad: number}} [cfg.pebbles] - Pebbles strewn over the sand (`count` of `names`, h..+range px tall, none within `pad` px of its ends)
 * @returns {{x1: number, y1: number, x2: number, y2: number}} The picture's world box
 */
export function bakeSand(k, cfg) {
  let deepest = cfg.level
  for (let x = cfg.x1; x <= cfg.x2; x++) deepest = Math.max(deepest, cfg.bedAt(x))
  const box = { x1: Math.floor(cfg.x1) - SAND_PAD, y1: Math.floor(cfg.level) - SAND_PAD, x2: Math.ceil(cfg.x2) + SAND_PAD, y2: Math.ceil(deepest) + SAND_PAD }
  const canvas = document.createElement('canvas')
  canvas.width = box.x2 - box.x1
  canvas.height = box.y2 - box.y1
  const ctx = canvas.getContext('2d')
  ctx.translate(-box.x1, -box.y1)
  const rng = createSeededRandom(cfg.seed)
  Sand.paint(ctx, rng, cfg.look, cfg.bedAt, cfg.x1, cfg.x2)
  cfg.pebbles && strewPebbles(ctx, rng, cfg)
  applyForestFilmGrainToCanvas(canvas, cfg.grainSeed)
  k.loadSprite(cfg.sprite, canvas, { singular: true, filter: 'linear' })
  return box
}

/**
 * A pool's banks' soil under its level as one polygon of upright strips
 * (see BANK_MARGIN): each from the first soil under the level down —
 * what of the hero goes into it is hidden there.
 * @param {Object} k - Kaplay instance
 * @param {number} x1 - The water's left end (world X)
 * @param {number} x2 - Its right end (world X)
 * @param {number} level - Its surface (world Y)
 * @returns {{pts: Array<Object>, indices: Array<number>}}
 */
export function bankUnder(k, x1, x2, level) {
  const pts = []
  const indices = []
  for (let x = x1 - BANK_MARGIN; x <= x2 + BANK_MARGIN; x += BANK_STEP) {
    let top = level
    while (top < level + BANK_DEEP && !Surface.isSoil(x, top)) top++
    const i = pts.length
    pts.push(k.vec2(x, top), k.vec2(x + BANK_STEP, top), k.vec2(x + BANK_STEP, level + BANK_DEEP), k.vec2(x, level + BANK_DEEP))
    indices.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  return { pts, indices }
}

/**
 * The water's columns for a pool whose surface lies at `level` between
 * x1 and x2 (see the header: every column whose soil lies under the level,
 * filled down into the soil a torn band deep — it thins out to nothing at
 * its shores, meeting the soil there) — for Water.create.
 * @param {number} x1 - Where to look from (world X)
 * @param {number} x2 - Where to look to (world X)
 * @param {number} level - The surface (world Y)
 * @param {number} [wet=WET] - How far it fills down into the soil (px, its seam torn as the soil's: none under BED_OVERLAP but where the water over it is shallower)
 * @param {number} [shallow=SHALLOW] - A column's soil lies deeper than this under the level, or it has no water
 * @returns {Array<{x: number, top: number, y: number}>}
 */
export function columnsUnder(x1, x2, level, wet = WET, shallow = SHALLOW) {
  const columns = []
  for (let x = Math.floor(x1); x <= x2; x++) {
    let bed = level
    while (bed < level + BED_LOOK && !Surface.isSoil(x, bed)) bed++
    const deep = bed - level
    deep > shallow && columns.push({ x, top: level, y: bed + Math.min(deep, Math.max(Math.min(wet, BED_OVERLAP), wet + seamFringeOffset(x, WET_SEAM))) })
  }
  return columns
}

/**
 * Its faint lamps in the dark (see LAMP_GAP), as Darkness.makeLight takes them.
 * @param {Object} inst - Pool instance
 * @returns {Array<{x: number, y: number, r: number, power: number, color: string, flicker: number}>}
 */
export function lampsOf(inst) {
  const n = Math.max(1, Math.round((inst.x2 - inst.x1) / LAMP_GAP))
  const gap = (inst.x2 - inst.x1) / n
  return Array.from({ length: n }, (_, i) => ({ x: inst.x1 + gap * (i + HALF), y: inst.level - LAMP_UP, r: LAMP_REACH, power: LAMP_POWER, color: COLORS.glow, flicker: LAMP_FLICKER }))
}

/**
 * Draws its sheen over the water (over the dark: it glows by itself).
 * @param {Object} inst - Pool instance
 */
export function onDrawGlow(inst) {
  const breath = 1 - BREATH * (HALF + HALF * Math.sin(inst.k.time() * BREATH_HZ * TAU))
  const r = (inst.x2 - inst.x1) * HALO_WIDE
  CaveGlow.drawGlow(inst.k, (inst.x1 + inst.x2) * HALF, inst.level + HALO_DOWN, r, inst.halo, HALO_ALPHA * breath, HALO_SQUASH)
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
  return x >= inst.x1 && x < inst.x2 && y < inst.level + BED_LOOK && y > Water.surfaceAt(inst.water, x)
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
 * Draws the soil of its banks under its level (see BANK_MARGIN): where
 * the hero wading in it is hidden.
 * @param {Object} inst - Pool instance
 */
export function drawBank(inst) {
  inst.k.drawPolygon(inst.bank)
}

/**
 * Draws all of it under its level: its banks' soil and its water, down to
 * its bed (BED_LOOK px) — what of the hero wading in it is in it.
 * @param {Object} inst - Pool instance
 */
export function drawUnder(inst) {
  inst.k.drawPolygon(inst.bank)
  inst.k.drawRect(inst.under)
}

/**
 * Draws its floor's sand and grass (behind the hero).
 * @param {Object} inst - Pool instance
 * @param {{left: number, right: number, top: number, bottom: number}} view - Visible world rect
 */
export function onDrawBed(inst, view) {
  const k = inst.k
  const box = inst.sand
  if (view.right < box.x1 || view.left > box.x2 || view.bottom < box.y1 || view.top > box.y2) return
  k.drawSprite({ sprite: SAND_SPRITE, pos: k.vec2(box.x1, box.y1) })
  Lake.drawAlgaeField(k, inst.algae)
}

/**
 * Draws the water (its band and body), then the surface's highlights.
 * @param {Object} inst - Pool instance
 * @param {{left: number, right: number}} view - Visible world rect
 */
export function onDraw(inst, view) {
  Water.onDraw(inst.water, view) && Water.onDrawHighlights(inst.water)
}
//
// Pebbles over a pool's sand (bakeSand's `pebbles`): each sunk PEBBLE_SINK
// of its height into the sand's top where it lies.
//
function strewPebbles(ctx, rng, cfg) {
  const { names, count, h, range, pad } = cfg.pebbles
  for (let i = 0; i < count; i++) {
    const x = cfg.x1 + pad + rng() * (cfg.x2 - cfg.x1 - pad * 2)
    const tall = h + rng() * range
    Atlas.drawPiece(ctx, names[Math.floor(rng() * names.length)], x, Sand.topAt(cfg.look, cfg.bedAt, x) + tall * PEBBLE_SINK, tall, { flip: rng() < HALF })
  }
}
