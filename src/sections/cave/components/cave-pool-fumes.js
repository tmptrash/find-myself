import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { getRGB } from '../../../utils/helper.js'
import { CAVE_CFG } from '../cfg.js'
import * as Water from '../../../components/water.js'
import * as Pool from '../utils/cave-pool.js'
import * as Stink from './cave-stink.js'
//
// The muddy pool brewing (cave-pool.js), so it is seen to stink before the
// hero steps in: thick bubbles rise in it and burst on its surface, and the
// same vapour rises off it as off him (cave-stink.js). A bubble goes the way a
// real one does (Clift, Grace & Weber on rising ones; Poujol and others, "The
// Life of a Surface Bubble"; Bird and others on their bursting):
// - It swells on the bed (GROW s) at a spot DEEP px deep or more, EDGE px off
//   the pool's ends and APART px off the others, and lets go of it as it is R..+RANGE px round (small ones oftener than big: SMALL_ODDS) — one every
//   EVERY..+RANGE s.
// - It rises: its buoyancy soon balanced (TAKE_UP s) by the drag, at a speed of
//   its own: in thick mud as its size squared while it is small (CREEP), as the
//   root of it once it is big (RUSH): the big ones overtake the small. The
//   faster, the flatter (FLAT). A small one goes straight up, one over SWAY.from
//   px zigzags, tilting as it goes, a swing every SWAY.long of its widths.
// - Near the surface it slows, squeezing the mud out from over it (SQUEEZE), and
//   lifts the surface ahead of it (LIFT).
// - It comes through and bobs there till its buoyancy and its skin's pull are
//   even (FLOAT): a small one stays under with but a low cap over the surface,
//   a big one stands out as a dome, next to nothing of it left under (OUT) —
//   riding the waves meanwhile.
// - Its film drains THIN..+RANGE s, longer the bigger it is, the dome paler
//   (THIN_SHOWN), and tears at the top: it sinks in from there in TEAR s, a few
//   drops flying off its rim (DROPS).
// - The hole it leaves in the surface falls in on itself (HOLE), and a short jet
//   shoots up out of its middle (JET): the smaller the bubble the higher for its size,
//   and only a small one's throws a drop: mud is too thick for more.
// PUFFS puffs of vapour go up as it bursts; between the bubbles one rises
// off anywhere on it every STEAM_EVERY s. All of it runs only while it is in view.
//
const SPRITE = 'cave0-mud-bubble-v2'
const BAKE_R = 24
const GRAIN_SEED = 7823
const EVERY = 0.35
const EVERY_RANGE = 0.8
const DEEP = 8
const EDGE = 12
const TRIES = 6
const APART = 40
const R = 3.6
const R_RANGE = 9
const SMALL_ODDS = 1.35
const GROW = 0.7
const TAKE_UP = 0.18
const CREEP = 0.95
const RUSH = 21
const FLAT = { most: 0.15, at: 60 }
const SWAY = { from: 8, wide: 0.45, long: 5, tilt: 14 }
const SQUEEZE = 0.35
const LIFT = -0.05
const FLOAT = { pull: 62, damp: 8 }
const OUT = { small: 0.28, big: 0.78 }
const THIN = 0.5
const THIN_RANGE = 0.9
const THIN_SHOWN = 0.72
const TEAR = 0.11
const HOLE = 0.017
const JET = { wait: 0.09, sec: 0.34, wide: 0.42, small: 1.9, big: 0.6, dropFrom: 1.1 }
const DEEP_SHOWN = 0.14
const TOP_SHOWN = 0.6
const DROPS = 4
const DROP_UP = 40
const DROP_UP_RANGE = 40
const DROP_SIDE = 46
const DROP_R = 1.2
const DROP_WAVE = 0.015
const JET_DROP = { up: 105, r: 1.9 }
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
  return { k, pool, onPop, steam: Stink.create({ k }), bubbles: [], jets: [], drops: [], bubbleIn: 0, steamIn: 0, mud: getRGB(k, CAVE_CFG.pool.paint.light) }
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
    moveBubble(inst, bubble, dt)
    if (bubble.torn < TEAR) continue
    inst.bubbles.splice(i, 1)
    fallIn(inst, bubble)
  }
  for (let i = inst.jets.length - 1; i >= 0; i--) runJet(inst, inst.jets[i], dt) || inst.jets.splice(i, 1)
  updateDrops(inst, dt)
  Stink.onUpdate(inst.steam, dt, null, 0)
}

