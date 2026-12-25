import { FOREST_CFG } from '../cfg.js'
import { HOLES, MOUND } from './forest-anthill-plan.js'
import { perlin2 } from '../../../utils/gradient-noise.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
//
// The anthill over the ground, painted by code (px from its middle on the ground's line, y
// down): a cone of pellets of earth the ants have carried out, round-topped with a crater, its
// sides steep under the top and running out into a wide low skirt, a lower shoulder on its right;
// lit from above on the left, dry needles and bits of twig lying down its sides, its foot strewn wide.
//
export const BOX = { x1: -88, y1: -66, x2: 88, y2: 6 }
const SEED = 7703
//
// Its outline: how sharply its sides fall away, how round its top is, how far the top leans; its
// shoulder (px from the middle, high, wide); how the whole wanders.
//
const FALL = 1.55
const ROUND = 0.16
const LEAN = -4
const SHOULDER = { x: 30, high: 11, wide: 12 }
const WAVE = { px: 1.5, len: 11 }
const OUTLINE_STEP = 2
//
// Pellets, laid in rows from the top down, each over the ones above it as scales are: how far
// apart, their half size and how much it varies, how far they lie off their place; each has a dark
// foot and a lit top.
//
const PELLET = { gap: 4.1, row: 3, r: 2.6, vary: 0.8, off: 1.3, flat: 0.8 }
const PELLET_SHADE = 0.4
const PELLET_LIT = { x: -0.3, y: -0.38, r: 0.42 }
//
// The light on it: its least, what the height adds, the side turned to it, and chance.
//
const LIGHT = { base: 0.42, high: 0.24, side: 0.42, vary: 0.16 }
const LUMP = { len: 15, much: 0.22 }
//
// Needles and twigs lying down the slope, off it by `off` rad at the most; crumbs at its foot.
//
const NEEDLES = { count: 46, long: 5, range: 5, wide: 0.7, off: 0.5 }
const TWIGS = [{ x: -31, up: 0.55, long: 17, turn: 0.35 }, { x: 14, up: 0.5, long: 15, turn: -0.5 }, { x: 45, up: 0.45, long: 13, turn: 0.4 }, { x: -9, up: 0.28, long: 14, turn: -0.3 }]
const TWIG_WIDE = 1.3
const CRUMBS = { count: 130, r: 0.6, range: 1.3, wide: 84 }
const LINE_WIDE = 1.5
const LIP = { count: 30, out: 1.2, r: 0.9, range: 0.8 }

/**
 * Paints it.
 * @param {CanvasRenderingContext2D} ctx - Context, its origin on the mound's middle at the ground's line
 */
export function paint(ctx) {
  const rng = createSeededRandom(SEED)
  const { pellets, needles, base, line, crumbs } = FOREST_CFG.anthill.mound
  ctx.lineCap = 'round'
  strewCrumbs(ctx, rng, crumbs)
  outline(ctx)
  ctx.fillStyle = base
  ctx.fill()
  ctx.strokeStyle = line
  ctx.lineWidth = LINE_WIDE
  ctx.stroke()
  layPellets(ctx, rng, pellets, line)
  layNeedles(ctx, rng, needles, line)
  TWIGS.forEach(twig => layTwig(ctx, twig, line, needles))
  HOLES.forEach(hole => paintHole(ctx, rng, hole))
}

/**
 * How high it is over the ground's line.
 * @param {number} x - Px from its middle
 * @returns {number} Px, 0 past its foot
 */
