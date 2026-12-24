import { along, mix, spline } from '../../../utils/measured-way.js'

//
// Valera's body in the air: a rope with weight, pulled by its neck. NODES points
// from the neck to the tail's tip, each kept at its distance from the next, go on
// by their own speed, fall (GRAVITY px/s², as much of it as WEIGHT says from the
// neck to the tip: the wings carry its chest) and are slowed by the air (AIR of
// their speed a second, at the neck … at the tip: the light tail is drawn along
// softly and does not whip). So flying it trails behind and sags, stopping it swings
// on and hangs, and every bend of the head's way runs down it to the tail.
//
// It is a body and no thread: the chest is held to the way the neck points
// (MUSCLE of the way there a step, from the neck on), and no bend is sharper than
// lets the points on either side of a point come within BEND of their full
// distance (at the neck … at the tip). It moves in space, z toward the viewer: so
// it turns round by a loop, not by folding flat; the depth goes out of it by
// itself (FLATTEN a second). Every frame is parted into even steps of STEP s or
// so, HOLDS rounds of holding each: a step left over for the next frame would have
// the neck go all its way in fewer or more of them, and the body jerk after it.
//
const NODES = 22
const GRAVITY = 1050
const WEIGHT = [0.15, 0.3, 0.5, 0.65, 0.6, 0.5]
const AIR = [3, 4, 6, 8, 10]
const MUSCLE = [0.3, 0.2, 0.1, 0.045, 0.015, 0]
const MUSCLE_TO = 0.42
const BEND = [0.985, 0.975, 0.96, 0.95, 0.94]
const FLATTEN = 2.2
const STEP = 1 / 240
const HOLDS = 5
const HALF = 0.5
const TANGENT = 0.6

/**
 * Creates the rope.
 * @param {number} long - Its length, px
 * @returns {Object} Rope inst
 */
export function create(long) {
  const nodes = Array.from({ length: NODES }, () => ({ x: 0, y: 0, z: 0, wasX: 0, wasY: 0, wasZ: 0 }))
  return { long, step: long / (NODES - 1), nodes, tick: STEP, neck: { x: 0, y: 0, z: 0 } }
}

/**
 * Lays it still along a shape.
 * @param {Object} inst - Rope inst
 * @param {(s: number) => {x: number, y: number}} pointOf - Its point `s` px from the neck
 */
export function rest(inst, pointOf) {
  inst.nodes.forEach((node, i) => {
    const { x, y } = pointOf(i * inst.step)
    node.x = node.wasX = x
    node.y = node.wasY = y
    node.z = node.wasZ = 0
  })
  Object.assign(inst.neck, { x: inst.nodes[0].x, y: inst.nodes[0].y, z: 0 })
  inst.tick = STEP
}

/**
 * Advances it.
 * @param {Object} inst - Rope inst
 * @param {number} dt - Frame delta (s)
 * @param {{x: number, y: number, z: number}} neck - Where its neck is now
 * @param {{x: number, y: number, z: number}} way - Which way the neck points (of length 1)
 * @param {number} floor - What it does not go under (y)
 */
export function onUpdate(inst, dt, neck, way, floor) {
  if (dt <= 0) return
  const steps = Math.max(1, Math.round(dt / STEP))
  const tick = dt / steps
  const from = { ...inst.neck }
  for (let i = 1; i <= steps; i++) {
    const u = i / steps
    inst.neck.x = mix(from.x, neck.x, u)
    inst.neck.y = mix(from.y, neck.y, u)
    inst.neck.z = mix(from.z, neck.z, u)
    fall(inst, tick)
    pull(inst, way)
    for (let n = 0; n < HOLDS; n++) hold(inst, floor)
  }
}

/**
 * A place on it, and which way it goes there, toward the head.
 * @param {Object} inst - Rope inst
 * @param {number} s - Px from the neck
 * @param {Object} out - Filled: x, y, and dx, dy, dz of length 1
 * @returns {Object} out
 */
export function pointAt({ nodes, step }, s, out) {
  const at = s / step
  out.x = read(nodes, at, 'x')
  out.y = read(nodes, at, 'y')
  const dx = read(nodes, at - TANGENT, 'x') - read(nodes, at + TANGENT, 'x')
  const dy = read(nodes, at - TANGENT, 'y') - read(nodes, at + TANGENT, 'y')
  const dz = read(nodes, at - TANGENT, 'z') - read(nodes, at + TANGENT, 'z')
  const long = Math.hypot(dx, dy, dz) || 1
  out.dx = dx / long
  out.dy = dy / long
  out.dz = dz / long
  return out
}
function read(nodes, at, axis) {
  const last = nodes.length - 1
  const to = Math.max(0, Math.min(last, at))
  const i = Math.min(last - 1, Math.floor(to))
  return spline(nodes[Math.max(0, i - 1)][axis], nodes[i][axis], nodes[i + 1][axis], nodes[Math.min(last, i + 2)][axis], to - i)
}
//
// On by its own speed, down by its weight, over `tick` s.
//
function fall(inst, tick) {
  const { nodes } = inst
  const longer = tick / inst.tick
  inst.tick = tick
  nodes.forEach((node, i) => {
    const { x, y, z } = node
    const share = i / (nodes.length - 1)
    const keep = (1 - along(AIR, share) * tick) * longer
    node.x += (x - node.wasX) * keep
    node.y += (y - node.wasY) * keep + GRAVITY * along(WEIGHT, share) * tick * tick
    node.z += (z - node.wasZ) * keep - z * FLATTEN * tick
    node.wasX = x
    node.wasY = y
    node.wasZ = z
  })
}
//
// The chest held the way the neck points.
//
function pull({ nodes, neck, step }, way) {
  const to = Math.round(MUSCLE_TO * (nodes.length - 1))
  for (let i = 1; i <= to; i++) {
    const node = nodes[i]
    const by = along(MUSCLE, i / to)
    node.x += (neck.x - way.x * step * i - node.x) * by
    node.y += (neck.y - way.y * step * i - node.y) * by
    node.z += (neck.z - way.z * step * i - node.z) * by
  }
}
//
// The neck where it is, every point at its distance, no bend too sharp, nothing
// under the floor.
//
function hold({ nodes, neck, step }, floor) {
  nodes[0].x = neck.x
  nodes[0].y = neck.y
  nodes[0].z = neck.z
  for (let i = 1; i < nodes.length; i++) {
    part(nodes[i - 1], nodes[i], step, i === 1 ? 0 : HALF, true)
    i > 1 && part(nodes[i - 2], nodes[i], step * 2 * along(BEND, i / (nodes.length - 1)), i === 2 ? 0 : HALF, false)
    nodes[i].y > floor && (nodes[i].y = floor)
  }
}
//
// Two points brought to `far` px from each other (or only no nearer than that);
// `a` goes its share of the way, `b` the rest.
//
function part(a, b, far, share, isExact) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const dz = b.z - a.z
  const long = Math.hypot(dx, dy, dz) || Number.EPSILON
  if (!isExact && long >= far) return
  const by = (long - far) / long
  a.x += dx * by * share
  a.y += dy * by * share
  a.z += dz * by * share
  b.x -= dx * by * (1 - share)
  b.y -= dy * by * (1 - share)
  b.z -= dz * by * (1 - share)
}
