import * as BakeCache from '../../../utils/bake-cache.js'
import { getRGB } from '../../../utils/helper.js'
import * as PolyBatch from '../../../utils/poly-batch.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { CAVE_CFG } from '../cfg.js'
import * as CaveLake from '../utils/cave-lake.js'
import * as Surface from '../utils/cave-surface.js'
//
// The soil crumbling off the ceiling over the lake. Every GAP..+GAP_RANGE s,
// while the lake is looked at, a little stone breaks off the ceiling's
// underside somewhere over the open water in view (VIEW_IN px in from the
// view's sides, over none of the spans cfg.spare names, with DROP_LEAST px
// of air under it at least; PICK_TRIES spots looked at): first a few of
// its CRUMBS trickle down round it (within CRUMB_SPREAD px, over CRUMB_TIME
// s), then the lump lets go (LUMP_DELAY s on), turning as it falls (GRAVITY
// px/s²). Both start up in the soil and are drawn behind it: they come out
// of it, none of them appears in the air; the soil is heard giving way
// (cfg.onBreak). Where they meet the water they
// break its surface (cfg.onSplash, as hard as they are big), the lump
// throws up DROPLETS; slowed at once (WATER_KEEP of the speed left) they
// sink at SINK px/s (a crumb CRUMB_SINK of it: it is light), eased by DRAG,
// rocking from side to side (ROCK px/s, ROCK_HZ) as a flat stone does. The
// deeper, the darker: tinted from their own colour to
// CAVE_CFG.crumble.deep at the bed, under the water's own dark. On the bed
// they come to rest and are gone in it over FADE s, settling SETTLE px.
// Nothing here is a clod: the lump is a pebble LUMP_SIZE..+RANGE px in
// radius, the crumbs are grit. They are LOOKS pictures of stony soil painted
// once per live k (CELL px each, BAKE px a px: near their size on the screen).
//
const GAP = 4
const GAP_RANGE = 6
const FIRST_GAP = 2
const VIEW_IN = 90
const BANK_IN = 60
const PICK_TRIES = 10
const DROP_LEAST = 120
const LOOK_UP = 900
const CRUMBS = 9
const CRUMB_SPREAD = 26
const CRUMB_TIME = 1.1
const LUMP_DELAY = 0.7
const LUMP_SIZE = 3.6
const LUMP_SIZE_RANGE = 1.8
const CRUMB_SIZE = 1.2
const CRUMB_SIZE_RANGE = 1.4
const IN_SOIL = 1.3
const GRAVITY = 1100
const SPIN = 2.6
const WATER_KEEP = 0.16
const SINK = 48
const CRUMB_SINK = 0.55
const DRAG = 2.4
const ROCK = 9
const ROCK_HZ = 0.55
const FADE = 1.6
const SETTLE = 2
const DARKEN = 0.9
const LUMP_WAVE = 0.34
const CRUMB_WAVE = 0.07
const DROPLETS = 6
const DROPLET_UP = 70
const DROPLET_UP_RANGE = 80
const DROPLET_OUT = 45
const DROPLET_R = 1.1
const DROPLET_G = 900
const DT_MOST = 1 / 30
//
// A lump's picture: a ragged round of POINTS points, RAGGED of its radius
// uneven, FLAT as tall as it is wide, filling FILL of its cell; lit from the
// upper left — the lit soil, over it the body laid BODY_OFF of the radius
// down and right, over that its shaded side SHADE_OFF — in a dark contour
// CONTOUR px wide, with SPECKS grains and little stones in it.
//
const LOOKS = 4
const CELL = 16
const BAKE = 3
const FILL = 0.84
const POINTS = 9
const RAGGED = 0.26
const FLAT = 0.76
const BODY_OFF = 0.16
const SHADE_OFF = 0.5
const CONTOUR = 0.9
const SPECKS = 8
const SPECK = 0.4
const SPECK_RANGE = 0.6
const SEED = 8811
const SPRITE = 'cave0-crumble-v3'
const TAU = Math.PI * 2
const HALF = 0.5
const RAD_TO_DEG = 180 / Math.PI
const WHITE = 255
const STAGE = { NONE: 0, WAIT: 1, FALL: 2, SINK: 3, LIE: 4 }
const C = CAVE_CFG.crumble
const bakedFor = new WeakSet()

