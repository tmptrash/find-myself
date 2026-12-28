import { CFG } from '../../../cfg.js'
import { getRGB } from '../../../utils/helper.js'
//
// The look of the forest's small flies (forest-fireflies.js flies them), painted by code once per live k: a
// little dark fly seen from the side, its wings at WINGS places of their beat, from up over it to down by its sides, and once more as it sits, its wings laid
// along its back. One sheet, so all of them go in one batch.
//
const SPRITE = 'forest-fly-v2'
const DENSITY = 5
const CELL = { w: 9, h: 10 }
const WINGS = 5
const SITTING = WINGS
const FRAMES = WINGS + 1
//
// The wings beat BEAT.hz times a second, up and down, now quicker and now slower (by `jerk` of a beat, every `every` s): seen to beat, not a blur.
//
const BEAT = { hz: 8, jerk: 0.35, every: 0.9 }
const WING = { seen: 0.6, long: 1.95, wide: 0.72, up: 1.75, down: -0.6, apart: 0.35 }
const TAU = Math.PI * 2
//
// A fly's radius (its size in the swarm) to its picture's size; turning round it gets no narrower than NARROW.
//
const SIZE = { base: 0.52, more: 0.2 }
const NARROW = 0.5
//
// Flying it hangs a little aslant, its head up (rad).
//
const HANG = 0.22
const bakedFor = new WeakSet()

/**
 * Creates the look.
 * @param {Object} k - Kaplay instance
 * @returns {Object} Look inst
 */
export function create(k) {
  bakedFor.has(k) || bake(k)
  return { k, pos: k.vec2(0, 0), white: k.rgb(255, 255, 255) }
}

/**
 * Draws one.
 * @param {Object} inst - Look inst
 * @param {number} x - World X of its middle
 * @param {number} y - World Y
 * @param {number} radius - Its size
 * @param {number} facing - Which way it is turned: -1 left … 1 right
 * @param {number} time - Its wings' clock (s)
 * @param {boolean} isSitting - Its wings are laid along its back
 * @param {number} [opacity=1] - Opacity
 */
export function onDraw({ k, pos, white }, x, y, radius, facing, time, isSitting, opacity = 1) {
  const scale = SIZE.base * Math.min(1, radius) + SIZE.more * radius
  pos.x = x
  pos.y = y
  k.drawSprite({ sprite: SPRITE, frame: isSitting ? SITTING : strokeAt(time), pos, anchor: 'center', width: Math.max(NARROW, Math.abs(facing)) * CELL.w * scale, height: CELL.h * scale, flipX: facing < 0, color: white, opacity })
}

/**
 * The colour of a chewed one.
 * @param {Object} k - Kaplay instance
 * @returns {Object} Kaplay colour
 */
export function bodyColor(k) {
  return getRGB(k, CFG.visual.colors.palette.fly.body)
}
//
// Which place of their beat the wings are at: down and up again.
//
function strokeAt(time) {
  const beat = time * BEAT.hz + Math.sin(time * TAU / BEAT.every) * BEAT.jerk
  return Math.round(Math.abs(1 - 2 * (beat - Math.floor(beat))) * (WINGS - 1))
}
function bake(k) {
  bakedFor.add(k)
  const canvas = document.createElement('canvas')
  canvas.width = CELL.w * DENSITY * FRAMES
  canvas.height = CELL.h * DENSITY
  const ctx = canvas.getContext('2d')
  ctx.scale(DENSITY, DENSITY)
  for (let i = 0; i < FRAMES; i++) {
    ctx.save()
    ctx.translate(CELL.w * (i + 0.5), CELL.h / 2)
    i === SITTING ? paintSitting(ctx) : paintFlying(ctx, i)
    ctx.restore()
  }
  k.loadSprite(SPRITE, canvas, { sliceX: FRAMES, singular: true, filter: 'linear' })
}
//
// Headed right, its legs hanging; the wings turn round their roots on its back, the far one a little behind the near one.
//
function paintFlying(ctx, stroke) {
  const { wing } = CFG.visual.colors.palette.fly
  ctx.rotate(-HANG)
  const turn = WING.down + (WING.up - WING.down) * stroke / (WINGS - 1)
  paintWing(ctx, wing, turn - WING.apart)
  paintBody(ctx, 0.5)
  paintWing(ctx, wing, turn)
}
//
// A wing raised `turn` rad off its back (under 0: down by its side).
//
function paintWing(ctx, color, turn) {
  ctx.save()
  ctx.translate(0.35, -0.55)
  ctx.rotate(turn)
  ctx.globalAlpha = WING.seen
  part(ctx, color, -WING.long, 0, WING.long, WING.wide, 0)
  ctx.restore()
}
function paintSitting(ctx) {
  paintBody(ctx, 1)
  ctx.globalAlpha = WING.seen
  part(ctx, CFG.visual.colors.palette.fly.wing, -1.1, -0.65, 2.2, 0.65, -0.12)
}
//
// The legs (`reach`: how far down), the hind body, the chest, the head with its big eye.
//
function paintBody(ctx, reach) {
  const { body, shine, eye } = CFG.visual.colors.palette.fly
  ctx.strokeStyle = body
  ctx.lineWidth = 0.24
  ctx.beginPath()
  ;[-0.6, 0.2, 0.9].forEach(x => {
    ctx.moveTo(x, 0.5)
    ctx.lineTo(x - 0.5, 0.7 + reach)
  })
  ctx.stroke()
  part(ctx, body, -1.25, 0.1, 1.45, 0.85, -0.12)
  part(ctx, body, 0.5, -0.1, 0.95, 0.9, 0)
  part(ctx, body, 1.75, 0, 0.65, 0.65, 0)
  part(ctx, shine, 0.35, -0.5, 0.6, 0.28, 0)
  part(ctx, shine, -1.3, -0.3, 0.85, 0.24, -0.12)
  part(ctx, eye, 1.95, -0.1, 0.36, 0.42, 0)
}
function part(ctx, color, x, y, rx, ry, turn) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, turn, 0, TAU)
  ctx.fill()
}
