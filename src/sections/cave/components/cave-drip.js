import { getRGB } from '../../../utils/helper.js'
import * as PolyBatch from '../../../utils/poly-batch.js'
import { CAVE_CFG } from '../cfg.js'
import * as CaveGlow from '../utils/cave-glow.js'
//
// The drops falling from the small holes the upper lake's channels come
// out of (Layout.CHAMBER_DRIPS), each hole on its own — and, in colours and
// at a pace of their own, the red ones off the eye's root over the red pool
// (cave-pool-root.js; no more of them once stopped: stop). Every
// GAP..+GAP_RANGE s a drop gathers at its mouth: over GATHER s it swells
// to DROP_R px round, hanging under the mouth on a broad neck (its middle
// HANG of its radius under it, the neck NECK_TOP of its radius wide a side
// at the mouth, NECK_BASE at the drop); then over STRETCH_TIME s it
// stretches down — its middle sinking STRETCH_DOWN px further, faster and
// faster, its body drawn out up from its round, HANG_LONG of its radius
// long by the time it lets go (addLong: rounds up from it, thinning to
// LONG_TIP of its radius), and its neck thins to NECK_LEAST px — and lets
// go, falling on from there at the speed it was sinking at (FALL_G
// px/s²): a long drop, FALL_THIN of its radius wide, its body FALL_LONG of
// it long over its round (as long as it hung when it let go, so it does
// not round up again as it falls), and a tail over that, TAIL_LEAST px and
// the longer the faster it falls (TAIL_PER_SPEED px per px/s, TAIL_MOST at
// the most). What is left of its neck at the
// mouth (a bead BEAD_R px round) draws back in over BEAD_TIME s. Where the
// drop meets what lies under it (its `floor`: the soil, or the pool's
// surface) it bursts into SPLASH droplets thrown up and out
// (SPLASH_UP..+RANGE px/s up, SPLASH_OUT either way) that fall back and are
// gone where they come down to that line again, and the level hears it and
// the water feels it (onHit). Drawn as flat shapes in one batch: the
// drops (rounds, their neck or tail, a glint), the beads, the droplets
// (CAVE_CFG.colors.drip). Each drop hanging or falling is in a soft glow
// of the lake's own light (onDrawGlow: GLOW_R px round, GLOW_ALPHA; a
// hanging one's growing with it).
//
const GAP = 2.4
const GAP_RANGE = 3.2
const GATHER = 1.1
const DROP_R = 3.2
const HANG = 1
const NECK_TOP = 0.9
const NECK_BASE = 0.75
const STRETCH_TIME = 0.45
const STRETCH_DOWN = 9
const HANG_LONG = 1.6
const FALL_LONG = 2.8
const FALL_THIN = 0.85
const LONG_TIP = 0.35
const LONG_STEPS = 6
const NECK_LEAST = 0.3
const FALL_G = 1600
const TAIL_LEAST = 3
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
const GLOW_R = 9
const GLOW_ALPHA = 0.22
//
// A drop is drawn with its way down this near the view (px): its splash flies that far.
//
const VIEW_PAD = 60
const STAGE = { WAIT: 0, GATHER: 1, STRETCH: 2, FALL: 3 }
const C = CAVE_CFG.colors.drip

/**
 * Creates the dripping holes.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {Array<{x: number, top: number, floor: number}>} cfg.holes - Each hole: its world X, the world Y of its mouth, the world Y its drops fall to
 * @param {(x: number, y: number) => void} cfg.onHit - A drop has hit there
 * @param {(x: number, from: number, to: number, colors: Object) => number|null} [cfg.meets] - Whether a drop falling from one Y to another strikes something on its way (the hero): the Y it bursts at
 * @param {{drop: string, shine: string, glow: string}} [cfg.colors] - Colours of its own (else CAVE_CFG.colors.drip)
 * @param {[number, number]} [cfg.gap] - Seconds between a hole's drops: the least and how much more at random (else GAP, GAP_RANGE)
 * @returns {Object} Drip inst
 */
export function create(cfg) {
  const { k } = cfg
  const colors = cfg.colors ?? C
  const gap = cfg.gap ?? [GAP, GAP_RANGE]
  return {
    k,
    onHit: cfg.onHit,
    meets: cfg.meets ?? null,
    gap,
    stopped: false,
    drops: cfg.holes.map(hole => newDrop(hole, gap)),
    batch: PolyBatch.create(),
    glow: CaveGlow.create(k),
    colors: { drop: getRGB(k, colors.drop), shine: getRGB(k, colors.shine), glow: getRGB(k, colors.glow) }
  }
}

/**
 * A hole has moved (the tip of a swaying root): its drops gather where it is
 * now, and one falling off it goes on straight down.
 * @param {Object} inst - Drip inst
 * @param {number} i - Which of its holes
 * @param {number} x - World X of its mouth
 * @param {number} y - World Y of it
 */
export function moveHole(inst, i, x, y) {
  const { hole } = inst.drops[i]
  hole.x = x
  hole.top = y
}

/**
 * No drop gathers any more (one gathering or falling ends as it would).
 * @param {Object} inst - Drip inst
 */
