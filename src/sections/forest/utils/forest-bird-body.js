import * as MeshSink from '../../../utils/mesh-sink.js'
import { CFG } from '../../../cfg.js'
import { FOREST_LAYER_GRADE, applyForestLayerGradeToCanvas } from './forest-parallax-grain.js'
//
// What the forest's birds are drawn with (forest-tree-bird.js, forest-runner-bird.js): the pieces of a bird's
// picture on one little sheet, and its body as a round thing in space. The painting of the body, seen from its side,
// is laid over an egg (it lies within the painted outline, or a gap shows down the breast) — its near half, and mirrored its far one — so the bird turns round showing its breast
// and both its eyes, bends its neck, nods. All birds of one depth are one mesh.
//
// Or it is laid over a shape turned as on a lathe (`outline`): every level cut through the bird is an ellipse as wide as it is
// painted there. Its head turned, each cut is turned by a share of that told by its height alone, so nothing on its breast
// folds and its sides stay round, however far it looks round. The feathers sticking out past the outline (FRINGE px)
// are seen only where the bird is seen from its side: gone by FRINGE_GONE of a quarter turn (its sine). By then its
// painting is taken from no nearer the painted edge than INNER.most of the way there, drawn in from INNER.from on (down and up: the outline's `innerY`): the edge itself is
// ragged and see-through, and would show down the middle of its breast.
//
// A place on a bird is told in px of its picture (facing right) and `z`, how far out of the picture towards the viewer; its
// feet stand at the plan's `axis`, which it also turns round. `yaw`: 0 to the right … PI / 2 at the viewer … PI to the left.
//
// The sheet has QUALITY px for each world px of a bird, its cells CELL_GAP picture px apart, no wider than
// SHEET_W of them. Under the pieces it has them once more, all white: seen through the haze's colour and laid over the piece they make it
// as pale as the trees it sits among.
//
const QUALITY = 2.2
const CELL_GAP = 14
const SHEET_W = 1500
const STRAY_ALPHA = 26
const RGBA = 4
const WHITE = '#ffffff'
//
// The body's grid.
//
const COLS = 10
const ROWS = 8
//
// Such a grid thinned for a bird so small and blurred that no finer one shows (inst.isCoarse): of its columns and rows
// every THIN-th, and always the two at either edge.
//
const THIN = 2
const FRINGE = 22
const FRINGE_GONE = 0.3
const INNER = { from: 0.76, most: 0.9 }
//
// Such a cut's depth by its half breadth: about as much for the narrow head, no more than about the plan's `deep` for the wide belly.
//
const ROUND = 1.27
const BEAK_ROWS = 4
const STILL = 0.01
const STRAIGHT = 0.002
const HALF = 0.5
//
// The pupil in its cell: its glint's place and size by its own half breadth.
//
const PUPIL_CELL = 1.25
const GLINT = { x: 0.34, y: -0.36, r: 0.3 }
//
// The lid over the eye: so much bigger than the eye.
//
const LID = 1.45
//
// How much bigger it is with its feathers ruffled (a long bird less: plan.puff).
//
const PUFF = 0.12
const baked = new WeakMap()

