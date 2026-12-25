import { FOREST_CFG } from '../cfg.js'
import { HOLES, MOUND } from './forest-anthill-plan.js'
import { perlin2 } from '../../../utils/gradient-noise.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
//
// The anthill over the ground, painted by code (px from its middle on the ground's line, y
// down): a lopsided dome of dry needles, bits of twig and crumbs of earth, lit from above
// on the left, its foot strewn wide, with the holes the ants go in and out by.
//
export const BOX = { x1: -64, y1: -44, x2: 64, y2: 6 }
const SEED = 7703
//
// Its outline: how blunt the dome is, how far its top leans, how it wanders.
//
const BLUNT = 2.1
const POWER = 0.85
const LEAN = 5
const WAVE = { px: 2.6, len: 13 }
const OUTLINE_STEP = 2
//
// Needles: how many, how long, how thick, how far off the slope they lie (rad); the last
// STRAY of them stick out over its edge; crumbs at its foot; twigs.
//
const NEEDLES = { count: 1500, long: 4, range: 5.5, wide: 0.55, vary: 0.35, off: 0.75 }
const STRAY = 90
const CRUMBS = { count: 120, r: 0.5, range: 1.1, wide: 60 }
const TWIGS = { count: 13, long: 11, range: 8, wide: 1.1 }
const HOLE_LIP = 1.3

/**
 * Paints it.
 * @param {CanvasRenderingContext2D} ctx - Context, its origin on the mound's middle at the ground's line
 */
export function paint(ctx) {
  const rng = createSeededRandom(SEED)
  const { needles, base, shade, line, crumbs } = FOREST_CFG.anthill.mound
  ctx.lineCap = 'round'
  strewCrumbs(ctx, rng, crumbs)
  outline(ctx)
  ctx.fillStyle = base
  ctx.fill()
  ctx.strokeStyle = line
  ctx.lineWidth = 1.4
  ctx.stroke()
  layNeedles(ctx, rng, needles)
  shadeFoot(ctx, shade)
  layTwigs(ctx, rng, line, needles)
  HOLES.forEach(hole => paintHole(ctx, rng, hole))
}

/**
 * How high it is over the ground's line.
 * @param {number} x - Px from its middle
 * @returns {number} Px, 0 past its foot
 */
export function heightAt(x) {
  const u = Math.abs((x - LEAN * (1 - Math.abs(x) / MOUND.half)) / MOUND.half)
  if (u >= 1) return 0
  const dome = Math.pow(1 - Math.pow(u, BLUNT), POWER)
  return Math.max(0, MOUND.high * dome + perlin2(x / WAVE.len, 0, SEED) * WAVE.px * 2 * dome)
}
function outline(ctx) {
  ctx.beginPath()
  ctx.moveTo(-MOUND.half, 1)
  for (let x = -MOUND.half; x <= MOUND.half; x += OUTLINE_STEP) ctx.lineTo(x, -heightAt(x))
  ctx.lineTo(MOUND.half, 1)
  ctx.closePath()
}
//
// The needles, the ones lower down over the upper, each a tone of its own by the light there.
//
function layNeedles(ctx, rng, tones) {
  const laid = Array.from({ length: NEEDLES.count }, (_, i) => {
    const x = (rng() * 2 - 1) * MOUND.half
    const high = heightAt(x)
    return { x, high, up: i < STRAY ? high + rng() : high * Math.sqrt(rng()) }
  }).sort((a, b) => b.up - a.up)
  laid.forEach(({ x, high, up }) => {
    const slope = Math.atan2(heightAt(x - 3) - heightAt(x + 3), 6)
    const lit = 0.2 + 0.55 * up / MOUND.high - slope * 0.22 + (rng() - 0.5) * 0.55 + (high - up < 3 ? 0.12 : 0)
    const tone = tones[Math.max(0, Math.min(tones.length - 1, Math.floor(lit * tones.length)))]
    const a = slope + (rng() - 0.5) * 2 * NEEDLES.off
    needle(ctx, tone, x, -up, a, NEEDLES.long + rng() * NEEDLES.range, NEEDLES.wide + rng() * NEEDLES.vary)
  })
}
function needle(ctx, tone, x, y, a, long, wide) {
  const dx = Math.cos(a) * long / 2
  const dy = Math.sin(a) * long / 2
  ctx.strokeStyle = tone
  ctx.lineWidth = wide
  ctx.beginPath()
  ctx.moveTo(x - dx, Math.min(2, y - dy))
  ctx.lineTo(x + dx, Math.min(2, y + dy))
  ctx.stroke()
}
function shadeFoot(ctx, shade) {
  const fade = ctx.createLinearGradient(0, -MOUND.high * 0.55, 0, 2)
  fade.addColorStop(0, `${shade}00`)
  fade.addColorStop(1, `${shade}99`)
  ctx.save()
  ctx.globalCompositeOperation = 'source-atop'
  ctx.fillStyle = fade
  ctx.fillRect(BOX.x1, -MOUND.high, BOX.x2 - BOX.x1, MOUND.high + 4)
  ctx.restore()
}
function strewCrumbs(ctx, rng, tones) {
  for (let i = 0; i < CRUMBS.count; i++) {
    const x = (rng() * 2 - 1) * CRUMBS.wide
    ctx.fillStyle = tones[Math.floor(rng() * tones.length)]
    ctx.beginPath()
    ctx.arc(x, 1 - rng() * 1.5, CRUMBS.r + rng() * CRUMBS.range * (1 - Math.abs(x) / CRUMBS.wide), 0, Math.PI * 2)
    ctx.fill()
  }
}
function layTwigs(ctx, rng, line, tones) {
  for (let i = 0; i < TWIGS.count; i++) {
    const x = (rng() * 2 - 1) * MOUND.half * 0.85
    const up = heightAt(x) * (0.1 + rng() * 0.85)
    const a = (rng() - 0.5) * 2.2
    const long = TWIGS.long + rng() * TWIGS.range
    needle(ctx, line, x, -up, a, long, TWIGS.wide + 0.7)
    needle(ctx, tones[1 + Math.floor(rng() * 2)], x, -up - 0.15, a, long, TWIGS.wide)
  }
}
//
// A hole: a dark mouth, a lip of crumbs round it, lit below.
//
function paintHole(ctx, rng, { x, y, rx, ry }) {
  const { hole, crumbs } = FOREST_CFG.anthill.mound
  for (let i = 0; i < 34; i++) {
    const a = rng() * Math.PI * 2
    ctx.fillStyle = crumbs[Math.floor(rng() * crumbs.length)]
    ctx.beginPath()
    ctx.arc(x + Math.cos(a) * (rx + HOLE_LIP * 0.6), y + Math.sin(a) * (ry + HOLE_LIP * 0.6), 0.6 + rng() * 0.8, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.fillStyle = hole
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  ctx.fill()
}