export function stop(inst) {
  inst.stopped = true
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
 * @param {{left: number, right: number, top: number, bottom: number}|null} [view=null] - Visible world rect (none: all of them)
 */
export function onDraw(inst, view = null) {
  inst.drops.forEach(drop => isSeen(drop, view) && addDrop(inst, drop))
  PolyBatch.flush(inst.batch, inst.k)
}

/**
 * Draws each drop's glow (see GLOW_R).
 * @param {Object} inst - Drip inst
 * @param {{left: number, right: number, top: number, bottom: number}|null} [view=null] - Visible world rect (none: all of them)
 */
export function onDrawGlow(inst, view = null) {
  inst.drops.forEach(drop => isSeen(drop, view) && drawGlow(inst, drop))
}
//
// Whether any of a drop's way, from its mouth to where it falls, is near the view (none given: it is).
//
function isSeen(drop, view) {
  if (!view) return true
  return drop.x + VIEW_PAD > view.left && drop.x - VIEW_PAD < view.right && drop.floor + VIEW_PAD > view.top && drop.top - VIEW_PAD < view.bottom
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
  drop.bead > 0 && PolyBatch.addDisc(batch, drop.hole.x, drop.hole.top, BEAD_R * drop.bead / BEAD_TIME, colors.drop)
  drop.stage === STAGE.GATHER && addHanging(inst, drop, DROP_R * drop.t / GATHER, 0)
  drop.stage === STAGE.STRETCH && addHanging(inst, drop, DROP_R, drop.t / STRETCH_TIME)
  drop.stage === STAGE.FALL && addFalling(inst, drop)
  drop.splash.forEach(bit => bit.on && PolyBatch.addDisc(batch, bit.x, bit.y, SPLASH_R, colors.drop))
}
function newDrop(hole, [least, range]) {
  return {
    hole: { x: hole.x, top: hole.top },
    x: hole.x,
    top: hole.top,
    floor: hole.floor,
    stage: STAGE.WAIT,
    t: Math.random() * (least + range),
    wait: least + range,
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
  drop.stage === STAGE.FALL || followHole(drop)
  if (drop.stage === STAGE.WAIT) return !inst.stopped && drop.t >= drop.wait && setStage(drop, STAGE.GATHER)
  if (drop.stage === STAGE.GATHER) return drop.t >= GATHER && setStage(drop, STAGE.STRETCH)
  if (drop.stage === STAGE.STRETCH) return drop.t >= STRETCH_TIME && letGo(drop)
  const from = drop.y
  drop.vy += FALL_G * dt
  drop.y += drop.vy * dt
  const struck = inst.meets?.(drop.x, from, Math.min(drop.y, drop.floor), inst.colors) ?? null
  if (struck !== null) burst(inst, drop, struck)
  else if (drop.y >= drop.floor) land(inst, drop)
}
//
// A drop not fallen yet hangs where its hole is now.
//
function followHole(drop) {
  drop.x = drop.hole.x
  drop.top = drop.hole.top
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
// stretch: its neck up to the mouth (thinning as it stretches), its body
// drawn out up from its round (see HANG_LONG), its own round, a glint.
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
  u > 0 && addLong(inst, x, y, r, r * HANG_LONG * u)
  addRound(inst, x, y, r)
}
//
// A falling drop (see FALL_LONG): its long body over its round, a point
// over that (longer the faster it falls), its round, a glint.
//
function addFalling(inst, drop) {
  const r = DROP_R * FALL_THIN
  const long = r * FALL_LONG
  const tail = Math.min(TAIL_MOST, TAIL_LEAST + drop.vy * TAIL_PER_SPEED)
  const top = drop.y - long
  const half = r * LONG_TIP
  PolyBatch.addTriangle(inst.batch, drop.x - half, top, drop.x + half, top, drop.x, top - half - tail, inst.colors.drop)
  addLong(inst, drop.x, drop.y, r, long)
  addRound(inst, drop.x, drop.y, r)
}
//
// A drop's body drawn out `long` px up from its round (`r` px round at y):
// LONG_STEPS rounds up along it, thinning to LONG_TIP of its radius.
//
function addLong(inst, x, y, r, long) {
  for (let i = 1; i <= LONG_STEPS; i++) {
    const u = i / LONG_STEPS
    PolyBatch.addDisc(inst.batch, x, y - long * u, r * (1 - (1 - LONG_TIP) * u), inst.colors.drop)
  }
}
function addRound(inst, x, y, r) {
  PolyBatch.addDisc(inst.batch, x, y, r, inst.colors.drop)
  PolyBatch.addDisc(inst.batch, x - r * GLINT, y - r * GLINT, r * GLINT, inst.colors.shine)
}
function setStage(drop, stage, gap) {
  drop.stage = stage
  drop.t = 0
  gap && (drop.wait = gap[0] + Math.random() * gap[1])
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
  burst(inst, drop, drop.floor)
  inst.onHit(drop.x, drop.floor)
}
function burst(inst, drop, y) {
  drop.splash.forEach(bit => {
    bit.on = true
    bit.x = drop.x
    bit.y = y
    bit.vx = (Math.random() * 2 - 1) * SPLASH_OUT
    bit.vy = -(SPLASH_UP + Math.random() * SPLASH_UP_RANGE)
  })
  setStage(drop, STAGE.WAIT, inst.gap)
}
function stepSplash(drop, bit, dt) {
  bit.vy += SPLASH_G * dt
  bit.x += bit.vx * dt
  bit.y += bit.vy * dt
  bit.vy > 0 && bit.y >= drop.floor && (bit.on = false)
}
