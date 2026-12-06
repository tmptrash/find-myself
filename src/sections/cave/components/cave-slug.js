import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import * as Atlas from '../utils/cave-atlas.js'
import * as Platform from '../utils/cave-platform.js'
//
// The slug (slug.png: a fat pale-orange slug with blue spots, its two eyes
// on stalks, facing right) on the prong over the chamber's stalk-eye: it
// creeps to and fro along the prong's top between its stretch's ends
// (Layout.SLUG x1..x2) as a worm does: its head reaching on while its
// tail holds (its body stretching to STRETCH over its length), then its
// tail drawn up after it while its head holds (back to 1 - STRETCH), its
// middle arching up off the soil (ARCH px at the most) as it gathers —
// one such step every so long that it makes CREEP px/s, each half eased
// in and out. Stretched it is a little thinner, gathered a little thicker
// (THICK of its height either way).
// At either end it turns round over TURN s: its head bends back and
// creeps back along its body on the far side of it (drawn BACK_UP px
// higher and dimmed to BACK_DIM: behind it), the bend running from its
// head to its tail — its body as wide all along as it is, rounded over
// the bend either side of it (over BEND_R px of its length its back curves
// down toward its sole, to BEND_LEAST of its height at the bend: no cut
// shows there) — till it lies the other way, its tail where its tail was.
// It lies along the soil under it: its sole a smooth curve through the
// soil's top under its two ends and its middle (each that top averaged
// over SOLE_AVG px either way: no crumb of the ground kinks it), FOOT_SINK
// px into it; it is drawn in STRIPS upright slices of its picture, each
// standing on that curve and leaning with it (no more than LEAN_MOST rad;
// each slice STRIP_OVERLAP px wider than its share, so no seam shows). It
// is SLUG_H px tall, dimmed to TINT in the cave's dark. It has no body:
// nothing stands on it, nothing hunts it. Baked once per live k at
// BAKE_SCALE over its drawn size, grained.
//
const SPRITE = 'cave0-slug-v1'
const PIECE = 'slug'
const GRAIN_SEED = 9620
const SLUG_H = 46
const BAKE_SCALE = 2
const TINT = 0.82
const BACK_DIM = 0.72
const BACK_UP = 5
const BYTE_MAX = 255
const CREEP = 5
const STRETCH = 0.13
const ARCH = 7
const THICK = 0.06
const TURN = 2.4
const BEND_R = 24
const BEND_LEAST = 0.45
const STRIPS = 12
const STRIP_OVERLAP = 2
const SOLE_AVG = 8
const LEAN_MOST = 0.5
const FOOT_SINK = 3
const DEG = 180 / Math.PI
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
  const back = Math.round(BYTE_MAX * TINT * BACK_DIM)
  return {
    k,
    p,
    w,
    x1,
    x2,
    tail: (x1 + x2) * HALF - w * HALF,
    dir: 1,
    len: w * (1 - STRETCH),
    step: 0,
    cycle: 2 * STRETCH * w / CREEP,
    turn: 0,
    quads: Array.from({ length: STRIPS }, (_, i) => k.quad(i / STRIPS, 0, 1 / STRIPS, 1)),
    strips: Array.from({ length: STRIPS }, () => ({ x: 0, facing: 1, back: false, lift: 0, round: 1 })),
    tintRgb: k.rgb(tint, tint, tint),
    backRgb: k.rgb(back, back, back)
  }
}

/**
 * Creeps it on a step (or on with its turn).
 * @param {Object} inst - Slug inst
 * @param {number} dt - Seconds since the last frame
 */
export function onUpdate(inst, dt) {
  if (inst.turn > 0) {
    inst.turn = Math.max(0, inst.turn - dt)
    inst.turn === 0 && (inst.dir = -inst.dir)
    return
  }
  inst.step = (inst.step + dt / inst.cycle) % 1
  const head = inst.tail + inst.dir * inst.len
  inst.len = lengthAt(inst)
  inst.step >= HALF && (inst.tail = head - inst.dir * inst.len)
  const reach = inst.tail + inst.dir * inst.len
  if (inst.dir > 0 ? reach < inst.x2 : reach > inst.x1) return
  inst.turn = TURN
  inst.step = 0
}

