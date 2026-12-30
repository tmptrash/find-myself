import { CFG } from '../../../cfg.js'
import { getRGB } from '../../../utils/helper.js'
//
// The look of the forest's fireflies (forest-fireflies.js flies them), painted by code once per
// live k: a small dark beetle seen from the side, its tail with the lamp hanging down, its wings
// a blur (WINGS strokes of them), once with the lamp dark and once lit; and the soft glow of the lamp,
// drawn over the scene as light. The beetle itself is barely seen (SEEN of its dark parts, of its wings): what
// is noticed is the light. One sheet for the bodies, so all of them go in one batch.
//
const SPRITE = { body: 'forest-firefly-v2', glow: 'forest-firefly-glow-v1' }
const DENSITY = 4
const CELL = { w: 11, h: 11 }
const WINGS = 2
const SEEN = { body: 0.4, wings: 0.25, lamp: 0.8 }
const WING_HZ = 14
const LIT_FROM = 0.35
//
// A midge's radius (its size in the swarm) to its body's size and to its glow's (px): the faint light
// close round the lamp, the more it flashes the wider.
//
const BODY = { base: 0.36, more: 0.17 }
const GLOW = { size: 64, base: 5, more: 2.8, flash: 1.1, strong: 0.6, stops: [[0, 1], [0.12, 0.72], [0.35, 0.24], [0.7, 0.05], [1, 0]] }
//
// Where its lamp is, from the middle (px of its own size).
//
const LAMP = { x: -2.1, y: 1.9 }
const HANG = 0.55
//
// A lamp: it burns on steadily for BURN s, its light only breathing a little (by BREATH.depth
// of it at BREATH.speed rad/s), then for a moment it goes down over DIM.down s, stays so for DIM.low
// and comes up again over DIM.up — never out: it glimmers (GLIMMER of it).
//
const BURN = { least: 7, range: 11 }
const DIM = { down: 0.6, low: 0.25, up: 0.45 }
const BREATH = { depth: 0.14, speed: 1.7 }
export const GLIMMER = 0.34
const NEAR_BY = { size: 1, light: 1 }
const bakedFor = new WeakSet()

/**
 * Creates the look.
 * @param {Object} k - Kaplay instance
 * @param {Object|null} [depth=null] - Far back they are smaller, sunk into the air there, their light fainter (none: near by)
 * @param {string} depth.air - The air's colour (hex)
 * @param {number} depth.share - How much of it they take: 0 … 1
 * @param {number} depth.size - How big they are, a share of those near by
 * @param {number} depth.light - How bright, a share of those near by
 * @returns {Object} Look inst
 */
export function create(k, depth = null) {
  bakedFor.has(k) || bake(k)
  const { size, light } = depth ?? NEAR_BY
  const sunk = color => (depth ? color.lerp(getRGB(k, depth.air), depth.share) : color)
  return { k, size, light, pos: k.vec2(0, 0), white: sunk(k.rgb(255, 255, 255)), glow: sunk(getRGB(k, CFG.visual.colors.palette.firefly.glow)) }
}

/**
 * A new lamp's own values, to be spread into the firefly that carries it.
 * @returns {{dimIn: number, lit: number, breath: number}} `lit`: how bright it is now, 0 … 1
 */
export function newLamp() {
  return { dimIn: Math.random() * (BURN.least + BURN.range), lit: 1, breath: Math.random() * Math.PI * 2 }
}

/**
 * Burns a lamp on: `dimIn` runs down as it burns and on below 0 while it is down.
 * @param {Object} fly - What carries it (newLamp)
 * @param {number} dt - Delta time
 * @param {number} t - Clock (s)
 * @returns {number} How far it is up, 0 … 1 (without its breathing)
 */
export function burnLamp(fly, dt, t) {
  fly.dimIn -= dt
  const past = -fly.dimIn
  const rises = past - DIM.down - DIM.low
  rises > DIM.up && (fly.dimIn = BURN.least + Math.random() * BURN.range)
  const lamp = past <= 0 || rises > DIM.up ? 1 : Math.max(0, 1 - past / DIM.down, rises / DIM.up)
  fly.lit = lamp * (1 - BREATH.depth / 2 * (1 + Math.sin(t * BREATH.speed + fly.breath)))
  return lamp
}

/**
 * How bright a firefly's lamp shows: never quite out.
 * @param {Object} fly - What carries it (newLamp)
 * @returns {number} 0 … 1
 */
export function shownOf(fly) {
  return GLIMMER + (1 - GLIMMER) * fly.lit
}

/**
 * Draws the light round one's lamp.
 * @param {Object} inst - Look inst
 * @param {number} x - World X of its middle
 * @param {number} y - World Y
 * @param {number} radius - Its size
 * @param {number} lit - How bright its lamp is: 0 … 1
 */