export function heightAt(x) {
  const u = Math.abs(x) / MOUND.half
  if (u >= 1) return 0
  const off = Math.abs(x - LEAN * (1 - u)) / MOUND.half
  const near = (Math.sqrt(off * off + ROUND * ROUND) - ROUND) / (Math.sqrt(1 + ROUND * ROUND) - ROUND)
  const cone = Math.pow(Math.max(0, 1 - near), FALL)
  const far = (x - SHOULDER.x) / SHOULDER.wide
  const wave = perlin2(x / WAVE.len, 0, SEED) * WAVE.px * 2 * Math.min(1, cone * 3)
  return Math.max(0, MOUND.high * cone + SHOULDER.high * Math.exp(-far * far) + wave)
}
function outline(ctx) {
  ctx.beginPath()
  ctx.moveTo(-MOUND.half, 1)
  for (let x = -MOUND.half; x <= MOUND.half; x += OUTLINE_STEP) ctx.lineTo(x, -heightAt(x))
  ctx.lineTo(MOUND.half, 1)
  ctx.closePath()
}
function slopeAt(x) {
  return Math.atan2(heightAt(x - 3) - heightAt(x + 3), 6)
}
function layPellets(ctx, rng, tones, line) {
  for (let up = MOUND.high; up > -1; up -= PELLET.row) {
    for (let x = -MOUND.half; x <= MOUND.half; x += PELLET.gap) {
      const at = x + (rng() - 0.5) * 2 * PELLET.off
      const high = up + (rng() - 0.5) * 2 * PELLET.off
      const r = PELLET.r + (rng() - 0.5) * 2 * PELLET.vary
      high <= heightAt(at) - r * 0.7 && pellet(ctx, at, -high, r, toneOf(tones, rng, at, high), line)
    }
  }
}
//
// The tone a pellet has by the light where it lies, in soft patches.
//
function toneOf(tones, rng, x, up) {
  const patch = perlin2(x / LUMP.len, up / LUMP.len, SEED + 1) * LUMP.much
  const lit = LIGHT.base + LIGHT.high * up / MOUND.high - Math.sin(slopeAt(x)) * LIGHT.side + patch + (rng() - 0.5) * LIGHT.vary
  return Math.max(0, Math.min(tones.length - 2, Math.floor(lit * (tones.length - 1))))
}
function pellet(ctx, x, y, r, tone, line) {
  const { pellets } = FOREST_CFG.anthill.mound
  ctx.globalAlpha = PELLET_SHADE
  dot(ctx, line, x + r * 0.15, y + r * 0.3, r * 1.1)
  ctx.globalAlpha = 1
  dot(ctx, pellets[tone], x, y, r)
  dot(ctx, pellets[tone + 1], x + r * PELLET_LIT.x, y + r * PELLET_LIT.y, r * PELLET_LIT.r)
}
function dot(ctx, color, x, y, r) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.ellipse(x, y, r, r * PELLET.flat, 0, 0, Math.PI * 2)
  ctx.fill()
}
function layNeedles(ctx, rng, tones, line) {
  for (let i = 0; i < NEEDLES.count; i++) {
    const x = (rng() * 2 - 1) * MOUND.half * 0.9
    const up = heightAt(x) * (0.08 + rng() * 0.88)
    const turn = slopeAt(x) + (rng() - 0.5) * 2 * NEEDLES.off
    const long = NEEDLES.long + rng() * NEEDLES.range
    stick(ctx, line, x + 0.3, 0.5 - up, turn, long, NEEDLES.wide)
    stick(ctx, tones[Math.floor(rng() * tones.length)], x, -up, turn, long, NEEDLES.wide)
  }
}
function layTwig(ctx, { x, up, long, turn }, line, tones) {
  const y = -heightAt(x) * up
  const a = slopeAt(x) + turn
  stick(ctx, line, x, y, a, long, TWIG_WIDE + 1)
  stick(ctx, tones[0], x, y, a, long, TWIG_WIDE)
  stick(ctx, tones.at(-1), x, y - TWIG_WIDE * 0.3, a, long * 0.7, TWIG_WIDE * 0.3)
}
function stick(ctx, tone, x, y, a, long, wide) {
  const dx = Math.cos(a) * long / 2
  const dy = Math.sin(a) * long / 2
  ctx.strokeStyle = tone
  ctx.lineWidth = wide
  ctx.beginPath()
  ctx.moveTo(x - dx, Math.min(2, y - dy))
  ctx.lineTo(x + dx, Math.min(2, y + dy))
  ctx.stroke()
}
function strewCrumbs(ctx, rng, tones) {
  for (let i = 0; i < CRUMBS.count; i++) {
    const x = (rng() * 2 - 1) * CRUMBS.wide
    dot(ctx, tones[Math.floor(rng() * tones.length)], x, 1 - rng() * 1.5, CRUMBS.r + rng() * CRUMBS.range * (1 - Math.abs(x) / CRUMBS.wide))
  }
}
//
// A hole: a dark mouth in a raised ring of pellets, the ring's far side in shade, its near one lit.
//
function paintHole(ctx, rng, { x, y, rx, ry }) {
  const { hole, line } = FOREST_CFG.anthill.mound
  for (let i = 0; i < LIP.count; i++) {
    const a = -Math.PI / 2 + (i + rng() * 0.6) / LIP.count * Math.PI * (i % 2 ? 1 : -1)
    const tone = Math.sin(a) > 0 ? 3 : 1
    pellet(ctx, x + Math.cos(a) * (rx + LIP.out), y + Math.sin(a) * (ry + LIP.out), LIP.r + rng() * LIP.range, tone, line)
  }
  ctx.fillStyle = hole
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  ctx.fill()
}