/**
 * What a kind of bird is made of.
 * @param {Object} plan
 * @param {string} plan.sprite - Its sheet's name
 * @param {number} plan.scale - World px per picture px
 * @param {number} plan.seed - Of its grain
 * @param {Array<number>} plan.body - The body's box on the picture [x, y, w, h]
 * @param {{x: number, y: number, long: number, high: number, lean: number, deep: number}} [plan.egg] - The egg it is laid over: its middle, half axes, how it leans (rad), half its breadth
 * @param {{deep: number, cuts: Array<Array<number>>, innerY: Array<number>}} [plan.outline] - Or its painted outline, from its crown down to its belly: [y, x of its back, x of its breast] each, half its breadth, and how near its top and bottom its painting is taken from, seen from the front
 * @param {{cuts: Array<Array<number>>}} [plan.beak] - Then its beak, laid by itself, from its root to its tip: [x, y of its upper edge, y of its lower one, half its breadth] each
 * @param {number} [plan.puff=0.12] - How much bigger it is with its feathers ruffled
 * @param {{x: number, y: number}} plan.axis - Where its feet stand
 * @param {{x: number, y: number}} plan.middle - What it rocks round (pitch)
 * @param {{x: number, y: number}} plan.neck - What its head turns round
 * @param {{x: number, y: number, from: number, to: number}} plan.head - Which way from the middle the head lies (a unit vector) and between which px that way the neck bends
 * @param {{x: number, y: number, r: number, pupil: number}} plan.eye - The eye's disc and its pupil's half breadth
 * @param {Array<number>} plan.cheek - A box beside the eye its lid is made of
 * @param {Object<string, {rect: Array<number>, root: Array<number>, along: number, box: Array<number>}>} plan.pieces - The rest: each one's box on the picture, the point it is held by, which way it lies from there (rad), and its box round that point turned to lie to the right [x1, y1, x2, y2]; `clip`: only what is in this outline of it (picture px)
 * @param {{hole: Array<Array<number>>, maw: Array<Array<number>>}} [plan.mouth] - The lower half of the beak taken off the body (a piece of its own), and the inside of the mouth painted there instead (outlines, picture px)
 * @returns {Object} The kind
 */
export function kindOf(plan) {
  const [x, y, w, h] = plan.body
  const size = plan.eye.pupil * PUPIL_CELL
  const pieces = {
    ...plan.pieces,
    body: { rect: plan.body, root: [0, 0], along: 0, box: [x, y, x + w, y + h], mouth: plan.mouth },
    pupil: { box: [-size, -size, size, size] },
    lid: { rect: plan.cheek, root: [plan.cheek[0], plan.cheek[1]], along: 0, box: [0, 0, plan.cheek[2], plan.cheek[3]] }
  }
  const sheet = layCells(Object.values(pieces))
  const spotOf = spotOn(pieces.body, sheet)
  const grid = plan.outline ? latheOf(plan, spotOf) : gridOf(plan, spotOf)
  return { puff: PUFF, ...plan, pieces, sheet, core: plan.egg ?? plan.middle, grid: flatOf(grid), coarseGrid: flatOf(thinned(grid)), beakGrid: plan.beak && flatOf(beakOf(plan.beak, spotOf)) }
}

/**
 * Cuts a bird's picture up onto its sheet (at bake time).
 * @param {HTMLCanvasElement|HTMLImageElement} img - The picture
 * @param {Object} kind - kindOf()'s
 * @returns {HTMLCanvasElement} The sheet
 */
export function cutSheet(img, kind) {
  const px = kind.scale * QUALITY
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(kind.sheet.w * px)
  canvas.height = Math.ceil(kind.sheet.h * px) * 2
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.imageSmoothingQuality = 'high'
  Object.values(kind.pieces).forEach(piece => piece.rect ? cutPiece(ctx, img, piece, px) : paintPupil(ctx, kind, piece, px))
  wipeDust(ctx, canvas.width, canvas.height / 2)
  applyForestLayerGradeToCanvas(canvas, FOREST_LAYER_GRADE.decor, kind.seed)
  addHaze(ctx, canvas)
  return canvas
}

/**
 * A mesh for birds of a kind.
 * @param {Object} k - Kaplay inst
 * @param {Object} kind - kindOf()'s
 * @param {HTMLCanvasElement} sheet - cutSheet()'s
 * @returns {Object} Body inst
 */
export function create(k, kind, sheet) {
  const own = baked.get(k) ?? baked.set(k, new Set()).get(k)
  if (!own.has(kind.sprite)) {
    k.loadSprite(kind.sprite, sheet, { singular: true, filter: 'linear' })
    own.add(kind.sprite)
  }
  const count = Math.max(kind.grid.count, kind.beakGrid?.count ?? 0)
  return {
    k, kind, isCoarse: false, mesh: MeshSink.create(k), pose: null, cos: 1, sin: 0, leanCos: 1, leanSin: 0,
    at: { x: 0, y: 0, depth: 0 }, corners: Array.from({ length: 4 }, () => ({ x: 0, y: 0 })), spots: { x: new Float64Array(count), y: new Float64Array(count), u: new Float64Array(count), v: new Float64Array(count), hazeV: new Float64Array(count) }
  }
}

