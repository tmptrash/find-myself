import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { getRGB } from '../../../utils/helper.js'
import { CAVE_CFG } from '../cfg.js'
import * as Atlas from './cave-atlas.js'
//
// How the burrows' animals look (cave-eco.js): one small baked atlas
// (built once per page, loaded once per live k, grained like every bake)
// of every part of every one of them at its size in the world, BAKE_OVER
// times finer — so all of them draw from one texture, in one batch.
// PARTS: a part's name, its piece of the cave's sheets, its size (world
// px per sheet px) and what it is:
// - a body or another whole picture, turning about its `pivot` (shares
//   of its box);
// - a `limb` (a thigh, a shin): the sheet draws it hanging down from its
//   joint, so its two joints are found on the picture itself (the middle
//   of its top and of its bottom LIMB_END rows) — it is then drawn from
//   one world point to another (drawLimb);
// - a picture `rooted` at one of its ends (a feeler, a gill, a hand): its
//   pivot is the middle of the solid pixels in its outermost ROOT_END
//   share on that side (l, r, b);
// - a `strip`: a long body drawn bent along its spine (drawStrip).
// The woodlouse's shell is drawn as a strip too (it curls: see
// cave-woodlouse.js); what shows between its plates once it is a ball is
// its dark belly, a round spot made here (BELLY_PX px across, soft over
// its outer BELLY_SOFT). The glowing aphid's light is a soft round spot,
// GLOW_PX px across. A drop of blood (cave-eco-blood.js) is a round spot
// BLOOD_PX px across: a glossy red core (BLOOD_CORE of it) going dark
// toward its rim, soft at its edge (BLOOD_SOFT).
// A strip is laid so that it never folds over itself: where it bends
// more tightly than it is thick, its inner side is drawn in to
// STRIP_FOLD of the bend's radius; where (side 0) the side its picture's
// top lies on swaps, it is cut in two at that point and laid on afresh —
// one strip ends where the next begins, its top on the other side — so
// it is never twisted into a bow; and it may show only the first `uTo`
// of its picture (a body bitten short). drawStrip says where it cut a
// strip (the seam's point): a newt lays a joint over it — a round of its
// own skin (from KNOT_AT of its picture's length, the middle KNOT_CORE
// of its body's height there spread over the whole round, so none of its
// soft outline shows; darkened toward its rim — past KNOT_INNER of its
// radius — by KNOT_SHADE), drawn as
// big as the body is thick at that point (`profile`: its height every
// tenth of its length, of the height at KNOT_AT).
//
const SPRITE = 'cave0-eco-v2'
const GRAIN_SEED = 9900
const BAKE_OVER = 2
const ATLAS_W = 512
const GAP = 2
const COLORS = CAVE_CFG.eco.colors
const SIZE = { aphid: 0.022, glow: 0.022, worm: 0.04, louse: 0.045, newt: 0.089, drop: 0.055 }
const KIND = { LIMB: 'limb', STRIP: 'strip' }
const LIMB_END = 0.14
const ROOT_END = 0.14
const SOLID_ALPHA = 128
const RGBA = 4
const BELLY_PART = 'louseBelly'
const BELLY_PX = 18
const BELLY_SOFT = 0.25
const GLOW_PART = 'glow'
const GLOW_PX = 26
const GLOW_CORE = 0.15
const BLOOD_PART = 'blood'
const BLOOD_PX = 12
const BLOOD_CORE = 0.35
const BLOOD_SOFT = 0.2
const KNOT_AT = 0.55
const KNOT_SHADE = 0.3
const KNOT_INNER = 0.7
const KNOT_CORE = 0.6
const PROFILE = 10
const PROFILE_LEAST = 0.45
const HALF = 0.5
const DEG = 180 / Math.PI
const STRIP_MAX = 48
const STRIP_FOLD = 0.9
const SIDE_HOLD = 0.25
const TURN_THIN = 0.3
const PARTS = [
  { name: 'aphidBody', piece: 'aphidBody', size: SIZE.aphid, pivot: [0.5, 0.7] },
  { name: 'drop', piece: 'aphidDrop0', size: SIZE.drop, pivot: [0.5, 0.9] },
  { name: 'glowAphidBody', piece: 'glowAphidBody', size: SIZE.glow, pivot: [0.45, 0.6] },
  { name: 'glowAphidFeeler0', piece: 'glowAphidFeeler0', size: SIZE.glow, root: 'b' },
  { name: 'glowAphidFeeler1', piece: 'glowAphidFeeler1', size: SIZE.glow, root: 'b' },
  { name: 'wormBody', piece: 'wormBody', size: SIZE.worm, kind: KIND.STRIP },
  { name: 'louseShell', piece: 'louseShell', size: SIZE.louse, kind: KIND.STRIP },
  { name: 'louseHead', piece: 'louseHead', size: SIZE.louse, pivot: [0.2, 0.5] },
  { name: 'newtBody', piece: 'newtBody', size: SIZE.newt, kind: KIND.STRIP },
  { name: 'blindNewtBody', piece: 'blindNewtBody', size: SIZE.newt, kind: KIND.STRIP },
  ...limbs('aphid', SIZE.aphid, 3),
  ...limbs('glowAphid', SIZE.glow, 3),
  ...limbs('louse', SIZE.louse, 5),
  ...limbs('newt', SIZE.newt, 4),
  ...limbs('blindNewt', SIZE.newt, 4),
  ...rooted('newtHand', SIZE.newt, 4, 'l'),
  ...rooted('blindNewtHand', SIZE.newt, 4, 'l'),
  ...rooted('blindNewtGill', SIZE.newt, 4, 'r')
]
const bakedFor = new WeakMap()
let atlas = null

