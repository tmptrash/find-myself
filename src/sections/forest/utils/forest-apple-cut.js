import * as FruitBody from './forest-fruit-body.js'
//
// An apple bitten too small rolls no more for the hero (forest-apple-roll.js). He sees why by himself: each time he fails to push it he looks at the
// bitten place for LOOK_SEC s.
//
const LOOK_SEC = 1.3
//
// He has left it, and may try anew, this many px from it.
//
const APART = 60

/**
 * What the hero remembers of the bitten apple he has just tried to push.
 * @returns {Object} Cut inst
 */
export function create() {
  return { tried: null, lookFor: 0, at: { x: 0, y: 0 } }
}

/**
 * Runs his look on, and forgets the apple once he has left it (each frame).
 * @param {Object} inst - Cut inst
 * @param {number} x - World X of the hero's middle
 * @param {number} dt - Frame delta
 */
export function onUpdate(inst, x, dt) {
  inst.lookFor = Math.max(0, inst.lookFor - dt)
  const { tried } = inst
  if (tried && (tried.removed || tried.carried || Math.abs(tried.x - x) > APART)) inst.tried = null
}

/**
 * He runs against a bitten apple, or comes down on it, and it does not roll: once each time he comes up to it.
 * @param {Object} inst - Cut inst
 * @param {Object} fruit - Tree fruit spot
 */
export function onStuck(inst, fruit) {
  if (inst.tried === fruit) return
  inst.tried = fruit
  inst.lookFor = LOOK_SEC
  const middle = FruitBody.biteMiddle(fruit)
  inst.at.x = fruit.x + middle.x
  inst.at.y = fruit.y + middle.y
}

/**
 * The bitten place he looks at now.
 * @param {Object} inst - Cut inst
 * @returns {{x: number, y: number}|null} World point
 */
export function lookAt({ lookFor, at }) {
  return lookFor > 0 ? at : null
}
