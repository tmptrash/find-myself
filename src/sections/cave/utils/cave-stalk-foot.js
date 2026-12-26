import { makePoints } from './cave-creature-paint.js'
import * as StalkLeaf from './cave-stalk-leaf.js'
import * as DryCracks from './cave-dry-cracks.js'
//
// The foot of the cave's stalked creatures (the stalk-eye, the thorn
// shooter), drawn `scale` times its art: a rosette of long leaves
// (BLADES), swaying BLADE_SWAY rad at BLADE_SWAY_SPEED, each on its own
// `phase` — no small roots spread over the ground round it: the plant's
// one long root runs down into the soil (cave-stalk-roots.js).
//
// The rosette, as of the broad cut-leaved plant on the cave's rocks: ragged leaves (cave-stalk-leaf.js: how they look) rising out of the foot and arching over, their tips drooping —
// each setting off `angle` (rad, its foot `dx` off the stalk's), turning
// down by `arch` rad by its tip (more and more along it: ARCH_POW), `len`
// long and `w` of that wide at its widest; those standing up (`back`)
// behind the stalk, the rest over it — the last two of them bent over
// toward the viewer (short, wide: their face seen, drooping steeply), in
// front of all the others. Each is laid along LEAF_SEGS pieces:
// its width rising from LEAF_BASE of its widest at its foot to its widest
// at LEAF_WIDEST of its length, then narrowing to a point (the picture's own outline; its cracks and the
// ground's clearance go by it), its lit half on its arch's outside. Those behind are the darker
// (BACK_LIGHT), and each a little lighter or darker than its neighbours (LIGHTS). Never into the ground: no part of it
// lower than GROUND_CLEAR px over the ground under it (the foot's line,
// or what cfg groundAt says there). Withered (`dry`), its leaves crack, more
// and more (DryCracks, a few cracks of its own to each).
//
const BLADES = [
  { dx: -2, angle: -1.9, arch: 0.95, len: 66, w: 0.25, phase: 0.6, back: true },
  { dx: 2, angle: -1.25, arch: 1, len: 70, w: 0.25, phase: 1.9, back: true },
  { dx: -3, angle: -2.25, arch: 1.35, len: 88, w: 0.26, phase: 2.9 },
  { dx: 3, angle: -0.9, arch: 1.3, len: 92, w: 0.26, phase: 2.5 },
  { dx: -4, angle: -2.6, arch: 1.55, len: 96, w: 0.27, phase: 0.2 },
  { dx: 4, angle: -0.55, arch: 1.5, len: 94, w: 0.27, phase: 1.1 },
  { dx: -3, angle: -2.95, arch: 1.1, len: 74, w: 0.28, phase: 3.4 },
  { dx: 3, angle: -0.2, arch: 1.05, len: 78, w: 0.28, phase: 0.9 },
  { dx: -2, angle: -1.95, arch: 2.1, len: 46, w: 0.42, phase: 1.5 },
  { dx: 2, angle: -1.2, arch: 2.1, len: 44, w: 0.42, phase: 2.2 }
]
const BLADE_SWAY = 0.05
const BLADE_SWAY_SPEED = 1.2
const LEAF_GIVE = 1.4
const ARCH_POW = 1.4
const LEAF_SEGS = 12
const LEAF_BASE = 0.3
const LEAF_WIDEST = 0.38
const BROADER = 1.5
const BACK_LIGHT = 0.72
const LIGHTS = [0.84, 1, 0.76, 0.92]
const GROUND_CLEAR = 1
const CRACKS = { disc: false, aspect: 8, roots: 3, steps: 8, step: 1.3, branch: 0.3, depth: 2 }
const CRACK_SEED = 1000
const HALF = 0.5

/**
 * Lays a stalk's foot out at a point.
 * @param {number} x - Foot X (world)
 * @param {number} y - Foot Y (ground line)
 * @param {number} scale - How big it is drawn
 * @param {(x: number) => number|null} [groundAt=null] - The ground's top at a world X (null: the foot's line)
 * @returns {Object} Foot inst
 */
export function create(x, y, scale, groundAt = null) {
  return {
    x,
    y,
    groundAt,
    blades: BLADES.map((def, n) => blade(def, scale, n))
  }
}

