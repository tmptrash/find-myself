import * as Newt from '../sections/cave/components/cave-newt.js'
import * as EcoAtlas from '../sections/cave/utils/cave-eco-atlas.js'
import * as Habitat from '../sections/cave/utils/cave-habitat.js'
import * as Sense from '../sections/cave/utils/cave-eco-sense.js'
//
// The blind newt of the ready screen: the cave's own newt (cave-newt.js)
// on the screen's ground — a bare floor of its own along the moss and the
// stones as the background painted them (cfg.ground; Habitat.along: its
// feet on their tops, its body gliding over them) across the view, EDGE
// px in from either side, a pen it never leaves (no burrow to go down, no
// wall to climb). The hero on the screen walks the same ground (walkY,
// topY). It darts to and fro along it and, every
// REST_EVERY..+RANGE s, waits where it is for REST..+RANGE s, lying down
// on the ground. It is told of nothing (CALM): no danger, no prey, no
// rival — the hero is nothing to it, it never bites him. It thinks every
// THINK s (THINK_SPREAD of it off either way), as the cave's newts in sight
// do; a frame longer than MAX_DT s (the screen being built) moves it by
// MAX_DT only.
//
const EDGE = 40
const REST_EVERY = 6
const REST_EVERY_RANGE = 8
const REST = 2
const REST_RANGE = 3
const THINK = 0.15
const THINK_SPREAD = 0.3
const MAX_DT = 0.1
const HALF = 0.5
const CALM = Object.freeze({ danger: false, dangerX: 0, rival: null, prey: null, preyKind: null, easy: false, preyX: 0, preyY: 0, touch: false, contact: false, quiet: false, want: 0, call: false, callX: 0, flipX: NaN })

/**
 * Creates the newt on the screen's ground (its parts baked on this live k
 * once; load() must have been awaited).
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {number} cfg.w - The view's width (its own px)
 * @param {number} cfg.h - The view's height
 * @param {Float32Array} cfg.ground - The ground's Y in each column of the view (the moss and the stones' tops)
 * @returns {Object} Ready newt inst
 */
export function create(cfg) {
  const { k } = cfg
  const x1 = EDGE
  const x2 = cfg.w - EDGE
  const last = cfg.ground.length - 1
  const floor = Habitat.along(x1, x2, x => cfg.ground[Math.max(0, Math.min(last, Math.round(x)))])
  const parts = EcoAtlas.bakeNewts(k)
  if (!parts) throw new Error('Could not load the newt sheet')
  const newt = Newt.create({ floor, x: x1 + Math.random() * (x2 - x1), parts, holes: [], bare: true })
  Newt.keepWithin(newt, { x1, x2 })
  const inst = {
    k,
    parts,
    newt,
    eco: { floors: [floor], time: 0, tremors: Sense.create() },
    view: { left: 0, top: 0, right: cfg.w, bottom: cfg.h },
    thinkAt: 0,
    since: 0,
    restIn: REST_EVERY + Math.random() * REST_EVERY_RANGE,
    floor
  }
  return inst
}

/**
 * Loads the sheet the newt is drawn from (alone, not the cave's others).
 * @returns {Promise<void>}
 */
export function load() {
  return EcoAtlas.loadNewts()
}

/**
 * Moves the newt on by a frame: its thoughts when due, its rests, its body.
 * @param {Object} inst - Ready newt inst
 * @param {number} dt - Frame time (s)
 */
export function onUpdate(inst, dt) {
  const step = Math.min(dt, MAX_DT)
  inst.eco.time += step
  inst.since += step
  inst.restIn -= step
  inst.restIn <= 0 && rest(inst)
  inst.eco.time >= inst.thinkAt && think(inst)
  Newt.onUpdate(inst.newt, step, inst.eco, true)
}

/**
 * Draws the newt (in the view's own px: the scene tree's scale applies).
 * @param {Object} inst - Ready newt inst
 */
export function onDraw(inst) {
  Newt.onDraw(inst.newt, inst.k, inst.parts, inst.view)
}

/**
 * The line a body rides over the screen's ground at X (the moss and the
 * stones' upper edge, eased: Habitat.along) — the hero walks it too.
 * @param {Object} inst - Ready newt inst
 * @param {number} x - X in the view's px
 * @returns {number} Y in the view's px
 */
export function walkY(inst, x) {
  return Habitat.walkY(inst.floor, x)
}

/**
 * The very top of the screen's ground at X (the moss and the stones as
 * drawn: where a foot is put — the hero's too).
 * @param {Object} inst - Ready newt inst
 * @param {number} x - X in the view's px
 * @returns {number} Y in the view's px
 */
export function topY(inst, x) {
  return Habitat.topY(inst.floor, x)
}
//
// Its thoughts, told of nothing (CALM); the next ones THINK s on.
//
function think(inst) {
  Newt.think(inst.newt, inst.since, CALM, inst.eco)
  inst.since = 0
  inst.thinkAt = inst.eco.time + THINK * (1 + (Math.random() - HALF) * THINK_SPREAD)
}
//
// It stops to wait where it is; the next wait comes after this one and
// some roaming.
//
function rest(inst) {
  const time = REST + Math.random() * REST_RANGE
  Newt.rest(inst.newt, time)
  inst.restIn = time + REST_EVERY + Math.random() * REST_EVERY_RANGE
}
