import * as MeshSink from '../../../utils/mesh-sink.js'
import { FOREST_LAYER_GRADE, applyForestLayerGradeToCanvas } from './forest-parallax-grain.js'
import { FOREST_PAL } from './forest-palette.js'
import { lazyPicture, pictureOf } from './forest-picture.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
//
// The stalk-eyes' stalks (forest-chain-buoy.js): the painted bark of the loader's branch laid along the swaying line, bristling
// with hooked thorns. The pieces stand on one small sheet, QUALITY px a world px, each under a dark rim RIM px wide.
//
const URL = 'forest/compact/loader_kit.webp'
const SPRITE = 'forest0-stalk-bark-v2'
const SEED = 7219
const QUALITY = 4
const RIM = 0.7
const RIM_WAYS = 12
const GAP = 3
//
// The bark: BARK.long picture px of it at BARK.scale; its own sides are wavy, so BARK.show of its row's height is as wide as
// the stalk. A stalk begins somewhere on it and goes there and back.
//
const BARK = { y: 0, tall: 60, long: 1450, scale: 0.2, show: 1.18 }
//
// The thorns, painted here: how long, how wide at the root, how far the tip hooks over to the side (world px); a thorn's root goes
// SUNK px into the bark, rounded there by ROUND px. Its shades: from the bark's at the root to the tip's, a lit edge LIT_EDGE of its width.
//
const THORNS = [
  { long: 15, wide: 7.5, hook: 5 },
  { long: 12, wide: 6.5, hook: 2.5 },
  { long: 9, wide: 5.5, hook: 4 }
]
const SUNK = 2.5
const ROUND = 2.6
const LIT_EDGE = 0.34
const LIT_ALPHA = 0.75
const THORN_PAD = 2
const THORN_DARKENS = 0.45
const BOW = { outer: { x: 0.2, y: 0.75 }, inner: { x: 0.85, y: 0.62 } }
const CORNERS = 4
//
// How they stand on a stalk: one every APART.least..+range px, mostly by turns to either side (SAME: the odds of two in a row
// on one), its way there read NEAR joints to either side, SIZE at the ground … at the eye, give or take STRAY of it. Calm, a thorn leans LEAN.calm rad off the stalk, up along it;
// angry the stalk raises them to LEAN.angry and they come out by GROWN of their size.
//
const APART = { least: 7, range: 9 }
const SAME = 0.25
//
// Most grow on the side of the stalk that shows: their roots climb onto the bark, ON.least..+range of the way from its middle to
// its edge; ON.behind of them come out from behind it.
//
const ON = { least: 0.4, range: 0.4, behind: 0.22 }
const SIZE = [1.1, 0.7]
const STRAY = 0.22
const LEAN = { calm: 0.95, angry: 1.5, stray: 0.2 }
const GROWN = 0.22
const NEAR = 0.2
const KIN_SEEDS = 1000
const FREE_FOOT = 15
const FREE_TIP = 24
//
// The collar round the eye: thorns at these angles off the stalk's end (rad), to both sides, as long as COLLAR.size of an eye's
// radius; the top stays free. Angry they spread by COLLAR.spread of their angle.
//
const COLLAR = { at: [0.5, 1.08, 1.66, 2.2], size: [0.62, 0.86, 1, 0.74], spread: 0.1 }
const COLLAR_EYE = 11
//
// The line is rounded between the joints: STEPS cuts a segment.
//
const STEPS = 4
const LIT = 255
const CELLS = layOut()
const picture = lazyPicture(URL, cutSheet, true)
const baked = new WeakSet()
const at = { x: 0, y: 0 }
const uv = { x: 0, y: 0 }
let sheet = null

/**
 * What the stalks are drawn with.
 * @param {Object} k - Kaplay inst
 * @returns {Object|null} Bark inst, null while the picture is not there
 */
export function create(k) {
  if (!sheet) return null
  if (!baked.has(k)) {
    k.loadSprite(SPRITE, sheet, { singular: true, filter: 'linear' })
    baked.add(k)
  }
  return { k, mesh: MeshSink.create(k) }
}