/**
 * Creates the crumbling soil over the lake (nothing falls yet).
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {Object} cfg.lake - Lake instance (cave-lake.js)
 * @param {Array<{x1: number, x2: number}>} cfg.spare - Spans of the water nothing falls on
 * @param {(x: number, strength: number) => void} cfg.onSplash - Something broke the surface at a world X (1: a full splash)
 * @param {(x: number, y: number) => void} cfg.onBreak - A lump is breaking off the ceiling there
 * @returns {Object} Crumble inst
 */
export function create(cfg) {
  const { k } = cfg
  bakedFor.has(k) || bake(k)
  bakedFor.add(k)
  return {
    k,
    lake: cfg.lake,
    spare: cfg.spare,
    onSplash: cfg.onSplash,
    onBreak: cfg.onBreak,
    wait: FIRST_GAP + Math.random() * GAP,
    pieces: Array.from({ length: CRUMBS + 1 }, (_, i) => newPiece(k, i > 0)),
    droplets: Array.from({ length: DROPLETS }, () => ({ x: 0, y: 0, vx: 0, vy: 0, floor: 0, live: false })),
    batch: PolyBatch.create(),
    splash: getRGB(k, C.splash),
    deep: getRGB(k, C.deep),
    pos: k.vec2(0, 0)
  }
}

/**
 * Runs what falls and sinks on, and lets the next lump go when its time
 * has come.
 * @param {Object} inst - Crumble inst
 * @param {{left: number, right: number}|null} view - World rect in view (null: the lake is out of it, no lump breaks off)
 * @param {number} dt - Seconds to run it on by
 */
export function onUpdate(inst, view, dt) {
  let busy = false
  for (let i = 0; i < inst.pieces.length; i++) {
    stepPiece(inst, inst.pieces[i], dt)
    busy ||= inst.pieces[i].stage !== STAGE.NONE
  }
  for (let i = 0; i < inst.droplets.length; i++) stepDroplet(inst.droplets[i], dt)
  if (busy || !view) return
  inst.wait -= dt
  if (inst.wait > 0) return
  inst.wait = GAP + Math.random() * GAP_RANGE
  breakOff(inst, view)
}

/**
 * Draws what falls and sinks (behind the soil, under the water).
 * @param {Object} inst - Crumble inst
 */
export function onDraw(inst) {
  for (let i = 0; i < inst.pieces.length; i++) inst.pieces[i].stage > STAGE.WAIT && drawPiece(inst, inst.pieces[i])
}

/**
 * Draws the droplets the lump threw up (over the water).
 * @param {Object} inst - Crumble inst
 */
