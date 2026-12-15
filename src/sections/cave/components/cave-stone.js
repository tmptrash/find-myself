import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { CAVE_CFG } from '../cfg.js'
import * as Atlas from '../utils/cave-atlas.js'
import * as Ground from '../utils/cave-ground.js'
import * as Layout from '../utils/cave-layout.js'
//
// The stone in the depths (Layout.PIT_STONE): a big rock of the cave's
// own kit (Atlas piece PIECE — a flat-topped one of the field stones, a
// top to stand on —, H px tall: bigger than any stone lying about, and
// shaded toward the room's dark only SHADE of what the front
// stones are: it stands out as a thing to move —, grained; baked once per
// live k) lying on the floor's walking line, its foot SINK_IN px into it,
// tilted as that line runs under it — both eased (FOOT_EASE, TILT_EASE a
// second): it rides over the floor's small bumps, never jolts.
// The hero pushes it before him (update; `pushed` while he does — the level
// slows him to a trudge then): walking into its side on the ground he
// drives it at PUSH of his pace, the stone gathering that
// speed over a moment (PUSH_EASE a second: it is heavy) and sliding on a
// little once he stops (slowed by DRAG px/s²) — he goes no faster than it
// moves; jumping into it, it stops him. It goes no nearer the floor's ends
// than END_PAD px, never up the slope (its left side stops at the slope's
// foot, Layout.PIT_STONE.foot) — and while the pit's stalk-eye lives (cfg.held, till
// letPast) no farther right than the pit's left mouth (the leftmost of
// cfg.mouths): pushed on past it, it lay beyond that eye, where he never
// got to push it back, and the pit stayed open (its woodlice gnaw its
// roots only shut in it). Once the eye is dead, he takes it on. Its top is a line he may stand on (`line`): its
// picture's own outline — the first solid px (TOP_ALPHA) down each of its
// columns, the highest within TOP_SPAN px either side (no notch to sink
// into), down its sides to its foot — turned with its picture, about the
// very point the picture turns about (its anchor, PAD px under its foot:
// leant over by shifting each column up or down instead, on the glowing
// pool's steep bowl the line lay a good 25 px over the rock drawn), over
// its body (BODY_W of its picture's width); its top at an X the highest
// point of that turned outline over it; he stands on it where he is over
// it (FOOT px either side: on its
// rounded sides as low as they are, not up on its crown off by his side).
// Over a mouth of the pit (Layout.PIT) it sinks into it, SINK px at the
// mouth's middle (less and less out to SINK_SPAN px either side), and
// plugs it while it lies within PLUG_REACH px of it (plugging: cave-eco.js
// — nothing goes in or out there); sliding on there unpushed, it settles
// in that hollow and stops; pushed back, it rises out of it again.
//
const PIECE = 'field62'
const H = 78
const SHADE = 0.4
const BODY_W = 0.82
const TOP_ALPHA = 128
const TOP_SPAN = 3
const FOOT = 3
const RGBA = 4
const ALPHA_AT = 3
const SINK_IN = 8
const SINK = 12
const SINK_SPAN = 34
const PLUG_REACH = 12
const PUSH = 1
const PUSH_EASE = 5
const DRAG = 450
const FOOT_EASE = 14
const TILT_EASE = 10
const END_PAD = 40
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
 * Lays the stone on its floor: where it was left (kept), else at its
 * spot.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {Array<{i: number, x: number}>} cfg.mouths - The pit's mouths it may plug (their indices among the burrows' mouths, their X)
 * @param {number} [cfg.x] - Where it was left (world X)
 * @param {boolean} [cfg.held=false] - It goes no farther right than the pit's left mouth (till letPast)
 * @returns {Object} Stone inst
 */
export function create(cfg) {
  const { k } = cfg
  const p = Layout.PLATFORMS.find(q => q.id === Layout.PIT_STONE.on)
  const w = Atlas.widthAt(PIECE, H)
  bake(k, w)
  const half = w * BODY_W * HALF
  const inst = {
    k,
    p,
    w,
    half,
    mouths: cfg.mouths,
    x1: Math.max(p.x1 + END_PAD, Layout.PIT_STONE.foot) + half,
    x2: p.x2 - END_PAD - half,
    stop: cfg.held ? Math.min(...cfg.mouths.map(m => m.x)) : Infinity,
    x: 0,
    vx: 0,
    pushed: false,
    foot: 0,
    angle: 0,
    line: null,
    outline: outlineOf(w),
    turned: null,
    turnedFor: NaN,
    pos: k.vec2(0, 0)
  }
  inst.x = Math.max(inst.x1, Math.min(inst.x2, inst.stop, cfg.x ?? Layout.PIT_STONE.x))
  inst.foot = footAt(inst, inst.x)
  inst.angle = tiltAt(inst, inst.x)
  inst.line = { moving: true, id: LINE_ID, foot: FOOT, span: () => ({ x1: inst.x - inst.half, x2: inst.x + inst.half }), at: x => topAt(inst, x) }
  return inst
}

