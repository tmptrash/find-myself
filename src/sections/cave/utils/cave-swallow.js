import { CFG } from '../../../cfg.js'
//
// The lurker swallowing the hero whole (cave-lurker.js), as a heron or a snake
// does with prey wider than its neck. The plant moves its head and tells of
// it; here is what becomes of him, step by step:
//
// CARRY: held by the jaws across his middle he hangs from them, a pendulum
// SWING.long px long: the head pulling away swings him (`turn`, 0: upright).
// DIP: the head ducks under him for DIP_SEC s.
// TOSS: flung up at TOSS_SPEED px/s he flies free, under the game's own
// gravity, turning over so that he comes down head first into the open jaws.
// GULP: his fall drives him FIRST_IN px in, then the throat draws him down
// gulp by gulp (GULP: `sec` a gulp, sliding for `slide` of it, `count` of
// them), his legs kicking the less the deeper he is; he is pressed to THIN of
// his width as he goes in.
// DOWN: all in, he is a lump going down the neck at LUMP.speed px/s, by
// squeezes (LUMP.sec s each) closing behind it, till it is in the plant's foot.
//
// `depth` is how far past the jaws' hinge his foremost end (his head) is, px.
//
export const STEP = { CARRY: 'carry', DIP: 'dip', TOSS: 'toss', GULP: 'gulp', DOWN: 'down' }
export const EVENT = { DIP: 'dip', TOSS: 'toss', CATCH: 'catch', GULP: 'gulp', IN: 'in', DONE: 'done' }
const LONG = 78
const HALF_WIDE = 22
const SWING = { long: 30, damp: 6, most: 1500 }
const DIP_SEC = 0.13
const TOSS_SPEED = 520
const FIRST_IN = 20
const GULP = { sec: 0.32, slide: 0.6, count: 4 }
const THIN = 0.8
const KICK = { turn: 0.13, hz: 5.5 }
const LUMP = { speed: 130, sec: 0.34, least: 0.35 }
//
// The neck round him: his own width and SKIN px of its skin a side, narrowing
// to its own over LEAD px ahead of him and TAIL px behind, where it closes
// tighter than it was, by RING of its width; at either end of him the lump is
// ENDS as wide as at his middle.
//
const SKIN = 2
const LEAD = 16
const TAIL = 12
const RING = 0.22
const ENDS = 0.88
const HALF = 0.5
const TAU = Math.PI * 2

/**
 * Begins: he has just been seized.
 * @param {{x: number, y: number}} hinge - The jaws' hinge (world)
 * @returns {Object} Swallow inst (`step`, `hero`: his middle and turn, `depth`, `thin`: how wide he is pressed, a share)
 */
export function create(hinge) {
  return { step: STEP.CARRY, t: 0, hero: { x: hinge.x, y: hinge.y }, turn: 0, spin: 0, vx: 0, vy: 0, wasX: hinge.x, wasVx: 0, depth: 0, from: 0, gulps: 0, thin: 1 }
}

/**
 * Runs it on by a frame.
 * @param {Object} inst - Swallow inst
 * @param {Object} jaws
 * @param {{x: number, y: number}} jaws.hinge - Their hinge (world)
 * @param {{x: number, y: number}} jaws.way - The way they face (unit)
 * @param {number} jaws.grip - How far out from the hinge they hold him (px)
 * @param {boolean} jaws.isReady - The head is where it swallows
 * @param {number} jaws.neck - The neck's length (px)
 * @param {number} dt - Frame time (s)
 * @returns {string|null} What has just happened (EVENT)
 */
export function onUpdate(inst, jaws, dt) {
  inst.t += dt
  if (inst.step === STEP.CARRY) return carry(inst, jaws, dt)
  if (inst.step === STEP.DIP) return dip(inst, jaws, dt)
  if (inst.step === STEP.TOSS) return fly(inst, jaws, dt)
  if (inst.step === STEP.GULP) return gulp(inst, jaws)
  return goDown(inst, jaws, dt)
}

/**
 * How much of him is out of the throat still.
 * @param {Object} inst - Swallow inst
 * @returns {number} 1 … 0
 */
export function outShare(inst) {
  return Math.max(0, 1 - inst.depth / LONG)
}

/**
 * How far from the jaws' hinge down the neck he makes it wider (px).
 * @param {Object} inst - Swallow inst
 * @returns {number}
 */
export function reach(inst) {
  return inst.depth > 0 ? inst.depth + LEAD : 0
}

/**
 * How much of him is past the neck's lower end, in the plant's foot.
 * @param {Object} inst - Swallow inst
 * @param {number} neck - The neck's length (px)
 * @returns {number} 0 … 1
 */
export function inFoot(inst, neck) {
  return Math.max(0, Math.min(1, (inst.depth - neck) / LONG))
}

