import * as PolyBatch from '../../../utils/poly-batch.js'
import { addStalk, fillArc, makePoints } from './cave-creature-paint.js'
//
// The foot of the cave's stalked creatures (the stalk-eye, the thorn
// shooter), drawn `scale` times its art: roots spread out over the ground
// there (each `dx` off its foot, heading `angle`, bending `bend` over
// `len` px, `w` of the stalk's foot width at its base, ROOT_TIP of that at
// its tip; laid in ROOT_SEGS pieces), out of a rosette of long leaves
// (BLADES), swaying BLADE_SWAY rad at BLADE_SWAY_SPEED, each on its own
// `phase`.
//
const FOOT_ROOTS = [
  { dx: -4, angle: Math.PI - 0.1, bend: -0.6, len: 36, w: 0.36 },
  { dx: -3, angle: Math.PI - 0.45, bend: -0.5, len: 27, w: 0.3 },
  { dx: -1, angle: Math.PI - 0.95, bend: -0.3, len: 17, w: 0.24 },
  { dx: 4, angle: 0.1, bend: 0.6, len: 34, w: 0.36 },
  { dx: 3, angle: 0.45, bend: 0.5, len: 25, w: 0.3 },
  { dx: 1, angle: 0.95, bend: 0.3, len: 16, w: 0.24 }
]
const ROOT_TIP = 0.12
const ROOT_SEGS = 4
//
// The rosette, as a plantain's: long lance-shaped leaves with rippled
// edges rising out of the foot and arching over, their tips drooping —
// each setting off `angle` (rad, its foot `dx` off the stalk's), turning
// down by `arch` rad by its tip (more and more along it: ARCH_POW), `len`
// long and `w` of that wide at its widest; those standing up (`back`)
// behind the stalk, the rest over it. Each is laid along LEAF_SEGS pieces:
// its width rising from LEAF_BASE of its widest at its foot to its widest
// at LEAF_WIDEST of its length, then narrowing to a point, its edge
// rippling RIPPLE of its width RIPPLES times along it. Drawn as a contour
// LEAF_PAD px round it, its shaded underside, its lit upper side
// (LIT_SHARE of its width, on its arch's outside), a pale rim along that
// edge (RIM_SHARE) and a pale midrib (RIB_W px at its foot, RIB_TIP of
// that at RIB_LONG of its length). Never into the ground: no part of it
// lower than GROUND_CLEAR px over the ground under it (the foot's line,
// or what cfg groundAt says there).
//
const BLADES = [
  { dx: -2, angle: -1.9, arch: 0.95, len: 66, w: 0.25, phase: 0.6, back: true },
  { dx: 2, angle: -1.25, arch: 1, len: 70, w: 0.25, phase: 1.9, back: true },
  { dx: -3, angle: -2.25, arch: 1.35, len: 88, w: 0.26, phase: 2.9 },
  { dx: 3, angle: -0.9, arch: 1.3, len: 92, w: 0.26, phase: 2.5 },
  { dx: -4, angle: -2.6, arch: 1.55, len: 96, w: 0.27, phase: 0.2 },
  { dx: 4, angle: -0.55, arch: 1.5, len: 94, w: 0.27, phase: 1.1 },
  { dx: -3, angle: -2.95, arch: 1.1, len: 74, w: 0.28, phase: 3.4 },
  { dx: 3, angle: -0.2, arch: 1.05, len: 78, w: 0.28, phase: 0.9 }
]
const BLADE_SWAY = 0.05
const BLADE_SWAY_SPEED = 1.2
const ARCH_POW = 1.4
const LEAF_SEGS = 12
const LEAF_BASE = 0.3
const LEAF_WIDEST = 0.38
const RIPPLE = 0.12
const RIPPLES = 4.5
const LEAF_PAD = 1.2
const LIT_SHARE = 0.5
const RIM_SHARE = 0.14
const RIB_W = 1.3
const RIB_TIP = 0.3
const RIB_LONG = 0.8
const GROUND_CLEAR = 1
const HALF = 0.5
const TAU = Math.PI * 2

/**
 * Lays a stalk's foot out at a point.
 * @param {number} x - Foot X (world)
 * @param {number} y - Foot Y (ground line)
 * @param {number} scale - How big it is drawn
 * @param {number} stalkW - The stalk's width at its foot (world px)
 * @param {(x: number) => number|null} [groundAt=null] - The ground's top at a world X (null: the foot's line)
 * @returns {Object} Foot inst
 */
export function create(x, y, scale, stalkW, groundAt = null) {
  return {
    x,
    y,
    groundAt,
    roots: FOOT_ROOTS.map(def => root(def, x, y, scale, stalkW)),
    blades: BLADES.map(def => blade(def, scale))
  }
}

/**
 * Sways its leaves (as far as its plant still lives: a withered one's
 * hang still).
 * @param {Object} inst - Foot inst
 * @param {number} time - The stalk's own clock (s)
 * @param {number} [life=1] - How much of the sway is left (0 … 1)
 */
export function sway(inst, time, life = 1) {
  inst.blades.forEach(blade => (blade.sway = Math.sin(time * BLADE_SWAY_SPEED + blade.phase) * BLADE_SWAY * life))
}

