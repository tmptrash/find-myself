import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import * as Atlas from '../utils/cave-atlas.js'
import * as Platform from '../utils/cave-platform.js'
//
// The slug (slug.png: a fat pale-orange slug with blue spots, its two eyes
// on stalks, facing right) on the prong over the chamber's stalk-eye: it
// creeps to and fro along the prong's top between its stretch's ends
// (Layout.SLUG x1..x2, CREEP px/s), and at either end turns round over
// TURN s — swinging its front across as a plump body does: seen head on
// it is as wide as it is thick (TURN_ROUND of its length), never flat —
// then out again facing the other way. Its body ripples as it goes,
// longer and lower and back (STRETCH of its size either way, RIPPLE_HZ a
// second). It lies along the soil under it: its sole is a smooth curve
// through the soil's top under its tail, its middle and its head (each
// that top averaged over SOLE_AVG px either way: no crumb of the ground
// kinks it), FOOT_SINK px into it; it is drawn in STRIPS upright slices of
// its picture, each standing on that curve and leaning with it (no more
// than LEAN_MOST rad; each slice STRIP_OVERLAP px wider than its share, so
// no seam shows). It is
// SLUG_H px tall, dimmed to TINT in the cave's dark. It has no body:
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
const TURN_ROUND = 0.45
const STRIPS = 10
const STRIP_OVERLAP = 2
const SOLE_AVG = 8
const LEAN_MOST = 0.5
const DEG = 180 / Math.PI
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
  const quads = Array.from({ length: STRIPS }, (_, i) => k.quad(i / STRIPS, 0, 1 / STRIPS, 1))
  return { k, p, x: (x1 + x2) * HALF, dir: 1, turn: 0, t: 0, w, x1: x1 + w * HALF, x2: x2 - w * HALF, quads, tintRgb: k.rgb(tint, tint, tint) }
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
 * Draws it along the soil's top where it is (see STRIPS).
 * @param {Object} inst - Slug inst
 */
export function onDraw(inst) {
  const u = inst.turn > 0 ? 1 - inst.turn / TURN : 1
  const across = TURN_ROUND + (1 - TURN_ROUND) * Math.abs(Math.cos(Math.PI * u))
  const facing = u < HALF ? -inst.dir : inst.dir
  const ripple = Math.sin(inst.t * RIPPLE_HZ * TAU) * STRETCH
  const long = inst.w * across * (1 + ripple)
  const half = long * HALF
  const tail = groundAt(inst, inst.x - half)
  const mid = groundAt(inst, inst.x)
  const head = groundAt(inst, inst.x + half)
  const tilt = (head - tail) * HALF
  const bow = (head + tail) * HALF - mid
  for (let i = 0; i < STRIPS; i++) {
    const t = (i + HALF) / STRIPS * 2 - 1
    const lean = Math.max(-LEAN_MOST, Math.min(LEAN_MOST, Math.atan((tilt + 2 * t * bow) / half)))
    drawStrip(inst, i, inst.x + t * half, mid + t * tilt + t * t * bow, long / STRIPS, SLUG_H * (1 - ripple), facing, lean)
  }
}
//
// The soil's top under a point, averaged over SOLE_AVG px either way.
//
function groundAt(inst, x) {
  const p = inst.p
  return (Platform.surfaceAt(p, x - SOLE_AVG) + Platform.surfaceAt(p, x) + Platform.surfaceAt(p, x + SOLE_AVG)) / 3
}
//
// The i-th slice from the left (its middle at x, its sole at y, `step` px
// wide, leaning `lean` rad): the picture's slice that shows there
// (mirrored facing left).
//
function drawStrip(inst, i, x, y, step, h, facing, lean) {
  const k = inst.k
  k.drawSprite({
    sprite: SPRITE,
    quad: inst.quads[facing < 0 ? STRIPS - 1 - i : i],
    pos: k.vec2(x, y + FOOT_SINK),
    anchor: 'bot',
    width: step + STRIP_OVERLAP,
    height: h,
    angle: lean * DEG,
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