/**
 * Bakes the atlas (once per page) and loads it on this live k (once).
 * @param {Object} k - Kaplay instance
 * @returns {Object|null} The parts by name, each with its size in the world (w, h), its quad, its anchors and, for a limb, its length and the turn of its own axis; null before the sheets are in
 */
export function bake(k) {
  if (bakedFor.has(k)) return bakedFor.get(k).parts
  atlas ??= build()
  if (!atlas) return null
  k.loadSprite(SPRITE, atlas.canvas, { singular: true, filter: 'linear' })
  const parts = Object.fromEntries(Object.entries(atlas.parts).map(([name, part]) => [name, { ...part, anchor: k.vec2(part.ax, part.ay), anchorMirrored: k.vec2(-part.ax, part.ay) }]))
  bakedFor.set(k, { parts, v: k.vec2(0, 0), far: getRGB(k, COLORS.farLeg), pts: [], uv: [], idx: [], pool: Array.from({ length: STRIP_MAX * 2 }, () => k.vec2(0, 0)), uvPool: Array.from({ length: STRIP_MAX * 2 }, () => k.vec2(0, 0)) })
  return parts
}

/**
 * Draws a part turning about its pivot.
 * @param {Object} k - Kaplay instance
 * @param {Object} part - A part (from bake)
 * @param {number} x - World X of its pivot
 * @param {number} y - World Y of its pivot
 * @param {number} angle - Its turn (rad)
 * @param {boolean} mirrored - Mirrored left to right
 * @param {number} [opacity=1]
 * @param {number} [scale=1] - Its size, of its own
 * @param {boolean} [far=false] - Tinted as a part on the animal's far side
 */
export function drawPart(k, part, x, y, angle, mirrored, opacity = 1, scale = 1, far = false) {
  const own = bakedFor.get(k)
  k.drawSprite({
    sprite: SPRITE,
    quad: part.quad,
    opacity,
    width: part.w * scale,
    height: part.h * scale,
    pos: own.v.set(x, y),
    anchor: mirrored ? part.anchorMirrored : part.anchor,
    angle: angle * DEG,
    flipX: mirrored,
    color: far ? own.far : undefined
  })
}

/**
 * Starts drawing an animal that is turning round: until k.popTransform()
 * everything is drawn narrowed left to right about its middle — from the
 * way it faced (its new facing mirrored) through TURN_THIN of its width
 * at the turn's middle (it swings toward the eye) out to the way it
 * faces now.
 * @param {Object} k - Kaplay instance
 * @param {number} x - World X of its middle
 * @param {number} y - World Y of its middle
 * @param {number} turn - How far the turn has come, 0 … 1
 */