/**
 * Sways its leaves (as far as its plant still lives: a withered one's
 * hang still) — and gives to what brushes past them.
 * @param {Object} inst - Foot inst
 * @param {number} time - The stalk's own clock (s)
 * @param {number} [life=1] - How much of the sway is left (0 … 1)
 * @param {number} [push=0] - How far the hero's brush has its stalk (rad, cave-brush.js)
 */
export function sway(inst, time, life = 1, push = 0) {
  inst.blades.forEach(blade => (blade.sway = Math.sin(time * BLADE_SWAY_SPEED + blade.phase) * BLADE_SWAY * life + push * LEAF_GIVE))
}

/**
 * Gathers the leaves standing up behind the stalk (drawn before the stalk).
 * @param {Object} leaves - StalkLeaf inst
 * @param {Object} inst - Foot inst
 */
export function addBladesBehind(leaves, inst) {
  inst.blades.forEach(blade => blade.back && addBlade(leaves, inst, blade))
}

/**
 * Gathers the rest of its leaves (over the stalk's foot).
 * @param {Object} leaves - StalkLeaf inst
 * @param {Object} inst - Foot inst
 */
export function addBlades(leaves, inst) {
  inst.blades.forEach(blade => blade.back || addBlade(leaves, inst, blade))
}

/**
 * Queues the cracks of its leaves in front, laid as they were just gathered.
 * @param {Object} batch - PolyBatch inst
 * @param {Object} inst - Foot inst
 * @param {Object} colors - From creatureColors() (dried as the plant is)
 * @param {number} dry - How far it has withered (0 … 1): its leaves cracked as far
 */
export function addCracks(batch, inst, colors, dry) {
  dry > 0 && inst.blades.forEach(blade => blade.back || crackBlade(batch, blade, colors, dry))
}

//
// One leaf of the rosette (see BLADES): its sizes at this scale, its
// width along it (shape: share of its widest at each point) and the points it is laid along
// each frame (its midline).
//
function blade(def, scale, n) {
  const len = def.len * scale
  const wide = len * def.w * BROADER
  return {
    ...def,
    dx: def.dx * scale,
    len,
    wide,
    n,
    light: LIGHTS[n % LIGHTS.length] * (def.back ? BACK_LIGHT : 1),
    side: Math.cos(def.angle) < 0 ? -1 : 1,
    sway: 0,
    shape: Float32Array.from({ length: LEAF_SEGS + 1 }, (_, i) => widthAt(i / LEAF_SEGS)),
    mid: makePoints(LEAF_SEGS),
    cracks: null
  }
}
//
// A leaf's width at `t` of its length, a share of its widest.
//
function widthAt(t) {
  if (t < LEAF_WIDEST) return LEAF_BASE + (1 - LEAF_BASE) * Math.sin(t / LEAF_WIDEST * Math.PI * HALF)
  return Math.cos((t - LEAF_WIDEST) / (1 - LEAF_WIDEST) * Math.PI * HALF)
}
//
// One leaf laid along its arch and gathered.
//
function addBlade(leaves, inst, blade) {
  layBlade(inst, blade)
  StalkLeaf.addAlong(leaves, blade.mid, blade.wide, blade.side, blade.n, blade.light)
}
function crackBlade(batch, blade, colors, dry) {
  blade.cracks ??= DryCracks.create(CRACK_SEED + Math.round(blade.phase * CRACK_SEED), CRACKS)
  DryCracks.addStrip(batch, blade.cracks, dry, blade.mid, blade.wide, blade.wide, blade.shape, colors.contour, colors.leafLight)
}
//
// A leaf's points this frame: its midline along its arch (swayed), kept over the ground.
//
function layBlade(inst, blade) {
  const { mid, shape, wide, side } = blade
  const step = blade.len / LEAF_SEGS
  let x = inst.x + blade.dx
  let y = inst.y - wide * LEAF_BASE * HALF - GROUND_CLEAR
  for (let i = 0; i <= LEAF_SEGS; i++) {
    const half = wide * shape[i] * HALF
    const ground = inst.groundAt?.(x) ?? inst.y
    mid[i].x = x
    mid[i].y = Math.min(y, ground - half - GROUND_CLEAR)
    const a = blade.angle + blade.sway + side * blade.arch * Math.pow(i / LEAF_SEGS, ARCH_POW)
    x = mid[i].x + Math.cos(a) * step
    y = mid[i].y + Math.sin(a) * step
  }
}