/**
 * The neck's half width round him.
 * @param {Object} inst - Swallow inst
 * @param {number} own - Its own half width there (px)
 * @param {number} from - How far down from the jaws' hinge (px)
 * @returns {number} Px
 */
export function neckHalf(inst, own, from) {
  if (inst.depth <= 0) return own
  const back = inst.depth - LONG
  const ahead = smooth((inst.depth + LEAD - from) / LEAD)
  const behind = back > 0 ? smooth((from - back + TAIL) / TAIL) : 1
  const middle = Math.max(0, Math.min(1, (from - back) / LONG))
  const wide = Math.max(own, (HALF_WIDE * THIN + SKIN) * (ENDS + (1 - ENDS) * Math.sin(Math.PI * middle)))
  const ring = back > 0 ? Math.max(0, 1 - Math.abs(from - back + TAIL) / TAIL) : 0
  return own * (1 - RING * ring) + (wide - own) * ahead * behind * Math.min(1, inst.depth / LEAD)
}
//
// Hanging from the jaws: a pendulum its holder pulls along.
//
function carry(inst, jaws, dt) {
  hang(inst, jaws, dt)
  if (!jaws.isReady) return null
  next(inst, STEP.DIP)
  return EVENT.DIP
}
function dip(inst, jaws, dt) {
  hang(inst, jaws, dt)
  if (inst.t < DIP_SEC) return null
  toss(inst, jaws)
  return EVENT.TOSS
}
function hang(inst, { hinge, way, grip }, dt) {
  const vx = (hinge.x - inst.wasX) / dt
  const pull = Math.max(-SWING.most, Math.min(SWING.most, (vx - inst.wasVx) / dt))
  inst.wasX = hinge.x
  inst.wasVx = vx
  inst.spin += ((pull * Math.cos(inst.turn) - CFG.game.gravity * Math.sin(inst.turn)) / SWING.long - SWING.damp * inst.spin) * dt
  inst.turn += inst.spin * dt
  inst.hero.x = hinge.x + way.x * grip
  inst.hero.y = hinge.y + way.y * grip
}
//
// Let go of upward: how long he will be in the air gives the pace he drifts
// and turns over at.
//
function toss(inst, { hinge, way }) {
  const { hero } = inst
  const g = CFG.game.gravity
  const landX = hinge.x + way.x * LONG * HALF
  const landY = hinge.y + way.y * LONG * HALF
  const time = (TOSS_SPEED + Math.sqrt(Math.max(0, TOSS_SPEED * TOSS_SPEED + 2 * g * (landY - hero.y)))) / g
  inst.vy = -TOSS_SPEED
  inst.vx = (landX - hero.x) / time
  inst.spin = (headFirst(way) - inst.turn) / time
  next(inst, STEP.TOSS)
}
function fly(inst, { hinge, way }, dt) {
  const { hero } = inst
  inst.vy += CFG.game.gravity * dt
  hero.x += inst.vx * dt
  hero.y += inst.vy * dt
  inst.turn += inst.spin * dt
  if (inst.vy < 0 || hero.y < hinge.y + way.y * LONG * HALF) return null
  next(inst, STEP.GULP)
  return EVENT.CATCH
}
//
// One gulp: he slides in, then is held; the first one is his own fall.
//
function gulp(inst, jaws) {
  const isFirst = inst.gulps === 0
  const step = isFirst ? FIRST_IN : (LONG - FIRST_IN) / GULP.count
  inst.depth = inst.from + step * smooth(inst.t / (GULP.sec * GULP.slide))
  inst.thin = 1 - (1 - THIN) * Math.min(1, inst.depth / FIRST_IN)
  const out = LONG * HALF - inst.depth
  inst.hero.x = jaws.hinge.x + jaws.way.x * out
  inst.hero.y = jaws.hinge.y + jaws.way.y * out
  inst.turn = headFirst(jaws.way) + KICK.turn * outShare(inst) * Math.sin((inst.t + inst.gulps * GULP.sec) * KICK.hz * TAU)
  if (inst.depth >= LONG) {
    next(inst, STEP.DOWN)
    return EVENT.IN
  }
  if (inst.t < GULP.sec) return null
  inst.from = inst.depth
  inst.gulps++
  next(inst, STEP.GULP)
  return EVENT.GULP
}
function goDown(inst, { neck }, dt) {
  const squeeze = Math.sin(Math.PI * inst.t / LUMP.sec) ** 2
  inst.depth += LUMP.speed * (LUMP.least + (1 - LUMP.least) * 2 * squeeze) * dt
  return inst.depth - LONG > neck ? EVENT.DONE : null
}
function next(inst, step) {
  inst.step = step
  inst.t = 0
}
//
// His turn with his head toward the hinge.
//
function headFirst(way) {
  return Math.atan2(-way.x, way.y)
}
function smooth(u) {
  const v = Math.max(0, Math.min(1, u))
  return v * v * (3 - 2 * v)
}
