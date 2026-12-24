import { applyForestFilmGrainToCanvas } from '../sections/forest/utils/forest-parallax-grain.js'
import { CFG } from '../cfg.js'
//
// A rare glint on a thing the hero can use, so it is noticed among the plants.
// Every EVERY..+RANGE s one of the level's things within NEAR px of him and in
// view (never the last one again while there is another) catches the light: a
// small four-pointed spark runs along its top, from its left edge to its right
// over RUN s, turning by TURN deg, up to SIZE px across, the soft glow of
// HALO times that round it. Standing still, the hero looks at it (lookAt: for
// LOOK s from its start). The spark is baked once per live k.
//
const SPRITE = 'thing-glint'
const BAKE_R = 32
const GRAIN_SEED = 5519
const EVERY = 7
const RANGE = 8
const NEAR = 620
const RUN = 1.1
const LOOK = 3.2
const SIZE = 26
const TURN = 50
const HALO = 1.5
const HALO_ALPHA = 0.35
const WAIST = 0.02
const VIEW_PAD = 20
const HALF = 0.5
const TAU = Math.PI * 2
const bakedFor = new WeakSet()

/**
 * Creates a level's glints.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {() => Array<{x: number, y: number, half: number}>} cfg.things - What may
 *   glint now: the middle of each one's top (world px) and half its width; asked only when one is due
 * @returns {Object} Glint inst
 */
export function create({ k, things }) {
  bakedFor.has(k) || bake(k)
  bakedFor.add(k)
  return { k, things, waitFor: EVERY, thing: null, last: null, t: 0 }
}

/**
 * Runs the glint on, or picks the next one.
 * @param {Object} inst - Glint inst
 * @param {number} dt - Frame delta
 * @param {{x: number, y: number}|null} hero - The hero's middle (null: none now)
 * @param {{left: number, right: number}} view - The world's stretch in view
 */
export function onUpdate(inst, dt, hero, view) {
  if (inst.thing) {
    inst.t += dt
    inst.t >= LOOK && (inst.thing = null)
    return
  }
  inst.waitFor -= hero ? dt : 0
  if (inst.waitFor > 0) return
  inst.waitFor = EVERY + Math.random() * RANGE
  const near = inst.things().filter(({ x, y }) => x > view.left + VIEW_PAD && x < view.right - VIEW_PAD && Math.hypot(x - hero.x, y - hero.y) < NEAR)
  const fresh = near.filter(({ x }) => x !== inst.last)
  const from = fresh.length ? fresh : near
  if (!from.length) return
  inst.thing = from[Math.floor(Math.random() * from.length)]
  inst.last = inst.thing.x
  inst.t = 0
}

/**
 * What the hero looks at while it glints and a while after.
 * @param {Object} inst - Glint inst
 * @returns {{x: number, y: number}|null}
 */
export function lookAt(inst) {
  return inst.thing
}

/**
 * Draws the spark over the thing.
 * @param {Object} inst - Glint inst
 */
export function onDraw(inst) {
  const { k, thing, t } = inst
  if (!thing || t >= RUN) return
  const u = t / RUN
  const bright = Math.sin(Math.PI * u)
  const pos = k.vec2(thing.x + (u * 2 - 1) * thing.half, thing.y)
  const size = SIZE * (HALF + HALF * bright)
  k.drawSprite({ sprite: SPRITE, frame: 1, pos, anchor: 'center', width: size * HALO, height: size * HALO, opacity: bright * HALO_ALPHA })
  k.drawSprite({ sprite: SPRITE, frame: 0, pos, anchor: 'center', width: size, height: size, angle: u * TURN, opacity: bright })
}
//
// Two frames side by side: the spark, four thin rays drawn in to its middle,
// and the soft round glow.
//
function bake(k) {
  const canvas = document.createElement('canvas')
  canvas.width = BAKE_R * 4
  canvas.height = BAKE_R * 2
  const ctx = canvas.getContext('2d')
  const { glint, glintRim } = CFG.visual.colors
  ctx.fillStyle = glint
  ctx.beginPath()
  ctx.moveTo(BAKE_R, 1)
  for (let i = 1; i <= 4; i++) {
    const a = -TAU / 4 + i * TAU / 4
    const waist = a - TAU / 8
    ctx.quadraticCurveTo(BAKE_R + Math.cos(waist) * BAKE_R * WAIST, BAKE_R + Math.sin(waist) * BAKE_R * WAIST, BAKE_R + Math.cos(a) * (BAKE_R - 1), BAKE_R + Math.sin(a) * (BAKE_R - 1))
  }
  ctx.fill()
  const soft = ctx.createRadialGradient(BAKE_R * 3, BAKE_R, 0, BAKE_R * 3, BAKE_R, BAKE_R)
  soft.addColorStop(0, glint)
  soft.addColorStop(1, glintRim)
  ctx.fillStyle = soft
  ctx.fillRect(BAKE_R * 2, 0, BAKE_R * 2, BAKE_R * 2)
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED)
  k.loadSprite(SPRITE, canvas, { sliceX: 2, singular: true, filter: 'linear' })
}
