import { getRGB } from '../../../utils/helper.js'
import { CAVE_CFG } from '../cfg.js'
import * as EcoAtlas from './cave-eco-atlas.js'
import * as Ground from './cave-ground.js'
//
// Blood in the burrows' world (cave-eco.js): drops thrown out of a bite
// (spill: `count` drops, each flung up to SPRAY_X px/s aside and SPRAY_UP
// px/s up, R..+RANGE px round) or dripping off a wound (drip: one drop,
// falling). A drop falls (FALL px/s²), flying on sideways as it was
// flung, until the ground comes up under it — wherever it is by then:
// every step the ground is looked for under it all the way it fell that
// step — and lies there as a splash that runs out along the ground:
// SPLAT drops in a row, SPLAT_WIDE of its radius apart as it lands and
// SPREAD times that SPREAD_TIME s later (eased), each on the ground under
// its own place (looked for LOOK px over and under where the drop landed;
// one with no ground there — over an edge — stays by the middle), so the
// splash lies along a slope or a bump as the ground runs; each of them
// flattened into a little pool (PUDDLE_W of its round size along the
// ground, PUDDLE_H across, lying on it), turned the way the ground runs
// under it — going dark and
// fading out over its last FADE of SPLAT_LIFE s. A drop still in the air
// for AIR_LIFE s is gone. At most MOST drops lie
// about at once (the oldest goes first). All of them are drawn in one
// pass from the animals' atlas, over the climber (the blood comes out
// between its jaws) — but those the climber spilt not while it is hidden
// (the layers panel).
// Two kinds of it (KIND, the atlas's drops): the red of a newt and a worm,
// and the pale yellow-green one of insects and woodlice (sap), which clots
// as theirs does in nature: lying, it goes dark over SAP_DARKEN s (to
// COLORS.sapDry) and lies SAP_LIFE s.
//
/** Whose blood a drop is: a newt's or a worm's, or an insect's or a woodlouse's. */
export const KIND = { RED: 'blood', SAP: 'sap' }
const MOST = 90
const SPRAY_X = 70
const SPRAY_UP = 120
const R = 0.8
const R_RANGE = 1.1
const FALL = 900
const AIR_LIFE = 3
const SPLAT = 4
const SPLAT_WIDE = 0.9
const SPREAD = 1.8
const SPREAD_TIME = 0.35
const LOOK = 12
const PUDDLE_W = 1.5
const PUDDLE_H = 0.55
const SPLAT_LIFE = 5
const SAP_LIFE = 16
const SAP_DARKEN = 7
const FADE = 0.4
const DRIP_R = 1.1
const DRAW_PAD = 20
const HALF = 0.5
const BYTE_MAX = 255

/**
 * Creates the burrows' blood (none spilt yet).
 * @param {Object} k - Kaplay instance
 * @returns {Object} Blood
 */
export function create(k) {
  return { drops: [], dry: getRGB(k, CAVE_CFG.eco.colors.sapDry), tint: k.rgb(BYTE_MAX, BYTE_MAX, BYTE_MAX) }
}

/**
 * A bite tears flesh: `count` drops thrown out from (x, y).
 * @param {Object} inst - Blood
 * @param {number} x - World X
 * @param {number} y - World Y
 * @param {number} count - How many drops
 * @param {boolean} [climber=false] - The climber's bite
 * @param {string} [kind=KIND.RED] - Whose blood (KIND)
 */
export function spill(inst, x, y, count, climber = false, kind = KIND.RED) {
  for (let i = 0; i < count; i++) shed(inst, x, y, (Math.random() * 2 - 1) * SPRAY_X, -Math.random() * SPRAY_UP, R + Math.random() * R_RANGE, climber, kind)
}

/**
 * A drop runs off a wound and falls.
 * @param {Object} inst - Blood
 * @param {number} x - World X
 * @param {number} y - World Y
 * @param {boolean} [climber=false] - A wound the climber made, in its hand
 * @param {string} [kind=KIND.RED] - Whose blood (KIND)
 */
export function drip(inst, x, y, climber = false, kind = KIND.RED) {
  shed(inst, x, y, 0, 0, DRIP_R, climber, kind)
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
    drop.t > (drop.lying ? lifeOf(drop) : AIR_LIFE) && drops.splice(i, 1)
  }
}

/**
 * Draws every drop in sight: in the air a round drop, on the ground a
 * splash fading out.
 * @param {Object} inst - Blood
 * @param {Object} k - Kaplay instance
 * @param {Object} parts - The animals' parts
 * @param {{left: number, top: number, right: number, bottom: number}} view - World rect in sight
 * @param {boolean} [climber=true] - Whether the climber is shown (else its drops are not drawn)
 */
