import { layClose } from '../../../utils/lay-close.js'
import * as MeshSink from '../../../utils/mesh-sink.js'
import { FOREST_LAYER_GRADE, applyForestLayerGradeToCanvas } from './forest-parallax-grain.js'
import { FOREST_PAL } from './forest-palette.js'
import { lazyPicture, pictureOf } from './forest-picture.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
import * as StalkMesh from './forest-stalk-mesh.js'
import * as Thorn from './forest-thorn.js'
//
// The stalk and stems of the island's flower of many eyes (components/eye-flower.js): the painted bark of the loader's branch laid along the swaying line, bristling
// with thorns (forest-thorn.js). The pieces stand on one small sheet, QUALITY px a world px; the bark is under a dark rim RIM px wide.
//
const URL = 'forest/compact/loader_kit.webp'
const SPRITE = 'forest0-stalk-bark-v7'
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
// Where round the stalk a thorn is seen from (rad: 0 to the viewer, a quarter of a turn to its side, more: behind it), each to
// either side: a picture of each kind for each. One standing farther round than BEHIND_MOST is not seen at all.
//
const ROUNDS = [0, 0.5, 0.95, 1.4, 1.9].flatMap(round => (round ? [round, -round] : [round]))
const BEHIND_MOST = 2.25
const SIDE_ON = Math.PI / 2
//
// How they stand on a stalk: one every APART.least..+range px, each next one TURN rad farther round it, give or take
// TURN_STRAY, as buds go round a shoot; its way there read NEAR joints to either side, SIZE at the ground … at its tip, give or
// take STRAY of it, tilted by up to TILT.stray rad. Angry the stalk raises them by TILT.angry and they come out by GROWN of their size.
//
const APART = { least: 4, range: 5.5 }
const TURN = 2.4
const TURN_STRAY = 0.5
const SIZE = [1.12, 0.72]
const STRAY = 0.22
const TILT = { angry: 0.55, stray: 0.14 }
const GROWN = 0.22
const NEAR = 0.2
const KIN_SEEDS = 1000
const FREE_FOOT = 15
const FREE_TIP = 24
//
// Its foot stands this far out from the stalk's middle, of its half width: in the bark, not on its rim.
//
const EDGE = 0.84
//
// The line is rounded between the joints: STEPS cuts a segment.
//
const STEPS = 4
const LIT = 255
//
// Painted, each picture has the room of its whole box (CELLS): four fifths of the sheet are clear. What is kept and drawn is their ink, with
// SOFT px round it that its smoothed rim reaches into, laid close (packed), each with as much again of its own. What is fainter than FAINT of 255 is no ink.
//
const CELLS = layOut()
const SOFT = 1
const FAINT = 1
const RGBA = 4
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
    k.loadSprite(SPRITE, sheet.canvas, { singular: true, filter: 'linear' })
    baked.add(k)
  }
  return { k, mesh: MeshSink.create(k) }
}

/**
 * Waits for the pieces' sheet (once per page: it is small, and kept).
 * @returns {Promise<void>}
 */
