import { CFG } from '../../../cfg.js'
import { getRGB } from '../../../utils/helper.js'
//
// The look of the forest's small flies (forest-fireflies.js flies them), painted by code once per live k: a
// little dark fly seen from the side, its wings a blur (WINGS strokes of them), and once more as it sits, its wings laid
// along its back. One sheet, so all of them go in one batch.
//
const SPRITE = 'forest-fly-v1'
const DENSITY = 5
const CELL = { w: 9, h: 8 }
const WINGS = 2
const SITTING = WINGS
const FRAMES = WINGS + 1
const WING_HZ = 21
const WING_SEEN = 0.42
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
  k.drawSprite({ sprite: SPRITE, frame: isSitting ? SITTING : Math.floor(time * WING_HZ) % WINGS, pos, anchor: 'center', width: Math.max(NARROW, Math.abs(facing)) * CELL.w * scale, height: CELL.h * scale, flipX: facing < 0, color: white, opacity })
}

/**
 * The colour of a chewed one.
 * @param {Object} k - Kaplay instance
 * @returns {Object} Kaplay colour
 */
export function bodyColor(k) {
  return getRGB(k, CFG.visual.colors.palette.fly.body)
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
// Headed right: the wings in the air over it, up at one stroke and level at the next; its legs hang.
//
function paintFlying(ctx, stroke) {
  const { wing } = CFG.visual.colors.palette.fly
  ctx.rotate(-HANG)
  ctx.globalAlpha = WING_SEEN
  part(ctx, wing, -0.7, -1.5, 2.1, 0.8, stroke ? 0.15 : 0.95)
  part(ctx, wing, 0.5, -1.7, 1.9, 0.75, stroke ? -0.35 : -1.1)
  ctx.globalAlpha = 1
  paintBody(ctx, 0.5)
}
function paintSitting(ctx) {
  paintBody(ctx, 1)
  ctx.globalAlpha = WING_SEEN * 1.4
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
