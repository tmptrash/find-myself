import { toSegment } from './cave-creature-paint.js'
//
// The hero (or a newt) brushing past a stalked plant of the cave (a stalk-eye, a thorn
// shooter — living, blind or dry): its stalk gives a little and swings back
// and forth till it is still again. A damped spring on one angle (rad, to
// the right: + ; STIFF / DAMP, never past MOST), which its owner lays over
// its stalk's pose, more the higher up it. The hero's body — two points of
// it (BODY_HIGH, BODY_LOW px from his middle) — within REACH px of the
// stalk's side touches it: coming against it, or turning back while against
// it, he knocks it (KICK rad/s at PACE_FULL px/s and more, SHARE_LEAST of
// that at the least) the way he goes; going on against it, he drags it
// along (DRAG rad/s²). Only going up or down past it, he pushes it away from
// himself. Standing still (under PACE_LEAST px/s) he moves nothing.
//
const STIFF = 110
const DAMP = 3
const KICK = 2.5
const DRAG = 6
const MOST = 0.24
const PACE_FULL = 420
const PACE_LEAST = 25
const PACE_SNAP = 80
const SHARE_LEAST = 0.4
const REACH = 22
const BODY_HIGH = -10
const BODY_LOW = 14
const FAR = 420
const REST_ANGLE = 0.002
const REST_TURN = 0.02
const DT_MOST = 1 / 30

/**
 * A plant's brush spring, at rest.
 * @returns {{angle: number, turn: number, way: number}}
 */
export function create() {
  return { angle: 0, turn: 0, way: 0 }
}

/**
 * The hero's body as the plants feel it (see follow): nowhere yet.
 * @returns {{x: number, y: number, vx: number, vy: number, on: boolean}}
 */
export function createBody() {
  return { x: 0, y: 0, vx: 0, vy: 0, on: false }
}

/**
 * Where the hero is now and how fast he goes (null: not there to brush
 * anything). Call once per frame, before the plants' onUpdate.
 * @param {Object} body - From createBody
 * @param {{x: number, y: number}|null} at - His middle
 * @param {number} dt - Frame time (s)
 * @returns {Object|null} The body, or null
 */
export function follow(body, at, dt) {
  if (!at) {
    body.on = false
    return null
  }
  //
  // Put elsewhere at once (a respawn, a throw), he has not gone past anything.
  //
  const went = body.on && dt > 0 && Math.hypot(at.x - body.x, at.y - body.y) <= PACE_SNAP
  body.vx = went ? (at.x - body.x) / dt : 0
  body.vy = went ? (at.y - body.y) / dt : 0
  body.x = at.x
  body.y = at.y
  body.on = true
  return body
}

/**
 * The spring a frame on, knocked by the hero if he is against the stalk.
 * @param {Object} inst - From create
 * @param {Array<{x: number, y: number}>} line - The stalk's joints, its foot first
 * @param {number} half - Half its width (px)
 * @param {Array<Object>} bodies - Those about, from follow: the first against it moves it
 * @param {number} dt - Frame time (s)
 * @returns {boolean} Whether its angle changed (the stalk is to be posed anew)
 */
export function onUpdate(inst, line, half, bodies, dt) {
  const was = inst.angle
  const step = Math.min(DT_MOST, dt)
  let near = null
  for (let i = 0; i < bodies.length && near === null; i++) {
    near = touchAt(line, half + REACH, bodies[i])
    near === null || knock(inst, bodies[i], near, step)
  }
  near === null && (inst.way = 0)
  if (inst.angle === 0 && inst.turn === 0) return false
  inst.turn += (-STIFF * inst.angle - DAMP * inst.turn) * step
  inst.angle = Math.max(-MOST, Math.min(MOST, inst.angle + inst.turn * step))
  Math.abs(inst.angle) < REST_ANGLE && Math.abs(inst.turn) < REST_TURN && (inst.angle = inst.turn = 0)
  return inst.angle !== was
}
//
// The stalk's x where the hero's body is against it (null: he is not).
//
function touchAt(line, reach, body) {
  if (Math.abs(body.x - line[0].x) > FAR || Math.abs(body.y - line[0].y) > FAR) return null
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1]
    const b = line[i]
    if (toSegment(body.x, body.y + BODY_HIGH, a, b) <= reach || toSegment(body.x, body.y + BODY_LOW, a, b) <= reach) return (a.x + b.x) / 2
  }
  return null
}
//
// Knocked or dragged by him the way he goes (see the header).
//
function knock(inst, body, stalkX, dt) {
  const across = Math.abs(body.vx) >= PACE_LEAST
  const pace = across ? Math.abs(body.vx) : Math.abs(body.vy)
  if (pace < PACE_LEAST) return
  const way = Math.sign(across ? body.vx : stalkX - body.x) || 1
  const share = Math.max(SHARE_LEAST, Math.min(1, pace / PACE_FULL))
  way !== inst.way ? (inst.turn += way * KICK * share) : (inst.turn += way * DRAG * share * dt)
  inst.way = way
}
