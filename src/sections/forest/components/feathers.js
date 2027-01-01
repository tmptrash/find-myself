import { CFG } from '../../../cfg.js'
import { getRGB } from '../../../utils/helper.js'
//
// Now and then a little feather comes off a bird of the trees on the wing (tree-birds.js onShed): its flight's pace soon
// leaves it, and it goes down as feathers do, swinging to and fro, slower at the end of every swing and lying over to it, comes to
// lie on the ground or on the water and is gone by and by.
// It weighs next to nothing, so whoever goes by (addBody) has it long before they touch: the air they push before them and drag
// along takes it with it, and it floats off and goes down again in its own way. One that lies is blown up off the ground.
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
//
// AIR: how far round a body its air is felt (px); WIND: how much of the body's pace that air has (`carry`), of its pace right at
// the feather (`aside`), how much of it goes up (`lift`), how fast it makes way for one that stands still (`part`, px/s), px/s at the
// most; its air goes on for a while after it has stopped (`stays`, s: it comes down on the ground, and the puff goes out from under it); GRIP: how soon the feather has the air's pace (1/s); one just shed feels nothing for GRACE.wait s, all of it GRACE.ease s later.
// By the ground (NEAR_GROUND px) the air pressed down runs out to the sides, SPILL of it, and back up, BACK. FLIES_UP: air of `from` px/s lifts one that lies, off at `least` px/s.
// LEAN: how far it lies over in the wind (rad a px/s), rad at the most; STIRRED: px/s that double its swinging; TURNS: how soon it lies as it is to (1/s).
// JUMP: a body that came farther in a frame (px) was put there.
//
const AIR = 26
const WIND = { carry: 0.55, aside: 0.75, lift: 0.34, part: 18, most: 260, stays: 0.2 }
const GRIP = 15
const GRACE = { wait: 0.3, ease: 0.4 }
const NEAR_GROUND = 26
const SPILL = 0.8
const BACK = 0.5
const FLIES_UP = { from: 24, least: 110 }
const LEAN = { by: 0.008, most: 0.8 }
const STIRRED = 90
const TURNS = 9
const JUMP = 160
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
    k, groundAt, list: [], bodies: [], bodyCount: 0, frame: 0, air: { x: 0, y: 0, up: 0 },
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
    x, y, vx, vy, tint, age: 0, lean: 0, angle: 0, isLying: false, left: pick(LIES) + FADES, len: pick(LEN),
    swing: pick(SWING), pace: SWING.pace + (Math.random() - 0.5) * SWING.stray, phase: Math.random() * TAU, fall: pick(FALL), side: Math.random() < 0.5 ? -1 : 1
  })
}

/**
 * Whether there is any, for whom it is worth telling who goes by.
 * @param {Object} inst - Feathers inst
 * @returns {boolean}
 */
export function isAny({ list }) {
  return list.length > 0
}

/**
 * Tells of one who may go by them this frame, before onUpdate (always in the same order: their pace is how far they came since the last frame).
 * @param {Object} inst - Feathers inst
 * @param {number} x - World X of its middle
 * @param {number} y - World Y of it
 * @param {number} rx - Half its width; 0: it is not there now
 * @param {number} ry - Half its height
 */
export function addBody(inst, x, y, rx, ry) {
  const { bodies, frame } = inst
  const body = bodies[inst.bodyCount] ??= { x, y, rx, ry, dx: 0, dy: 0, vx: 0, vy: 0, at: -1 }
  inst.bodyCount++
  const isFollowed = rx > 0 && body.at === frame - 1 && Math.abs(x - body.x) < JUMP && Math.abs(y - body.y) < JUMP
  body.dx = isFollowed ? x - body.x : 0
  body.dy = isFollowed ? y - body.y : 0
  body.x = x
  body.y = y
  body.rx = rx
  body.ry = ry
  body.at = rx > 0 ? frame : -1
}

/**
 * Lets them fall, lie and go.
 * @param {Object} inst - Feathers inst
 * @param {number} dt - Frame delta
 */