export function onDrawSplash(inst) {
  let any = false
  for (let i = 0; i < inst.droplets.length; i++) {
    const drop = inst.droplets[i]
    if (!drop.live) continue
    any = true
    PolyBatch.addDisc(inst.batch, drop.x, drop.y, DROPLET_R, inst.splash)
  }
  any && PolyBatch.flush(inst.batch, inst.k)
}
function newPiece(k, isCrumb) {
  return { isCrumb, stage: STAGE.NONE, delay: 0, look: 0, size: 0, x: 0, y: 0, vx: 0, vy: 0, angle: 0, spin: 0, phase: 0, t: 0, bed: 0, left: 0, color: k.rgb(WHITE, WHITE, WHITE) }
}
//
// A lump and its crumbs let go of the ceiling over a spot of the water in
// view (none found: nothing falls this time).
//
function breakOff(inst, view) {
  const water = CaveLake.openSpan(inst.lake)
  const x1 = Math.max(water.x1 + BANK_IN, view.left + VIEW_IN)
  const x2 = Math.min(water.x2 - BANK_IN, view.right - VIEW_IN)
  for (let i = 0; i < PICK_TRIES && x2 > x1; i++) {
    const x = x1 + Math.random() * (x2 - x1)
    const top = inst.spare.some(span => x > span.x1 && x < span.x2) ? null : topAt(inst, x)
    if (top === null) continue
    inst.onBreak(x, top)
    inst.pieces.forEach(piece => letGo(inst, piece, x))
    return
  }
}
//
// The ceiling's underside over the water at x (null: none, or too low).
//
function topAt(inst, x) {
  const surface = CaveLake.surfaceAt(inst.lake, x)
  const hit = Surface.raycast(x, surface - DROP_LEAST, 0, -1, LOOK_UP)
  return hit && surface - hit.y > DROP_LEAST ? hit.y : null
}
//
// One piece about to come off near x: the lump right there, a crumb
// somewhere round it.
//
function letGo(inst, piece, x) {
  piece.x = x + (piece.isCrumb ? (Math.random() * 2 - 1) * CRUMB_SPREAD : 0)
  const top = topAt(inst, piece.x)
  if (top === null) return
  piece.size = piece.isCrumb ? CRUMB_SIZE + Math.random() * CRUMB_SIZE_RANGE : LUMP_SIZE + Math.random() * LUMP_SIZE_RANGE
  piece.y = top - piece.size * IN_SOIL
  piece.stage = STAGE.WAIT
  piece.delay = piece.isCrumb ? Math.random() * CRUMB_TIME : LUMP_DELAY
  piece.look = Math.floor(Math.random() * LOOKS)
  piece.vx = 0
  piece.vy = 0
  piece.angle = Math.random() * TAU
  piece.spin = (Math.random() * 2 - 1) * SPIN
  piece.phase = Math.random() * TAU
  piece.t = 0
  piece.left = 1
  piece.bed = CaveLake.bedTopAt(inst.lake, piece.x)
}
function stepPiece(inst, piece, dt) {
  if (piece.stage === STAGE.WAIT) {
    piece.delay -= dt
    piece.delay <= 0 && (piece.stage = STAGE.FALL)
  } else if (piece.stage === STAGE.FALL) fall(inst, piece, dt)
  else if (piece.stage === STAGE.SINK) sink(piece, dt)
  else if (piece.stage === STAGE.LIE) lie(piece, dt)
}
//
// Through the air, down to the water: there it breaks the surface.
//
function fall(inst, piece, dt) {
  piece.vy += GRAVITY * dt
  piece.y += piece.vy * dt
  piece.angle += piece.spin * dt
  const surface = CaveLake.surfaceAt(inst.lake, piece.x)
  if (piece.y < surface) return
  piece.y = surface
  piece.vy *= WATER_KEEP
  piece.stage = STAGE.SINK
  inst.onSplash(piece.x, piece.isCrumb ? CRUMB_WAVE : LUMP_WAVE * piece.size / (LUMP_SIZE + LUMP_SIZE_RANGE))
  piece.isCrumb || inst.droplets.forEach(drop => throwUp(drop, piece.x, surface))
}
//
// Down through the water, rocking, till it lies on the bed.
//
function sink(piece, dt) {
  piece.t += dt
  piece.vy += (SINK * (piece.isCrumb ? CRUMB_SINK : 1) - piece.vy) * Math.min(1, DRAG * dt)
  const rock = Math.sin(piece.t * ROCK_HZ * TAU + piece.phase)
  piece.x += rock * ROCK * dt
  piece.y += piece.vy * dt
  piece.angle += (piece.spin * HALF + rock) * HALF * dt
  piece.y >= piece.bed && (piece.stage = STAGE.LIE)
}
function lie(piece, dt) {
  piece.left -= dt / FADE
  piece.y += SETTLE * dt / FADE
  piece.left <= 0 && (piece.stage = STAGE.NONE)
}
function throwUp(drop, x, y) {
  drop.x = x
  drop.y = y
  drop.floor = y
  drop.vx = (Math.random() * 2 - 1) * DROPLET_OUT
  drop.vy = -DROPLET_UP - Math.random() * DROPLET_UP_RANGE
  drop.live = true
}
function stepDroplet(drop, dt) {
  if (!drop.live) return
  const step = Math.min(dt, DT_MOST)
  drop.vy += DROPLET_G * step
  drop.x += drop.vx * step
  drop.y += drop.vy * step
  drop.live = drop.y <= drop.floor
}
//
// A piece where it is, as dark as it is deep.
//
function drawPiece(inst, piece) {
  const { k, deep } = inst
  const surface = inst.lake.water.surfaceY
  const down = Math.max(0, Math.min(1, (piece.y - surface) / Math.max(1, piece.bed - surface))) ** DARKEN
  piece.color.r = WHITE + (deep.r - WHITE) * down
  piece.color.g = WHITE + (deep.g - WHITE) * down
  piece.color.b = WHITE + (deep.b - WHITE) * down
  const side = piece.size * 2 / FILL
  inst.pos.x = piece.x
  inst.pos.y = piece.y
  k.drawSprite({ sprite: SPRITE, frame: piece.look, pos: inst.pos, width: side, height: side, anchor: 'center', angle: piece.angle * RAD_TO_DEG, color: piece.color, opacity: piece.left })
}
//
// The lumps' pictures side by side on one sheet.
//
function bake(k) {
  const rng = createSeededRandom(SEED)
  const canvas = document.createElement('canvas')
  canvas.width = CELL * BAKE * LOOKS
  canvas.height = CELL * BAKE
  const ctx = canvas.getContext('2d')
  ctx.scale(BAKE, BAKE)
  for (let i = 0; i < LOOKS; i++) {
    ctx.save()
    ctx.translate(CELL * (i + HALF), CELL * HALF)
    paintLump(ctx, rng, CELL * HALF * FILL)
    ctx.restore()
  }
  applyForestFilmGrainToCanvas(canvas, SEED)
  k.loadSprite(SPRITE, canvas, { sliceX: LOOKS, singular: true, filter: 'linear' })
  BakeCache.freeCanvas(canvas)
}
function paintLump(ctx, rng, r) {
  const pts = Array.from({ length: POINTS }, (_, i) => {
    const a = TAU * i / POINTS
    const far = r * (1 - rng() * RAGGED)
    return { x: Math.cos(a) * far, y: Math.sin(a) * far * FLAT }
  })
  fillLump(ctx, pts, 0, C.lit)
  ctx.save()
  ctx.clip()
  fillLump(ctx, pts, r * BODY_OFF, C.body)
  fillLump(ctx, pts, r * SHADE_OFF, C.shade)
  for (let i = 0; i < SPECKS; i++) {
    const a = rng() * TAU
    const far = Math.sqrt(rng()) * r
    ctx.fillStyle = C.specks[Math.floor(rng() * C.specks.length)]
    ctx.beginPath()
    ctx.arc(Math.cos(a) * far, Math.sin(a) * far * FLAT, SPECK + rng() * rng() * SPECK_RANGE, 0, TAU)
    ctx.fill()
  }
  ctx.restore()
  tracePts(ctx, pts, 0)
  ctx.strokeStyle = C.contour
  ctx.lineWidth = CONTOUR
  ctx.lineJoin = 'round'
  ctx.stroke()
}
function fillLump(ctx, pts, off, color) {
  tracePts(ctx, pts, off)
  ctx.fillStyle = color
  ctx.fill()
}
function tracePts(ctx, pts, off) {
  ctx.beginPath()
  pts.forEach((pt, i) => (i ? ctx.lineTo(pt.x + off, pt.y + off) : ctx.moveTo(pt.x + off, pt.y + off)))
  ctx.closePath()
}