export async function load() {
  if (sheet) return
  const cut = await pictureOf(picture)
  if (sheet || !cut) return
  applyForestLayerGradeToCanvas(cut, FOREST_LAYER_GRADE.decor, SEED)
  sheet = packed(cut)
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
 * @returns {Array<{s: number, view: number, isBehind: boolean, kind: number, size: number, tilt: number}>} From the ground up: `s` joints up it, `view` which of ROUNDS it is seen from
 */
export function thornsOf(kin, joints, long) {
  const rng = createSeededRandom(SEED + Math.round(Math.abs(kin) * KIN_SEEDS))
  const thorns = []
  const end = joints * long - FREE_TIP
  let round = rng() * TURN
  for (let up = FREE_FOOT; up < end; up += APART.least + rng() * APART.range) {
    const size = (SIZE[0] + (SIZE[1] - SIZE[0]) * up / end) * (1 + (rng() * 2 - 1) * STRAY)
    const kind = Math.floor(rng() * Thorn.KINDS.length)
    const tilt = (rng() * 2 - 1) * TILT.stray
    round += TURN + (rng() * 2 - 1) * TURN_STRAY
    const seen = Math.atan2(Math.sin(round), Math.cos(round))
    if (Math.abs(seen) > BEHIND_MOST) continue
    const view = viewOf(seen)
    thorns.push({ s: up / long, view, isBehind: Math.abs(ROUNDS[view]) > SIDE_ON, kind, size, tilt })
  }
  return thorns
}

/**
 * Lays one stalk: the thorns behind it, the bark, the thorns that grow on it.
 * @param {Object} inst - Bark inst
 * @param {Array<{x: number, y: number}>} pts - Its joints, the ground's first
 * @param {number} wFoot - How wide it is at the ground (world px)
 * @param {number} wTip - And at its tip
 * @param {number} kin - Which of its kind it is (any number): where on the bark it begins
 * @param {Array<Object>} thorns - Its thorns (thornsOf)
 * @param {number} anger - 0 (calm) … 1: how far its thorns are raised
 * @param {number} [joint] - How long each of its segments is at rest (world px), of one that stretches: its bark stretches with it
 */
export function lay(inst, pts, wFoot, wTip, kin, thorns, anger, joint) {
  for (let i = 0; i < thorns.length; i++) thorns[i].isBehind && layStalkThorn(inst, pts, wFoot, wTip, thorns[i], anger)
  layBark(inst, pts, wFoot, wTip, kin, joint)
  for (let i = 0; i < thorns.length; i++) thorns[i].isBehind || layStalkThorn(inst, pts, wFoot, wTip, thorns[i], anger)
}

/**
 * Lays bark alone along a line, with no thorn on it: a stem off a stalk.
 * @param {Object} inst - Bark inst
 * @param {Array<{x: number, y: number}>} pts - Its joints, from its foot
 * @param {number} wFoot - How wide it is at its foot (world px)
 * @param {number} wTip - And at its tip
 * @param {number} kin - Which of its kind it is (any number): where on the bark it begins
 * @param {number} [joint] - As in lay()
 */
export function layBark({ mesh }, pts, wFoot, wTip, kin, joint) {
  const { bark } = sheet.cells
  const last = (pts.length - 1) * STEPS
  const long = BARK.long * BARK.scale
  let gone = Math.abs(kin) * long
  let fromX = pts[0].x
  let fromY = pts[0].y
  for (let n = 0; n <= last; n++) {
    StalkMesh.curveAt(pts, n / STEPS, at)
    const { x, y } = at
    StalkMesh.curveAt(pts, Math.min(last, n + 1) / STEPS, at)
    const ax = at.x
    const ay = at.y
    StalkMesh.curveAt(pts, Math.max(0, n - 1) / STEPS, at)
    const dx = ax - at.x
    const dy = ay - at.y
    const size = Math.hypot(dx, dy) || 1
    const half = (wFoot + (wTip - wFoot) * n / last) * BARK.show / 2
    n && (gone += joint ? joint / STEPS : Math.hypot(x - fromX, y - fromY))
    fromX = x
    fromY = y
    const round = gone % (long * 2)
    uv.x = (bark.x + (round < long ? round : long * 2 - round)) / sheet.w
    uv.y = bark.y / sheet.h
    MeshSink.addPoint(mesh, x + dy / size * half, y - dx / size * half, uv, LIT, 1)
    uv.y = (bark.y + bark.h) / sheet.h
    MeshSink.addPoint(mesh, x - dy / size * half, y + dx / size * half, uv, LIT, 1)
    n && StalkMesh.addQuad(mesh)
  }
}

/**
 * Draws all the stalks laid since clear().
 * @param {Object} inst - Bark inst
 */
export function onDraw({ k, mesh }) {
  const frame = k.getSprite(SPRITE)?.data?.frames?.[0]
  frame && MeshSink.onDraw(mesh, frame.tex)
}
//
// Which of ROUNDS is the nearest.
//
function viewOf(round) {
  return ROUNDS.reduce((best, own, i) => (Math.abs(own - round) < Math.abs(ROUNDS[best] - round) ? i : best), 0)
}
//
// A thorn of the stalk: its picture stands across it, its foot let to the stalk's own edge, whatever its width there.
//
function layStalkThorn({ mesh }, pts, wFoot, wTip, { s, view, kind, size, tilt }, anger) {
  StalkMesh.curveAt(pts, Math.max(0, s - NEAR), at)
  const belowX = at.x
  const belowY = at.y
  StalkMesh.curveAt(pts, s + NEAR, at)
  const across = Math.atan2(at.x - belowX, belowY - at.y)
  StalkMesh.curveAt(pts, s, at)
  const half = (wFoot + (wTip - wFoot) * s / (pts.length - 1)) * BARK.show / 2 * EDGE
  const over = Math.sin(ROUNDS[view])
  const grown = size * (1 + GROWN * anger)
  const root = Thorn.STALK_R * over
  StalkMesh.layPiece(mesh, sheet, sheet.cells[thornCell(kind, view)], at.x + Math.cos(across) * half * over, at.y + Math.sin(across) * half * over, across - (TILT.angry * anger + tilt) * over, grown, 1, root)
}
//
// The sheet's cells (world px): the bark on top, the thorns in rows under it (`thorn`: what it is painted as).
//
function layOut() {
  const bark = { x: GAP, y: GAP, w: BARK.long * BARK.scale, h: BARK.tall * BARK.scale }
  const rows = { w: bark.w + GAP * 2, x: GAP, y: bark.y + bark.h + GAP, tall: 0 }
  const cells = { bark }
  thornsPainted().forEach(({ name, thorn }) => (cells[name] = put(rows, { ...Thorn.boxOf(thorn.kind, thorn.round), thorn })))
  return { cells, w: rows.w, h: rows.y + rows.tall + GAP }
}
//
// The next free place in the rows for a picture.
//
function put(rows, box) {
  if (rows.x + box.w + GAP > rows.w) {
    rows.x = GAP
    rows.y += rows.tall + GAP
    rows.tall = 0
  }
  const cell = { ...box, x: rows.x, y: rows.y }
  rows.x += box.w + GAP
  rows.tall = Math.max(rows.tall, box.h)
  return cell
}
//
// All the thorns the sheet holds: each kind from every side.
//
function thornsPainted() {
  return Thorn.KINDS.flatMap((_, kind) => ROUNDS.map((round, view) => ({ name: thornCell(kind, view), thorn: { kind, round } })))
}
function thornCell(kind, view) {
  return kind * ROUNDS.length + view
}
function cutSheet(img) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(CELLS.w * QUALITY)
  canvas.height = Math.ceil(CELLS.h * QUALITY)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.imageSmoothingQuality = 'high'
  ctx.scale(canvas.width / CELLS.w, canvas.height / CELLS.h)
  const { bark, ...thorns } = CELLS.cells
  ctx.drawImage(img, 0, BARK.y, BARK.long, BARK.tall, bark.x, bark.y, bark.w, bark.h)
  rimAll(ctx, canvas)
  Object.values(thorns).forEach(cell => paintThorn(ctx, cell))
  return canvas
}
//
// The painted sheet's pictures laid close, as wide as the sheet was: its canvas, how large it is and each
// one's cell on it (world px, as layOut gives them), its foot where it was. The painted one is given back.
//
function packed(canvas) {
  const perX = canvas.width / CELLS.w
  const perY = canvas.height / CELLS.h
  const { data } = canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, canvas.width, canvas.height)
  const { bark, ...thorns } = CELLS.cells
  const names = Object.keys(thorns)
  const boxes = [wholeBox(bark, perX, perY), ...Object.values(thorns).map(cell => inkBox(data, canvas, wholeBox(cell, perX, perY)))]
  const { h } = layClose(boxes, canvas.width)
  const out = document.createElement('canvas')
  out.width = canvas.width
  out.height = h
  const ctx = out.getContext('2d')
  boxes.forEach(({ left, top, w, h, x, y }) => ctx.drawImage(canvas, left - SOFT, top - SOFT, w, h, x, y, w, h))
  const [barkCell, ...rest] = boxes.map(({ cell, left, top, w, h, x, y }) => ({
    x: (x + SOFT) / perX,
    y: (y + SOFT) / perY,
    w: (w - SOFT * 2) / perX,
    h: (h - SOFT * 2) / perY,
    footX: cell.footX - (left / perX - cell.x),
    footY: cell.footY - (top / perY - cell.y)
  }))
  canvas.width = 0
  return {
    canvas: out,
    w: out.width / perX,
    h: out.height / perY,
    cells: { bark: { ...barkCell, x: barkCell.x + bark.x - boxes[0].left / perX, y: barkCell.y + bark.y - boxes[0].top / perY, w: bark.w, h: bark.h }, ...Object.fromEntries(names.map((name, i) => [name, rest[i]])) }
  }
}
//
// A cell's own box on the sheet, whole px from `left`, `top`; `w`, `h`: with SOFT px more round it.
//
function wholeBox(cell, perX, perY) {
  const left = Math.floor(cell.x * perX)
  const top = Math.floor(cell.y * perY)
  return { cell, left, top, w: Math.ceil((cell.x + cell.w) * perX) - left + SOFT * 2, h: Math.ceil((cell.y + cell.h) * perY) - top + SOFT * 2, x: 0, y: 0 }
}
//
// What of a box holds ink, with SOFT px round it.
//
function inkBox(data, { width }, box) {
  const right = box.left + box.w - SOFT * 2
  const bottom = box.top + box.h - SOFT * 2
  let x1 = right
  let y1 = bottom
  let x2 = box.left
  let y2 = box.top
  for (let y = box.top; y < bottom; y++) {
    for (let x = box.left; x < right; x++) {
      if (data[(y * width + x) * RGBA + RGBA - 1] < FAINT) continue
      x1 = Math.min(x1, x)
      x2 = Math.max(x2, x + 1)
      y1 = Math.min(y1, y)
      y2 = Math.max(y2, y + 1)
    }
  }
  return { ...box, left: x1 - SOFT, top: y1 - SOFT, w: x2 - x1 + SOFT * 4, h: y2 - y1 + SOFT * 4 }
}
function paintThorn(ctx, { x, y, thorn }) {
  const picture = Thorn.paint(thorn, QUALITY)
  ctx.drawImage(picture, x, y, picture.width / QUALITY, picture.height / QUALITY)
  picture.width = 0
}
//
// The dark rim: the bark's own shape in the rim's colour, a little to every side, under it.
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