/**
 * Lets it go on past the pit's left mouth (the pit's stalk-eye is dead).
 * @param {Object} inst - Stone inst
 */
export function letPast(inst) {
  inst.stop = Infinity
}

/**
 * A ray straight down onto the stone's top: the highest point of its
 * outline (as it lies, tilted) under a sole round x (`half` px either
 * side) between fromY and fromY + depth; null when there is none.
 * @param {Object} inst - Stone inst
 * @param {number} x - World X
 * @param {number} fromY - Ray start Y
 * @param {number} depth - Ray length (px, downwards)
 * @param {number} [half=FOOT] - How many px either side of x the sole reaches
 * @returns {number|null} Its top's Y
 */
export function raycast(inst, x, fromY, depth, half = FOOT) {
  let best = null
  for (let c = Math.round(x) - half; c <= Math.round(x) + half; c++) {
    const y = topAt(inst, c)
    y !== null && y >= fromY && y <= fromY + depth && (best = best === null ? y : Math.min(best, y))
  }
  return best
}

/**
 * Moves the stone on by a frame — pushed by the hero against its side
 * (on the ground, walking into it), else sliding to a stop — and says
 * how far he must go back across so he only touches it.
 * @param {Object} inst - Stone inst
 * @param {number} dt - Frame time (s)
 * @param {{fromX: number, x: number, fromFeet: number, feet: number, half: number, grounded: boolean, on: boolean}|null} hero - The hero this frame (his X and his feet's Y before and after his own move, his half width, whether he walks on the ground, whether he stands on the stone's own line); null while he is not in play
 * @returns {number} Px to move him back by (signed; 0: he is not in it)
 */
export function update(inst, dt, hero) {
  const side = hero ? Math.sign(inst.x - hero.fromX) || 1 : 1
  const pace = hero && dt > 0 ? (hero.x - hero.fromX) / dt : 0
  const pushing = hero && hero.grounded && pace * side > 0 && overOf(inst, hero, side) > 0
  inst.pushed = Boolean(pushing)
  if (pushing) inst.vx += (pace * PUSH - inst.vx) * (1 - Math.exp(-PUSH_EASE * dt))
  else inst.vx = plugging(inst) >= 0 ? 0 : Math.sign(inst.vx) * Math.max(0, Math.abs(inst.vx) - DRAG * dt)
  const to = inst.x + inst.vx * dt
  const x = Math.max(inst.x1, Math.min(inst.x2, inst.stop, to))
  x !== to && (inst.vx = 0)
  inst.x = x
  inst.foot += (footAt(inst, x) - inst.foot) * (1 - Math.exp(-FOOT_EASE * dt))
  inst.angle += (tiltAt(inst, x) - inst.angle) * (1 - Math.exp(-TILT_EASE * dt))
  return hero ? -side * Math.max(0, overOf(inst, hero, side)) : 0
}

/**
 * The pit's mouth it plugs now (its index among the burrows' mouths; -1:
 * none — see PLUG_REACH).
 * @param {Object} inst - Stone inst
 * @returns {number}
 */
export function plugging(inst) {
  const mouth = inst.mouths.find(m => Math.abs(m.x - inst.x) <= PLUG_REACH)
  return mouth ? mouth.i : -1
}

/**
 * Whether it lies still (not pushed, not sliding).
 * @param {Object} inst - Stone inst
 * @returns {boolean}
 */
