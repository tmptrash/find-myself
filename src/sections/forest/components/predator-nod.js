//
// The centipede's head while it is calm: it is never held still. By turns, at random, it bows to the ground to sniff,
// is raised to look about, reared higher still, or goes level, and stays so for a while. Of itself it only says how much
// (inst.nod): the pitch is added to the slope's (predator.js), the lift to the head's (predator-body.js).
//
// A pose: `pitch` rad down (up is negative), `lift` px up; it is taken between SIZE.least and SIZE.least + SIZE.more of its size, for HOLD.least..+more s.
// Lying, it takes LYING.share of it and holds it LYING.hold times as long. In the water the head never goes under.
// Looking up at somebody it holds its head GAZE_LIFT px up, the pitch is not its own then (predator.js).
//
const POSES = [
  { pitch: 0, lift: 0 },
  { pitch: 0.4, lift: -2 },
  { pitch: -0.32, lift: 8 },
  { pitch: -0.14, lift: 14 },
  { pitch: 0.2, lift: 5 }
]
const SIZE = { least: 0.75, more: 0.4 }
const HOLD = { least: 0.6, more: 1.3 }
const LYING = { share: 0.7, hold: 1.7 }
const GAZE_LIFT = 30
//
// How fast it goes over to the next pose, and back to none once it has something to do (a second).
//
const EASE = 5
const EASE_BACK = 14

/**
 * The head as it is held now, level.
 * @returns {{pitch: number, lift: number, pose: Object, size: number, left: number}} Its pitch (rad, down positive) and lift (px)
 */
export function create() {
  return { pitch: 0, lift: 0, pose: POSES[0], size: 1, left: Math.random() * HOLD.least }
}

/**
 * Moves the head on.
 * @param {Object} nod - What create gave
 * @param {number} dt - Seconds
 * @param {{isCalm: boolean, isLying: boolean, isSwimming: boolean, isGazing: boolean}} how - Whether it has nothing to do with its head, lies, swims, looks up at somebody
 */
export function onUpdate(nod, dt, { isCalm, isLying, isSwimming, isGazing }) {
  nod.left -= dt
  isCalm && nod.left <= 0 && takeNext(nod, isLying)
  const share = isCalm ? nod.size * (isLying ? LYING.share : 1) : 0
  const pitch = nod.pose.pitch * share
  const lift = isGazing ? GAZE_LIFT : nod.pose.lift * share
  const ease = Math.min(1, dt * (isCalm ? EASE : EASE_BACK))
  nod.pitch += ((isSwimming ? Math.min(0, pitch) : pitch) - nod.pitch) * ease
  nod.lift += ((isSwimming ? Math.max(0, lift) : lift) - nod.lift) * ease
}
//
// Another pose than the one it holds.
//
function takeNext(nod, isLying) {
  const step = 1 + Math.floor(Math.random() * (POSES.length - 1))
  nod.pose = POSES[(POSES.indexOf(nod.pose) + step) % POSES.length]
  nod.size = SIZE.least + Math.random() * SIZE.more
  nod.left = (HOLD.least + Math.random() * HOLD.more) * (isLying ? LYING.hold : 1)
}
