import { getRGB } from '../../../utils/helper.js'
import * as PolyBatch from '../../../utils/poly-batch.js'
import { CAVE_CFG } from '../cfg.js'
//
// The drops falling from the small holes the upper lake's channels come
// out of (Layout.CHAMBER_DRIPS), each hole on its own: every GAP..+GAP_RANGE
// s a drop gathers at its mouth — swelling over GATHER s to DROP_R px
// round, hanging lower as it grows (HANG of its radius) —, lets go and
// falls (FALL_G px/s²), drawn longer the faster it falls (a tail over it
// STRETCH px per px/s, TAIL_MOST at the most); where it meets what lies
// under it (its `floor`: the soil, or the pool's surface) it bursts into
// SPLASH droplets thrown up and out (SPLASH_UP..+RANGE px/s up, SPLASH_OUT
// either way) that fall back and are gone where they come down to that
// line again, and the level hears it and the water feels it (onHit).
// Drawn as flat shapes in one batch: the drops (a disc, a point over it
// and a glint), the droplets (CAVE_CFG.colors.drip).
//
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
const STAGE = { WAIT: 0, GATHER: 1, FALL: 2 }
const C = CAVE_CFG.colors.drip

/**
 * Creates the dripping holes.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {Array<{x: number, top: number, floor: number}>} cfg.holes - Each hole: its world X, the world Y of its mouth, the world Y its drops fall to
 * @param {(x: number, y: number) => void} cfg.onHit - A drop has hit there
 * @returns {Object} Drip inst
 */
export function create(cfg) {
  const { k } = cfg
  return {
    k,
    onHit: cfg.onHit,
    drops: cfg.holes.map(hole => newDrop(hole)),
    batch: PolyBatch.create(),
    colors: { drop: getRGB(k, C.drop), shine: getRGB(k, C.shine) }
  }
}

/**
 * Runs every drop on (waiting, gathering, falling) and its splash.
 * @param {Object} inst - Drip inst
 * @param {number} dt - Seconds since the last frame
 */
export function onUpdate(inst, dt) {
  inst.drops.forEach(drop => stepDrop(inst, drop, dt))
}

/**
 * Draws the drops and their splashes.
 * @param {Object} inst - Drip inst
 */
export function onDraw(inst) {
  const { batch, colors } = inst
  inst.drops.forEach(drop => {
    drop.stage === STAGE.GATHER && addDrop(inst, drop.x, drop.top + DROP_R * HANG * drop.t / GATHER, DROP_R * drop.t / GATHER, 0)
    drop.stage === STAGE.FALL && addDrop(inst, drop.x, drop.y, DROP_R, Math.min(TAIL_MOST, drop.vy * STRETCH))
    drop.splash.forEach(bit => bit.on && PolyBatch.addDisc(batch, bit.x, bit.y, SPLASH_R, colors.drop))
  })
  PolyBatch.flush(batch, inst.k)
}
function newDrop(hole) {
  return {
    x: hole.x,
    top: hole.top,
    floor: hole.floor,
    stage: STAGE.WAIT,
    t: Math.random() * (GAP + GAP_RANGE),
    wait: GAP + GAP_RANGE,
    y: hole.top,
    vy: 0,
    splash: Array.from({ length: SPLASH }, () => ({ x: 0, y: 0, vx: 0, vy: 0, on: false }))
  }
}
function stepDrop(inst, drop, dt) {
  drop.t += dt
  drop.splash.forEach(bit => bit.on && stepSplash(drop, bit, dt))
  if (drop.stage === STAGE.WAIT) return drop.t >= drop.wait && setStage(drop, STAGE.GATHER)
  if (drop.stage === STAGE.GATHER) return drop.t >= GATHER && setStage(drop, STAGE.FALL)
  drop.vy += FALL_G * dt
  drop.y += drop.vy * dt
  drop.y >= drop.floor && land(inst, drop)
}
//
// A drop at its height `y` (its middle), `r` px round, with a point `tail`
// px over it (0: just the round of a hanging drop's neck) and a glint.
//
function addDrop(inst, x, y, r, tail) {
  const { batch, colors } = inst
  if (r <= 0) return
  PolyBatch.addTriangle(batch, x - r, y, x + r, y, x, y - r - tail, colors.drop)
  PolyBatch.addDisc(batch, x, y, r, colors.drop)
  PolyBatch.addDisc(batch, x - r * GLINT, y - r * GLINT, r * GLINT, colors.shine)
}
function setStage(drop, stage) {
  drop.stage = stage
  drop.t = 0
  drop.y = drop.top
  drop.vy = 0
  stage === STAGE.WAIT && (drop.wait = GAP + Math.random() * GAP_RANGE)
}
//
// A drop hits what lies under it: its splash flies, the level hears it.
//
function land(inst, drop) {
  drop.splash.forEach(bit => {
    bit.on = true
    bit.x = drop.x
    bit.y = drop.floor
    bit.vx = (Math.random() * 2 - 1) * SPLASH_OUT
    bit.vy = -(SPLASH_UP + Math.random() * SPLASH_UP_RANGE)
  })
  inst.onHit(drop.x, drop.floor)
  setStage(drop, STAGE.WAIT)
}
function stepSplash(drop, bit, dt) {
  bit.vy += SPLASH_G * dt
  bit.x += bit.vx * dt
  bit.y += bit.vy * dt
  bit.vy > 0 && bit.y >= drop.floor && (bit.on = false)
}