export function onDraw(inst, k, parts, view, climber = true) {
  if (!parts) return
  for (let i = 0; i < inst.drops.length; i++) {
    const drop = inst.drops[i]
    if ((drop.climber && !climber) || drop.x < view.left - DRAW_PAD || drop.x > view.right + DRAW_PAD || drop.y < view.top - DRAW_PAD || drop.y > view.bottom + DRAW_PAD) continue
    const part = parts[drop.kind]
    drop.lying ? drawSplat(inst, k, part, drop) : EcoAtlas.drawPart(k, part, drop.x, drop.y, 0, false, 1, drop.r * 2 / part.w)
  }
}
//
// A new drop at (x, y) flying (vx, vy), r px round (with room for where
// its splash will lie; whether the climber spilt it, whose blood it is);
// the oldest drop goes when there are too many.
//
function shed(inst, x, y, vx, vy, r, climber, kind) {
  inst.drops.length >= MOST && inst.drops.shift()
  inst.drops.push({ x, y, vx, vy, r, climber, kind, t: 0, lying: false, sx: new Float32Array(SPLAT), sy: new Float32Array(SPLAT), sa: new Float32Array(SPLAT) })
}
//
// How long a drop lies (s).
//
function lifeOf(drop) {
  return drop.kind === KIND.SAP ? SAP_LIFE : SPLAT_LIFE
}
//
// The colour a lying drop's picture is multiplied by: an insect's blood
// goes dark as it clots (see SAP_DARKEN), the red one keeps its own.
//
function tintOf(inst, drop) {
  if (drop.kind !== KIND.SAP) return undefined
  const t = Math.min(1, drop.t / SAP_DARKEN)
  inst.tint.r = BYTE_MAX + (inst.dry.r - BYTE_MAX) * t
  inst.tint.g = BYTE_MAX + (inst.dry.g - BYTE_MAX) * t
  inst.tint.b = BYTE_MAX + (inst.dry.b - BYTE_MAX) * t
  return inst.tint
}
//
// A step of its fall: the ground looked for under it from where it was
// to where it is now, past what moves on it (a woodlouse's back: rolled
// on, it left the splash hanging in the air); reached, it lies there.
//
function fall(drop, dt) {
  const fromY = drop.y
  drop.vy += FALL * dt
  drop.x += drop.vx * dt
  drop.y += drop.vy * dt
  const ground = drop.vy > 0 ? Ground.raycast(drop.x, fromY, drop.y - fromY, true) : null
  if (ground === null) return
  drop.y = ground
  drop.lying = true
  drop.t = 0
  layOut(drop)
}
//
// Where each of its splash's drops will have run to (see SPREAD): its own
// place along the row, on the ground under it — or, over an edge, by the
// middle.
//
function layOut(drop) {
  for (let n = 0; n < SPLAT; n++) {
    const x = drop.x + (n - (SPLAT - 1) * HALF) * drop.r * SPLAT_WIDE * SPREAD
    const y = Ground.raycast(x, drop.y - LOOK, LOOK * 2, true)
    drop.sx[n] = y === null ? drop.x : x
    drop.sy[n] = y === null ? drop.y : y
  }
  for (let n = 0; n < SPLAT; n++) {
    const a = Math.max(0, n - 1)
    const b = Math.min(SPLAT - 1, n + 1)
    drop.sa[n] = drop.sx[b] > drop.sx[a] ? Math.atan2(drop.sy[b] - drop.sy[a], drop.sx[b] - drop.sx[a]) : 0
  }
}
//
// A drop lying on the ground: its splash running out along the ground
// (see SPREAD), fading out at the end of its life.
//
function drawSplat(inst, k, part, drop) {
  const opacity = Math.min(1, (1 - drop.t / lifeOf(drop)) / FADE)
  const tint = tintOf(inst, drop)
  const scale = drop.r * 2 / part.w * PUDDLE_H
  const lift = drop.r * PUDDLE_H
  const t = Math.min(1, drop.t / SPREAD_TIME)
  const run = (1 + (SPREAD - 1) * t * (2 - t)) / SPREAD
  for (let n = 0; n < SPLAT; n++) {
    const a = drop.sa[n]
    EcoAtlas.drawPart(k, part, drop.x + (drop.sx[n] - drop.x) * run + Math.sin(a) * lift, drop.y + (drop.sy[n] - drop.y) * run - Math.cos(a) * lift, a, false, opacity, scale, false, PUDDLE_W / PUDDLE_H, tint)
  }
}
