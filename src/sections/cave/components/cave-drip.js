import { getRGB } from '../../../utils/helper.js'
import * as PolyBatch from '../../../utils/poly-batch.js'
import { CAVE_CFG } from '../cfg.js'
import * as CaveGlow from '../utils/cave-glow.js'
//
// The drops falling from the small holes the upper lake's channels come
// out of (Layout.CHAMBER_DRIPS), each hole on its own. Every
// GAP..+GAP_RANGE s a drop gathers at its mouth: over GATHER s it swells
// to DROP_R px round, hanging under the mouth on a broad neck (its middle
// HANG of its radius under it, the neck NECK_TOP of its radius wide a side
// at the mouth, NECK_BASE at the drop); then over STRETCH_TIME s it
// stretches down — its middle sinking STRETCH_DOWN px further, faster and
// faster, it draws out into a pear (a round PEAR of its radius over its
// middle, shrinking by PEAR_SHRINK) and its neck thins to NECK_LEAST px —
// and lets go, falling on from there at the speed it was sinking at (FALL_G
// px/s²), drawn longer the faster it falls (a tail over it TAIL_PER_SPEED
// px per px/s, TAIL_MOST at the most). What is left of its neck at the
// mouth (a bead BEAD_R px round) draws back in over BEAD_TIME s. Where the
// drop meets what lies under it (its `floor`: the soil, or the pool's
// surface) it bursts into SPLASH droplets thrown up and out
// (SPLASH_UP..+RANGE px/s up, SPLASH_OUT either way) that fall back and are
// gone where they come down to that line again, and the level hears it and
// the water feels it (onHit). Drawn as flat shapes in one batch: the
// drops (rounds, their neck or tail, a glint), the beads, the droplets
// (CAVE_CFG.colors.drip). They fall through the dark: drawn once more over
// it (onDrawOver), OVER_ALPHA of themselves, each drop hanging or falling
// in a soft glow of the lake's own light (GLOW_R px round, GLOW_ALPHA; a
// hanging one's growing with it) — they are seen all the way down.
//
const GAP = 2.4
const GAP_RANGE = 3.2
const GATHER = 1.1
const DROP_R = 3.2
const HANG = 1
const NECK_TOP = 0.9
const NECK_BASE = 0.75
const STRETCH_TIME = 0.45
const STRETCH_DOWN = 5
const PEAR = 0.6
const PEAR_SHRINK = 0.3
const NECK_LEAST = 0.3
const FALL_G = 1600
const TAIL_PER_SPEED = 0.012
const TAIL_MOST = 14
const GLINT = 0.35
const BEAD_R = 1.3
const BEAD_TIME = 0.3
const SPLASH = 5
const SPLASH_UP = 90
const SPLASH_UP_RANGE = 120
const SPLASH_OUT = 70
const SPLASH_R = 1.3
const SPLASH_G = 900
const OVER_ALPHA = 0.95
const GLOW_R = 15
const GLOW_ALPHA = 0.55
const STAGE = { WAIT: 0, GATHER: 1, STRETCH: 2, FALL: 3 }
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
    glow: CaveGlow.create(k),
    colors: { drop: getRGB(k, C.drop), shine: getRGB(k, C.shine), glow: getRGB(k, C.glow) }
  }
}

/**
 * Runs every drop on (waiting, gathering, stretching, falling), its bead
 * and its splash.
 * @param {Object} inst - Drip inst
 * @param {number} dt - Seconds since the last frame
 */
export function onUpdate(inst, dt) {
  inst.drops.forEach(drop => stepDrop(inst, drop, dt))
}

/**
 * Draws the drops, their beads and their splashes.
 * @param {Object} inst - Drip inst
 */
export function onDraw(inst) {
  inst.drops.forEach(drop => addDrop(inst, drop))
  PolyBatch.flush(inst.batch, inst.k)
}

/**
 * Draws them again over the dark, each drop in its glow (see OVER_ALPHA).
 * @param {Object} inst - Drip inst
 */
