import * as OrganicMotion from './forest-organic-motion.js'
//
// How the water flower's stem bends (drawn by forest-water-flower-shape.js): a
// chain of JOINTS pieces, one on another, the lowest fast in the ground. Each
// has its own turn (rad from how it is painted, to the right: +) and pulls at
// its neighbours, so what touches the stem bends it there, and that runs up and
// down it as a wave, its thin end whipping. The bell, heavy, swings on that end by
// itself.
//
// A piece is held to the one below by STIFF (1/s²; `low` at the foot, `high` at
// the thin end), loses AIR of its speed a second, and RUB of the difference to its
// neighbours' speeds: the small quick ripples die before the slow sway does. The
// last one carries the bell: BELL_WEIGHT times as hard to move. No piece turns
// past MOST from the one below, nor the end past ALL.
//
const JOINTS = 14
const STIFF = { low: 5200, high: 1900 }
const AIR = 2.2
const RUB = 9
const BELL_WEIGHT = 2.6
const MOST = 0.13
const ALL = 0.75
//
// The bell follows the stem's end on a softer spring, thrown on by its jerks.
//
const BELL = { stiff: 70, damp: 3.8, most: 0.6, push: 2.4 }
//
// A touch: PUSH rad/s² on the piece touched for something at full speed, as much
// as it stands upright (a push along it does not turn it), and on all below it,
// less and less (REACH_DOWN pieces).
//
const PUSH = 32
const REACH_DOWN = 5
//
// The bell jerked with no one touching it: JERK rad/s².
//
const JERK = 48
//
// A blow on the ground by its foot runs up it: KICK rad/s, in WAVES half waves
// from the foot to the end.
//
const KICK = 1.5
const WAVES = 2.5
//
// It is never quite still: a slow wave of IDLE rad runs up it, LATE s from the
// foot to the end.
//
const IDLE = 0.055
const IDLE_SPEED = 1.5
const IDLE_SEED = 17.3
const LATE = 1.6

/**
 * Creates the stem's motion, at rest.
 * @returns {Object} Stem inst: `turns` how far every joint is turned now (rad), the foot's first; `bell` the same of the bell
 */
export function create() {
  return {
    turn: new Float64Array(JOINTS + 1),
    speed: new Float64Array(JOINTS + 1),
    force: new Float64Array(JOINTS + 1),
    swing: { value: 0, velocity: 0, acceleration: 0 },
    turns: new Float64Array(JOINTS + 1),
    bell: 0
  }
}

/**
 * Something goes against the stem at one place.
 * @param {Object} inst - Stem inst
 * @param {number} at - Where on it: 0 its foot … 1 its end
 * @param {number} push - How hard, and which way: -1 … 1
 * @param {number} upright - How upright it stands there: 1 straight up … -1 straight down
 * @param {number} dt - Frame delta (s)
 */
export function touch(inst, at, push, upright, dt) {
  const joint = Math.max(1, Math.round(at * JOINTS))
  for (let i = Math.max(1, joint - REACH_DOWN); i <= joint; i++) {
    inst.speed[i] += push * upright * PUSH * (1 - (joint - i) / (REACH_DOWN + 1)) * dt
  }
}

/**
 * Something goes against the bell.
 * @param {Object} inst - Stem inst
 * @param {number} push - How hard, and which way: -1 … 1
 * @param {number} dt - Frame delta (s)
 */
export function touchBell(inst, push, dt) {
  inst.swing.velocity -= push * PUSH / BELL.push * dt
}

/**
 * The bell jerks by itself (a bite off it, its wink): harder than from a touch.
 * @param {Object} inst - Stem inst
 * @param {number} push - How hard, and which way: -1 … 1
 * @param {number} dt - Frame delta (s)
 */
export function jerkBell(inst, push, dt) {
  inst.swing.velocity -= push * JERK * dt
}

/**
 * The ground shakes by its foot.
 * @param {Object} inst - Stem inst
 * @param {number} side - Which way the foot is thrown: 1 right, -1 left
 */
export function kick(inst, side) {
  for (let i = 1; i <= JOINTS; i++) inst.speed[i] += side * KICK * Math.sin(i / JOINTS * WAVES * Math.PI)
}

/**
 * Moves it on by one fixed step.
 * @param {Object} inst - Stem inst
 * @param {number} h - The step (s)
 */
export function step(inst, h) {
  const { turn, speed, force, swing } = inst
  for (let i = 1; i <= JOINTS; i++) {
    const below = stiffAt(i) * (turn[i - 1] - turn[i]) + RUB * (speed[i - 1] - speed[i])
    const above = i < JOINTS ? stiffAt(i + 1) * (turn[i + 1] - turn[i]) + RUB * (speed[i + 1] - speed[i]) : 0
    force[i] = (below + above) / (i === JOINTS ? BELL_WEIGHT : 1) - AIR * speed[i]
  }
  for (let i = 1; i <= JOINTS; i++) {
    speed[i] += force[i] * h
    turn[i] += speed[i] * h
  }
  OrganicMotion.step(swing, turn[JOINTS], BELL.stiff, BELL.damp, h)
}

/**
 * Works out how it stands now.
 * @param {Object} inst - Stem inst
 * @param {number} time - Seconds it has lived
 * @param {number} lean - How far its end leans over by itself (rad)
 */
export function pose(inst, time, lean) {
  const { turn, turns, swing } = inst
  let bent = 0
  for (let i = 1; i <= JOINTS; i++) {
    const up = i / JOINTS
    bent += soft(turn[i] - turn[i - 1], MOST)
    turns[i] = soft(bent + up * (lean + IDLE * OrganicMotion.drift(time - up * LATE, IDLE_SEED, IDLE_SPEED)), ALL)
  }
  inst.bell = turns[JOINTS] + soft(swing.value - turn[JOINTS], BELL.most)
}

/**
 * How far the stem is turned at a place of it now.
 * @param {Object} inst - Stem inst
 * @param {number} at - 0 its foot … 1 its end
 * @returns {number} Rad
 */
export function turnAt({ turns }, at) {
  const place = Math.max(0, Math.min(1, at)) * JOINTS
  const i = Math.min(JOINTS - 1, Math.floor(place))
  return turns[i] + (turns[i + 1] - turns[i]) * (place - i)
}
function stiffAt(i) {
  return STIFF.low + (STIFF.high - STIFF.low) * (i - 1) / (JOINTS - 1)
}
//
// As it is while small, never past `most`.
//
function soft(value, most) {
  return Math.tanh(value / most) * most
}
