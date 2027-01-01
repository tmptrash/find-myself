import * as Newt from '../sections/cave/components/cave-newt.js'
import * as EcoAtlas from '../sections/cave/utils/cave-eco-atlas.js'
import * as Habitat from '../sections/cave/utils/cave-habitat.js'
import * as Sense from '../sections/cave/utils/cave-eco-sense.js'
import * as CaveSound from '../sections/cave/utils/cave-sound.js'
import * as Hearing from '../utils/hearing.js'
import { CFG } from '../cfg.js'
//
// The blind newt of the ready screen (and of the menu's cave card: there in
// a world of its own scale, unheard — no cfg.sfx): the cave's own newt
// (cave-newt.js) on the screen's ground — a bare floor of its own along the moss and the
// stones as the background painted them (cfg.ground; Habitat.along: its
// feet on their tops, its body gliding over them) across the view, EDGE
// px in from either side, a pen it never leaves (no burrow to go down, no
// wall to climb); its ground runs on TAIL_ROOM px past the pen's ends, for its
// body to lie on: ending with the pen, it left its tail no place by the
// screen's side, and the tail hung down through the ground. The hero on the screen walks the same ground (walkY,
// topY). It darts to and fro along it and, every
// REST_EVERY..+RANGE s, waits where it is for REST..+RANGE s, lying down
// on the ground. It is told of nothing (CALM): no danger, no prey, no
// rival — the hero is nothing to it, it never bites him. It thinks every
// THINK s (THINK_SPREAD of it off either way), as the cave's newts in sight
// do; a frame longer than MAX_DT s (the screen being built) moves it by
// MAX_DT only. Its feet are heard on the ground as in the cave
// (CaveSound.playNewtStep, Newt.heardStep) while it is seen (cfg.heard),
// as loud as the hero hears them where he stands (cfg.ear; gone from the
// screen: its middle) by the levels' rule of distance (Hearing.nearOf) —
// but never under STEP_LEAST of full by him (run off the screen it is silent): wherever it runs on the
// screen its feet are heard, only softer the farther off, from its side of
// him — and STEP_LOUD
// times as loud as in the cave, on a bus of their own
// (CaveSound.createDry, stopped by destroy). Given a scale (cfg.scale) it
// is that many times bigger on the screen: it lives in a world of its own
// px, the view shrunk by the scale (its ground with it), drawn scaled back
// up — its feet still on the ground as drawn, its strides as long as its
// body's grown.
//
const EDGE = 40
const TAIL_ROOM = 160
const REST_EVERY = 6
const REST_EVERY_RANGE = 8
const REST = 2
const REST_RANGE = 3
const THINK = 0.15
const THINK_SPREAD = 0.3
const MAX_DT = 0.1
const STEP_HEAR = CFG.audio.hear.step
const STEP_LEAST = 0.35
const STEP_LOUD = 1.4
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
 * @param {Object} [cfg.sfx] - Sound instance (Sound.create) its footfalls are played on (none: never heard)
 * @param {() => boolean} [cfg.heard] - Whether it is seen now (its feet heard)
 * @param {() => {x: number, y: number}|null} [cfg.ear] - Where the hero is (view px), null while he is gone
 * @param {number} [cfg.scale=1] - How many times bigger it is drawn than its own px
 * @returns {Object} Ready newt inst
 */