export function onDrawOver(inst) {
  inst.drops.forEach(drop => drawGlow(inst, drop))
  inst.drops.forEach(drop => addDrop(inst, drop))
  PolyBatch.flush(inst.batch, inst.k, OVER_ALPHA)
}
//
// A drop's glow: round it as it hangs (growing with it) and as it falls.
//
function drawGlow(inst, drop) {
  if (drop.stage === STAGE.WAIT) return
  const grown = drop.stage === STAGE.GATHER ? drop.t / GATHER : 1
  const y = drop.stage === STAGE.FALL ? drop.y : hangY(drop, DROP_R * grown, drop.stage === STAGE.STRETCH ? drop.t / STRETCH_TIME : 0)
  CaveGlow.drawGlow(inst.k, drop.x, y, GLOW_R, inst.colors.glow, GLOW_ALPHA * grown)
}
//
// A drop's shapes into the batch: its bead at the mouth, the drop itself
// (hanging or falling), its splash.
//
function addDrop(inst, drop) {
  const { batch, colors } = inst
  drop.bead > 0 && PolyBatch.addDisc(batch, drop.x, drop.top, BEAD_R * drop.bead / BEAD_TIME, colors.drop)
  drop.stage === STAGE.GATHER && addHanging(inst, drop, DROP_R * drop.t / GATHER, 0)
  drop.stage === STAGE.STRETCH && addHanging(inst, drop, DROP_R, drop.t / STRETCH_TIME)
  drop.stage === STAGE.FALL && addFalling(inst, drop)
  drop.splash.forEach(bit => bit.on && PolyBatch.addDisc(batch, bit.x, bit.y, SPLASH_R, colors.drop))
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
    bead: 0,
    splash: Array.from({ length: SPLASH }, () => ({ x: 0, y: 0, vx: 0, vy: 0, on: false }))
  }
}
function stepDrop(inst, drop, dt) {
  drop.t += dt
  drop.bead = Math.max(0, drop.bead - dt)
  drop.splash.forEach(bit => bit.on && stepSplash(drop, bit, dt))
  if (drop.stage === STAGE.WAIT) return drop.t >= drop.wait && setStage(drop, STAGE.GATHER)
  if (drop.stage === STAGE.GATHER) return drop.t >= GATHER && setStage(drop, STAGE.STRETCH)
  if (drop.stage === STAGE.STRETCH) return drop.t >= STRETCH_TIME && letGo(drop)
  drop.vy += FALL_G * dt
  drop.y += drop.vy * dt
  drop.y >= drop.floor && land(inst, drop)
}
//
// Where a hanging drop's middle is, `r` px round, `u` of the way through
// its stretch (0: not stretching).
//
function hangY(drop, r, u) {
  return drop.top + r * HANG + STRETCH_DOWN * u * u
}
//
// A drop hanging from the mouth, `r` px round, `u` of the way through its
// stretch: its neck up to the mouth (thinning as it stretches), the round
// over its middle it draws out into, its own round, a glint.
//
function addHanging(inst, drop, r, u) {
  const { batch, colors } = inst
  const x = drop.x
  if (r <= 0) return
  const y = hangY(drop, r, u)
  const top = Math.max(NECK_LEAST, r * NECK_TOP * (1 - u))
  const base = r * NECK_BASE
  PolyBatch.addTriangle(batch, x - top, drop.top, x + top, drop.top, x + base, y, colors.drop)
  PolyBatch.addTriangle(batch, x - top, drop.top, x + base, y, x - base, y, colors.drop)
  u > 0 && PolyBatch.addDisc(batch, x, y - r * PEAR * u, r * (1 - PEAR_SHRINK * u), colors.drop)
  addRound(inst, x, y, r)
}
//
// A falling drop: a point over it (longer the faster it falls), its round,
// a glint.
//
function addFalling(inst, drop) {
  const r = DROP_R
  const tail = Math.min(TAIL_MOST, drop.vy * TAIL_PER_SPEED)
  PolyBatch.addTriangle(inst.batch, drop.x - r, drop.y, drop.x + r, drop.y, drop.x, drop.y - r - tail, inst.colors.drop)
  addRound(inst, drop.x, drop.y, r)
}
function addRound(inst, x, y, r) {
  PolyBatch.addDisc(inst.batch, x, y, r, inst.colors.drop)
  PolyBatch.addDisc(inst.batch, x - r * GLINT, y - r * GLINT, r * GLINT, inst.colors.shine)
}
function setStage(drop, stage) {
  drop.stage = stage
  drop.t = 0
  stage === STAGE.WAIT && (drop.wait = GAP + Math.random() * GAP_RANGE)
}
//
// Stretched out, the drop lets go: falling on from where it hangs at the
// speed it was sinking at, a bead of its neck left at the mouth.
//
function letGo(drop) {
  drop.y = hangY(drop, DROP_R, 1)
  drop.vy = 2 * STRETCH_DOWN / STRETCH_TIME
  drop.bead = BEAD_TIME
  setStage(drop, STAGE.FALL)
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