/**
 * A mesh of one bird's own, to be drawn again as it is while the bird does not stir: put in the mesh's place (inst.mesh)
 * before clear() and onDraw().
 * @param {Object} inst - Body inst
 * @returns {{mesh: Object, look: {kept: {isNew: boolean}}}} It, and onDraw()'s look for it: `isNew` is set once laid anew
 */
export function createOwn({ k }) {
  return { mesh: MeshSink.create(k), look: { kept: { isNew: true } } }
}

/**
 * Empties the mesh for a new frame.
 * @param {Object} inst - Body inst
 */
export function clear(inst) {
  MeshSink.clear(inst.mesh)
}

/**
 * Takes up the next bird.
 * @param {Object} inst - Body inst
 * @param {Object} pose
 * @param {number} pose.x - World X of its feet
 * @param {number} pose.y - World Y of them
 * @param {number} pose.size - Its size over its kind's
 * @param {number} pose.yaw - Which way it is turned
 * @param {number} pose.pitch - Its beak down (rad)
 * @param {number} pose.lift - How high over its feet's place its body is (world px)
 * @param {number} pose.headYaw - Its head to the viewer (rad)
 * @param {number} pose.nod - Its head down (rad)
 * @param {{x: number, y: number}} pose.gaze - Where its pupils are in the eyes (-1 … 1)
 * @param {number} pose.shut - Its lids: 0 open … 1
 * @param {number} pose.puff - Its feathers ruffled: 0 … 1
 * @param {Object} pose.tint - Kaplay colour it is seen in
 * @param {number} pose.pale - How deep in the haze it is: 0 … 1
 * @param {Object} [pose.haze] - Kaplay colour of that haze
 */
export function take(inst, pose) {
  inst.pose = pose
  inst.cos = Math.cos(pose.yaw)
  inst.sin = Math.sin(pose.yaw)
  inst.leanCos = Math.cos(pose.pitch)
  inst.leanSin = Math.sin(pose.pitch)
}

/**
 * Where a point of the bird is in the world.
 * @param {Object} inst - Body inst
 * @param {number} x - Picture px
 * @param {number} y
 * @param {number} z
 * @param {number} head - How much of its head's movement is the point's: 0 … 1
 * @param {boolean} [isLimb=false] - It does not go with the body's rocking and rising (a leg)
 * @returns {{x: number, y: number, depth: number}} The same object at every call
 */
export function place(inst, x, y, z, head, isLimb = false) {
  const { at, kind, pose, cos, sin, leanCos, leanSin } = inst
  const { neck, middle, axis } = kind
  if (head > 0) {
    const turn = pose.headYaw * head * cos
    const turnCos = Math.cos(turn)
    const turnSin = Math.sin(turn)
    const nodCos = Math.cos(pose.nod * head)
    const nodSin = Math.sin(pose.nod * head)
    const ahead = x - neck.x
    const over = y - neck.y
    const seen = ahead * turnCos - z * turnSin
    z = ahead * turnSin + z * turnCos
    x = neck.x + seen * nodCos - over * nodSin
    y = neck.y + seen * nodSin + over * nodCos
  }
  if (!isLimb) {
    const ahead = x - middle.x
    const over = y - middle.y
    x = middle.x + ahead * leanCos - over * leanSin
    y = middle.y + ahead * leanSin + over * leanCos
  }
  const px = kind.scale * pose.size
  at.x = pose.x + ((x - axis.x) * cos - z * sin) * px
  at.y = pose.y + (y - axis.y) * px - (isLimb ? 0 : pose.lift)
  at.depth = (x - axis.x) * sin + z * cos
  return at
}

/**
 * Lays a flat piece: its own right goes along `a`, its down along `b` (vectors in the bird's space).
 * @param {Object} inst - Body inst
 * @param {string} name - Piece
 * @param {{x: number, y: number, z: number}} from - Where the point it is held by is
 * @param {{x: number, y: number, z: number}} a
 * @param {{x: number, y: number, z: number}} b
 * @param {number} [head=0] - As place()'s
 * @param {boolean} [isLimb=false] - As place()'s
 */
