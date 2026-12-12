import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { getRGB } from '../../../utils/helper.js'
import { CAVE_CFG } from '../cfg.js'
import * as Atlas from '../utils/cave-atlas.js'
import * as CaveGlow from '../utils/cave-glow.js'
import * as Ground from '../utils/cave-ground.js'
import * as Layout from '../utils/cave-layout.js'
//
// A cluster of glowing mushrooms (Layout.GLOW_SHROOMS: on the prong, at
// the corridor's end, all through the depths): the plants
// sheet's glowing cluster (PIECE), `h` px tall, standing on its
// platform's soil as drawn (Ground.topAt) — its caps as drawn over the
// soil's highest point under it, the lower STEM_ZONE of it drawn out down
// to the soil under every column of it (SINK px into it): on a slope its
// stems reach down to the ground under each, longer on the low side, its
// caps level — none of it over a gap. Baked once per live k for each spot
// (BAKE_OVER times its size, grained with its own seed, smoothly sampled:
// a texture of its own). Over the dark a soft glow round their caps
// (CAP_UP of its height over its foot, HALO px round, HALO_ALPHA,
// breathing BREATH of that at BREATH_HZ) shows them lit by themselves;
// the light they give the prong (cave-dark.js) is a lamp at their caps
// REACH px round, POWER strong, flickering FLICKER of it.
//
const PIECE = 'shroom4'
const SPRITE = 'cave0-glow-shroom-v2'
const SINK = 3
const STEM_ZONE = 0.4
const BAKE_OVER = 2
const GRAIN_SEED = 4471
const CAP_UP = 0.7
const HALO = 34
const HALO_ALPHA = 0.32
const BREATH = 0.25
const BREATH_HZ = 0.35
const REACH = 360
const POWER = 3.2
const FLICKER = 0.06
const C = CAVE_CFG.dark
const TAU = Math.PI * 2
const HALF = 0.5
const bakedFor = new WeakMap()

/**
 * A cluster of the mushrooms at a spot (its picture baked on this live k
 * once, standing on the soil under it column by column).
 * @param {Object} k - Kaplay instance
 * @param {{on: string, x: number, h: number}} [spot=Layout.GLOW_SHROOM] - Its platform, its X on it and its height (px)
 * @returns {Object|null} Glow shroom inst, null before the cave's sheets are in
 */
export function create(k, spot = Layout.GLOW_SHROOM) {
  const src = Atlas.piece(PIECE)
  if (!src) return null
  const floor = Layout.PLATFORMS.find(p => p.id === spot.on)
  const w = src.width * spot.h / src.height
  const x1 = spot.x - w * HALF
  const feet = Array.from({ length: Math.ceil(w * BAKE_OVER) }, (_, i) => footAt(floor, x1 + (i + HALF) / BAKE_OVER))
  const low = Math.max(...feet)
  const high = Math.min(...feet)
  const top = high - spot.h
  const sprite = `${SPRITE}-${spot.on}-${spot.x}`
  bakedFor.get(k)?.has(sprite) || bake(k, sprite, src, feet, top, low, spot.x)
  return {
    k,
    x: spot.x,
    sprite,
    pos: k.vec2(x1, top),
    w,
    h: low - top,
    capY: high - spot.h * CAP_UP,
    halo: getRGB(k, C.shroomHalo),
    glow: CaveGlow.create(k)
  }
}

/**
 * The lamp their caps are in the dark (see REACH, POWER, FLICKER).
 * @param {Object} inst - Glow shroom inst
 * @returns {{x: number, y: number, r: number, power: number, color: string, flicker: number}}
 */
export function lightOf(inst) {
  return { x: inst.x, y: inst.capY, r: REACH, power: POWER, color: C.shroom, flicker: FLICKER }
}

/**
 * Draws the mushrooms (in the world, in front of the slug, under the dark).
 * @param {Object} inst - Glow shroom inst
 */
export function onDraw(inst) {
  inst.k.drawSprite({ sprite: inst.sprite, pos: inst.pos, width: inst.w, height: inst.h })
}

/**
 * Draws the glow round their caps (over the dark).
 * @param {Object} inst - Glow shroom inst
 */
export function onDrawGlow(inst) {
  const breath = 1 - BREATH * (HALF + HALF * Math.sin(inst.k.time() * BREATH_HZ * TAU))
  CaveGlow.drawGlow(inst.k, inst.x, inst.capY, HALO, inst.halo, HALO_ALPHA * breath)
}
//
// Where a column of it stands (world Y): the soil's top under its X, SINK
// px into it.
//
function footAt(floor, x) {
  return Ground.topAt(floor, x) + SINK
}
//
// Its picture, BAKE_OVER times finer (`feet`: one a baked column, world
// Y; `top` its caps' top, `low` the lowest foot): every column's upper
// part as it is, its lower STEM_ZONE drawn out down to its own foot;
// grained, loaded on this k once.
//
function bake(k, sprite, src, feet, top, low, seed) {
  const canvas = document.createElement('canvas')
  canvas.width = feet.length
  canvas.height = Math.ceil((low - top) * BAKE_OVER)
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  const h = (Math.min(...feet) - top) * BAKE_OVER
  const capH = h * (1 - STEM_ZONE)
  const srcCap = src.height * (1 - STEM_ZONE)
  const step = src.width / feet.length
  for (let i = 0; i < feet.length; i++) {
    ctx.drawImage(src, i * step, 0, step, srcCap, i, 0, 1, capH)
    ctx.drawImage(src, i * step, srcCap, step, src.height - srcCap, i, capH, 1, (feet[i] - top) * BAKE_OVER - capH)
  }
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED + seed)
  k.loadSprite(sprite, canvas, { singular: true, filter: 'linear' })
  bakedFor.has(k) || bakedFor.set(k, new Set())
  bakedFor.get(k).add(sprite)
}
