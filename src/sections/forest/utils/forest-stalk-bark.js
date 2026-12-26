import * as MeshSink from '../../../utils/mesh-sink.js'
import { FOREST_LAYER_GRADE, applyForestLayerGradeToCanvas } from './forest-parallax-grain.js'
import { FOREST_PAL } from './forest-palette.js'
import { lazyPicture, pictureOf } from './forest-picture.js'
import { PLAN } from './forest-loader-branch.js'
//
// The stalk-eyes' stalks as living branches of the forest (forest-chain-buoy.js): the painted bark of the loader's
// branch (forest-loader-branch.js names its pieces) laid along the swaying line, with its bare twigs and small tufts of leaves
// at the joints. The pieces stand on one small sheet, QUALITY px a world px, each under a dark rim RIM px wide.
//
const URL = 'forest/compact/loader_kit.webp'
const SPRITE = 'forest0-stalk-bark-v1'
const SEED = 7219
const QUALITY = 4
const RIM = 0.7
const GAP = 3
//
// The bark: BARK.long picture px of it at BARK.scale; its own sides are wavy, so BARK.show of its row's height is as wide as
// the stalk. A stalk begins somewhere on it and goes there and back.
//
const BARK = { y: 0, tall: 60, long: 1450, scale: 0.2, show: 1.18 }
//
// What grows at the joints, by turns: a piece of the painting, its size; `down`: it is painted hanging from its foot.
//
const SHOOTS = [
  { piece: 'crown1', scale: 0.24, down: true },
  { piece: 'twig3', scale: 0.2, down: false },
  { piece: 'crown7', scale: 0.17, down: false },
  { piece: 'twig0', scale: 0.17, down: true },
  { piece: 'crown9', scale: 0.18, down: false },
  { piece: 'twig5', scale: 0.21, down: false }
]
const SHOOT_SIZE = [1, 0.72]
const SEAT = 0.3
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
 * Lays one stalk: its shoots, then the bark over their feet.
 * @param {Object} inst - Bark inst
 * @param {Array<{x: number, y: number}>} pts - Its joints, the ground's first
 * @param {number} wFoot - How wide it is at the ground (world px)
 * @param {number} wTip - And at the eye
 * @param {number} kin - Which of its kind it is (any number): where on the bark it begins, what grows on it
 */
export function lay(inst, pts, wFoot, wTip, kin) {
  const first = Math.floor(Math.abs(kin) * SHOOTS.length)
  for (let i = 1; i < pts.length - 1; i++) layShoot(inst, pts, i, SHOOTS[(first + i) % SHOOTS.length], wFoot + (wTip - wFoot) * i / (pts.length - 1))
  layBark(inst, pts, wFoot, wTip, kin)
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
// A shoot at a joint, out to one side of the stalk and the next one to the other, turned as the stalk is there.
//
function layShoot({ mesh }, pts, i, { piece, down }, width) {
  const cell = CELLS.cells[piece]
  const joint = pts[i]
  const dx = pts[i + 1].x - pts[i - 1].x
  const dy = pts[i + 1].y - pts[i - 1].y
  const long = Math.hypot(dx, dy) || 1
  const alongX = dx / long
  const alongY = dy / long
  const side = i % 2 ? 1 : -1
  const size = SHOOT_SIZE[0] + (SHOOT_SIZE[1] - SHOOT_SIZE[0]) * i / (pts.length - 1)
  const out = down ? 1 : -1
  for (const cx of [0, cell.w]) {
    for (const cy of [0, cell.h]) {
      const along = (cx - cell.footX) * size
      const off = ((cy - cell.footY) * out * size + width * SEAT) * side
      uv.x = (cell.x + cx) / CELLS.w
      uv.y = (cell.y + cy) / CELLS.h
      MeshSink.addPoint(mesh, joint.x + alongX * along - alongY * off, joint.y + alongY * along + alongX * off, uv, LIT, 1)
    }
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
// The sheet's cells (world px): the bark on top, the shoots in a row under it.
//
function layOut() {
  const w = BARK.long * BARK.scale + GAP * 2
  const bark = { x: GAP, y: GAP, w: BARK.long * BARK.scale, h: BARK.tall * BARK.scale }
  const cells = { bark }
  let x = GAP
  let tall = 0
  SHOOTS.forEach(({ piece, scale }) => {
    const [, , pw, ph, footX, footY] = PLAN.pieces[piece]
    cells[piece] = { x, y: bark.y + bark.h + GAP, w: pw * scale, h: ph * scale, footX: footX * scale, footY: footY * scale }
    x += pw * scale + GAP
    tall = Math.max(tall, ph * scale)
  })
  return { cells, w, h: bark.y + bark.h + GAP + tall + GAP }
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
  SHOOTS.forEach(({ piece }) => {
    const [x, y, w, h] = PLAN.pieces[piece]
    const cell = CELLS.cells[piece]
    ctx.drawImage(img, x, y, w, h, cell.x, cell.y, cell.w, cell.h)
  })
  rimAll(ctx, canvas)
  applyForestLayerGradeToCanvas(canvas, FOREST_LAYER_GRADE.decor, SEED)
  return canvas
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
  for (const [dx, dy] of [[-RIM, 0], [RIM, 0], [0, -RIM], [0, RIM]]) ctx.drawImage(shape, dx, dy, CELLS.w, CELLS.h)
  ctx.globalCompositeOperation = 'source-over'
  shape.width = 0
}