/**
 * Draws the bubbles in the water and on it, their jets and drops (over the pool's water).
 * @param {Object} inst - Fumes inst
 * @param {{left: number, right: number, top: number, bottom: number}} view - Visible world rect
 */
export function onDraw(inst, view) {
  if (!isSeen(inst, view)) return
  const { k, bubbles, jets, drops } = inst
  for (let i = 0; i < bubbles.length; i++) drawBubble(inst, bubbles[i])
  for (let i = 0; i < jets.length; i++) drawJet(inst, jets[i])
  for (let i = 0; i < drops.length; i++) k.drawSprite({ sprite: SPRITE, pos: k.vec2(drops[i].x, drops[i].y), anchor: 'center', width: drops[i].r * 2, height: drops[i].r * 2, color: inst.mud })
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
// such spot turned up). `big`: 0 the smallest … 1; `under`: its middle under the surface;
// `out`: how much of it is over the surface, a share of its height.
//
function swell(inst) {
  inst.bubbleIn = EVERY + Math.random() * EVERY_RANGE
  const x = spotOn(inst, DEEP)
  if (x === null || inst.bubbles.some(bubble => Math.abs(bubble.x - x) < APART)) return
  const big = Math.random() ** SMALL_ODDS
  const deep = Pool.bedAt(inst.pool, x) - inst.pool.level
  inst.bubbles.push({ x, r: R + big * R_RANGE, big, deep, under: deep, v: 0, grown: 0, flat: 0, way: Math.random() * TAU, sways: 0, out: 0, outV: 0, isUp: false, film: THIN + big * THIN_RANGE, thin: 0, torn: 0 })
}
function moveBubble(inst, bubble, dt) {
  if (bubble.grown < 1) {
    bubble.grown = Math.min(1, bubble.grown + dt / GROW)
    bubble.under = bubble.deep - tallOf(bubble) * HALF
    return
  }
  if (bubble.isUp) floatBubble(inst, bubble, dt)
  else riseBubble(inst, bubble, dt)
}
//
// Up through the mud, till its top is at the surface.
//
function riseBubble(inst, bubble, dt) {
  const { r } = bubble
  const over = Math.max(0, bubble.under - tallOf(bubble) * HALF)
  const free = 1 / (1 / (CREEP * r * r) + 1 / (RUSH * Math.sqrt(r)))
  const goes = free * (SQUEEZE + (1 - SQUEEZE) * Math.min(1, over / r))
  bubble.v += (goes - bubble.v) * Math.min(1, dt / TAKE_UP)
  bubble.under -= bubble.v * dt
  bubble.flat += (FLAT.most * Math.min(1, bubble.v / FLAT.at) - bubble.flat) * Math.min(1, dt / TAKE_UP)
  bubble.way += bubble.v * dt / (r * 2 * SWAY.long) * TAU
  bubble.sways = Math.max(0, r - SWAY.from) * SWAY.wide * Math.min(1, over / r)
  over < r && Pool.disturb(inst.pool, bubble.x, LIFT * bubble.big * dt / TAKE_UP)
  if (over > 0) return
  bubble.isUp = true
  bubble.outV = bubble.v / tallOf(bubble)
}
//
// On the surface: bobbing to its height, its film draining till it tears.
//
function floatBubble(inst, bubble, dt) {
  if (bubble.torn > 0 || bubble.thin >= bubble.film) {
    bubble.torn === 0 && tear(inst, bubble)
    bubble.torn += dt
    return
  }
  const rest = OUT.small + (OUT.big - OUT.small) * bubble.big
  bubble.outV += ((rest - bubble.out) * FLOAT.pull - bubble.outV * FLOAT.damp) * dt
  bubble.out = Math.max(0, Math.min(1, bubble.out + bubble.outV * dt))
  bubble.flat += (FLAT.most * bubble.big - bubble.flat) * Math.min(1, dt / TAKE_UP)
  bubble.thin += dt
}
//
// Its half width and its height now: as much gas in it however flat it is.
//
function halfOf({ r, grown, flat }) {
  return r * Math.cbrt(grown) * (1 + flat)
}
function tallOf({ r, grown, flat }) {
  return r * 2 * Math.cbrt(grown) / ((1 + flat) * (1 + flat))
}
function drawBubble(inst, bubble) {
  bubble.isUp ? drawFloating(inst, bubble) : drawDeep(inst, bubble)
}
//
// A bubble on its way up through the mud, the plainer the nearer the surface.
//
function drawDeep({ k, pool }, bubble) {
  const { x, deep, under, way, sways } = bubble
  const up = Math.max(0, 1 - under / deep)
  k.drawSprite({
    sprite: SPRITE,
    pos: k.vec2(x + Math.sin(way) * sways, pool.level + (Water.surfaceAt(pool.water, x) - pool.level) * up + under),
    anchor: 'center',
    width: halfOf(bubble) * 2,
    height: tallOf(bubble),
    angle: sways > 0 ? Math.cos(way) * SWAY.tilt * Math.min(1, sways) : 0,
    opacity: DEEP_SHOWN + (TOP_SHOWN - DEEP_SHOWN) * up
  })
}
//
// The same bubble on the surface: what is over it plain, a dome once more than half of
// it is out, paler as its film thins and torn from its top down; what is under it dim.
//
function drawFloating({ k, pool }, bubble) {
  const { x, out, thin, film, torn } = bubble
  const wide = halfOf(bubble) * 2
  const tall = tallOf(bubble)
  const cut = Math.min(out, HALF)
  const left = 1 - torn / TEAR
  const y = Water.surfaceAt(pool.water, x)
  const at = x - wide * HALF
  const down = tall * (1 - out) * left
  const up = tall * out * left
  down > 0 && k.drawSprite({ sprite: SPRITE, pos: k.vec2(at, y), quad: k.quad(0, cut, 1, 1 - cut), width: wide, height: down, opacity: TOP_SHOWN * left })
  up > 0 && k.drawSprite({ sprite: SPRITE, pos: k.vec2(at, y - up), quad: k.quad(0, cut * (1 - left), 1, cut * left), width: wide, height: up, opacity: TOP_SHOWN + (1 - TOP_SHOWN) * Math.min(1, out / OUT.small) * (1 - (1 - THIN_SHOWN) * thin / film) })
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
// Its film tears: drops off its rim, vapour, its sound.
//
function tear(inst, bubble) {
  const { x, r, out } = bubble
  const y = Water.surfaceAt(inst.pool.water, x)
  const top = tallOf(bubble) * out
  for (let i = 0; i < DROPS; i++) {
    const side = Math.random() * 2 - 1
    inst.drops.push({ x: x + side * halfOf(bubble), y: y - top * (1 - side * side), vx: side * DROP_SIDE, vy: -DROP_UP - Math.random() * DROP_UP_RANGE, r: DROP_R })
  }
  for (let i = 0; i < PUFFS; i++) Stink.puff(inst.steam, { x: x + (Math.random() * 2 - 1) * PUFF_SPREAD, y: y - top }, BURST_THICK, BURST_SIZE)
  inst.onPop(x, r)
}
//
// The hole it leaves: the surface falls into it, the jet comes up out of its middle.
//
function fallIn(inst, { x, r, big }) {
  Pool.disturb(inst.pool, x, HOLE * r)
  inst.jets.push({ x, r, big, t: -JET.wait, isThrown: false })
}
//
// A jet up and down again; whether it still goes on.
//
function runJet(inst, jet, dt) {
  jet.t += dt
  const tall = JET.small + (JET.big - JET.small) * jet.big
  if (!jet.isThrown && jet.t >= JET.sec * HALF) {
    jet.isThrown = true
    tall > JET.dropFrom && inst.drops.push({ x: jet.x, y: Water.surfaceAt(inst.pool.water, jet.x) - tall * jet.r, vx: 0, vy: -JET_DROP.up * (1 - jet.big), r: JET_DROP.r })
  }
  jet.up = jet.t > 0 ? tall * jet.r * Math.sin(Math.PI * Math.min(1, jet.t / JET.sec)) : 0
  return jet.t < JET.sec
}
function drawJet({ k, pool, mud }, { x, r, up }) {
  if (up <= 0) return
  const wide = r * JET.wide
  k.drawSprite({ sprite: SPRITE, pos: k.vec2(x - wide * HALF, Water.surfaceAt(pool.water, x) - up), quad: k.quad(0, 0, 1, HALF), width: wide, height: up, color: mud })
}
function updateDrops(inst, dt) {
  for (let i = inst.drops.length - 1; i >= 0; i--) {
    const drop = inst.drops[i]
    drop.vy += DROP_FALL * dt
    drop.x += drop.vx * dt
    drop.y += drop.vy * dt
    if (drop.vy < 0 || drop.y < inst.pool.level) continue
    Pool.disturb(inst.pool, drop.x, DROP_WAVE * drop.r)
    inst.drops.splice(i, 1)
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
