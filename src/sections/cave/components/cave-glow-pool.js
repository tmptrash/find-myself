import { getRGB } from '../../../utils/helper.js'
import { CAVE_CFG } from '../cfg.js'
import * as Glow from '../utils/cave-glow.js'
import * as Ground from '../utils/cave-ground.js'
import * as Layout from '../utils/cave-layout.js'
//
// The glowing pool in the depths' floor (Layout.GLOW_POOL): a shallow bowl
// of luminous liquid right of the stone's rise, the last light before the
// dark of the passage and the stakes' hall. What is dipped in it glows for
// a while after (holds: the level tells a woodlouse's ball rolled through
// it — cave-woodlouse.js soak —, its lamp to carry into that dark).
//
// Drawn in the world, over the soil of its bowl: the liquid from its
// surface down to the bowl's bed (the soil's own top there, read every
// STEP px), its colour (CAVE_CFG.glowPool liquid) deepening to `deep` at
// DEEP px under the surface, a bright line along the surface (`surface`,
// LINE px), slow light patches drifting along it (SHEEN of them, each
// SHEEN_W px long, at SHEEN_SPEED px/s, to and fro). Over the dark it
// glows (onDrawGlow): soft glows of `glow` along it, GLOWS of them,
// GLOW_R px round, GLOW_ALPHA strong, breathing GLOW_BREATH of that at
// GLOW_HZ, flat on the liquid (GLOW_FLAT); and it lights the cave round
// it — its lamp in the level's dark (lampOf: REACH px round, POWER
// strong, flickering FLICKER).
//
const C = CAVE_CFG.glowPool
const STEP = 4
const DEEP = 34
const LINE = 1.5
const SHEEN = 3
const SHEEN_W = 26
const SHEEN_SPEED = 9
const SHEEN_ALPHA = 0.5
const GLOWS = 4
const GLOW_R = 78
const GLOW_ALPHA = 0.3
const GLOW_BREATH = 0.25
const GLOW_HZ = 0.35
const GLOW_FLAT = 0.5
const REACH = 380
const POWER = 1.5
const FLICKER = 0.08
const CULL_PAD = 120
const HALF = 0.5
const TAU = Math.PI * 2

/**
 * Creates the glowing pool on this k.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {() => {left: number, top: number, right: number, bottom: number}} cfg.getView - Visible world rect
 * @returns {Object} Glow pool inst
 */
export function create(cfg) {
  const { k } = cfg
  const spot = Layout.GLOW_POOL
  const floor = Layout.PLATFORMS.find(p => p.id === spot.on)
  const top = getRGB(k, C.liquid)
  const deep = getRGB(k, C.deep)
  const pts = []
  const tones = []
  const indices = []
  Glow.create(k)
  //
  // A strip from the surface down to the bed, a column every STEP px.
  //
  for (let x = spot.x1; x <= spot.x2; x += STEP) {
    const bed = Math.max(spot.y, Ground.topAt(floor, x))
    pts.push(k.vec2(x, spot.y), k.vec2(x, bed))
    tones.push(toneAt(k, top, deep, 0), toneAt(k, top, deep, bed - spot.y))
  }
  for (let i = 0; i + 3 < pts.length; i += 2) indices.push(i, i + 1, i + 3, i, i + 3, i + 2)
  return {
    k,
    x1: spot.x1,
    x2: spot.x2,
    y: spot.y,
    getView: cfg.getView,
    body: pts,
    tones,
    indices,
    line: [k.vec2(spot.x1, spot.y), k.vec2(spot.x2, spot.y)],
    surface: getRGB(k, C.surface),
    glow: getRGB(k, C.glow),
    sheenAt: k.vec2(0, 0),
    time: 0
  }
}

/**
 * Whether a world point lies in its liquid: under its surface between its
 * banks (a ball's lowest point, the hero's feet).
 * @param {Object} inst - Glow pool inst
 * @param {number} x - World X
 * @param {number} y - World Y
 * @returns {boolean}
 */
export function holds(inst, x, y) {
  return x > inst.x1 && x < inst.x2 && y > inst.y
}

/**
 * Its lamp in the level's dark (Darkness.makeLight's cfg).
 * @param {Object} inst - Glow pool inst
 * @returns {{x: number, y: number, r: number, power: number, color: string, flicker: number}}
 */
export function lampOf(inst) {
  return { x: (inst.x1 + inst.x2) * HALF, y: inst.y, r: REACH, power: POWER, color: C.glow, flicker: FLICKER }
}

/**
 * Runs its light patches on. Call once per frame.
 * @param {Object} inst - Glow pool inst
 * @param {number} dt - Frame time (s)
 */
export function onUpdate(inst, dt) {
  inst.time += dt
}

/**
 * Draws the liquid in its bowl (in the world, under the dark).
 * @param {Object} inst - Glow pool inst
 */
export function onDraw(inst) {
  if (isOutOfView(inst)) return
  const k = inst.k
  k.drawPolygon({ pts: inst.body, colors: inst.tones, indices: inst.indices })
  k.drawLines({ pts: inst.line, width: LINE, color: inst.surface })
  const span = inst.x2 - inst.x1 - SHEEN_W
  for (let i = 0; i < SHEEN; i++) {
    const u = HALF + HALF * Math.sin((inst.time * SHEEN_SPEED / span + i / SHEEN) * TAU)
    inst.sheenAt.x = inst.x1 + u * span
    inst.sheenAt.y = inst.y - LINE * HALF
    k.drawRect({ pos: inst.sheenAt, width: SHEEN_W, height: LINE, color: inst.surface, opacity: SHEEN_ALPHA })
  }
}

/**
 * Draws its glow over the dark.
 * @param {Object} inst - Glow pool inst
 */
export function onDrawGlow(inst) {
  if (isOutOfView(inst)) return
  const breath = 1 - GLOW_BREATH * (HALF + HALF * Math.sin(inst.time * GLOW_HZ * TAU))
  for (let i = 0; i < GLOWS; i++) {
    const x = inst.x1 + (inst.x2 - inst.x1) * (i + HALF) / GLOWS
    Glow.drawGlow(inst.k, x, inst.y, GLOW_R, inst.glow, GLOW_ALPHA * breath, GLOW_FLAT)
  }
}
//
// The liquid's colour `depth` px under its surface: its own at the
// surface, deepening to the deep one over DEEP px.
//
function toneAt(k, top, deep, depth) {
  const u = Math.max(0, Math.min(1, depth / DEEP))
  return k.rgb(top.r + (deep.r - top.r) * u, top.g + (deep.g - top.g) * u, top.b + (deep.b - top.b) * u)
}
//
// Whether all of it lies out of sight.
//
function isOutOfView(inst) {
  const view = inst.getView()
  return inst.x2 + CULL_PAD < view.left || inst.x1 - CULL_PAD > view.right || inst.y - CULL_PAD > view.bottom || inst.y + CULL_PAD < view.top
}
