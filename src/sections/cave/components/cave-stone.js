import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { CAVE_CFG } from '../cfg.js'
import * as Atlas from '../utils/cave-atlas.js'
import * as Layout from '../utils/cave-layout.js'
import * as Platform from '../utils/cave-platform.js'
//
// The stone in the depths (Layout.PIT_STONE): a big rock of the cave's
// own kit (Atlas piece PIECE, H px tall — bigger than any stone lying
// about, and shaded toward the room's dark only SHADE of what the front
// stones are: it stands out as a thing to move —, grained; baked once per
// live k) lying on the
// floor's soil, its foot SINK_IN px into it, tilted as the soil under it
// runs. The hero pushes it along before him (press): walking into its
// side on the ground he moves it PUSH of his step — he goes on at that
// share of his pace — never past the floor's end (END_PAD px short of
// it); jumping into it, or once it is stuck, it stops him. Its top is a
// line he may stand on (`line`: rounded off toward its ends, its body
// BODY_W of its picture's width). Pushed onto the pit's right mouth
// (within PLUG_REACH px of it: Layout.PIT x2) it drops into it — its foot
// SINK px down the mouth — and stays there for good, plugging it
// (cave-eco.js: nothing goes in or out there).
//
const PIECE = 'rock0'
const H = 60
const SHADE = 0.4
const BODY_W = 0.82
const TOP_UP = 0.92
const TOP_ROUND = 0.3
const SINK_IN = 3
const SINK = 12
const PUSH = 0.45
const END_PAD = 40
const PLUG_REACH = 12
const PRESS_UNDER = 10
const LINE_ID = 'pitStone'
const SPRITE = 'cave0-pit-stone'
const PAD = 4
const GRAIN_SEED = 9711
const COLOR = CAVE_CFG.front
const HALF = 0.5
const DEG = 180 / Math.PI
const bakedFor = new WeakSet()

/**
 * Lays the stone on its floor (or, kept from before, in the pit's mouth).
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {number} cfg.mouthX - World X of the pit's mouth it plugs
 * @param {boolean} [cfg.stuck=false] - It lies in that mouth already
 * @returns {Object} Stone inst
 */
export function create(cfg) {
  const { k } = cfg
  const p = Layout.PLATFORMS.find(q => q.id === Layout.PIT_STONE.on)
  const w = Atlas.widthAt(PIECE, H)
  bake(k, w)
  const inst = {
    k,
    p,
    w,
    half: w * BODY_W * HALF,
    mouthX: cfg.mouthX,
    x2: p.x2 - END_PAD,
    x: cfg.stuck ? cfg.mouthX : Layout.PIT_STONE.x,
    foot: 0,
    angle: 0,
    stuck: Boolean(cfg.stuck),
    line: null,
    pos: k.vec2(0, 0)
  }
  inst.line = { moving: true, id: LINE_ID, span: () => ({ x1: inst.x - inst.half, x2: inst.x + inst.half }), at: x => topAt(inst, x) }
  settle(inst)
  return inst
}

/**
 * The hero against its side this frame (moved from fromX to x, his feet
 * at `feet`, `half` px either side of his middle): on the ground he
 * pushes it on before him; how far he must go back across so he only
 * touches it (0: he is not in it).
 * @param {Object} inst - Stone inst
 * @param {number} fromX - His X last frame
 * @param {number} x - His X now
 * @param {number} feet - His feet's Y
 * @param {number} half - His half width
 * @param {boolean} grounded - Whether he walks on the ground
 * @returns {number} Px to move him back by (signed)
 */
export function press(inst, fromX, x, feet, half, grounded) {
  const side = Math.sign(inst.x - fromX) || 1
  if (feet < (topAt(inst, x) ?? inst.foot - H) + PRESS_UNDER) return 0
  const over = side * (x + side * half - (inst.x - side * inst.half))
  if (over <= 0) return 0
  const move = grounded && !inst.stuck ? over * PUSH : 0
  const to = Math.max(inst.mouthX, Math.min(inst.x2, inst.x + side * move))
  const moved = Math.abs(to - inst.x)
  inst.x = to
  inst.x - inst.mouthX <= PLUG_REACH ? plugIn(inst) : settle(inst)
  return -side * (over - moved)
}

/**
 * Whether it lies in the pit's mouth (see PLUG_REACH).
 * @param {Object} inst - Stone inst
 * @returns {boolean}
 */
export function isStuck(inst) {
  return inst.stuck
}

/**
 * Draws the stone where it lies.
 * @param {Object} inst - Stone inst
 * @param {{left: number, top: number, right: number, bottom: number}} view - Visible world rect
 */
export function onDraw(inst, view) {
  if (inst.x + inst.w < view.left || inst.x - inst.w > view.right || inst.foot - H > view.bottom || inst.foot < view.top) return
  inst.k.drawSprite({ sprite: SPRITE, pos: inst.pos.set(inst.x, inst.foot + PAD), anchor: 'bot', angle: inst.angle })
}
//
// In the mouth for good: dropped into it, plugging it.
//
function plugIn(inst) {
  inst.x = inst.mouthX
  inst.stuck = true
  settle(inst)
}
//
// Its foot on the soil under it — the highest of it across its body,
// SINK_IN px into it (down the mouth by SINK once stuck) — and its tilt
// as the soil runs from one end of its body to the other.
//
function settle(inst) {
  const left = Platform.surfaceAt(inst.p, inst.x - inst.half)
  const right = Platform.surfaceAt(inst.p, inst.x + inst.half)
  inst.foot = Math.min(left, right, Platform.surfaceAt(inst.p, inst.x)) + SINK_IN + (inst.stuck ? SINK : 0)
  inst.angle = Math.atan2(right - left, inst.half * 2) * DEG
}
//
// Its top at X (null off it): TOP_UP of its height over its foot in the
// middle, rounded down by TOP_ROUND of that toward its ends.
//
function topAt(inst, x) {
  const u = (x - inst.x) / inst.half
  if (Math.abs(u) > 1) return null
  return inst.foot - H * TOP_UP * (1 - TOP_ROUND * u * u)
}
//
// The stone's picture, once per live k: its piece shaded toward the dark
// as the front stones are, then grained.
//
function bake(k, w) {
  if (bakedFor.has(k)) return
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(w + PAD * 2)
  canvas.height = Math.ceil(H + PAD * 2)
  const ctx = canvas.getContext('2d')
  Atlas.drawPiece(ctx, PIECE, canvas.width * HALF, H + PAD, H, { shade: COLOR.shade, shadeAmount: COLOR.shadeAmount * SHADE })
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED)
  k.loadSprite(SPRITE, canvas, { singular: true, filter: 'linear' })
  bakedFor.add(k)
}
