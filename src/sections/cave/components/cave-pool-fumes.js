import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { getRGB } from '../../../utils/helper.js'
import { CAVE_CFG } from '../cfg.js'
import * as Water from '../../../components/water.js'
import * as Pool from '../utils/cave-pool.js'
import * as Stink from './cave-stink.js'
//
// The muddy pool brewing (cave-pool.js), so it is seen to stink before the
// hero steps in: thick bubbles swell slowly on its surface and burst, and the
// same vapour rises off it as off him (cave-stink.js). A bubble comes up every
// EVERY..+RANGE s at a spot DEEP px deep or more, EDGE px off its ends; it
// first rises off the bed, seen dimly through the muddy water: RISE..+RANGE
// px/s, swaying SWAY px, as big as DEEP_SIZE of itself down there, DEEP_SHOWN of
// it showing at the bed and TOP_SHOWN right under the surface, grown to its
// full R..+RANGE px round by then; there it comes on up through the surface,
// half of it over SWELL..+RANGE s, quivers there for HOLD s
// (QUIVER of its size at QUIVER_HZ) and bursts: the water rocks (WAVE), DROPS
// drops of mud fly out of it (up at DROP_UP..+RANGE px/s, DROP_SIDE px/s
// either way, DROP_R px round, back into the water by DROP_FALL px/s²) and
// PUFFS puffs of vapour go up. Between the bubbles one puff rises off
// anywhere on it every STEAM_EVERY s. All of it runs only while it is in view.
//
const SPRITE = 'cave0-mud-bubble-v2'
const BAKE_R = 24
const GRAIN_SEED = 7823
const EVERY = 0.35
const EVERY_RANGE = 0.8
const DEEP = 8
const RISE = 38
const RISE_RANGE = 26
const SWAY = 2.5
const SWAY_HZ = 0.8
const DEEP_SIZE = 0.45
const DEEP_SHOWN = 0.14
const TOP_SHOWN = 0.6
const EDGE = 12
const TRIES = 6
const SWELL = 0.9
const SWELL_RANGE = 0.8
const HOLD = 0.35
const QUIVER = 0.06
const QUIVER_HZ = 5
const R = 6
const R_RANGE = 8
const WAVE = 0.16
const DROPS = 5
const DROP_UP = 45
const DROP_UP_RANGE = 45
const DROP_SIDE = 34
const DROP_R = 1.4
const DROP_FALL = 260
const PUFFS = 3
const PUFF_SPREAD = 5
const BURST_THICK = 0.9
const BURST_SIZE = 1.3
const STEAM_EVERY = 0.16
const STEAM_THICK = 0.8
const STEAM_SIZE = 2.6
const VIEW_PAD = 60
const HALF = 0.5
const TAU = Math.PI * 2
const bakedFor = new WeakSet()

/**
 * Creates the pool's bubbles and vapour (the bubble baked once per live k).
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {Object} cfg.pool - The pool (cave-pool.js)
 * @param {(x: number, r: number) => void} cfg.onPop - A bubble burst: its X, its radius
 * @returns {Object} Fumes inst
 */
export function create(cfg) {
  const { k, pool, onPop } = cfg
  bakedFor.has(k) || bake(k)
  bakedFor.add(k)
  return { k, pool, onPop, steam: Stink.create({ k }), bubbles: [], drops: [], bubbleIn: 0, steamIn: 0, mud: getRGB(k, CAVE_CFG.pool.paint.light) }
}

/**
 * Runs the bubbles and the vapour on.
 * @param {Object} inst - Fumes inst
 * @param {number} dt - Frame time (s)
 * @param {{left: number, right: number, top: number, bottom: number}} view - Visible world rect
 */
export function onUpdate(inst, dt, view) {
  if (!isSeen(inst, view)) return
  inst.bubbleIn -= dt
  inst.bubbleIn <= 0 && swell(inst)
  inst.steamIn -= dt
  inst.steamIn <= 0 && steam(inst)
  for (let i = inst.bubbles.length - 1; i >= 0; i--) {
    const bubble = inst.bubbles[i]
    if (bubble.under > 0) {
      bubble.under -= bubble.rise * dt
      bubble.age += dt
      continue
    }
    bubble.t += dt
    if (bubble.t < bubble.swell + HOLD) continue
    inst.bubbles.splice(i, 1)
    burst(inst, bubble)
  }
  updateDrops(inst, dt)
  Stink.onUpdate(inst.steam, dt, null, 0)
}

/**
 * Draws the bubbles in the water and on it, and their drops (over the pool's water).
 * @param {Object} inst - Fumes inst
 * @param {{left: number, right: number, top: number, bottom: number}} view - Visible world rect
 */
export function onDraw(inst, view) {
  if (!isSeen(inst, view)) return
  const { k, bubbles, drops } = inst
  for (let i = 0; i < bubbles.length; i++) bubbles[i].under > 0 ? drawDeep(inst, bubbles[i]) : drawRising(inst, bubbles[i])
  for (let i = 0; i < drops.length; i++) k.drawSprite({ sprite: SPRITE, pos: k.vec2(drops[i].x, drops[i].y), anchor: 'center', width: DROP_R * 2, height: DROP_R * 2, color: inst.mud })
}

/**
 * Draws the vapour (over whoever wades in the pool).
 * @param {Object} inst - Fumes inst
 * @param {{left: number, right: number, top: number, bottom: number}} view - Visible world rect
 */
