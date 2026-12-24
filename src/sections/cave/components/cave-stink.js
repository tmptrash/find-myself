import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { getRGB } from '../../../utils/helper.js'
import { CAVE_CFG } from '../cfg.js'
//
// The stink rising off the hero come out of the muddy pool (cave-mud.js):
// puffs of vapour of the mud's own colour (CAVE_CFG.mud.steam). While he
// is muddy one rises off him every EVERY s at the muddiest (the less mud,
// the fewer: onUpdate's share), from FROM_X px either side of his middle
// and up to FROM_UP px over it; each lives LIFE..+RANGE s, rising
// RISE..+RANGE px/s, swaying SWAY px either way at SWAY_HZ (the more the
// older it is), swelling from R0 to R1 px round, coming in and going out
// again (ALPHA at its thickest, as thick as the mud on him was as it rose
// off him); MOST of them at once at the most. Each a soft round baked
// once per live k (PUFF px across, grained), drawn tinted (onDraw).
//
const C = CAVE_CFG.mud
const SPRITE = 'cave0-stink-puff'
const PUFF = 32
const GRAIN_SEED = 7811
const EVERY = 0.08
const FROM_X = 12
const FROM_UP = 34
const LIFE = 1.6
const LIFE_RANGE = 0.7
const RISE = 18
const RISE_RANGE = 16
const SWAY = 6
const SWAY_HZ = 0.9
const R0 = 3
const R1 = 14
const ALPHA = 0.55
const MOST = 48
const VIEW_PAD = 40
const HALF = 0.5
const TAU = Math.PI * 2
const bakedFor = new WeakSet()

/**
 * Creates the stink on this k (its puff baked once per live k).
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @returns {Object} Stink inst
 */
export function create(cfg) {
  const { k } = cfg
  bakedFor.has(k) || bake(k)
  bakedFor.add(k)
  return { k, puffs: [], spawnIn: 0, color: getRGB(k, C.steam) }
}

/**
 * Runs the puffs on and lets new ones rise off the hero, as many as he is
 * muddy. Call once per frame.
 * @param {Object} inst - Stink inst
 * @param {number} dt - Frame time (s)
 * @param {{x: number, y: number}|null} at - The hero's middle (null: none rise)
 * @param {number} share - How muddy he is (0 … 1)
 */
export function onUpdate(inst, dt, at, share) {
  inst.spawnIn -= at && share > 0 ? dt * share : 0
  while (at && share > 0 && inst.spawnIn <= 0) {
    inst.spawnIn += EVERY
    inst.puffs.length < MOST && inst.puffs.push(newPuff(at, share))
  }
  for (let i = inst.puffs.length - 1; i >= 0; i--) {
    const puff = inst.puffs[i]
    puff.age += dt
    puff.y -= puff.rise * dt
    puff.age >= puff.life && inst.puffs.splice(i, 1)
  }
}

/**
 * One puff rising off a spot of its own (the muddy pool's: cave-pool-fumes.js).
 * @param {Object} inst - Stink inst
 * @param {{x: number, y: number}} at - Where from
 * @param {number} thick - How thick (0 … 1)
 * @param {number} size - Times the size of one off the hero
 */
export function puff(inst, at, thick, size) {
  if (inst.puffs.length >= MOST) return
  const one = newPuff(at, thick)
  one.x = at.x
  one.y = at.y
  one.size = size
  inst.puffs.push(one)
}

/**
 * Draws the puffs (in the world, over the hero).
 * @param {Object} inst - Stink inst
 * @param {{left: number, right: number, top: number, bottom: number}} view - Visible world rect
 */
export function onDraw(inst, view) {
  const k = inst.k
  for (let i = 0; i < inst.puffs.length; i++) {
    const puff = inst.puffs[i]
    const u = puff.age / puff.life
    const x = puff.x + Math.sin(puff.age * SWAY_HZ * TAU + puff.phase) * SWAY * u
    if (x < view.left - VIEW_PAD || x > view.right + VIEW_PAD || puff.y < view.top - VIEW_PAD || puff.y > view.bottom + VIEW_PAD) continue
    const d = (R0 + (R1 - R0) * u) * 2 * puff.size
    k.drawSprite({ sprite: SPRITE, pos: k.vec2(x, puff.y), anchor: 'center', width: d, height: d, color: inst.color, opacity: ALPHA * puff.thick * Math.sin(Math.PI * u) })
  }
}
//
// A puff rising off him (see FROM_X), as thick as the mud on him now.
//
function newPuff(at, share) {
  return {
    x: at.x + (Math.random() * 2 - 1) * FROM_X,
    y: at.y - Math.random() * FROM_UP,
    age: 0,
    life: LIFE + Math.random() * LIFE_RANGE,
    rise: RISE + Math.random() * RISE_RANGE,
    phase: Math.random() * TAU,
    thick: share,
    size: 1
  }
}
//
// The soft round every puff is: white at its middle, gone at its rim,
// grained.
//
function bake(k) {
  const canvas = document.createElement('canvas')
  canvas.width = PUFF
  canvas.height = PUFF
  const ctx = canvas.getContext('2d')
  const soft = ctx.createRadialGradient(PUFF * HALF, PUFF * HALF, 0, PUFF * HALF, PUFF * HALF, PUFF * HALF)
  soft.addColorStop(0, C.steamCore)
  soft.addColorStop(1, C.steamRim)
  ctx.fillStyle = soft
  ctx.fillRect(0, 0, PUFF, PUFF)
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED)
  k.loadSprite(SPRITE, canvas, { singular: true, filter: 'linear' })
}
