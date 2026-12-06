import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import * as Atlas from '../utils/cave-atlas.js'
import * as Platform from '../utils/cave-platform.js'
//
// The slug (slug.png: a fat pale-orange slug with blue spots, its two eyes
// on stalks, facing right) on the prong over the chamber's stalk-eye: it
// creeps to and fro along the prong's top between its stretch's ends
// (Layout.SLUG x1..x2, CREEP px/s), and at either end turns round over
// TURN s — drawn narrower and narrower to TURN_LEAST of its length as it
// swings across, then out again facing the other way. Its body ripples as
// it goes, longer and lower and back (STRETCH of its size either way,
// RIPPLE_HZ a second). It stands SLUG_H px tall, its sole FOOT_SINK px into
// the soil's top, dimmed to TINT in the cave's dark. It has no body:
// nothing stands on it, nothing hunts it. Baked once per live k at
// BAKE_SCALE over its drawn size, grained.
//
const SPRITE = 'cave0-slug-v1'
const PIECE = 'slug'
const GRAIN_SEED = 9620
const SLUG_H = 46
const BAKE_SCALE = 2
const TINT = 0.82
const BYTE_MAX = 255
const CREEP = 5
const TURN = 1.4
const TURN_LEAST = 0.2
const STRETCH = 0.05
const RIPPLE_HZ = 0.7
const FOOT_SINK = 3
const TAU = Math.PI * 2
const HALF = 0.5
const bakedFor = new WeakSet()

/**
 * Creates the slug creeping on a platform's top.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {Object} cfg.p - PLATFORMS entry it creeps on
 * @param {number} cfg.x1 - Left end of its stretch (world X)
 * @param {number} cfg.x2 - Right end of its stretch (world X)
 * @returns {Object} Slug inst
 */
export function create(cfg) {
  const { k, p, x1, x2 } = cfg
  bake(k)
  const w = Atlas.widthAt(PIECE, SLUG_H)
  const tint = Math.round(BYTE_MAX * TINT)
  return { k, p, x: (x1 + x2) * HALF, dir: 1, turn: 0, t: 0, w, x1: x1 + w * HALF, x2: x2 - w * HALF, tintRgb: k.rgb(tint, tint, tint) }
}

/**
 * Creeps it on along its stretch (or on with its turn).
 * @param {Object} inst - Slug inst
 * @param {number} dt - Seconds since the last frame
 */
export function onUpdate(inst, dt) {
  inst.t += dt
  if (inst.turn > 0) {
    inst.turn = Math.max(0, inst.turn - dt)
    return
  }
  inst.x += inst.dir * CREEP * dt
  if (inst.dir > 0 ? inst.x < inst.x2 : inst.x > inst.x1) return
  inst.dir = -inst.dir
  inst.turn = TURN
}

/**
 * Draws it on the soil's top where it is.
 * @param {Object} inst - Slug inst
 */
export function onDraw(inst) {
  const k = inst.k
  const u = inst.turn > 0 ? 1 - inst.turn / TURN : 1
  const across = TURN_LEAST + (1 - TURN_LEAST) * Math.abs(Math.cos(Math.PI * u))
  const facing = u < HALF ? -inst.dir : inst.dir
  const ripple = Math.sin(inst.t * RIPPLE_HZ * TAU) * STRETCH
  k.drawSprite({
    sprite: SPRITE,
    pos: k.vec2(inst.x, Platform.surfaceAt(inst.p, inst.x) + FOOT_SINK),
    anchor: 'bot',
    width: inst.w * across * (1 + ripple),
    height: SLUG_H * (1 - ripple),
    flipX: facing < 0,
    color: inst.tintRgb
  })
}
//
// Its picture, baked once per live k (at BAKE_SCALE over its drawn size).
//
function bake(k) {
  if (bakedFor.has(k)) return
  const h = SLUG_H * BAKE_SCALE
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(Atlas.widthAt(PIECE, h))
  canvas.height = h
  Atlas.drawPiece(canvas.getContext('2d'), PIECE, canvas.width / 2, h, h)
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED)
  k.loadSprite(SPRITE, canvas, { singular: true, filter: 'linear' })
  bakedFor.add(k)
}