/**
 * Waits for the pieces' sheet (once per page: it is small, and kept).
 * @returns {Promise<void>}
 */
export async function load() {
  sheet ??= await pictureOf(picture)
}

/**
 * Empties the mesh for a new frame.
 * @param {Object} inst - Bark inst
 */
export function clear(inst) {
  MeshSink.clear(inst.mesh)
}

/**
 * Where a stalk's thorns stand, dealt out once.
 * @param {number} kin - Which of its kind it is (any number)
 * @param {number} joints - How many segments it has
 * @param {number} long - How long each is (world px)
 * @returns {Array<{s: number, side: number, on: number, isBehind: boolean, kind: number, size: number, lean: number}>} From the ground up; `s` joints up it, `on` how far its root is off the stalk's middle (1: its edge)
 */
export function thornsOf(kin, joints, long) {
  const rng = createSeededRandom(SEED + Math.round(Math.abs(kin) * KIN_SEEDS))
  const thorns = []
  const end = joints * long - FREE_TIP
  let side = rng() < 0.5 ? 1 : -1
  for (let up = FREE_FOOT; up < end; up += APART.least + rng() * APART.range) {
    const size = SIZE[0] + (SIZE[1] - SIZE[0]) * up / end
    const isBehind = rng() < ON.behind
    thorns.push({ s: up / long, side, isBehind, on: isBehind ? 1 : ON.least + rng() * ON.range, kind: Math.floor(rng() * THORNS.length), size: size * (1 + (rng() * 2 - 1) * STRAY), lean: (rng() * 2 - 1) * LEAN.stray })
    rng() < SAME || (side = -side)
  }
  return thorns
}

/**
 * Lays one stalk: the collar and the thorns behind it, the bark, the thorns that grow on it.
 * @param {Object} inst - Bark inst
 * @param {Array<{x: number, y: number}>} pts - Its joints, the ground's first
 * @param {number} wFoot - How wide it is at the ground (world px)
 * @param {number} wTip - And at the eye
 * @param {number} kin - Which of its kind it is (any number): where on the bark it begins
 * @param {Array<Object>} thorns - Its thorns (thornsOf)
 * @param {number} eyeR - Its eye's radius: the collar stands round it
 * @param {number} anger - 0 (calm) … 1: how far its thorns are raised
 */
export function lay(inst, pts, wFoot, wTip, kin, thorns, eyeR, anger) {
  layCollar(inst, pts, eyeR, anger)
  for (let i = 0; i < thorns.length; i++) thorns[i].isBehind && layStalkThorn(inst, pts, wFoot, wTip, thorns[i], anger)
  layBark(inst, pts, wFoot, wTip, kin)
  for (let i = 0; i < thorns.length; i++) thorns[i].isBehind || layStalkThorn(inst, pts, wFoot, wTip, thorns[i], anger)
}

/**
 * Draws all the stalks laid since clear().
 * @param {Object} inst - Bark inst
 */