export function layPiece(inst, name, from, a, b, head = 0, isLimb = false) {
  const [x1, y1, x2, y2] = inst.kind.pieces[name].box
  setCorner(inst, 0, from, a, b, x1, y1, head, isLimb)
  setCorner(inst, 1, from, a, b, x2, y1, head, isLimb)
  setCorner(inst, 2, from, a, b, x1, y2, head, isLimb)
  setCorner(inst, 3, from, a, b, x2, y2, head, isLimb)
  layCorners(inst, name)
}

/**
 * Lays the next cross cut of a long piece that bends (the first one starts it).
 * @param {Object} inst - Body inst
 * @param {string} name - Piece
 * @param {number} along - Where along the piece (its own px)
 * @param {{x: number, y: number}} one - World point of its upper edge there
 * @param {{x: number, y: number}} other - Of its lower one
 * @param {boolean} isFirst
 */
export function layCut(inst, name, along, one, other, isFirst) {
  const { mesh, kind, pose } = inst
  const [, y1, , y2] = kind.pieces[name].box
  addPoint(inst, name, along, y1, one, 0)
  addPoint(inst, name, along, y2, other, 0)
  pose.pale > 0 && addPoint(inst, name, along, y1, one, pose.pale)
  pose.pale > 0 && addPoint(inst, name, along, y2, other, pose.pale)
  if (isFirst) return
  const row = pose.pale > 0 ? 4 : 2
  for (let i = 0; i < row; i += 2) {
    const b = mesh.count - row + i
    MeshSink.addTriangle(mesh, b - row, b - row + 1, b)
    MeshSink.addTriangle(mesh, b - row + 1, b + 1, b)
  }
}

/**
 * Lays the body, and its eyes.
 * @param {Object} inst - Body inst
 */
export function layBody(inst) {
  const { pose, sin } = inst
  const isAside = Math.abs(sin) < STILL && Math.abs(pose.headYaw) < STILL
  const near = inst.cos >= 0 ? 1 : -1
  const grid = inst.isCoarse ? inst.kind.coarseGrid : inst.kind.grid
  isAside || layHalf(inst, grid, -near)
  layHalf(inst, grid, near)
  layEye(inst, 1)
  layEye(inst, -1)
  if (!inst.kind.beakGrid) return
  isAside || layHalf(inst, inst.kind.beakGrid, -near)
  layHalf(inst, inst.kind.beakGrid, near)
}

/**
 * How far out of the picture the body is at a point of it.
 * @param {Object} kind - kindOf()'s
 * @param {number} x - Picture px
 * @param {number} y
 * @returns {number}
 */
export function bulge({ egg, outline }, x, y) {
  if (outline) {
    const { middle, half, deep } = cutAt(outline, y)
    return half ? deep * Math.sqrt(Math.max(0, 1 - ((x - middle) / half) ** 2)) : 0
  }
  const cos = Math.cos(egg.lean)
  const sin = Math.sin(egg.lean)
  const along = ((x - egg.x) * cos + (y - egg.y) * sin) / egg.long
  const across = ((y - egg.y) * cos - (x - egg.x) * sin) / egg.high
  return egg.deep * Math.sqrt(Math.max(0, 1 - along * along - across * across))
}

/**
 * How far out of the picture the beak laid by itself is at a point of it.
 * @param {Object} kind - kindOf()'s
 * @param {number} x - Picture px
 * @param {number} y
 * @returns {number}
 */
export function beakDepth({ beak: { cuts } }, x, y) {
  const i = Math.max(0, Math.min(cuts.length - 2, cuts.findLastIndex(([from]) => from <= x)))
  const share = Math.max(0, Math.min(1, (x - cuts[i][0]) / (cuts[i + 1][0] - cuts[i][0])))
  const [, top, bottom, deep] = cuts[i].map((one, n) => one + (cuts[i + 1][n] - one) * share)
  const off = (y - (top + bottom) * HALF) / ((bottom - top) * HALF)
  return deep * Math.sqrt(Math.max(0, 1 - off * off))
}

