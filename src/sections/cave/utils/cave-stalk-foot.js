import { addLeafInk, addStalk, fillArc, makePoints } from './cave-creature-paint.js'
//
// The foot of the cave's stalked creatures (the stalk-eye, the thorn
// shooter), drawn `scale` times its art: roots spread out over the ground
// there (each `dx` off its foot, heading `angle`, bending `bend` over
// `len` px, `w` of the stalk's foot width at its base, ROOT_TIP of that at
// its tip; laid in ROOT_SEGS pieces), out of a ring of broad leaves
// (BLADES: `dx` off it, `angle`, `len` long, `w` of that wide), swaying
// BLADE_SWAY rad at BLADE_SWAY_SPEED, each on its own `phase`.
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
const BLADES = [
  { dx: -8, angle: -2.75, len: 34, w: 0.5, phase: 0.6 },
  { dx: -4, angle: -2.2, len: 40, w: 0.5, phase: 1.7 },
  { dx: 4, angle: -0.95, len: 38, w: 0.5, phase: 2.5 },
  { dx: 8, angle: -0.4, len: 32, w: 0.5, phase: 0.2 }
]
const BLADE_SWAY = 0.05
const BLADE_SWAY_SPEED = 1.2

/**
 * Lays a stalk's foot out at a point.
 * @param {number} x - Foot X (world)
 * @param {number} y - Foot Y (ground line)
 * @param {number} scale - How big it is drawn
 * @param {number} stalkW - The stalk's width at its foot (world px)
 * @returns {Object} Foot inst
 */
export function create(x, y, scale, stalkW) {
  return {
    x,
    y,
    roots: FOOT_ROOTS.map(def => root(def, x, y, scale, stalkW)),
    blades: BLADES.map(def => ({ ...def, dx: def.dx * scale, len: def.len * scale, sway: 0 }))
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
 * Queues its broad leaves (over the stalk's foot).
 * @param {Object} batch - PolyBatch inst
 * @param {Object} inst - Foot inst
 * @param {Object} colors - From creatureColors()
 */
export function addBlades(batch, inst, colors) {
  inst.blades.forEach(blade => addLeafInk(batch, inst.x + blade.dx, inst.y, blade.angle + blade.sway, blade.len, blade.len * blade.w, colors.leaf, colors.leafLight, colors.contour))
}
//
// One of its roots (see FOOT_ROOTS): its points and its width at its base.
//
function root(def, x, y, scale, stalkW) {
  const pts = makePoints(ROOT_SEGS)
  fillArc(pts, x + def.dx * scale, y, def.angle, def.bend, 1, def.len * scale / ROOT_SEGS)
  return { pts, w: def.w * stalkW }
}
