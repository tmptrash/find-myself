import { getRGB } from '../../../utils/helper.js'
import * as PolyBatch from '../../../utils/poly-batch.js'
import { CAVE_CFG } from '../cfg.js'
import * as Ground from '../utils/cave-ground.js'
import * as Layout from '../utils/cave-layout.js'
//
// The hole in the chamber's ceiling (Layout.CHAMBER_DRIP): a dark pit in
// the soil's underside (PIT_W px wide, PIT_H deep) with a wet rim. Every
// GAP..+GAP_RANGE s a drop gathers in it — swelling over GATHER s to
// DROP_R px round, hanging lower as it grows (HANG of its radius) —, lets
// go and falls (FALL_G px/s²), drawn longer the faster it falls (a tail
// over it STRETCH px per px/s, TAIL_MOST at the most); where it meets the
// floor under it (the platforms' line, Ground.raycast) it bursts into
// SPLASH droplets thrown up and out (SPLASH_UP..+RANGE px/s up,
// SPLASH_OUT either way) that fall back and are gone where they come down
// to that line again, and the level hears it (onHit). Drawn as flat
// shapes in one batch: the pit, the drop (a disc, a point over it and a
// glint), the droplets (CAVE_CFG.colors.drip).
// The drops have made a puddle where they fall: a film of water lying on
// the floor PUDDLE_HALF px either way of the spot (its shape read off the
// floor's line once, PUDDLE_COLS columns of it), PUDDLE_H px deep in its
// middle and shallowing to nothing at its ends, PUDDLE_SINK px into the
// soil under it (no gap at its edge), its surface lit along a SHINE_W px
// line; a drop falls into it, and sends a ring out over it — from
// RIPPLE_FROM to RIPPLE_R px over RIPPLE s, flattened to RIPPLE_FLAT seen
// from the side, RIPPLE_W px wide, fading as it goes.
//
const PIT_W = 14
const PIT_H = 7
const RIM_W = 3
const GAP = 2.4
const GAP_RANGE = 3.2
const GATHER = 1.1
const DROP_R = 3.2
const HANG = 1.4
const FALL_G = 1600
const STRETCH = 0.012
const TAIL_MOST = 14
const GLINT = 0.35
const SPLASH = 5
const SPLASH_UP = 90
const SPLASH_UP_RANGE = 120
const SPLASH_OUT = 70
const SPLASH_R = 1.3
const SPLASH_G = 900
const RAY_FAR = 4000
const PUDDLE_HALF = 26
const PUDDLE_COLS = 18
const PUDDLE_H = 4
const PUDDLE_SINK = 2
const SHINE_W = 1
const RIPPLE = 0.7
const RIPPLE_FROM = 2
const RIPPLE_R = 22
const RIPPLE_FLAT = 0.12
const RIPPLE_W = 1.2
const RIPPLE_PTS = 24
const TAU = Math.PI * 2
const HALF = 0.5
const STAGE = { WAIT: 0, GATHER: 1, FALL: 2 }
const C = CAVE_CFG.colors.drip

/**
 * Creates the dripping hole in the ceiling over a world X.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {number} cfg.x - World X of the hole
 * @param {(x: number, y: number) => void} cfg.onHit - A drop has hit the floor there
 * @returns {Object} Drip inst
 */
export function create(cfg) {
  const { k, x } = cfg
  const top = Layout.ceilingBottomAt(x)
  const puddle = puddleUnder(x, top)
  return {
    k,
    x,
    top,
    floor: puddle.surface,
    puddle,
    ripple: RIPPLE,
    ring: Array.from({ length: RIPPLE_PTS + 1 }, () => ({ x: 0, y: 0 })),
    rippleBatch: PolyBatch.create(),
    onHit: cfg.onHit,
    stage: STAGE.WAIT,
    t: Math.random() * GAP,
    wait: GAP,
    y: top,
    vy: 0,
    splash: Array.from({ length: SPLASH }, () => ({ x: 0, y: 0, vx: 0, vy: 0, on: false })),
    batch: PolyBatch.create(),
    colors: { hole: getRGB(k, C.hole), rim: getRGB(k, C.rim), drop: getRGB(k, C.drop), shine: getRGB(k, C.shine), puddle: getRGB(k, C.puddle), puddleShine: getRGB(k, C.puddleShine) }
  }
}

/**
 * Runs the drop on (waiting, gathering, falling) and its splash.
 * @param {Object} inst - Drip inst
 * @param {number} dt - Seconds since the last frame
 */
export function onUpdate(inst, dt) {
  inst.t += dt
  inst.ripple = Math.min(RIPPLE, inst.ripple + dt)
  inst.splash.forEach(drop => drop.on && stepSplash(inst, drop, dt))
  if (inst.stage === STAGE.WAIT) return inst.t >= inst.wait && setStage(inst, STAGE.GATHER)
  if (inst.stage === STAGE.GATHER) return inst.t >= GATHER && setStage(inst, STAGE.FALL)
  inst.vy += FALL_G * dt
  inst.y += inst.vy * dt
  inst.y >= inst.floor && land(inst)
}