export function pushTurn(k, x, y, turn) {
  const own = bakedFor.get(k)
  const wide = -Math.cos(turn * Math.PI)
  k.pushTransform()
  k.pushTranslate(own.v.set(x, y))
  k.pushScale(own.v.set((wide < 0 ? -1 : 1) * Math.max(TURN_THIN, Math.abs(wide)), 1))
  k.pushTranslate(own.v.set(-x, -y))
}

/**
 * Draws a limb's part from one joint to the next (its own length is the
 * limb's: an animal's legs are solved to it).
 * @param {Object} k - Kaplay instance
 * @param {Object} part - A limb part
 * @param {number} x1 - World X of its upper joint
 * @param {number} y1 - World Y of its upper joint
 * @param {number} x2 - World X of its lower joint
 * @param {number} y2 - World Y of its lower joint
 * @param {boolean} mirrored - Mirrored left to right
 * @param {boolean} far - Tinted as a limb on the far side
 * @param {number} [opacity=1]
 * @param {number} [scale=1] - Its size, of its own
 */
export function drawLimb(k, part, x1, y1, x2, y2, mirrored, far, opacity = 1, scale = 1) {
  const way = Math.atan2(y2 - y1, x2 - x1)
  drawPart(k, part, x1, y1, way - (mirrored ? Math.PI - part.axis : part.axis), mirrored, opacity, scale, far)
}

/**
 * Draws a leg that stands on nothing (an animal on its back, or held in
 * the air): its thigh from its hip the way it points, its shin on from
 * the knee, bent off that way.
 * @param {Object} k - Kaplay instance
 * @param {Object} thigh - The thigh's limb part
 * @param {Object} shin - The shin's limb part
 * @param {number} x - World X of the hip
 * @param {number} y - World Y of the hip
 * @param {number} way - The way the thigh points (rad)
 * @param {number} bend - How far the shin is bent off it (rad)
 * @param {boolean} mirrored - Mirrored left to right
 * @param {number} [opacity=1]
 * @param {number} [scale=1] - Its size, of its own
 */
export function drawLooseLeg(k, thigh, shin, x, y, way, bend, mirrored, opacity = 1, scale = 1) {
  const kx = x + Math.cos(way) * thigh.len * scale
  const ky = y + Math.sin(way) * thigh.len * scale
  drawLimb(k, thigh, x, y, kx, ky, mirrored, false, opacity, scale)
  drawLimb(k, shin, kx, ky, kx + Math.cos(way + bend) * shin.len * scale, ky + Math.sin(way + bend) * shin.len * scale, mirrored, false, opacity, scale)
}

/**
 * Draws a strip part bent along a spine: `count` points from its tail to
 * its head, the picture's full height across it (times `girth` at each
 * point, when given) — drawn in on the inner side of a bend tighter than
 * it is thick, and cut in two where the side its top lies on swaps.
 * @param {Object} k - Kaplay instance
 * @param {Object} part - A strip part
 * @param {Float32Array} xs - The spine's world X, tail first
 * @param {Float32Array} ys - The spine's world Y
 * @param {number} count - How many points (at most STRIP_MAX - 2)
 * @param {number|Int8Array} side - Which side of the spine the picture's top lies on: 1 its left as it runs (up, for a spine running right), -1 its right, 0 whichever is up at each point (a back that stays up as the body runs either way) — or that side point by point (1 / -1 each)
 * @param {Float32Array|null} [girth=null] - How thick it is at each point, of its own thickness
 * @param {number} [opacity=1]
 * @param {number} [uTo=1] - How much of its picture, from the tail, is laid along the spine
 * @returns {number} The point the strip was cut at (its top swapped sides there), -1 for none
 */
