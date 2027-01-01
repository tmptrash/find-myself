import { CFG } from '../../../cfg.js'
import { getRGB } from '../../../utils/helper.js'
//
// Now and then a little feather comes off a bird of the trees on the wing (tree-birds.js onShed): its flight's pace soon
// leaves it, and it goes down as feathers do, swinging to and fro, slower at the end of every swing and lying over to it, comes to
// lie on the ground or on the water and is gone by and by.
//
// SWING: how far it goes to a side (px), how fast (rad/s), how far it lies over (rad); FALL: px/s, `still` of it at a
// swing's end; HOLD: how much of its first pace is left after a second; LIES, FADES: s; DEEP px in the ground.
//
const SWING = { least: 9, range: 9, pace: 2.1, stray: 0.7, tilt: 0.75 }
const FALL = { least: 30, range: 14, still: 0.45 }
const HOLD = 0.08
const LIES = { least: 2.5, range: 2.5 }
const FADES = 4
const DEEP = 0.5
const LEN = { least: 9, range: 4 }
const SLOPE_PX = 5
const MOST = 24
const SHOWN_PAD = 20
const SHAFT_W = 0.7
const TAU = Math.PI * 2
const BYTE = 255
//
// Its shape, its quill's end at the left, in shares of its length; its shaft runs past the vane.
//
const VANE = [[-0.3, 0.02], [-0.12, -0.13], [0.15, -0.2], [0.4, -0.15], [0.5, -0.02], [0.36, 0.1], [0.1, 0.13], [-0.14, 0.1]]
const SHAFT = [[-0.5, 0.06], [0, -0.01], [0.42, -0.04]]

/**
 * Creates the feathers, none yet.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay inst
 * @param {(x: number) => number} cfg.groundAt - What they come down on: the ground's or the water's Y at an X
 * @returns {Object} Feathers inst
 */
export function create({ k, groundAt }) {
  return {
    k, groundAt, list: [],
    vane: VANE.map(() => k.vec2(0, 0)),
    shaft: SHAFT.map(() => k.vec2(0, 0)),
    vaneColor: getRGB(k, CFG.visual.colors.palette.forestBird.feather),
    shaftColor: getRGB(k, CFG.visual.colors.palette.forestBird.quill),
    color: k.rgb(0, 0, 0)
  }
}

/**
 * One comes off a bird.
 * @param {Object} inst - Feathers inst
 * @param {number} x - World X
 * @param {number} y - World Y
 * @param {number} vx - The bird's pace then (px/s)
 * @param {number} vy
 * @param {{r: number, g: number, b: number}} tint - What the bird is seen through
 */
export function shed(inst, x, y, vx, vy, tint) {
  const { list } = inst
  list.length >= MOST && list.shift()
  list.push({
    x, y, vx, vy, tint, angle: 0, isLying: false, left: pick(LIES) + FADES, len: pick(LEN),
    swing: pick(SWING), pace: SWING.pace + (Math.random() - 0.5) * SWING.stray, phase: Math.random() * TAU, fall: pick(FALL), side: Math.random() < 0.5 ? -1 : 1
  })
}

/**
 * Lets them fall, lie and go.
 * @param {Object} inst - Feathers inst
 * @param {number} dt - Frame delta
 */
export function onUpdate(inst, dt) {
  const { list } = inst
  let kept = 0
  for (const one of list) {
    one.isLying ? lie(inst, one, dt) : fall(inst, one, dt)
    if (one.left > 0) list[kept++] = one
  }
  list.length = kept
}

/**
 * Draws those in the air or those that lie.
 * @param {Object} inst - Feathers inst
 * @param {boolean} isLying - Which
 * @param {{x1: number, x2: number}} view - The world X span that shows
 */
export function onDraw(inst, isLying, view) {
  for (const one of inst.list) {
    one.isLying === isLying && one.x > view.x1 - SHOWN_PAD && one.x < view.x2 + SHOWN_PAD && drawOne(inst, one)
  }
}
function fall({ groundAt }, one, dt) {
  one.phase += one.pace * dt
  const held = HOLD ** dt
  one.vx *= held
  one.vy *= held
  const way = Math.cos(one.phase)
  one.x += (one.vx + way * one.swing * one.pace) * dt
  one.y += (one.vy + one.fall * (FALL.still + (1 - FALL.still) * way * way)) * dt
  one.angle = Math.sin(one.phase) * -SWING.tilt
  one.isLying = one.y >= groundAt(one.x)
}
//
// On the ground it lies along it, on the water it goes up and down with it.
//
function lie({ groundAt }, one, dt) {
  one.left -= dt
  one.y = groundAt(one.x) + DEEP
  one.angle = Math.atan2(groundAt(one.x + SLOPE_PX) - groundAt(one.x - SLOPE_PX), SLOPE_PX * 2)
}
function drawOne(inst, { x, y, len, angle, side, tint, left }) {
  const { k, vane, shaft, vaneColor, shaftColor } = inst
  const opacity = Math.min(1, left / FADES)
  const cos = Math.cos(angle) * len
  const sin = Math.sin(angle) * len
  lay(vane, VANE, x, y, cos, sin, side)
  lay(shaft, SHAFT, x, y, cos, sin, side)
  k.drawPolygon({ pts: vane, color: through(inst.color, vaneColor, tint), opacity })
  k.drawLines({ pts: shaft, width: SHAFT_W, color: through(inst.color, shaftColor, tint), opacity })
}
function lay(out, shape, x, y, cos, sin, side) {
  shape.forEach(([along, across], i) => {
    out[i].x = x + along * side * cos - across * sin
    out[i].y = y + along * side * sin + across * cos
  })
}
function through(out, { r, g, b }, tint) {
  out.r = r * tint.r / BYTE
  out.g = g * tint.g / BYTE
  out.b = b * tint.b / BYTE
  return out
}
function pick({ least, range }) {
  return least + Math.random() * range
}