export function onDrawSteam(inst, view) {
  Stink.onDraw(inst.steam, view)
}
function isSeen({ pool }, view) {
  return pool.x2 > view.left - VIEW_PAD && pool.x1 < view.right + VIEW_PAD && pool.level > view.top - VIEW_PAD && pool.level < view.bottom + VIEW_PAD
}
//
// A new bubble where the pool is deep enough for it (none this time if no
// such spot turned up).
//
function swell(inst) {
  inst.bubbleIn = EVERY + Math.random() * EVERY_RANGE
  const x = spotOn(inst, DEEP)
  if (x === null) return
  const deep = Pool.bedAt(inst.pool, x) - inst.pool.level
  inst.bubbles.push({ x, r: R + Math.random() * R_RANGE, deep, under: deep, rise: RISE + Math.random() * RISE_RANGE, age: 0, t: 0, swell: SWELL + Math.random() * SWELL_RANGE })
}
//
// A bubble on its way up through the mud, the plainer the nearer the surface.
//
function drawDeep({ k, pool }, { x, r, deep, under, age }) {
  const up = 1 - under / deep
  const size = r * 2 * (DEEP_SIZE + (1 - DEEP_SIZE) * up * up)
  k.drawSprite({
    sprite: SPRITE,
    pos: k.vec2(x + Math.sin(age * SWAY_HZ * TAU) * SWAY * (1 - up), pool.level + (Water.surfaceAt(pool.water, x) - pool.level) * up + Math.max(under, size * HALF)),
    anchor: 'center',
    width: size,
    height: size,
    opacity: DEEP_SHOWN + (TOP_SHOWN - DEEP_SHOWN) * up
  })
}
//
// The same bubble coming up through the surface till half of it is out: what
// is over the water grows plain, what is still under it stays dim.
//
function drawRising({ k, pool }, { x, r, t, swell }) {
  const u = Math.min(1, t / swell)
  const size = r * 2 * (1 + (u < 1 ? 0 : Math.sin((t - swell) * QUIVER_HZ * TAU) * QUIVER))
  const share = u * (2 - u) * HALF
  const y = Water.surfaceAt(pool.water, x)
  const left = x - size * HALF
  k.drawSprite({ sprite: SPRITE, pos: k.vec2(left, y), quad: k.quad(0, share, 1, 1 - share), width: size, height: size * (1 - share), opacity: TOP_SHOWN })
  share > 0 && k.drawSprite({ sprite: SPRITE, pos: k.vec2(left, y - size * share), quad: k.quad(0, 0, 1, share), width: size, height: size * share, opacity: TOP_SHOWN + (1 - TOP_SHOWN) * u })
}
function steam(inst) {
  inst.steamIn = STEAM_EVERY
  const x = spotOn(inst, 0)
  x !== null && Stink.puff(inst.steam, { x, y: inst.pool.level }, STEAM_THICK, STEAM_SIZE)
}
function spotOn({ pool }, deep) {
  for (let i = 0; i < TRIES; i++) {
    const x = pool.x1 + EDGE + Math.random() * (pool.x2 - pool.x1 - EDGE * 2)
    if (Pool.bedAt(pool, x) - pool.level >= deep) return x
  }
  return null
}
//
// A bubble bursts: a wave, drops, vapour, its sound.
//
function burst(inst, { x, r }) {
  const y = Water.surfaceAt(inst.pool.water, x)
  Pool.disturb(inst.pool, x, WAVE)
  for (let i = 0; i < DROPS; i++) inst.drops.push({ x, y: y - r, vx: (Math.random() * 2 - 1) * DROP_SIDE, vy: -DROP_UP - Math.random() * DROP_UP_RANGE })
  for (let i = 0; i < PUFFS; i++) Stink.puff(inst.steam, { x: x + (Math.random() * 2 - 1) * PUFF_SPREAD, y: y - r }, BURST_THICK, BURST_SIZE)
  inst.onPop(x, r)
}
function updateDrops(inst, dt) {
  for (let i = inst.drops.length - 1; i >= 0; i--) {
    const drop = inst.drops[i]
    drop.vy += DROP_FALL * dt
    drop.x += drop.vx * dt
    drop.y += drop.vy * dt
    drop.y > inst.pool.level && inst.drops.splice(i, 1)
  }
}
//
// The bubble: a ball of thin mud, lit from the upper left, its skin drawn
// darker round, a glint on it.
//
function bake(k) {
  const paint = CAVE_CFG.pool.paint
  const canvas = document.createElement('canvas')
  canvas.width = BAKE_R * 2
  canvas.height = BAKE_R * 2
  const ctx = canvas.getContext('2d')
  const body = ctx.createRadialGradient(BAKE_R * 0.7, BAKE_R * HALF, 0, BAKE_R, BAKE_R, BAKE_R)
  body.addColorStop(0, paint.surfaceLine)
  body.addColorStop(HALF, paint.light)
  body.addColorStop(1, paint.deep)
  ctx.fillStyle = body
  ctx.beginPath()
  ctx.arc(BAKE_R, BAKE_R, BAKE_R - 1, 0, TAU)
  ctx.fill()
  ctx.fillStyle = paint.highlight
  ctx.beginPath()
  ctx.ellipse(BAKE_R * 0.68, BAKE_R * 0.42, BAKE_R * 0.16, BAKE_R * 0.09, -HALF, 0, TAU)
  ctx.fill()
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED)
  k.loadSprite(SPRITE, canvas, { singular: true, filter: 'linear' })
}
