import * as EcoAtlas from './cave-eco-atlas.js'
import * as Ground from './cave-ground.js'
//
// Blood in the burrows' world (cave-eco.js): drops thrown out of a bite
// (spill: `count` drops, each flung up to SPRAY_X px/s aside and SPRAY_UP
// px/s up, R..+RANGE px round) or dripping off a wound (drip: one drop,
// falling). A drop falls (FALL px/s²) until it reaches the ground under
// it (read once, as it is shed, at most FALL_MOST px down) and lies
// there as a splash — SPLAT drops side by side, SPLAT_WIDE of its radius
// apart — going dark and fading out over its last FADE of SPLAT_LIFE s.
// A drop still in the air for AIR_LIFE s is gone. At most MOST drops lie
// about at once (the oldest goes first). All of them are drawn in one
// pass from the animals' atlas, over the climber (the blood comes out
// between its jaws).
//
const MOST = 90
const SPRAY_X = 70
const SPRAY_UP = 120
const R = 0.8
const R_RANGE = 1.1
const FALL = 900
const FALL_MOST = 500
const AIR_LIFE = 3
const SPLAT = 3
const SPLAT_WIDE = 0.9
const SPLAT_LIFE = 7
const FADE = 0.4
const DRIP_R = 1.1
const DRAW_PAD = 20
const HALF = 0.5

/**
 * Creates the burrows' blood (none spilt yet).
 * @returns {Object} Blood
 */
export function create() {
  return { drops: [] }
}

/**
 * A bite tears flesh: `count` drops thrown out from (x, y).
 * @param {Object} inst - Blood
 * @param {number} x - World X
 * @param {number} y - World Y
 * @param {number} count - How many drops
 */
export function spill(inst, x, y, count) {
  for (let i = 0; i < count; i++) shed(inst, x, y, (Math.random() * 2 - 1) * SPRAY_X, -Math.random() * SPRAY_UP, R + Math.random() * R_RANGE)
}

/**
 * A drop runs off a wound and falls.
 * @param {Object} inst - Blood
 * @param {number} x - World X
 * @param {number} y - World Y
 */
export function drip(inst, x, y) {
  shed(inst, x, y, 0, 0, DRIP_R)
}

/**
 * Moves the drops on: falling ones fall, lying ones dry out; the gone
 * ones go.
 * @param {Object} inst - Blood
 * @param {number} dt - Frame time (s)
 */
export function onUpdate(inst, dt) {
  const drops = inst.drops
  for (let i = drops.length - 1; i >= 0; i--) {
    const drop = drops[i]
    drop.t += dt
    drop.lying || fall(drop, dt)
    drop.t > (drop.lying ? SPLAT_LIFE : AIR_LIFE) && drops.splice(i, 1)
  }
}

/**
 * Draws every drop in sight: in the air a round drop, on the ground a
 * splash fading out.
 * @param {Object} inst - Blood
 * @param {Object} k - Kaplay instance
 * @param {Object} parts - The animals' parts
 * @param {{left: number, top: number, right: number, bottom: number}} view - World rect in sight
 */
export function onDraw(inst, k, parts, view) {
  const part = parts?.blood
  if (!part) return
  for (let i = 0; i < inst.drops.length; i++) {
    const drop = inst.drops[i]
    if (drop.x < view.left - DRAW_PAD || drop.x > view.right + DRAW_PAD || drop.y < view.top - DRAW_PAD || drop.y > view.bottom + DRAW_PAD) continue
    drop.lying ? drawSplat(k, part, drop) : EcoAtlas.drawPart(k, part, drop.x, drop.y, 0, false, 1, drop.r * 2 / part.w)
  }
}
//
// A new drop at (x, y) flying (vx, vy), r px round, with the ground it
// will fall onto; the oldest drop goes when there are too many.
//
function shed(inst, x, y, vx, vy, r) {
  inst.drops.length >= MOST && inst.drops.shift()
  inst.drops.push({ x, y, vx, vy, r, t: 0, lying: false, ground: Ground.raycast(x, y, FALL_MOST) ?? y + FALL_MOST })
}
function fall(drop, dt) {
  drop.vy += FALL * dt
  drop.x += drop.vx * dt
  drop.y += drop.vy * dt
  if (drop.y < drop.ground) return
  drop.y = drop.ground
  drop.lying = true
  drop.t = 0
}
//
// A drop lying on the ground: a short splash of SPLAT drops side by side,
// fading out at the end of its life.
//
function drawSplat(k, part, drop) {
  const opacity = Math.min(1, (1 - drop.t / SPLAT_LIFE) / FADE)
  const scale = drop.r * 2 / part.w
  for (let n = 0; n < SPLAT; n++) EcoAtlas.drawPart(k, part, drop.x + (n - (SPLAT - 1) * HALF) * drop.r * SPLAT_WIDE, drop.y, 0, false, opacity, scale)
}