export function drawStrip(k, part, xs, ys, count, side, girth = null, opacity = 1, uTo = 1) {
  const own = bakedFor.get(k)
  const frame = k.getSprite(SPRITE)?.data?.frames?.[0]
  if (!frame) return -1
  const q = frame.q
  const quad = part.quad
  own.pts.length = 0
  own.uv.length = 0
  own.idx.length = 0
  const sides = typeof side === 'number' ? null : side
  let up = sides ? sides[0] : side || startSide(xs, count)
  let prev = -1
  let seam = -1
  for (let i = 0; i < count; i++) {
    const was = up
    up = sides ? sides[i] : side || sideAt(xs, ys, i, count, up)
    up !== was && (seam = i - 1)
    up !== was && (prev = addCross(own, part, q, xs, ys, i - 1, count, girth, up, uTo))
    const at = addCross(own, part, q, xs, ys, i, count, girth, up, uTo)
    prev >= 0 && own.idx.push(prev, prev + 1, at, prev + 1, at + 1, at)
    prev = at
  }
  k.drawPolygon({ pts: own.pts, uv: own.uv, indices: own.idx, tex: frame.tex, opacity })
  return seam
}
//
// Which side a strip's top lies on at a point when it keeps its back up:
// the side its spine runs to there — kept as it was where the spine runs
// up or down (less than SIDE_HOLD of it across), so it swaps only once
// through a turn.
//
function sideAt(xs, ys, i, count, was) {
  const a = Math.max(0, i - 1)
  const b = Math.min(count - 1, i + 1)
  const tx = xs[b] - xs[a]
  const len = Math.hypot(tx, ys[b] - ys[a]) || 1
  return Math.abs(tx) > len * SIDE_HOLD ? (tx < 0 ? -1 : 1) : was
}
function startSide(xs, count) {
  return xs[count - 1] < xs[0] ? -1 : 1
}
//
// The two corners of a strip across its spine at point i (its top `up`
// side of the spine), the picture's column there; the side on the inside
// of a bend tighter than the strip is thick drawn in to STRIP_FOLD of the
// bend's radius. Returns the first corner's index.
//
function addCross(own, part, q, xs, ys, i, count, girth, up, uTo) {
  const a = Math.max(0, i - 1)
  const b = Math.min(count - 1, i + 1)
  const tx = xs[b] - xs[a]
  const ty = ys[b] - ys[a]
  const len = Math.hypot(tx, ty) || 1
  const half = part.h * HALF * (girth ? girth[i] : 1)
  const nx = ty / len * up
  const ny = -tx / len * up
  let top = half
  let bottom = half
  if (i > 0 && i < count - 1) {
    const ax = xs[i] - xs[i - 1]
    const ay = ys[i] - ys[i - 1]
    const bx = xs[i + 1] - xs[i]
    const by = ys[i + 1] - ys[i]
    const turn = Math.atan2(ax * by - ay * bx, ax * bx + ay * by)
    const radius = (Math.hypot(ax, ay) + Math.hypot(bx, by)) * HALF / Math.max(Math.abs(turn), 1e-4)
    const topInside = (turn > 0 ? 1 : -1) * (-ty * nx + tx * ny) > 0
    const most = radius * STRIP_FOLD
    topInside ? (top = Math.min(top, most)) : (bottom = Math.min(bottom, most))
  }
  const at = own.pts.length
  const quad = part.quad
  const u = q.x + (quad.x + quad.w * uTo * i / (count - 1)) * q.w
  own.pts.push(own.pool[at].set(xs[i] + nx * top, ys[i] + ny * top), own.pool[at + 1].set(xs[i] - nx * bottom, ys[i] - ny * bottom))
  own.uv.push(own.uvPool[at].set(u, q.y + quad.y * q.h), own.uvPool[at + 1].set(u, q.y + (quad.y + quad.h) * q.h))
  return at
}
//
// A leg's two parts per leg of an animal: its thigh and its shin.
//
function limbs(prefix, size, count) {
  return Array.from({ length: count }, (_, i) => [
    { name: `${prefix}Thigh${i}`, piece: `${prefix}Thigh${i}`, size, kind: KIND.LIMB },
    { name: `${prefix}Shin${i}`, piece: `${prefix}Shin${i}`, size, kind: KIND.LIMB }
  ]).flat()
}
function rooted(prefix, size, count, root) {
  return Array.from({ length: count }, (_, i) => ({ name: `${prefix}${i}`, piece: `${prefix}${i}`, size, root }))
}
//
// The atlas: every part drawn at its world size BAKE_OVER times finer,
// shelved left to right into rows.
//
function build() {
  const items = PARTS.map(itemOf)
  if (items.some(item => !item)) return null
  const knots = ['newt', 'blindNewt'].map(prefix => knotItem(prefix, items.find(item => item.name === `${prefix}Body`)))
  items.push(bellyItem(), glowItem(), bloodItem(), ...knots)
  const canvas = document.createElement('canvas')
  canvas.width = ATLAS_W
  let x = GAP
  let y = GAP
  let row = 0
  items.forEach(item => {
    item.bw = Math.ceil(item.src.width * item.size * BAKE_OVER)
    item.bh = Math.ceil(item.src.height * item.size * BAKE_OVER)
    if (x + item.bw + GAP > ATLAS_W) {
      x = GAP
      y += row + GAP
      row = 0
    }
    item.bx = x
    item.by = y
    x += item.bw + GAP
    row = Math.max(row, item.bh)
  })
  canvas.height = y + row + GAP
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  const parts = {}
  items.forEach(item => {
    ctx.drawImage(item.src, item.bx, item.by, item.bw, item.bh)
    parts[item.name] = {
      quad: { x: item.bx / canvas.width, y: item.by / canvas.height, w: item.bw / canvas.width, h: item.bh / canvas.height },
      w: item.src.width * item.size,
      h: item.src.height * item.size,
      ax: item.pivot[0] * 2 - 1,
      ay: item.pivot[1] * 2 - 1,
      axis: item.axis ?? 0,
      len: item.len ?? 0,
      profile: item.profile ?? null
    }
  })
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED)
  return { canvas, parts }
}
//
// One part's picture with its pivot (and, for a limb, its own axis: the
// turn and the length from its upper joint to its lower one).
//
function itemOf(spec) {
  const src = Atlas.piece(spec.piece)
  if (!src) return null
  const item = { name: spec.name, src, size: spec.size, pivot: spec.pivot ?? [HALF, HALF] }
  if (spec.kind === KIND.LIMB) {
    const top = middleOf(src, 't', LIMB_END)
    const low = middleOf(src, 'b', LIMB_END)
    item.pivot = [top.x / src.width, top.y / src.height]
    item.axis = Math.atan2(low.y - top.y, low.x - top.x)
    item.len = Math.hypot(low.x - top.x, low.y - top.y) * spec.size
  }
  if (spec.root) {
    const at = middleOf(src, spec.root, ROOT_END)
    item.pivot = [at.x / src.width, at.y / src.height]
  }
  return item
}
//
// The middle of a picture's solid pixels in its outermost `share` on one
// side (t, b, l, r).
//
function middleOf(src, side, share) {
  const { width: w, height: h } = src
  const data = src.getContext('2d').getImageData(0, 0, w, h).data
  const box = solidBox(data, w, h)
  const x1 = side === 'r' ? box.x2 - (box.x2 - box.x1) * share : box.x1
  const x2 = side === 'l' ? box.x1 + (box.x2 - box.x1) * share : box.x2
  const y1 = side === 'b' ? box.y2 - (box.y2 - box.y1) * share : box.y1
  const y2 = side === 't' ? box.y1 + (box.y2 - box.y1) * share : box.y2
  let sx = 0
  let sy = 0
  let n = 0
  for (let y = Math.floor(y1); y <= y2; y++) {
    for (let x = Math.floor(x1); x <= x2; x++) {
      if (data[(y * w + x) * RGBA + 3] < SOLID_ALPHA) continue
      sx += x
      sy += y
      n++
    }
  }
  return n ? { x: sx / n, y: sy / n } : { x: w * HALF, y: h * HALF }
}
function solidBox(data, w, h) {
  const box = { x1: w, y1: h, x2: 0, y2: 0 }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * RGBA + 3] < SOLID_ALPHA) continue
      box.x1 = Math.min(box.x1, x)
      box.x2 = Math.max(box.x2, x)
      box.y1 = Math.min(box.y1, y)
      box.y2 = Math.max(box.y2, y)
    }
  }
  return box
}
//
// The curled woodlouse's belly: a dark round spot, soft at its rim.
//
function bellyItem() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = BELLY_PX * BAKE_OVER
  const ctx = canvas.getContext('2d')
  const r = canvas.width * HALF
  const fade = ctx.createRadialGradient(r, r, 0, r, r, r)
  fade.addColorStop(0, COLORS.louseBelly)
  fade.addColorStop(1 - BELLY_SOFT, COLORS.louseBelly)
  fade.addColorStop(1, `${COLORS.louseBelly}00`)
  ctx.fillStyle = fade
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  return { name: BELLY_PART, src: canvas, size: 1 / BAKE_OVER, pivot: [HALF, HALF] }
}
//
// The glowing aphid's light: a soft round spot.
//
function glowItem() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = GLOW_PX * BAKE_OVER
  const ctx = canvas.getContext('2d')
  const r = canvas.width * HALF
  const fade = ctx.createRadialGradient(r, r, 0, r, r, r)
  fade.addColorStop(0, COLORS.glow)
  fade.addColorStop(GLOW_CORE, `${COLORS.glow}aa`)
  fade.addColorStop(1, `${COLORS.glow}00`)
  ctx.fillStyle = fade
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  return { name: GLOW_PART, src: canvas, size: 1 / BAKE_OVER, pivot: [HALF, HALF] }
}
//
// A drop of blood: a glossy red core going dark toward its rim, soft at
// its edge.
//
function bloodItem() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = BLOOD_PX * BAKE_OVER
  const ctx = canvas.getContext('2d')
  const r = canvas.width * HALF
  const fade = ctx.createRadialGradient(r, r, 0, r, r, r)
  fade.addColorStop(0, COLORS.blood)
  fade.addColorStop(BLOOD_CORE, COLORS.blood)
  fade.addColorStop(1 - BLOOD_SOFT, COLORS.bloodDark)
  fade.addColorStop(1, `${COLORS.bloodDark}00`)
  ctx.fillStyle = fade
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  return { name: BLOOD_PART, src: canvas, size: 1 / BAKE_OVER, pivot: [HALF, HALF] }
}
//
// A newt's joint: a round of its own skin — KNOT_AT of its body picture's
// length, as high as the body is there — darkened toward its rim; and
// how thick the body is all along (its profile).
//
function knotItem(prefix, body) {
  const src = body.src
  const data = src.getContext('2d').getImageData(0, 0, src.width, src.height).data
  const span = solidSpan(data, src.width, src.height, Math.round(src.width * KNOT_AT))
  const side = Math.max(1, span.y2 - span.y1)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = side
  const ctx = canvas.getContext('2d')
  const r = side * HALF
  ctx.beginPath()
  ctx.arc(r, r, r, 0, Math.PI * 2)
  ctx.clip()
  const core = side * KNOT_CORE
  ctx.drawImage(src, Math.round(src.width * KNOT_AT - core * HALF), Math.round((span.y1 + span.y2 - core) * HALF), core, core, 0, 0, side, side)
  const shade = ctx.createRadialGradient(r, r, r * KNOT_INNER, r, r, r)
  shade.addColorStop(0, `${COLORS.knotShade}00`)
  shade.addColorStop(1, COLORS.knotShade)
  ctx.globalAlpha = KNOT_SHADE
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, side, side)
  const profile = Float32Array.from({ length: PROFILE + 1 }, (_, n) => {
    const at = solidSpan(data, src.width, src.height, Math.min(src.width - 1, Math.round(src.width * n / PROFILE)))
    return Math.max(PROFILE_LEAST, (at.y2 - at.y1) / side)
  })
  return { name: `${prefix}Knot`, src: canvas, size: body.size, pivot: [HALF, HALF], profile }
}
//
// The rows a picture's solid pixels span in one of its columns.
//
function solidSpan(data, w, h, x) {
  let y1 = h
  let y2 = 0
  for (let y = 0; y < h; y++) {
    if (data[(y * w + x) * RGBA + RGBA - 1] < SOLID_ALPHA) continue
    y1 = Math.min(y1, y)
    y2 = Math.max(y2, y)
  }
  return y1 <= y2 ? { y1, y2 } : { y1: 0, y2: h }
}