/**
 * Draws it along the soil's top where it is (see STRIPS): what of it has
 * bent back behind it first, then the rest.
 * @param {Object} inst - Slug inst
 */
export function onDraw(inst) {
  const bent = inst.turn > 0 ? 1 - inst.turn / TURN : 0
  const fold = inst.len * (1 - bent)
  const arch = inst.turn > 0 || inst.step < HALF ? 0 : Math.sin(Math.PI * (inst.step - HALF) / HALF) * ARCH
  const stretched = (inst.len / inst.w - 1 + STRETCH) / (2 * STRETCH)
  const h = SLUG_H * (1 + THICK * (1 - 2 * stretched))
  let left = Infinity
  let right = -Infinity
  inst.strips.forEach((strip, i) => {
    const s = (i + HALF) / STRIPS * inst.len
    const t = s / inst.len * 2 - 1
    strip.back = s > fold
    strip.x = inst.tail + inst.dir * (strip.back ? 2 * fold - s : s)
    strip.facing = strip.back ? -inst.dir : inst.dir
    strip.lift = strip.back ? BACK_UP : arch * (1 - t * t)
    strip.round = bent > 0 ? roundAt(Math.abs(s - fold)) : 1
    left = Math.min(left, strip.x)
    right = Math.max(right, strip.x)
  })
  const sole = soleOf(inst, left, right)
  const step = inst.len / STRIPS
  inst.strips.forEach((strip, i) => strip.back && drawStrip(inst, i, strip, sole, step, h))
  inst.strips.forEach((strip, i) => strip.back || drawStrip(inst, i, strip, sole, step, h))
}
//
// How tall it stands `d` px of its length off the bend of its turn (see
// BEND_R): a quarter circle down to BEND_LEAST at the bend.
//
function roundAt(d) {
  if (d >= BEND_R) return 1
  const u = 1 - d / BEND_R
  return Math.max(BEND_LEAST, Math.sqrt(1 - u * u))
}
//
// Its length at this point of its step: stretching over the first half,
// gathering over the second, each eased.
//
function lengthAt(inst) {
  const u = inst.step < HALF ? inst.step / HALF : 1 - (inst.step - HALF) / HALF
  const eased = u * u * (3 - 2 * u)
  return inst.w * (1 - STRETCH + 2 * STRETCH * eased)
}
//
// The curve its sole lies on between two world X's: through the soil's
// top (averaged) under both and their middle.
//
function soleOf(inst, left, right) {
  const half = Math.max(1, (right - left) * HALF)
  const a = groundAt(inst, left)
  const m = groundAt(inst, left + half)
  const b = groundAt(inst, right)
  return { mid: left + half, half, m, tilt: (b - a) * HALF, bow: (a + b) * HALF - m }
}
function groundAt(inst, x) {
  const p = inst.p
  return (Platform.surfaceAt(p, x - SOLE_AVG) + Platform.surfaceAt(p, x) + Platform.surfaceAt(p, x + SOLE_AVG)) / 3
}
//
// The i-th slice from its tail, standing on its sole where it is (lifted
// as its body arches, or as it lies behind), leaning with the sole there:
// the picture's slice for that part of it (mirrored facing left).
//
function drawStrip(inst, i, strip, sole, step, h) {
  const k = inst.k
  const t = (strip.x - sole.mid) / sole.half
  const lean = Math.max(-LEAN_MOST, Math.min(LEAN_MOST, Math.atan((sole.tilt + 2 * t * sole.bow) / sole.half)))
  k.drawSprite({
    sprite: SPRITE,
    quad: inst.quads[i],
    pos: k.vec2(strip.x, sole.m + t * sole.tilt + t * t * sole.bow + FOOT_SINK - strip.lift),
    anchor: 'bot',
    width: step + STRIP_OVERLAP,
    height: h * strip.round,
    angle: lean * DEG,
    flipX: strip.facing < 0,
    color: strip.back ? inst.backRgb : inst.tintRgb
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
