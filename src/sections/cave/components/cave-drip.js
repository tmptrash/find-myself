import { getRGB } from '../../../utils/helper.js'
import * as PolyBatch from '../../../utils/poly-batch.js'
import { CAVE_CFG } from '../cfg.js'
//
// A hole drops fall from (Layout.CHAMBER_DRIP): a dark pit in the soil's
// underside (PIT_W px wide, PIT_H deep) with a wet rim. Every GAP..+GAP_RANGE
// s a drop gathers in it — swelling over GATHER s to DROP_R px round,
// hanging lower as it grows (HANG of its radius) —, lets go and falls
// (FALL_G px/s²), drawn longer the faster it falls (a tail over it STRETCH
// px per px/s, TAIL_MOST at the most); where it meets what lies under it
// (`floor`: the pool's surface) it bursts into SPLASH droplets thrown up
// and out (SPLASH_UP..+RANGE px/s up, SPLASH_OUT either way) that fall back
// and are gone where they come down to that line again, and the level
// hears it and the water feels it (onHit). Drawn as flat shapes in one
// batch: the pit, the drop (a disc, a point over it and a glint), the
// droplets (CAVE_CFG.colors.drip).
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
const HALF = 0.5
const STAGE = { WAIT: 0, GATHER: 1, FALL: 2 }
const C = CAVE_CFG.colors.drip

/**
 * Creates the dripping hole.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {number} cfg.x - World X of the hole
 * @param {number} cfg.top - World Y of the soil's underside there (the hole's mouth)
 * @param {number} cfg.floor - World Y the drops fall to (the water's surface)
 * @param {(x: number, y: number) => void} cfg.onHit - A drop has hit there
 * @returns {Object} Drip inst
 */
export function create(cfg) {
  const { k, x, top } = cfg
  return {
    k,
    x,
    top,
    floor: cfg.floor,
    onHit: cfg.onHit,
    stage: STAGE.WAIT,
    t: Math.random() * GAP,
    wait: GAP,
    y: top,
    vy: 0,
    splash: Array.from({ length: SPLASH }, () => ({ x: 0, y: 0, vx: 0, vy: 0, on: false })),
    batch: PolyBatch.create(),
    colors: { hole: getRGB(k, C.hole), rim: getRGB(k, C.rim), drop: getRGB(k, C.drop), shine: getRGB(k, C.shine) }
  }
}

/**
 * Runs the drop on (waiting, gathering, falling) and its splash.
 * @param {Object} inst - Drip inst
 * @param {number} dt - Seconds since the last frame
 */
export function onUpdate(inst, dt) {
  inst.t += dt
  inst.splash.forEach(drop => drop.on && stepSplash(inst, drop, dt))
  if (inst.stage === STAGE.WAIT) return inst.t >= inst.wait && setStage(inst, STAGE.GATHER)
  if (inst.stage === STAGE.GATHER) return inst.t >= GATHER && setStage(inst, STAGE.FALL)
  inst.vy += FALL_G * dt
  inst.y += inst.vy * dt
  inst.y >= inst.floor && land(inst)
}

/**
 * Draws the pit, the drop and the splash.
 * @param {Object} inst - Drip inst
 */
export function onDraw(inst) {
  const { batch, colors } = inst
  PolyBatch.addDisc(batch, inst.x, inst.top - RIM_W * HALF, PIT_W * HALF + RIM_W, colors.rim)
  PolyBatch.addDisc(batch, inst.x, inst.top - PIT_H * HALF, PIT_W * HALF, colors.hole)
  inst.stage === STAGE.GATHER && addDrop(inst, inst.top + DROP_R * HANG * inst.t / GATHER, DROP_R * inst.t / GATHER, 0)
  inst.stage === STAGE.FALL && addDrop(inst, inst.y, DROP_R, Math.min(TAIL_MOST, inst.vy * STRETCH))
  inst.splash.forEach(drop => drop.on && PolyBatch.addDisc(batch, drop.x, drop.y, SPLASH_R, colors.drop))
  PolyBatch.flush(batch, inst.k)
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
// The drop hits the water: its splash flies, the level hears it.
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
  setStage(inst, STAGE.WAIT)
}
function stepSplash(inst, drop, dt) {
  drop.vy += SPLASH_G * dt
  drop.x += drop.vx * dt
  drop.y += drop.vy * dt
  drop.vy > 0 && drop.y >= inst.floor && (drop.on = false)
}