export function onUpdate(inst, dt) {
  const { list } = inst
  let kept = 0
  dt > 0 && stirAir(inst, dt)
  for (const one of list) {
    one.age += dt
    dt > 0 && blow(inst, one, dt)
    one.isLying ? lie(inst, one, dt) : fall(inst, one, dt)
    if (one.left > 0) list[kept++] = one
  }
  list.length = kept
  inst.bodyCount = 0
  inst.frame++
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
//
// The air round a body has its pace at once, and loses it by and by.
//
function stirAir({ bodies, bodyCount }, dt) {
  const left = Math.exp(-dt / WIND.stays)
  for (let i = 0; i < bodyCount; i++) {
    const body = bodies[i]
    const vx = body.dx / dt
    const vy = body.dy / dt
    const isFaster = Math.hypot(vx, vy) > Math.hypot(body.vx, body.vy) * left
    body.vx = isFaster ? vx : body.vx * left
    body.vy = isFaster ? vy : body.vy * left
  }
}
//
// The air round each of those who go by takes it along.
//
function blow(inst, one, dt) {
  const { bodies, bodyCount, air, groundAt } = inst
  const feels = Math.min(1, (one.age - GRACE.wait) / GRACE.ease)
  if (feels <= 0) return
  for (let i = 0; i < bodyCount; i++) {
    const near = airOf(bodies[i], one, air)
    if (near <= 0) continue
    groundAt(one.x) - one.y < NEAR_GROUND && air.y > 0 && spill(bodies[i], one, air)
    air.y -= air.up
    const pace = Math.hypot(air.x, air.y)
    if (one.isLying && pace < FLIES_UP.from) continue
    const less = Math.min(1, WIND.most / pace)
    const grip = 1 - Math.exp(-near * feels * GRIP * dt)
    one.vx += (air.x * less - one.vx) * grip
    one.vy += (air.y * less - one.vy) * grip
    if (!one.isLying) continue
    one.isLying = false
    one.vy = Math.min(one.vy, -FLIES_UP.least * (0.5 + near * 0.5))
  }
}
//
// The air's pace round a body where the feather is (`up`: what of it goes up besides), and how much it is felt there (0: not at all, 1: at the body itself).
//
function airOf({ x, y, rx, ry, vx, vy }, one, air) {
  if (rx <= 0) return 0
  const offX = one.x - x
  const offY = one.y - y
  const far = Math.hypot(offX / (rx + AIR), offY / (ry + AIR))
  if (far >= 1) return 0
  const outX = offX / (rx * rx)
  const outY = offY / (ry * ry)
  const out = Math.hypot(outX, outY) || 1
  const closing = Math.max(0, (vx * outX + vy * outY) / out)
  const aside = closing * WIND.aside + WIND.part
  air.x = vx * WIND.carry + outX / out * aside
  air.y = vy * WIND.carry + outY / out * aside
  air.up = Math.hypot(vx, vy) * WIND.lift
  const touch = Math.min(rx / (rx + AIR), ry / (ry + AIR))
  return Math.min(1, (1 - far) / (1 - touch))
}
//
// Pressed against the ground the air runs out to the feather's side and up again.
//
function spill({ x }, one, air) {
  air.x += (Math.sign(one.x - x) || one.side) * air.y * SPILL
  air.y *= -BACK
}
function fall({ groundAt }, one, dt) {
  one.phase += one.pace * (1 + Math.hypot(one.vx, one.vy) / STIRRED) * dt
  const held = HOLD ** dt
  one.vx *= held
  one.vy *= held
  const way = Math.cos(one.phase)
  one.x += (one.vx + way * one.swing * one.pace) * dt
  one.y += (one.vy + one.fall * (FALL.still + (1 - FALL.still) * way * way)) * dt
  const lean = Math.max(-LEAN.most, Math.min(LEAN.most, one.vx * LEAN.by))
  one.lean += (lean - one.lean) * Math.min(1, TURNS * dt)
  turnTo(one, Math.sin(one.phase) * -SWING.tilt + one.lean, dt)
  one.isLying = one.y >= groundAt(one.x) && one.vy > -FALL.least
}
//
// On the ground it lies along it, on the water it goes up and down with it.
//
function lie({ groundAt }, one, dt) {
  one.left -= dt
  one.y = groundAt(one.x) + DEEP
  one.vx = 0
  one.vy = 0
  turnTo(one, Math.atan2(groundAt(one.x + SLOPE_PX) - groundAt(one.x - SLOPE_PX), SLOPE_PX * 2), dt)
}
function turnTo(one, angle, dt) {
  one.angle += (angle - one.angle) * (1 - Math.exp(-TURNS * dt))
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
