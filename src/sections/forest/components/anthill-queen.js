import * as Picture from '../utils/forest-anthill-picture.js'
//
// The queen of the anthill (anthill.js) in the deepest chamber. Heavy as she is she mostly rests, breathing and
// stirring; now and then she crawls a little way along the chamber's floor, slowly, and back, turning round for it. The passages are too narrow
// for her, so she never leaves the chamber.
//
// She breathes by so much of her length and stirs by so much (rad).
//
const BREATH = { by: 0.025, pace: 1.7 }
const STIR = { by: 0.045, pace: 0.43 }
const RAD_TO_DEG = 180 / Math.PI
//
// REST: how long between two crawls (s), `short` of it if she only turns back (`again`: how often). CRAWL: `pace` px/s, got to and left off at `ease` a second, no slower than `least` px/s till she is
// there; no shorter than `near` steps, where there is room; past the chamber's middle it is the likelier by `back` to be the way back, before it the way on. Every crawl is a whole number of steps long, so that she stops with all her feet on the floor.
//
const REST = { least: 1.8, range: 4.2, short: 0.25, again: 0.35 }
const CRAWL = { pace: 8.5, ease: 3, least: 2.5, near: 4, back: 0.35 }
//
// She turns round in TURN s by way of the viewer, treading round: pictures of their own (forest-anthill-queen-turn.js).
//
const TURN = 1.3
const HALF = 0.5

/**
 * Puts her in her chamber.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {{sprite: string, w: number, h: number, frames: number, turn: Object}} cfg.picture - Her steps and her turn (forest-anthill-picture.js)
 * @param {number} cfg.x - World X of the chamber's middle
 * @param {number} cfg.y - World Y of her middle
 * @param {number} cfg.room - How far from the chamber's middle hers may be (px)
 * @param {number} cfg.at - Where she is at first, from it (px)
 * @returns {Object} Queen inst
 */
export function create({ k, picture, x, y, room, at }) {
  return { k, picture, x, room, at, goal: at, way: 1, pace: 0, steps: 0, turnT: 1, rest: laterOf(REST), time: 0, pos: k.vec2(x + at, y), turnPos: k.vec2(x + at, y + (picture.turn.h - picture.h) * HALF) }
}

/**
 * Runs her on.
 * @param {Object} inst - Queen inst
 * @param {number} dt - Frame delta
 */
export function onUpdate(inst, dt) {
  inst.time += dt
  if (inst.turnT < 1) {
    inst.turnT = Math.min(1, inst.turnT + dt / TURN)
    return
  }
  if (inst.goal === inst.at) return restOn(inst, dt)
  crawl(inst, dt)
}

/**
 * Draws her.
 * @param {Object} inst - Queen inst
 */
export function onDraw({ k, picture, pos, turnPos, time, way, turnT, steps }) {
  const isTurning = turnT < 1
  const { turn } = picture
  const { sprite, w, h } = isTurning ? turn : picture
  k.drawSprite({
    sprite,
    frame: isTurning ? Math.floor(turnT * turn.frames) * turn.stands + steps : Math.floor((steps * HALF % 1) * picture.frames),
    pos: isTurning ? turnPos : pos,
    width: w * (1 + Math.sin(time * BREATH.pace) * BREATH.by),
    height: h,
    anchor: 'center',
    flipX: isTurning ? way > 0 : way < 0,
    angle: Math.sin(time * STIR.pace) * STIR.by * RAD_TO_DEG
  })
}
//
// Lying there till she is for a crawl, more often the other way than on.
//
function restOn(inst, dt) {
  inst.rest -= dt
  if (inst.rest > 0) return
  const { at, room } = inst
  const isBack = Math.random() < HALF + Math.sign(at * inst.way) * CRAWL.back
  const way = isBack ? -inst.way : inst.way
  const free = Math.floor((room - at * way) / Picture.STEP)
  inst.rest = laterOf(REST) * (Math.random() < REST.again ? REST.short : 1)
  if (free < CRAWL.near) return
  inst.goal = at + way * Picture.STEP * (CRAWL.near + Math.floor(Math.random() * (free - CRAWL.near + 1)))
  if (way === inst.way) return
  inst.way = way
  inst.turnT = 0
}
//
// A bit on her way, her feet going with the floor.
//
function crawl(inst, dt) {
  const left = Math.abs(inst.goal - inst.at)
  const wanted = Math.max(CRAWL.least, Math.min(CRAWL.pace, left * CRAWL.ease))
  inst.pace += (wanted - inst.pace) * Math.min(1, dt * CRAWL.ease)
  const gone = Math.min(left, inst.pace * dt)
  inst.steps += gone / Picture.STEP
  inst.at += inst.way * gone
  if (gone === left) {
    inst.at = inst.goal
    inst.pace = 0
    inst.steps = Math.round(inst.steps) % 2
  }
  inst.pos.x = inst.turnPos.x = inst.x + inst.at
}
function laterOf({ least, range }) {
  return least + Math.random() * range
}
