import * as DryFlowers from '../components/cave-dry-flowers.js'
import * as StalkEye from '../components/cave-stalk-eye.js'
import * as CaveSound from './cave-sound.js'
import { CFG } from '../../../cfg.js'
//
// What is heard as anyone touches a stalk-eye (awake, asleep or blind) or a dry
// flower: a light touch, once as his middle comes onto it — not again while it
// stays on it, nor till it has been off it AGAIN s (AGAIN_STILL for one who
// goes slower than STILL_PACE px/s: the stalk swaying to and fro under him is
// no rattle); a small body's softer (its weight, LEAST at the least). His
// middle and not his side: a step away and back is a touch again. One thing
// sounds no oftener than every GAP s: a row of balls rolling by is no rattle.
// Only a body within REACH px of a thing across is asked whether it is on it
// (a stalk-eye's stalk leans no farther off its eye).
//
const AGAIN = 0.05
const AGAIN_STILL = 0.5
const STILL_PACE = 30
const GAP = 0.12
const LEAST = 0.3
const HEAR = CFG.audio.hear.hop
const REACH = 360

/**
 * Creates the record of who is on what.
 * @param {Array<Object>} eyes - The stalk-eyes
 * @param {Object} flowers - The dry flowers (cave-dry-flowers.js)
 * @param {Object} sound - Cave sound instance
 * @returns {Object} Touch inst
 */
export function create(eyes, flowers, sound) {
  return { eyes, flowers, sound, time: 0, middle: { x1: 0, x2: 0, y1: 0, y2: 0 }, onEyes: eyes.map(createMark), onFlowers: flowers.flowers.map(createMark) }
}

/**
 * Finds who has come onto what this frame, and lets it be heard.
 * @param {Object} inst - Touch inst
 * @param {Array<Object>} bodies - Who is about: their boxes, middles (x), paces (vx, vy) and weights, each one's own object kept from frame to frame
 * @param {{x: number, y: number}} ear - Where the hero is
 * @param {number} dt - Frame time (s)
 * @param {{eyes: boolean, flowers: boolean}} shown - What of them is shown
 */
export function onUpdate(inst, bodies, ear, dt, shown) {
  inst.time += dt
  for (let i = 0; i < inst.eyes.length && shown.eyes; i++) listenAt(inst, inst.onEyes[i], bodies, ear, dt, inst.eyes[i].eye, meetsEye, inst.eyes[i], CaveSound.playEyeTouch)
  for (let i = 0; i < inst.flowers.flowers.length && shown.flowers; i++) listenAt(inst, inst.onFlowers[i], bodies, ear, dt, inst.flowers.flowers[i].foot, meetsFlower, i, CaveSound.playDryTouch)
}
function meetsEye(inst, eye, body) {
  return StalkEye.meets(eye, body)
}
function meetsFlower(inst, i, body) {
  return DryFlowers.meets(inst.flowers, i, body)
}
//
// Who was last on a thing (`last`: each body's moment), and when it was last
// heard.
//
function createMark() {
  return { last: new WeakMap(), heardAt: -Infinity }
}
//
// One thing at `at`, if the hero could hear it: who is on it now (`isOn`
// asked of it by `which`, the thing itself or its number).
//
function listenAt(inst, mark, bodies, ear, dt, at, isOn, which, play) {
  const near = CaveSound.nearOf(ear, at.x, at.y, HEAR)
  if (near <= 0) return
  for (let i = 0; i < bodies.length; i++) {
    if (Math.abs(bodies[i].x - at.x) > REACH) continue
    isOn(inst, which, middleOf(inst, bodies[i], dt)) && note(inst, mark, bodies[i], near, at.x, play)
  }
}
//
// A body's middle, top to bottom, with the way it has come this frame: a
// running one steps over a thin stalk between two frames.
//
function middleOf(inst, body, dt) {
  const { middle } = inst
  const from = body.x - body.vx * dt
  middle.x1 = Math.min(from, body.x)
  middle.x2 = Math.max(from, body.x)
  middle.y1 = body.y1
  middle.y2 = body.y2
  return middle
}
function note(inst, mark, body, near, x, play) {
  const since = inst.time - (mark.last.get(body) ?? -Infinity)
  mark.last.set(body, inst.time)
  const again = Math.hypot(body.vx, body.vy) < STILL_PACE ? AGAIN_STILL : AGAIN
  if (since < again || inst.time - mark.heardAt < GAP) return
  mark.heardAt = inst.time
  play(inst.sound, near * Math.max(LEAST, Math.min(1, body.weight)), x)
}