export function isStill(inst) {
  return inst.vx === 0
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

/**
 * Its body as the level's dark casts its shadow: across its middle, half
 * its height round, on its foot.
 * @param {Object} inst - Stone inst
 * @param {{ax: number, ay: number, bx: number, by: number, r: number, foot: number|null}} body - Written
 * @returns {Object} body
 */
export function shadeOf(inst, body) {
  const r = H * HALF
  const half = Math.max(0, inst.w * HALF - r)
  body.ax = inst.x - half
  body.bx = inst.x + half
  body.ay = inst.foot - r
  body.by = body.ay
  body.r = r
  body.foot = inst.foot
  return body
}
//
// How far the hero's leading edge has gone into its side (px; 0 or less:
// not in it) — none while he stands on it (on its line: walking off its
// end he only falls, never thrown) or comes down onto it: its ray
// (raycast) at his x finds its top no more than PRESS_UNDER px over his
// feet as they are or as they were a frame ago (a fall puts them deeper
// than that into it for a frame before he is caught on it: taken for a
// knock into its side, it threw him off). Off its top, the height of its
// tallest point stands in.
//
function overOf(inst, hero, side) {
  if (hero.on) return 0
  const from = Math.min(hero.feet, hero.fromFeet) - PRESS_UNDER
  if (Math.abs(hero.x - inst.x) <= inst.half ? raycast(inst, hero.x, from, Infinity, 0) !== null : from < inst.foot - H) return 0
  return side * (hero.x + side * hero.half - (inst.x - side * inst.half))
}
//
// Where its foot rests at X: on the floor's walking line, SINK_IN px into
// it, sunk into a pit's mouth there (see SINK_SPAN).
//
function footAt(inst, x) {
  let sink = 0
  for (const mouth of inst.mouths) {
    const u = Math.max(0, 1 - Math.abs(mouth.x - x) / SINK_SPAN)
    sink = Math.max(sink, SINK * u * u * (3 - 2 * u))
  }
  return walkAt(inst, x) + SINK_IN + sink
}
//
// Its tilt at X (degrees): as the walking line runs from one end of its
// body to the other.
//
function tiltAt(inst, x) {
  return Math.atan2(walkAt(inst, x + inst.half) - walkAt(inst, x - inst.half), inst.half * 2) * DEG
}
function walkAt(inst, x) {
  return Ground.walkOn(inst.p, x) ?? Layout.topAt(inst.p, x)
}
//
// Its top at X (null off its body): the highest point over X of its
// outline as it lies, turned with its tilt (see turnedOutline).
//
function topAt(inst, x) {
  const dx = x - inst.x
  if (Math.abs(dx) > inst.half) return null
  const pts = turnedOutline(inst)
  let best = Infinity
  for (let i = 0; i + 3 < pts.length; i += 2) {
    const ax = pts[i]
    const bx = pts[i + 2]
    if ((dx < ax && dx < bx) || (dx > ax && dx > bx)) continue
    const y = ax === bx ? Math.min(pts[i + 1], pts[i + 3]) : pts[i + 1] + (pts[i + 3] - pts[i + 1]) * (dx - ax) / (bx - ax)
    best = Math.min(best, y)
  }
  return best === Infinity ? null : inst.foot + best
}
//
// Its outline (outlineOf) turned by its tilt about the point its picture
// turns about (PAD px under its foot's middle: the sprite's anchor), as
// x, y pairs off its foot's middle — worked out again only when its tilt
// has changed.
//
function turnedOutline(inst) {
  if (inst.turnedFor === inst.angle) return inst.turned
  const a = inst.angle / DEG
  const cos = Math.cos(a)
  const sin = Math.sin(a)
  const pts = inst.outline
  inst.turned ??= new Float32Array(pts.length)
  for (let i = 0; i < pts.length; i += 2) {
    const qy = pts[i + 1] - PAD
    inst.turned[i] = pts[i] * cos - qy * sin
    inst.turned[i + 1] = PAD + pts[i] * sin + qy * cos
  }
  inst.turnedFor = inst.angle
  return inst.turned
}
//
// Its picture's outline over its foot as x, y pairs off its foot's middle
// (y up: negative): up its left side from its foot, along every column's
// top (the highest within TOP_SPAN columns: no notch to sink into), down
// its right side to its foot.
//
function outlineOf(w) {
  const tops = topsOf(w)
  const n = tops.length
  const pts = new Float32Array((n + 2) * 2)
  pts[0] = -w * HALF
  pts[(n + 1) * 2] = n - 1 - w * HALF
  for (let i = 0; i < n; i++) {
    let up = 0
    for (let j = Math.max(0, i - TOP_SPAN); j <= Math.min(n - 1, i + TOP_SPAN); j++) up = Math.max(up, tops[j])
    pts[(i + 1) * 2] = i - w * HALF
    pts[(i + 1) * 2 + 1] = -up
  }
  return pts
}
//
// Its picture's height over its foot, a column a world px across it (0
// where a column holds nothing solid).
//
function topsOf(w) {
  const src = Atlas.piece(PIECE)
  const data = src.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, src.width, src.height).data
  const scale = H / src.height
  const tops = new Float32Array(Math.ceil(w) + 1)
  for (let i = 0; i < tops.length; i++) {
    const sx = Math.min(src.width - 1, Math.floor(i / scale))
    let row = 0
    while (row < src.height && data[(row * src.width + sx) * RGBA + ALPHA_AT] < TOP_ALPHA) row++
    tops[i] = row < src.height ? (src.height - row) * scale : 0
  }
  return tops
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