export function create(cfg) {
  const { k } = cfg
  const scale = cfg.scale ?? 1
  const w = cfg.w / scale
  const ground = scale === 1 ? cfg.ground : scaledGround(cfg.ground, scale)
  const x1 = EDGE
  const x2 = w - EDGE
  const last = ground.length - 1
  const floor = Habitat.along(x1 - TAIL_ROOM, x2 + TAIL_ROOM, x => ground[Math.max(0, Math.min(last, Math.round(x)))])
  const parts = EcoAtlas.bakeNewts(k)
  if (!parts) throw new Error('Could not load the newt sheet')
  const newt = Newt.create({ floor, x: x1 + Math.random() * (x2 - x1), parts, holes: [], bare: true })
  Newt.keepWithin(newt, { x1, x2 })
  const inst = {
    k,
    parts,
    newt,
    eco: { floors: [floor], time: 0, tremors: Sense.create() },
    view: { left: 0, top: 0, right: w, bottom: cfg.h / scale },
    scale,
    thinkAt: 0,
    since: 0,
    restIn: REST_EVERY + Math.random() * REST_EVERY_RANGE,
    floor,
    steps: cfg.sfx ? CaveSound.createDry(cfg.sfx) : null,
    heard: cfg.heard ?? null,
    ear: cfg.ear ?? null,
    hearAt: { x: 0, y: 0, view: null }
  }
  inst.hearAt.view = inst.view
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
  Newt.heardStep(inst.newt, inst.eco.time) && inst.steps && inst.heard() && playStep(inst)
}

/**
 * Stops its footfalls' bus (the screen left, or its engine gone).
 * @param {Object} inst - Ready newt inst
 */
export function destroy(inst) {
  inst.steps && CaveSound.stop(inst.steps)
}

/**
 * Draws the newt (in the view's own px: the scene tree's scale applies),
 * its own px scaled up to the view's (cfg.scale).
 * @param {Object} inst - Ready newt inst
 */
export function onDraw(inst) {
  const k = inst.k
  if (inst.scale === 1) {
    Newt.onDraw(inst.newt, k, inst.parts, inst.view)
    return
  }
  k.pushTransform()
  k.pushScale(k.vec2(inst.scale, inst.scale))
  Newt.onDraw(inst.newt, k, inst.parts, inst.view)
  k.popTransform()
}

/**
 * Where its head and its body are.
 * @param {Object} inst - Ready newt inst
 * @param {{x: number, y: number}} head - Written: in the view's px
 * @param {{x: number, y: number}} body - Written: the middle of it
 */
export function placeOf({ newt, scale }, head, body) {
  head.x = newt.x * scale
  head.y = newt.y * scale
  const middle = newt.xs.length >> 1
  body.x = newt.xs[middle] * scale
  body.y = newt.ys[middle] * scale
}

/**
 * The line a body rides over the screen's ground at X (the moss and the
 * stones' upper edge, eased: Habitat.along) — the hero walks it too.
 * @param {Object} inst - Ready newt inst
 * @param {number} x - X in the view's px
 * @returns {number} Y in the view's px
 */
export function walkY(inst, x) {
  return Habitat.walkY(inst.floor, x / inst.scale) * inst.scale
}

/**
 * The very top of the screen's ground at X (the moss and the stones as
 * drawn: where a foot is put — the hero's too).
 * @param {Object} inst - Ready newt inst
 * @param {number} x - X in the view's px
 * @returns {number} Y in the view's px
 */
export function topY(inst, x) {
  return Habitat.topY(inst.floor, x / inst.scale) * inst.scale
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
// A footfall of its, as loud as the hero hears it where he stands (the
// screen's middle while he is gone; STEP_LEAST at the least) and as fast
// as it goes — the hero's place in its own px (he is as much bigger).
//
function playStep(inst) {
  const { newt, view } = inst
  if (newt.x < view.left || newt.x > view.right) return
  const ear = inst.ear()
  const at = inst.hearAt
  at.x = ear ? ear.x / inst.scale : (view.left + view.right) * HALF
  at.y = ear ? ear.y / inst.scale : (view.top + view.bottom) * HALF
  CaveSound.hearFrom(inst.steps, at)
  CaveSound.playNewtStep(inst.steps, Math.max(STEP_LEAST, Hearing.nearOf(at, newt.x, newt.y, STEP_HEAR)) * STEP_LOUD, newt.speed, newt.x)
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
//
// The view's ground (its Y in each of the view's columns) in the newt's own
// px: the view shrunk by the scale.
//
function scaledGround(ground, scale) {
  const last = ground.length - 1
  const own = new Float32Array(Math.ceil(ground.length / scale))
  for (let i = 0; i < own.length; i++) own[i] = ground[Math.min(last, Math.round(i * scale))] / scale
  return own
}