export function drawGlow({ k, pos, glow, size: big, light }, x, y, radius, lit) {
  const size = (GLOW.base + GLOW.more * radius) * (1 + GLOW.flash * lit) * big
  pos.x = x
  pos.y = y + LAMP.y * scaleOf(radius) * big
  k.drawSprite({ sprite: SPRITE.glow, pos, anchor: 'center', width: size, height: size, color: glow, opacity: GLOW.strong * lit * light, blend: k.BlendMode.Add })
}

/**
 * Draws one.
 * @param {Object} inst - Look inst
 * @param {number} x - World X of its middle
 * @param {number} y - World Y
 * @param {number} radius - Its size
 * @param {number} facing - Which way it is turned: -1 left … 1 right
 * @param {number} time - Its wings' clock (s)
 * @param {number} lit - How bright its lamp is: 0 … 1
 * @param {number} [opacity=1] - Opacity
 */
export function drawBody({ k, pos, white, size }, x, y, radius, facing, time, lit, opacity = 1) {
  const scale = scaleOf(radius) * size
  const wide = Math.max(HANG, Math.abs(facing)) * CELL.w * scale
  pos.x = x
  pos.y = y
  k.drawSprite({ sprite: SPRITE.body, frame: (lit > LIT_FROM ? WINGS : 0) + Math.floor(time * WING_HZ) % WINGS, pos, anchor: 'center', width: wide, height: CELL.h * scale, flipX: facing < 0, color: white, opacity })
}

/**
 * The lamp's colour.
 * @param {Object} k - Kaplay instance
 * @returns {Object} Kaplay colour
 */
export function lampColor(k) {
  return getRGB(k, CFG.visual.colors.palette.firefly.glow)
}
function scaleOf(radius) {
  return BODY.base * Math.min(1, radius) + BODY.more * radius
}
function bake(k) {
  bakedFor.add(k)
  const canvas = document.createElement('canvas')
  canvas.width = CELL.w * DENSITY * WINGS * 2
  canvas.height = CELL.h * DENSITY
  const ctx = canvas.getContext('2d')
  ctx.scale(DENSITY, DENSITY)
  for (let i = 0; i < WINGS * 2; i++) {
    ctx.save()
    ctx.translate(CELL.w * (i + 0.5), CELL.h / 2)
    paintBody(ctx, i % WINGS, i >= WINGS)
    ctx.restore()
  }
  k.loadSprite(SPRITE.body, canvas, { sliceX: WINGS * 2, singular: true, filter: 'linear' })
  k.loadSprite(SPRITE.glow, paintGlow(), { singular: true, filter: 'linear' })
}
//
// Headed right, its body aslant with the tail down on the left: the wings behind, the lamp, the
// dark back, the shield and the head with its feelers.
//
function paintBody(ctx, stroke, isLit) {
  const colors = CFG.visual.colors.palette.firefly
  ctx.rotate(-HANG)
  ctx.globalAlpha = SEEN.wings
  ;[[-0.35, 1], [-1.05, 0.8]].forEach(([turn, share]) => part(ctx, colors.wing, -0.4, -1.9, 2.9 * share, 0.95, turn - stroke * 0.75))
  ctx.globalAlpha = SEEN.lamp
  part(ctx, isLit ? colors.lamp : colors.lampDark, -2.6, 0.35, 1.25, 0.95, 0)
  ctx.globalAlpha = SEEN.body
  part(ctx, colors.body, -0.5, 0, 2.2, 0.95, 0)
  part(ctx, colors.shield, 1.7, 0, 0.85, 0.85, 0)
  part(ctx, colors.body, 2.6, 0.1, 0.6, 0.6, 0)
  ctx.strokeStyle = colors.body
  ctx.lineWidth = 0.28
  ctx.beginPath()
  ;[-0.35, 0.35].forEach(turn => {
    ctx.moveTo(2.9, 0)
    ctx.quadraticCurveTo(3.6, -0.6 + turn, 4.4, -0.7 + turn * 2.2)
  })
  ;[-0.9, 0.2, 1.2].forEach(x => {
    ctx.moveTo(x, 0.7)
    ctx.lineTo(x - 0.5, 1.9)
  })
  ctx.stroke()
}
function part(ctx, color, x, y, rx, ry, turn) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2)
  ctx.fill()
}
function paintGlow() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = GLOW.size
  const ctx = canvas.getContext('2d')
  const half = GLOW.size / 2
  const disc = ctx.createRadialGradient(half, half, 0, half, half, half)
  GLOW.stops.forEach(([at, alpha]) => disc.addColorStop(at, `rgba(255, 255, 255, ${alpha})`))
  ctx.fillStyle = disc
  ctx.fillRect(0, 0, GLOW.size, GLOW.size)
  return canvas
}
