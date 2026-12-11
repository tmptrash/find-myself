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
// sheet's glowing cluster (PIECE) standing on its platform's soil as drawn
// (Ground.topAt: lower than its layout line, which its grass reaches up
// to), its foot SINK px into it, baked once per live k at BAKE_OVER times its size
// (grained, smoothly sampled: a texture of its own). Over the dark a soft
// glow round their caps (CAP_UP of its height over its foot, HALO px
// round, HALO_ALPHA, breathing BREATH of that at BREATH_HZ) shows them lit
// by themselves; the light they give the prong (cave-dark.js) is a lamp
// at their caps REACH px round, POWER strong, flickering FLICKER of it.
//
const PIECE = 'shroom4'
const SPRITE = 'cave0-glow-shroom'
const SINK = 3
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
 * A cluster of the mushrooms at a spot (their picture baked on this live k
 * once, at the first spot's height; drawn as tall as the spot asks).
 * @param {Object} k - Kaplay instance
 * @param {{on: string, x: number, h: number}} [spot=Layout.GLOW_SHROOM] - Its platform, its X on it and its height (px)
 * @returns {Object|null} Glow shroom inst, null before the cave's sheets are in
 */
export function create(k, spot = Layout.GLOW_SHROOM) {
  const size = bake(k)
  if (!size) return null
  const floor = Layout.PLATFORMS.find(p => p.id === spot.on)
  const y = Ground.topAt(floor, spot.x) + SINK
  const tall = spot.h / size.h
  return {
    k,
    x: spot.x,
    y,
    w: size.w * tall,
    h: spot.h,
    capY: y - spot.h * CAP_UP,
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
  inst.k.drawSprite({ sprite: SPRITE, pos: inst.k.vec2(inst.x, inst.y), anchor: 'bot', width: inst.w, height: inst.h })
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
// Their picture, BAKE_OVER times finer, grained, loaded on this k once:
// its size in the world (null before the plants' sheet is in).
//
function bake(k) {
  if (bakedFor.has(k)) return bakedFor.get(k)
  const src = Atlas.piece(PIECE)
  if (!src) return null
  const h = Layout.GLOW_SHROOM.h
  const w = src.width * h / src.height
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(w * BAKE_OVER)
  canvas.height = Math.ceil(h * BAKE_OVER)
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(src, 0, 0, canvas.width, canvas.height)
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED)
  k.loadSprite(SPRITE, canvas, { singular: true, filter: 'linear' })
  const size = { w, h }
  bakedFor.set(k, size)
  return size
}
