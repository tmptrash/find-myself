import * as DryFlowers from '../components/cave-dry-flowers.js'
import * as StalkEye from '../components/cave-stalk-eye.js'
import * as CaveSound from './cave-sound.js'
import { CFG } from '../../../cfg.js'
//
// What is heard as anyone touches a stalk-eye (awake, asleep or blind) or a dry
// flower: a light touch, once as he comes onto it — not again while he stays
// on it, nor till he has been off it AGAIN s; a small body's softer (its
// weight, LEAST at the least). One thing sounds no oftener than every GAP s: a
// row of balls rolling by is no rattle.
//
const AGAIN = 0.5
const GAP = 0.12
const LEAST = 0.3
const HEAR = CFG.audio.hear.hop

/**
 * Creates the record of who is on what.
 * @param {Array<Object>} eyes - The stalk-eyes
 * @param {Object} flowers - The dry flowers (cave-dry-flowers.js)
 * @param {Object} sound - Cave sound instance
 * @returns {Object} Touch inst
 */
export function create(eyes, flowers, sound) {
  return { eyes, flowers, sound, time: 0, onEyes: eyes.map(createMark), onFlowers: flowers.flowers.map(createMark) }
}

/**
 * Finds who has come onto what this frame, and lets it be heard.
 * @param {Object} inst - Touch inst
 * @param {Array<Object>} bodies - Who is about: their boxes and weights, each one's own object kept from frame to frame
 * @param {{x: number, y: number}} ear - Where the hero is
 * @param {number} dt - Frame time (s)
 * @param {{eyes: boolean, flowers: boolean}} shown - What of them is shown
 */
export function onUpdate(inst, bodies, ear, dt, shown) {
  inst.time += dt
  shown.eyes && inst.eyes.forEach((eye, i) => listenAt(inst, inst.onEyes[i], bodies, ear, eye.eye, body => StalkEye.meets(eye, body), CaveSound.playEyeTouch))
  shown.flowers && inst.flowers.flowers.forEach((flower, i) => listenAt(inst, inst.onFlowers[i], bodies, ear, flower.foot, body => DryFlowers.meets(inst.flowers, i, body), CaveSound.playDryTouch))
}
//
// Who was last on a thing (`last`: each body's moment), and when it was last
// heard.
//
function createMark() {
  return { last: new WeakMap(), heardAt: -Infinity }
}
//
// One thing at `at`, if the hero could hear it: who is on it now.
//
function listenAt(inst, mark, bodies, ear, at, isOn, play) {
  const near = CaveSound.nearOf(ear, at.x, at.y, HEAR)
  if (near <= 0) return
  for (let i = 0; i < bodies.length; i++) isOn(bodies[i]) && note(inst, mark, bodies[i], near, at.x, play)
}
function note(inst, mark, body, near, x, play) {
  const since = inst.time - (mark.last.get(body) ?? -Infinity)
  mark.last.set(body, inst.time)
  if (since < AGAIN || inst.time - mark.heardAt < GAP) return
  mark.heardAt = inst.time
  play(inst.sound, near * Math.max(LEAST, Math.min(1, body.weight)), x)
}