/**
 * Draws all the birds laid since clear().
 * @param {Object} inst - Body inst
 * @param {Object} [look] - As mesh-sink.js onDraw()'s
 */
export function onDraw({ k, kind, mesh }, look) {
  const frame = k.getSprite(kind.sprite)?.data?.frames?.[0]
  frame && MeshSink.onDraw(mesh, frame.tex, look)
}
//
// The cells row by row, each piece told its own (picture px).
//
function layCells(pieces) {
  let x = 0
  let y = 0
  let high = 0
  let wide = 0
  pieces.forEach(piece => {
    const [x1, y1, x2, y2] = piece.box
    if (x && x + x2 - x1 > SHEET_W) {
      x = 0
      y += high + CELL_GAP
      high = 0
    }
    piece.cell = { x, y }
    x += x2 - x1 + CELL_GAP
    wide = Math.max(wide, x)
    high = Math.max(high, y2 - y1)
  })
  return { w: wide, h: y + high + CELL_GAP }
}
//
// A point's place on the sheet: in the picture (`uv`) and in its haze (`hazeUv`).
//
function spotOn({ box, cell }, sheet) {
  return (x, y) => {
    const u = (cell.x + x - box[0]) / sheet.w
    const v = (cell.y + y - box[1]) / sheet.h / 2
    return { uv: { x: u, y: v }, hazeUv: { x: u, y: v + HALF } }
  }
}
//
// A grid with only some of its columns and rows (see THIN).
//
function thinned({ points, cols, rows }) {
  const across = keptOf(cols)
  const down = keptOf(rows)
  return { points: down.flatMap(row => across.map(col => points[row * (cols + 1) + col])), cols: across.length - 1, rows: down.length - 1 }
}
function keptOf(last) {
  return Array.from({ length: last + 1 }, (_, i) => i).filter(i => i <= 1 || i >= last - 1 || i % THIN)
}
//
// The points of the body laid over an egg.
//
function gridOf(plan, spotOf) {
  const [x, y, w, h] = plan.body
  const points = Array.from({ length: (COLS + 1) * (ROWS + 1) }, (_, i) => {
    const px = x + w * (i % (COLS + 1)) / COLS
    const py = y + h * Math.floor(i / (COLS + 1)) / ROWS
    return { x: px, y: py, z: bulge(plan, px, py), out: 0, head: headShare(plan, px, py), ...spotOf(px, py), inner: null }
  })
  return { points, cols: COLS, rows: ROWS }
}
//
// The points of the body laid over its outline: a row a cut, evenly round it from its back to its breast, and one more past either
// for the feathers there (`out`: how far off the outline, px).
//
function latheOf(plan, spotOf) {
  const points = plan.outline.cuts.flatMap(([y]) => {
    const { middle, half, deep } = cutAt(plan.outline, y)
    return Array.from({ length: COLS + 1 }, (_, col) => {
      const turn = Math.PI * (Math.max(1, Math.min(COLS - 1, col)) - 1) / (COLS - 2)
      const x = middle - half * Math.cos(turn)
      const out = col === 0 ? -FRINGE : col === COLS ? FRINGE : 0
      return { x, y, z: out ? 0 : deep * Math.sin(turn), out, head: headShare(plan, x, y), ...spotOf(x + out, y), inner: spotOf(middle + half * drawnIn(-Math.cos(turn)), Math.max(plan.outline.innerY[0], Math.min(plan.outline.innerY[1], y))) }
    })
  })
  return { points, cols: COLS, rows: plan.outline.cuts.length - 1 }
}
function drawnIn(share) {
  const far = Math.abs(share)
  return far > INNER.from ? Math.sign(share) * (INNER.from + (far - INNER.from) * (INNER.most - INNER.from) / (1 - INNER.from)) : share
}
//
// The beak's: a row round it at each of its cuts.
//
function beakOf({ cuts }, spotOf) {
  const points = Array.from({ length: BEAK_ROWS + 1 }, (_, row) => Math.PI * row / BEAK_ROWS).flatMap(turn => cuts.map(([x, top, bottom, deep]) => {
    const y = (top + bottom) * HALF - (bottom - top) * HALF * Math.cos(turn)
    return { x, y, z: deep * Math.sin(turn), out: 0, head: 1, ...spotOf(x, y), inner: null }
  }))
  return { points, cols: cuts.length - 1, rows: BEAK_ROWS }
}
//
// The level cut through a bird at a height of its picture: its middle, half its width, half its depth.
//
function cutAt({ deep, cuts }, y) {
  let i = cuts.length - 2
  while (i > 0 && cuts[i][0] > y) i--
  const [at, fromBack, fromBreast] = cuts[i]
  const [next, toBack, toBreast] = cuts[i + 1]
  const share = Math.max(0, Math.min(1, (y - at) / (next - at)))
  const back = fromBack + (toBack - fromBack) * share
  const breast = fromBreast + (toBreast - fromBreast) * share
  const half = (breast - back) * HALF
  return { middle: (back + breast) * HALF, half, deep: ROUND * half / Math.hypot(1, half / deep) }
}
function headShare({ head, middle }, x, y) {
  const far = (x - middle.x) * head.x + (y - middle.y) * head.y
  const share = Math.max(0, Math.min(1, (far - head.from) / (head.to - head.from)))
  return share * share * (3 - 2 * share)
}
function cutPiece(ctx, img, { rect: [x, y, w, h], root, along, box, cell, clip, mouth }, px) {
  ctx.save()
  ctx.scale(px, px)
  ctx.beginPath()
  ctx.rect(cell.x, cell.y, box[2] - box[0], box[3] - box[1])
  ctx.clip()
  ctx.translate(cell.x - box[0], cell.y - box[1])
  ctx.rotate(-along)
  ctx.translate(-root[0], -root[1])
  if (clip) {
    outline(ctx, clip)
    ctx.clip()
  }
  ctx.drawImage(img, x, y, w, h, x, y, w, h)
  mouth && openMouth(ctx, mouth)
  ctx.restore()
}
function openMouth(ctx, { hole, maw }) {
  outline(ctx, hole)
  ctx.globalCompositeOperation = 'destination-out'
  ctx.fill()
  ctx.globalCompositeOperation = 'source-over'
  outline(ctx, maw)
  ctx.fillStyle = CFG.visual.colors.palette.forestBird.maw
  ctx.fill()
}
function outline(ctx, points) {
  ctx.beginPath()
  points.forEach(([x, y]) => ctx.lineTo(x, y))
  ctx.closePath()
}
function paintPupil(ctx, { eye }, { box, cell }, px) {
  const colors = CFG.visual.colors.palette.forestBird
  ctx.save()
  ctx.scale(px, px)
  ctx.translate(cell.x - box[0], cell.y - box[1])
  fillDisc(ctx, colors.pupil, 0, 0, eye.pupil)
  fillDisc(ctx, colors.glint, eye.pupil * GLINT.x, eye.pupil * GLINT.y, eye.pupil * GLINT.r)
  ctx.restore()
}
function fillDisc(ctx, color, x, y, r) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()
}
//
// The faint dust between the painted pieces.
//
function wipeDust(ctx, w, h) {
  const data = ctx.getImageData(0, 0, w, h)
  for (let i = RGBA - 1; i < data.data.length; i += RGBA) data.data[i] < STRAY_ALPHA && (data.data[i] = 0)
  ctx.putImageData(data, 0, 0)
}
function addHaze(ctx, canvas) {
  const half = canvas.height / 2
  ctx.drawImage(canvas, 0, 0, canvas.width, half, 0, half, canvas.width, half)
  ctx.beginPath()
  ctx.rect(0, half, canvas.width, half)
  ctx.clip()
  ctx.globalCompositeOperation = 'source-in'
  ctx.fillStyle = WHITE
  ctx.fillRect(0, half, canvas.width, half)
}
function setCorner(inst, i, from, a, b, u, v, head, isLimb) {
  const at = place(inst, from.x + a.x * u + b.x * v, from.y + a.y * u + b.y * v, from.z + a.z * u + b.z * v, head, isLimb)
  inst.corners[i].x = at.x
  inst.corners[i].y = at.y
}
function layCorners(inst, name) {
  const { mesh, kind, pose, corners } = inst
  const [x1, y1, x2, y2] = kind.pieces[name].box
  for (let pass = pose.pale > 0 ? 2 : 1; pass > 0; pass--) {
    const pale = pose.pale > 0 && pass === 1 ? pose.pale : 0
    const n = mesh.count
    addPoint(inst, name, x1, y1, corners[0], pale)
    addPoint(inst, name, x2, y1, corners[1], pale)
    addPoint(inst, name, x1, y2, corners[2], pale)
    addPoint(inst, name, x2, y2, corners[3], pale)
    MeshSink.addTriangle(mesh, n, n + 1, n + 2)
    MeshSink.addTriangle(mesh, n + 1, n + 3, n + 2)
  }
}
//
// A vertex of a piece: of the piece itself, or (pale) of its haze over it.
//
function addPoint({ mesh, kind, pose }, name, u, v, at, pale) {
  const { box, cell } = kind.pieces[name]
  const n = MeshSink.addBlank(mesh, pale > 0 ? pose.haze : pose.tint, pale > 0 ? pale : 1)
  mesh.pts[n].x = at.x
  mesh.pts[n].y = at.y
  mesh.uv[n].x = (cell.x + u - box[0]) / kind.sheet.w
  mesh.uv[n].y = ((cell.y + v - box[1]) / kind.sheet.h + (pale > 0 ? 1 : 0)) / 2
}
//
// A grid's points as numbers in rows, a number after a number: they are gone over for every bird every frame,
// and numbers handed on one by one from function to function each leave a piece of garbage behind.
//
function flatOf({ points, cols, rows }) {
  const column = pick => Float64Array.from(points, pick)
  return {
    cols,
    rows,
    count: points.length,
    x: column(({ x }) => x),
    y: column(({ y }) => y),
    z: column(({ z }) => z),
    out: column(({ out }) => out),
    head: column(({ head }) => head),
    u: column(({ uv }) => uv.x),
    v: column(({ uv }) => uv.y),
    hazeV: column(({ hazeUv }) => hazeUv.y),
    innerU: column(({ uv, inner }) => (inner ?? { uv }).uv.x),
    innerV: column(({ uv, inner }) => (inner ?? { uv }).uv.y),
    innerHazeV: column(({ hazeUv, inner }) => (inner ?? { hazeUv }).hazeUv.y),
    isFringe: Uint8Array.from(points, ({ inner }) => (inner ? 1 : 0))
  }
}
//
// One half of the body or its beak (side 1: the painted one, -1: its mirror image): only what looks at the viewer.
//
function layHalf(inst, grid, side) {
  const { mesh, pose, spots } = inst
  const { count, cols, rows } = grid
  const { x, y } = spots
  layPoints(inst, grid, side)
  for (let pass = pose.pale > 0 ? 2 : 1; pass > 0; pass--) {
    const isHaze = pose.pale > 0 && pass === 1
    const n = mesh.count
    MeshSink.addRun(mesh, count, x, y, spots.u, isHaze ? spots.hazeV : spots.v, isHaze ? pose.haze : pose.tint, isHaze ? pose.pale : 1)
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const a = row * (cols + 1) + col
        const c = a + cols + 1
        isSeen(x, y, a, a + 1, c, side) && MeshSink.addTriangle(mesh, n + a, n + a + 1, n + c)
        isSeen(x, y, a + 1, c + 1, c, side) && MeshSink.addTriangle(mesh, n + a + 1, n + c + 1, n + c)
      }
    }
  }
}
//
// Where a half's points are now (place()'s sums, worked out here in one go: a call a point left a piece of garbage behind for
// every number handed over) and where on the sheet their painting is: at the fringe the nearer the bird is seen from its side,
// the more its very own place.
//
function layPoints({ kind, pose, spots, cos, sin, leanCos, leanSin }, grid, side) {
  const { core, middle, axis, neck } = kind
  const puff = 1 + pose.puff * kind.puff
  const px = kind.scale * pose.size
  const isHeadStraight = Math.abs(pose.headYaw) < STRAIGHT && Math.abs(pose.nod) < STRAIGHT
  let bent = 0
  let turnCos = 1
  let turnSin = 0
  let nodCos = 1
  let nodSin = 0
  let aside = 1
  let asideOf = -1
  for (let i = 0; i < grid.count; i++) {
    const head = grid.head[i]
    if (grid.isFringe[i] && asideOf !== head) {
      asideOf = head
      aside = Math.max(0, 1 - Math.abs(Math.sin(pose.yaw + pose.headYaw * head * cos)) / FRINGE_GONE)
    }
    const own = grid.isFringe[i] ? aside : 1
    let x = core.x + (grid.x[i] + grid.out[i] * own - core.x) * puff
    let y = core.y + (grid.y[i] - core.y) * puff
    let z = grid.z[i] * side * puff
    if (!isHeadStraight && head > 0) {
      if (bent !== head) {
        bent = head
        turnCos = Math.cos(pose.headYaw * head * cos)
        turnSin = Math.sin(pose.headYaw * head * cos)
        nodCos = Math.cos(pose.nod * head)
        nodSin = Math.sin(pose.nod * head)
      }
      const ahead = x - neck.x
      const over = y - neck.y
      const seen = ahead * turnCos - z * turnSin
      z = ahead * turnSin + z * turnCos
      x = neck.x + seen * nodCos - over * nodSin
      y = neck.y + seen * nodSin + over * nodCos
    }
    const ahead = x - middle.x
    const over = y - middle.y
    spots.x[i] = pose.x + ((middle.x + ahead * leanCos - over * leanSin - axis.x) * cos - z * sin) * px
    spots.y[i] = pose.y + (middle.y + ahead * leanSin + over * leanCos - axis.y) * px - pose.lift
    spots.u[i] = own === 1 ? grid.u[i] : grid.innerU[i] + (grid.u[i] - grid.innerU[i]) * own
    spots.v[i] = own === 1 ? grid.v[i] : grid.innerV[i] + (grid.v[i] - grid.innerV[i]) * own
    spots.hazeV[i] = own === 1 ? grid.hazeV[i] : grid.innerHazeV[i] + (grid.hazeV[i] - grid.innerHazeV[i]) * own
  }
}
function isSeen(x, y, a, b, c, side) {
  return ((x[b] - x[a]) * (y[c] - y[a]) - (y[b] - y[a]) * (x[c] - x[a])) * side > 0
}
function looks(spots, a, b, c, side) {
  return ((spots[b].x - spots[a].x) * (spots[c].y - spots[a].y) - (spots[b].y - spots[a].y) * (spots[c].x - spots[a].x)) * side > 0
}
//
// The pupil on the egg, looking somewhere, and the lid over the eye.
//
function layEye(inst, side) {
  const { kind, pose } = inst
  const { eye } = kind
  const loose = eye.r - eye.pupil
  const reach = eye.pupil * PUPIL_CELL
  layOnEgg(inst, 'pupil', eye.x + pose.gaze.x * loose, eye.y + pose.gaze.y * loose, reach, reach, side)
  if (pose.shut <= 0) return
  const lid = eye.r * LID
  layOnEgg(inst, 'lid', eye.x, eye.y - lid * (1 - pose.shut), lid, lid * pose.shut, side)
}
function layOnEgg(inst, name, x, y, halfW, halfH, side) {
  const { kind, pose, corners } = inst
  const { core } = kind
  const puff = 1 + pose.puff * kind.puff
  for (let i = 0; i < corners.length; i++) {
    const px = x + (i % 2 ? halfW : -halfW)
    const py = y + (i > 1 ? halfH : -halfH)
    const at = place(inst, core.x + (px - core.x) * puff, core.y + (py - core.y) * puff, bulge(kind, px, py) * side * puff, 1)
    corners[i].x = at.x
    corners[i].y = at.y
  }
  looks(corners, 0, 1, 2, side) && layCorners(inst, name)
}