/**
 * Queues its roots (under the stalk).
 * @param {Object} batch - PolyBatch inst
 * @param {Object} inst - Foot inst
 * @param {Object} colors - From creatureColors()
 * @param {number} contourPad - Extra width of their contour
 * @param {number} lightFrac - Their lit line's width share
 */
export function addRoots(batch, inst, colors, contourPad, lightFrac) {
  inst.roots.forEach(r => addStalk(batch, r.pts, r.w, r.w * ROOT_TIP, colors, contourPad, lightFrac))
}

/**
 * Queues the leaves standing up behind the stalk (before the stalk).
 * @param {Object} batch - PolyBatch inst
 * @param {Object} inst - Foot inst
 * @param {Object} colors - From creatureColors() (dried as the plant is)
 */
export function addBladesBehind(batch, inst, colors) {
  inst.blades.forEach(blade => blade.back && addBlade(batch, inst, blade, colors))
}

/**
 * Queues the rest of its leaves (over the stalk's foot).
 * @param {Object} batch - PolyBatch inst
 * @param {Object} inst - Foot inst
 * @param {Object} colors - From creatureColors() (dried as the plant is)
 */
export function addBlades(batch, inst, colors) {
  inst.blades.forEach(blade => blade.back || addBlade(batch, inst, blade, colors))
}

//
// One of its roots (see FOOT_ROOTS): its points and its width at its base.
//
function root(def, x, y, scale, stalkW) {
  const pts = makePoints(ROOT_SEGS)
  fillArc(pts, x + def.dx * scale, y, def.angle, def.bend, 1, def.len * scale / ROOT_SEGS)
  return { pts, w: def.w * stalkW }
}
//
// One leaf of the rosette (see BLADES): its sizes at this scale, its
// width along it (shape: share of its widest at each point; its contour's
// the same LEAF_PAD px wider each side) and the points it is laid along
// each frame (its midline, its lit side's, its rim's, its rib's).
//
function blade(def, scale) {
  const len = def.len * scale
  const wide = len * def.w
  const shape = new Float32Array(LEAF_SEGS + 1)
  const outer = new Float32Array(LEAF_SEGS + 1)
  for (let i = 0; i <= LEAF_SEGS; i++) {
    const t = i / LEAF_SEGS
    shape[i] = widthAt(t) * (1 + RIPPLE * Math.sin(t * RIPPLES * TAU + def.phase))
    outer[i] = shape[i] + LEAF_PAD * 2 / wide
  }
  return {
    ...def,
    dx: def.dx * scale,
    len,
    wide,
    side: Math.cos(def.angle) < 0 ? -1 : 1,
    sway: 0,
    shape,
    outer,
    mid: makePoints(LEAF_SEGS),
    lit: makePoints(LEAF_SEGS),
    rim: makePoints(LEAF_SEGS),
    rib: makePoints(Math.round(LEAF_SEGS * RIB_LONG))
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
// One leaf queued: laid along its arch, then contour, underside, lit
// side, rim and rib.
//
function addBlade(batch, inst, blade, colors) {
  layBlade(inst, blade)
  PolyBatch.addTaperedRibbon(batch, blade.mid, blade.wide, blade.wide, colors.contour, false, blade.outer)
  PolyBatch.addTaperedRibbon(batch, blade.mid, blade.wide, blade.wide, colors.footLeafShade, false, blade.shape)
  PolyBatch.addTaperedRibbon(batch, blade.lit, blade.wide * LIT_SHARE, blade.wide * LIT_SHARE, colors.footLeaf, false, blade.shape)
  PolyBatch.addTaperedRibbon(batch, blade.rim, blade.wide * RIM_SHARE, blade.wide * RIM_SHARE, colors.footLeafLight, false, blade.shape)
  PolyBatch.addTaperedRibbon(batch, blade.rib, RIB_W, RIB_W * RIB_TIP, colors.footLeafRib, false)
}
//
// A leaf's points this frame: its midline along its arch (swayed), kept
// over the ground; its lit side's and its rim's shifted toward its arch's
// outside, so that they run along its upper edge; its rib on its midline.
//
function layBlade(inst, blade) {
  const { mid, lit, rim, rib, shape, wide, side } = blade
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
  for (let i = 0; i <= LEAF_SEGS; i++) {
    const a = tangentAt(mid, i)
    const nx = side * Math.sin(a)
    const ny = -side * Math.cos(a)
    const half = wide * shape[i] * HALF
    const litOff = half * (1 - LIT_SHARE)
    const rimOff = half * (1 - RIM_SHARE)
    lit[i].x = mid[i].x + nx * litOff
    lit[i].y = mid[i].y + ny * litOff
    rim[i].x = mid[i].x + nx * rimOff
    rim[i].y = mid[i].y + ny * rimOff
    i < rib.length && (rib[i].x = mid[i].x, rib[i].y = mid[i].y)
  }
}
//
// The way a midline runs at its i-th point (rad).
//
function tangentAt(pts, i) {
  const a = pts[Math.max(0, i - 1)]
  const b = pts[Math.min(pts.length - 1, i + 1)]
  return Math.atan2(b.y - a.y, b.x - a.x)
}