/**
 * Draws the pit, the puddle, the drop and the splash, and the ring on the
 * puddle.
 * @param {Object} inst - Drip inst
 */
export function onDraw(inst) {
  const { batch, colors } = inst
  addPuddle(inst)
  PolyBatch.addDisc(batch, inst.x, inst.top - RIM_W * HALF, PIT_W * HALF + RIM_W, colors.rim)
  PolyBatch.addDisc(batch, inst.x, inst.top - PIT_H * HALF, PIT_W * HALF, colors.hole)
  inst.stage === STAGE.GATHER && addDrop(inst, inst.top + DROP_R * HANG * inst.t / GATHER, DROP_R * inst.t / GATHER, 0)
  inst.stage === STAGE.FALL && addDrop(inst, inst.y, DROP_R, Math.min(TAIL_MOST, inst.vy * STRETCH))
  inst.splash.forEach(drop => drop.on && PolyBatch.addDisc(batch, drop.x, drop.y, SPLASH_R, colors.drop))
  PolyBatch.flush(batch, inst.k)
  inst.ripple < RIPPLE && drawRipple(inst)
}
//
// A drop at its height `y` (its middle), `r` px round, with a point `tail`
// px over it (0: just the round of a hanging drop's neck) and a glint.
//
function addDrop(inst, y, r, tail) {
  const { batch, colors, x } = inst
  if (r <= 0) return
  PolyBatch.addTriangle(batch, x - r, y, x + r, y, x, y - r - tail, colors.drop)
  PolyBatch.addDisc(batch, x, y, r, colors.drop)
  PolyBatch.addDisc(batch, x - r * GLINT, y - r * GLINT, r * GLINT, colors.shine)
}
function setStage(inst, stage) {
  inst.stage = stage
  inst.t = 0
  inst.y = inst.top
  inst.vy = 0
  stage === STAGE.WAIT && (inst.wait = GAP + Math.random() * GAP_RANGE)
}
//
// The drop hits the floor: its splash flies, the level hears it.
//
function land(inst) {
  inst.splash.forEach(drop => {
    drop.on = true
    drop.x = inst.x
    drop.y = inst.floor
    drop.vx = (Math.random() * 2 - 1) * SPLASH_OUT
    drop.vy = -(SPLASH_UP + Math.random() * SPLASH_UP_RANGE)
  })
  inst.onHit(inst.x, inst.floor)
  inst.ripple = 0
  setStage(inst, STAGE.WAIT)
}
function stepSplash(inst, drop, dt) {
  drop.vy += SPLASH_G * dt
  drop.x += drop.vx * dt
  drop.y += drop.vy * dt
  drop.vy > 0 && drop.y >= inst.floor && (drop.on = false)
}
//
// The puddle under the hole at x (see PUDDLE_HALF), read off the floor's
// line from the ceiling (top) down: its columns' X's, its surface and its
// bottom at each, and its surface at the middle, where the drops fall.
//
function puddleUnder(x0, top) {
  const xs = new Float32Array(PUDDLE_COLS + 1)
  const tops = new Float32Array(PUDDLE_COLS + 1)
  const bottoms = new Float32Array(PUDDLE_COLS + 1)
  const shine = []
  for (let i = 0; i <= PUDDLE_COLS; i++) {
    const v = i / PUDDLE_COLS * 2 - 1
    const x = x0 + v * PUDDLE_HALF
    const ground = Ground.raycast(x, top, RAY_FAR, true) ?? Layout.WORLD_H
    xs[i] = x
    tops[i] = ground - PUDDLE_H * Math.sqrt(1 - v * v)
    bottoms[i] = ground + PUDDLE_SINK
    shine.push({ x, y: tops[i] })
  }
  return { xs, tops, bottoms, shine, surface: tops[Math.round(PUDDLE_COLS * HALF)] }
}
function addPuddle(inst) {
  const { batch, colors } = inst
  const { xs, tops, bottoms, shine } = inst.puddle
  for (let i = 0; i < PUDDLE_COLS; i++) PolyBatch.addQuad(batch, xs[i], tops[i], xs[i + 1], tops[i + 1], xs[i + 1], bottoms[i + 1], xs[i], bottoms[i], colors.puddle)
  PolyBatch.addPolyline(batch, shine, SHINE_W, colors.puddleShine)
}
//
// The ring the last drop sent out over the puddle (see RIPPLE), in a
// batch of its own: it fades as it goes.
//
function drawRipple(inst) {
  const u = inst.ripple / RIPPLE
  const r = RIPPLE_FROM + (RIPPLE_R - RIPPLE_FROM) * u
  const ring = inst.ring
  for (let i = 0; i <= RIPPLE_PTS; i++) {
    const a = i / RIPPLE_PTS * TAU
    ring[i].x = inst.x + Math.cos(a) * r
    ring[i].y = inst.floor + Math.sin(a) * r * RIPPLE_FLAT
  }
  PolyBatch.addPolyline(inst.rippleBatch, ring, RIPPLE_W, inst.colors.shine)
  PolyBatch.flush(inst.rippleBatch, inst.k, 1 - u)
}