export function onDraw({ k, mesh }) {
  const frame = k.getSprite(SPRITE)?.data?.frames?.[0]
  frame && MeshSink.onDraw(mesh, frame.tex)
}
function layBark({ mesh }, pts, wFoot, wTip, kin) {
  const { bark } = CELLS.cells
  const last = (pts.length - 1) * STEPS
  const long = BARK.long * BARK.scale
  let gone = Math.abs(kin) * long
  let fromX = pts[0].x
  let fromY = pts[0].y
  for (let n = 0; n <= last; n++) {
    curveAt(pts, n / STEPS)
    const { x, y } = at
    curveAt(pts, Math.min(last, n + 1) / STEPS)
    const ax = at.x
    const ay = at.y
    curveAt(pts, Math.max(0, n - 1) / STEPS)
    const dx = ax - at.x
    const dy = ay - at.y
    const size = Math.hypot(dx, dy) || 1
    const half = (wFoot + (wTip - wFoot) * n / last) * BARK.show / 2
    gone += Math.hypot(x - fromX, y - fromY)
    fromX = x
    fromY = y
    const round = gone % (long * 2)
    uv.x = (bark.x + (round < long ? round : long * 2 - round)) / CELLS.w
    uv.y = bark.y / CELLS.h
    MeshSink.addPoint(mesh, x + dy / size * half, y - dx / size * half, uv, LIT, 1)
    uv.y = (bark.y + bark.h) / CELLS.h
    MeshSink.addPoint(mesh, x - dy / size * half, y + dx / size * half, uv, LIT, 1)
    n && addQuad(mesh)
  }
}
//
// A thorn of the stalk, out of its side, leaning up along it, its hook over to the ground.
//
function layStalkThorn(inst, pts, wFoot, wTip, { s, side, on, kind, size, lean }, anger) {
  curveAt(pts, Math.max(0, s - NEAR))
  const belowX = at.x
  const belowY = at.y
  curveAt(pts, s + NEAR)
  const dx = at.x - belowX
  const dy = at.y - belowY
  const long = Math.hypot(dx, dy) || 1
  curveAt(pts, s)
  const off = (wFoot + (wTip - wFoot) * s / (pts.length - 1)) / 2 * side * on
  const angle = Math.atan2(dy, dx) + (LEAN.calm + (LEAN.angry - LEAN.calm) * anger + lean) * side
  layThorn(inst, at.x - dy / long * off, at.y + dx / long * off, angle, side, kind, size * (1 + GROWN * anger))
}
//
// The thorns round the eye, the longest at its sides.
//
function layCollar(inst, pts, eyeR, anger) {
  const eye = pts[pts.length - 1]
  const under = pts[pts.length - 2]
  const down = Math.atan2(under.y - eye.y, under.x - eye.x)
  for (let i = 0; i < COLLAR.at.length; i++) {
    const off = COLLAR.at[i] * (1 + COLLAR.spread * anger)
    const size = COLLAR.size[i] * eyeR / COLLAR_EYE * (1 + GROWN * anger)
    for (let side = -1; side <= 1; side += 2) {
      const angle = down + off * side
      layThorn(inst, eye.x + Math.cos(angle) * eyeR, eye.y + Math.sin(angle) * eyeR, angle, side, i % THORNS.length, size)
    }
  }
}
//
// One thorn from its root at (x, y) out along `angle`, its hook to that side (1: clockwise on the screen).
//
function layThorn({ mesh }, x, y, angle, side, kind, size) {
  const cell = CELLS.cells[kind]
  const cos = Math.cos(angle) * size
  const sin = Math.sin(angle) * size
  for (let n = 0; n < CORNERS; n++) {
    const cx = n < CORNERS / 2 ? 0 : cell.w
    const cy = n % 2 ? cell.h : 0
    const out = cell.footY - cy
    const over = (cx - cell.footX) * side
    uv.x = (cell.x + cx) / CELLS.w
    uv.y = (cell.y + cy) / CELLS.h
    MeshSink.addPoint(mesh, x + cos * out - sin * over, y + sin * out + cos * over, uv, LIT, 1)
  }
  addQuad(mesh)
}
//
// The last four vertices, two by two.
//
function addQuad(mesh) {
  const a = mesh.count - 4
  MeshSink.addTriangle(mesh, a, a + 1, a + 2)
  MeshSink.addTriangle(mesh, a + 1, a + 3, a + 2)
}
//
// A point of the rounded line through the joints: `s` joints up it (Catmull-Rom).
//
function curveAt(pts, s) {
  const last = pts.length - 1
  const i = Math.min(last - 1, Math.floor(s))
  const t = s - i
  const a = pts[Math.max(0, i - 1)]
  const b = pts[i]
  const c = pts[i + 1]
  const d = pts[Math.min(last, i + 2)]
  at.x = curved(a.x, b.x, c.x, d.x, t)
  at.y = curved(a.y, b.y, c.y, d.y, t)
}
function curved(a, b, c, d, t) {
  return b + t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))) / 2
}
//
// The sheet's cells (world px): the bark on top, the thorns in a row under it, by number.
//
function layOut() {
  const w = BARK.long * BARK.scale + GAP * 2
  const bark = { x: GAP, y: GAP, w: BARK.long * BARK.scale, h: BARK.tall * BARK.scale }
  const cells = { bark }
  const y = bark.y + bark.h + GAP
  let x = GAP
  let tall = 0
  THORNS.forEach(({ long, wide, hook }, i) => {
    const cell = { x, y, w: wide + hook + THORN_PAD * 2, h: long + ROUND + THORN_PAD * 2, footX: THORN_PAD + wide / 2, footY: THORN_PAD + long - SUNK }
    cells[i] = cell
    x += cell.w + GAP
    tall = Math.max(tall, cell.h)
  })
  return { cells, w, h: y + tall + GAP }
}
function cutSheet(img) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(CELLS.w * QUALITY)
  canvas.height = Math.ceil(CELLS.h * QUALITY)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.imageSmoothingQuality = 'high'
  ctx.scale(canvas.width / CELLS.w, canvas.height / CELLS.h)
  const { bark } = CELLS.cells
  ctx.drawImage(img, 0, BARK.y, BARK.long, BARK.tall, bark.x, bark.y, bark.w, bark.h)
  THORNS.forEach((thorn, i) => paintThorn(ctx, thorn, CELLS.cells[i]))
  rimAll(ctx, canvas)
  applyForestLayerGradeToCanvas(canvas, FOREST_LAYER_GRADE.decor, SEED)
  return canvas
}
//
// A thorn as it stands on the sheet: up, its hook to the right, the light on its outer, left side.
//
function paintThorn(ctx, { long, wide, hook }, { x, y }) {
  const { stalk, stalkLight, thornRoot, thornTip } = FOREST_PAL.forestEyeFlower
  const left = x + THORN_PAD
  const top = y + THORN_PAD
  const foot = top + long
  const tipX = left + wide + hook
  const shade = ctx.createLinearGradient(left, foot, tipX, top)
  shade.addColorStop(0, thornRoot)
  shade.addColorStop(THORN_DARKENS, stalk)
  shade.addColorStop(1, thornTip)
  ctx.fillStyle = shade
  thornPath(ctx, left, foot, wide, tipX, top)
  ctx.fill()
  ctx.save()
  ctx.clip()
  const light = ctx.createLinearGradient(left, foot, tipX, top)
  light.addColorStop(0, stalkLight)
  light.addColorStop(1, thornTip)
  ctx.globalAlpha = LIT_ALPHA
  ctx.fillStyle = light
  thornPath(ctx, left, foot, wide * LIT_EDGE, tipX, top)
  ctx.fill()
  ctx.restore()
}
//
// Its outline: up its outer side in a long bow over to the tip, back down its hollow inner one, round the foot.
//
function thornPath(ctx, left, foot, wide, tipX, top) {
  const tall = foot - top
  ctx.beginPath()
  ctx.moveTo(left, foot)
  ctx.quadraticCurveTo(left + (tipX - left) * BOW.outer.x, foot - tall * BOW.outer.y, tipX, top)
  ctx.quadraticCurveTo(left + wide * BOW.inner.x, foot - tall * BOW.inner.y, left + wide, foot)
  ctx.quadraticCurveTo(left + wide / 2, foot + ROUND * 2, left, foot)
  ctx.closePath()
}
//
// The dark rim: the pieces' own shape in the rim's colour, a little to every side, under them.
//
function rimAll(ctx, canvas) {
  const shape = document.createElement('canvas')
  shape.width = canvas.width
  shape.height = canvas.height
  const own = shape.getContext('2d')
  own.drawImage(canvas, 0, 0)
  own.globalCompositeOperation = 'source-in'
  own.fillStyle = FOREST_PAL.forestEyeFlower.stalkContour
  own.fillRect(0, 0, shape.width, shape.height)
  ctx.globalCompositeOperation = 'destination-over'
  for (let i = 0; i < RIM_WAYS; i++) {
    const angle = i / RIM_WAYS * Math.PI * 2
    ctx.drawImage(shape, Math.cos(angle) * RIM, Math.sin(angle) * RIM, CELLS.w, CELLS.h)
  }
  ctx.globalCompositeOperation = 'source-over'
  shape.width = 0
}
