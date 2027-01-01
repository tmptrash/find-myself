import * as FruitBody from './forest-fruit-body.js'
//
// Why a bitten apple rolls no more for the hero (forest-apple-roll.js) is shown by its cut: its pale flesh is lit in gold (drawn in
// forest-tree-fruit.js) as he first sees it bitten, within SEEN px of him, and again each time he fails to push it; then he looks at the bitten place too, for LOOK_SEC s.
// The light comes up over GLOW.rise s, stays for GLOW.holds and goes out over GLOW.falls.
//
const SEEN = 300
const LOOK_SEC = 1.3
const GLOW = { rise: 0.22, holds: 1.1, falls: 0.9 }
const GLOW_SEC = GLOW.rise + GLOW.holds + GLOW.falls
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
 * Lights the cuts he sees for the first time and runs their light on (each frame).
 * @param {Object} inst - Cut inst
 * @param {Array<Object>} fruits - The level's tree fruit spots
 * @param {number} x - World X of the hero's middle
 * @param {number} footY - World Y of his soles
 * @param {number} dt - Frame delta
 */
export function onUpdate(inst, fruits, x, footY, dt) {
  inst.lookFor = Math.max(0, inst.lookFor - dt)
  for (let i = 0; i < fruits.length; i++) {
    const fruit = fruits[i]
    if (!fruit.biteVersion) continue
    fruit.cutLitFor = Math.max(0, (fruit.cutLitFor ?? 0) - dt)
    if (fruit.isCutSeen || fruit.carried || Math.hypot(fruit.x - x, fruit.y - footY) > SEEN) continue
    fruit.isCutSeen = true
    light(fruit)
  }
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
  light(fruit)
}

/**
 * The bitten place he looks at now.
 * @param {Object} inst - Cut inst
 * @returns {{x: number, y: number}|null} World point
 */
export function lookAt({ lookFor, at }) {
  return lookFor > 0 ? at : null
}

/**
 * How bright an apple's cut is lit.
 * @param {Object} fruit - Tree fruit spot
 * @returns {number} 0 … 1
 */
export function litShare({ cutLitFor = 0 }) {
  const share = Math.max(0, Math.min(1, (GLOW_SEC - cutLitFor) / GLOW.rise, cutLitFor / GLOW.falls))
  return share * share * (3 - 2 * share)
}
//
// One lit already stays lit for longer: its light does not go out and come up again.
//
function light(fruit) {
  const left = fruit.cutLitFor ?? 0
  const risen = Math.min(1, left / GLOW.falls)
  fruit.cutLitFor = left > GLOW.holds + GLOW.falls ? left : GLOW_SEC - GLOW.rise * risen
}
