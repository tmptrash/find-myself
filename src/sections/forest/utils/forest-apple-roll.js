import { CFG } from '../../../cfg.js'
import * as AppleCut from './forest-apple-cut.js'
import * as FruitBody from './forest-fruit-body.js'
import * as Sound from '../../../utils/sound.js'
import { forestFruitRollSpan, letForestFruitRollFar } from './forest-tree-fruit.js'

//
// The hero rolls a fallen apple before him: his feet, FOOT_HALF px either side of his middle, meet it
// as he runs and send it off AHEAD times as fast as he goes, so it rolls well away from him, slows down in the
// grass and is met again. Slower than WALK px/s he pushes nothing. One with too little of it left (FruitBody.rolls) rolls no more for him: he steps over it
// and looks at where it is bitten (forest-apple-cut.js). Another apple before it takes BEHIND of both their radii of its room.
//
const FOOT_HALF = 11
const AHEAD = 1.6
const WALK = 30
const BEHIND = 0.95
//
// Come down on it out of the air with no run, he squeezes it out to the side it lies on at this pace (px/s).
//
const SQUEEZE = 105
//
// Toward the end of its room it is sent ever slower (px/s for each px left), so it stops there by itself
// and he steps over it.
//
const END_SLOW = 1.2
//
// Sent off from rest (slower than REST of the pace it is given) it is heard: as loud as this share of its fall.
//
const REST = 0.35
const TAP_VOLUME = 0.4

const roomScratch = { x1: 0, x2: 0 }

/**
 * What the hero's rolling of fallen apples remembers from frame to frame.
 * @returns {Object} Roll inst
 */
export function create() {
  return { heroX: null, wasInAir: false, cut: AppleCut.create() }
}

/**
 * Sends the apple at the hero's feet on ahead of him.
 * @param {Object} inst - Roll inst
 * @param {Object} levelInst - Forest level inst (its apples, their ground and sound)
 * @param {Object} hero - The hero this frame
 * @param {number} hero.x - World X of his middle
 * @param {number} hero.footY - World Y of his soles
 * @param {boolean} hero.grounded - He stands on something
 * @param {number} floorY - Ground surface Y
 * @param {number} dt - Frame delta
 */
export function onUpdate(inst, levelInst, { x, footY, grounded }, floorY, dt) {
  const pace = inst.heroX === null || dt <= 0 ? 0 : (x - inst.heroX) / dt
  const hasLanded = grounded && inst.wasInAir
  inst.heroX = x
  inst.wasInAir = !grounded
  const spots = levelInst.treeFruitSpots
  if (!spots?.length) return
  AppleCut.onUpdate(inst.cut, x, dt)
  const groundAt = levelInst.appleGround?.at
  for (let i = 0; i < spots.length; i++) {
    const fruit = spots[i]
    isLoose(fruit) && Math.abs(fruit.x - x) < FOOT_HALF + fruit.r && footY > (groundAt ? groundAt(fruit.x) : floorY) - fruit.r * 2 &&
      sendOff(inst, levelInst, fruit, x, pace, hasLanded)
  }
}

/**
 * The bitten place of an apple that did not roll for him: he looks at it for a moment.
 * @param {Object} inst - Roll inst
 * @returns {{x: number, y: number}|null} World point
 */
export function lookAt({ cut }) {
  return AppleCut.lookAt(cut)
}
function isLoose(fruit) {
  return !fruit.attached && !fruit.removed && !fruit.carried && !fruit.airborne && !fruit.fadeOutStarted
}
//
// Only what lies ahead of him is sent on: one he has stepped over stays behind.
//
function sendOff(inst, levelInst, fruit, heroX, pace, hasLanded) {
  const isRun = Math.abs(pace) > WALK
  if (!isRun && !hasLanded) return
  const side = Math.sign(fruit.x - heroX) || 1
  const way = isRun ? Math.sign(pace) : side
  if (way !== side) return
  if (!FruitBody.rolls(fruit)) return AppleCut.onStuck(inst.cut, fruit)
  forestFruitRollSpan(levelInst, roomScratch)
  const left = (way > 0 ? roomScratch.x2 - fruit.x : fruit.x - roomScratch.x1) - roomOfOthers(levelInst.treeFruitSpots, fruit, way)
  const wanted = Math.min(isRun ? Math.abs(pace) * AHEAD : SQUEEZE, Math.max(0, left) * END_SLOW)
  const now = FruitBody.pace(fruit) * way
  if (now >= wanted) return
  letForestFruitRollFar(fruit)
  FruitBody.push(fruit, wanted * way)
  const { sound } = levelInst
  now < wanted * REST && wanted > WALK && sound && Sound.playForestAppleSoftFall(sound, Sound.heard(sound, fruit.x, fruit.y, CFG.audio.hear.step) * TAP_VOLUME, fruit.x)
}
//
// What the apples lying before it take of the way to the end of its room.
//
function roomOfOthers(spots, fruit, way) {
  let room = 0
  let r = fruit.r
  for (let i = 0; i < spots.length; i++) {
    const other = spots[i]
    if (other === fruit || !isLoose(other) || (other.x - fruit.x) * way <= 0) continue
    room += (r + other.r) * BEHIND
    r = other.r
  }
  return room
}
