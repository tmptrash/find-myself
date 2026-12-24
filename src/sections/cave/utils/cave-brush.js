import { createSeededRandom } from '../../../utils/seeded-random.js'
import { toSegment } from './cave-creature-paint.js'
//
// The hero (or an animal) brushing past a stalked plant of the cave (a stalk-eye, a thorn
// shooter — living, blind or dry): its stalk gives a little and swings back
// and forth till it is still again. A damped spring on one angle (rad, to
// the right: + ; STIFF / DAMP, never past MOST), which its owner lays over
// its stalk's pose, more the higher up it. The hero's body — two points of
// it (BODY_HIGH, BODY_LOW px from his middle) — within REACH px of the
// stalk's side touches it: coming against it, or turning back while against
// it, he knocks it (KICK rad/s at PACE_FULL px/s and more, SHARE_LEAST of
// that at the least) the way he goes; going on against it, he drags it
// along (DRAG rad/s²). Only going up or down past it, he pushes it away from
// himself. Standing still (under PACE_LEAST px/s) he moves nothing. An animal
// knocks it the less the lighter it is (`weight`); of several against it the
// one that would knock it hardest does.
//
// These are the numbers of a stalk TALL px long: a longer one is softer
// (slower, and still later), a shorter one harder (within HARD), and each is
// denser or looser than the next and dies down in its own time (DENSE,
// OWN_DAMP: shares): a dense one gives way less.
//
const TALL = 160
const HARD = { least: 0.7, most: 1.4 }
const DENSE = { min: 0.75, range: 0.6 }
const OWN_DAMP = { min: 0.7, range: 0.7 }
const STIFF = 110
const DAMP = 3
const KICK = 2.5
const DRAG = 6
const MOST = 0.24
const PACE_FULL = 420
const PACE_LEAST = 25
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
 * @param {number} seed - Its own
 * @param {number} tall - Its stalk's length (px)
 * @returns {{angle: number, turn: number, way: number, stiff: number, damp: number, give: number}}
 */
export function create(seed, tall) {
  const rng = createSeededRandom(seed)
  const hard = Math.max(HARD.least, Math.min(HARD.most, Math.sqrt(TALL / tall)))
  const dense = DENSE.min + rng() * DENSE.range
  return { angle: 0, turn: 0, way: 0, stiff: STIFF * hard * hard / dense, damp: DAMP * hard * (OWN_DAMP.min + rng() * OWN_DAMP.range), give: 1 / dense }
}

/**
 * The spring a frame on, knocked by the hero if he is against the stalk.
 * @param {Object} inst - From create
 * @param {Array<{x: number, y: number}>} line - The stalk's joints, its foot first
 * @param {number} half - Half its width (px)
 * @param {Array<{x: number, y: number, vx: number, vy: number, weight: number}>} bodies - Those about: middle, pace (px/s), how hard each knocks (1: as the hero)
 * @param {number} dt - Frame time (s)
 * @returns {boolean} Whether its angle changed (the stalk is to be posed anew)
 */
export function onUpdate(inst, line, half, bodies, dt) {
  const was = inst.angle
  const step = Math.min(DT_MOST, dt)
  let near = null
  let by = null
  for (let i = 0; i < bodies.length; i++) {
    if (by && forceOf(bodies[i]) <= forceOf(by)) continue
    const at = touchAt(line, half + REACH, bodies[i])
    if (at === null) continue
    near = at
    by = bodies[i]
  }
  by ? knock(inst, by, near, step) : (inst.way = 0)
  if (inst.angle === 0 && inst.turn === 0) return false
  inst.turn += (-inst.stiff * inst.angle - inst.damp * inst.turn) * step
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
// How hard a body knocks: its pace, by its weight.
//
function forceOf(body) {
  return Math.hypot(body.vx, body.vy) * body.weight
}
//
// Knocked or dragged by him the way he goes (see the header).
//
function knock(inst, body, stalkX, dt) {
  const across = Math.abs(body.vx) >= PACE_LEAST
  const pace = across ? Math.abs(body.vx) : Math.abs(body.vy)
  if (pace < PACE_LEAST) return
  const way = Math.sign(across ? body.vx : stalkX - body.x) || 1
  const share = Math.max(SHARE_LEAST, Math.min(1, pace / PACE_FULL)) * body.weight * inst.give
  way !== inst.way ? (inst.turn += way * KICK * share) : (inst.turn += way * DRAG * share * dt)
  inst.way = way
}
