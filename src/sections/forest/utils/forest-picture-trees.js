import { CFG } from '../../../cfg.js'
import { shuffledCopy } from '../../../utils/helper.js'
import { forgetPicture, lazyPicture, pictureOf } from './forest-picture.js'
import { KIND } from './forest-tree-plan.js'
import * as DryBranch from './forest-dry-branch.js'
//
// Trees of forest level 0's parallax rows, cut from pictures: the far row
// from assets/forest/trees_far.png, the middle and near rows from
// assets/forest/trees_mid.png, every row's giants from assets/forest/trees_big.png. No two read as copies: each has a height and a turn about its foot of its own
// (forest-tree-plan.js; never squeezed or slanted) and a tint, some are mirrored, some have dead branches low on the trunk, and
// between them stand dry leafless ones, from assets/forest/trees_dry.png; the row's baked canvas then gets its depth blur, grade and haze.
// The pictures load once first asked for (lazyPicture) and are prepared
// once per page.
//
export const TREE_SHEET = { FAR: 'far', MID: 'mid', BIG: 'big', DRY: 'dry' }
//
// Per picture: the trees (rect x / width and the middle of the trunk's foot,
// px), the rows they span (top to the feet), how much of a tree's height its
// leaves take from the top (`crown`), half the width of the trunk's foot
// (`footHalf`: it stands as low as the ground under either end of it, and a turned
// tree sinks by its lifted end, so that neither hangs in the air), whether stray backdrop
// pixels (bright green / cyan fringes round the crowns) are wiped out, and
// how much bigger its trees are drawn than its px (trees_mid.png is
// exported MID_SHEET_SCALE times smaller than the art the rows were sized
// for — 682 px tall instead of 724 — to stay within a 2048 px texture).
//
const MID_SHEET_SCALE = 724 / 682
const SHEETS = {
  [TREE_SHEET.FAR]: {
    url: 'forest/compact/trees_far.webp',
    top: 40,
    foot: 660,
    crown: 0.6,
    footHalf: 40,
    scale: 1,
    wipeFringe: true,
    trees: [
      { x: 15, w: 314, footX: 193 },
      { x: 341, w: 202, footX: 433.5 },
      { x: 553, w: 356, footX: 737 },
      { x: 921, w: 187, footX: 1019.5 },
      { x: 1114, w: 310, footX: 1216 },
      { x: 1443, w: 217, footX: 1554 },
      { x: 1669, w: 296, footX: 1812.5 },
      { x: 1981, w: 180, footX: 2063 }
    ]
  },
  [TREE_SHEET.MID]: {
    url: 'forest/compact/trees_mid.webp',
    top: 27,
    foot: 623,
    crown: 0.6,
    footHalf: 40,
    scale: MID_SHEET_SCALE,
    wipeFringe: false,
    trees: [
      { x: 11, w: 275, footX: 161.5 },
      { x: 287, w: 202, footX: 384 },
      { x: 494, w: 312, footX: 640 },
      { x: 807, w: 212, footX: 911 },
      { x: 1023, w: 289, footX: 1135.5 },
      { x: 1323, w: 237, footX: 1443 },
      { x: 1568, w: 199, footX: 1668 },
      { x: 1774, w: 267, footX: 1877 }
    ]
  },
  [TREE_SHEET.BIG]: {
    url: 'forest/compact/trees_big.webp',
    top: 9,
    foot: 822,
    crown: 0.52,
    footHalf: 146,
    wipeFringe: false,
    trees: [
      { x: 8, w: 461, footX: 230.5 },
      { x: 469, w: 380, footX: 684 },
      { x: 862, w: 524, footX: 1127 },
      { x: 1397, w: 456, footX: 1620 }
    ]
  },
  [TREE_SHEET.DRY]: {
    url: 'forest/compact/trees_dry.webp',
    top: 46,
    foot: 664,
    footHalf: 40,
    wipeFringe: false,
    trees: [
      { x: 30, w: 262, footX: 170.5 },
      { x: 318, w: 197, footX: 407 },
      { x: 536, w: 300, footX: 679 },
      { x: 854, w: 224, footX: 966 },
      { x: 1108, w: 278, footX: 1205 },
      { x: 1402, w: 250, footX: 1531.5 },
      { x: 1672, w: 202, footX: 1769.5 },
      { x: 1894, w: 250, footX: 1991 }
    ]
  }
}
//
// The kinds whose trees come from a sheet of their own, whatever the row's.
//
const OWN_SHEETS = { [KIND.GIANT]: TREE_SHEET.BIG, [KIND.DEAD]: TREE_SHEET.DRY }
//
// Where birds sit on each sheet's trees, in the trees' order: the tops of their bare branches (px).
//
const PERCHES = {
  [TREE_SHEET.FAR]: [
    [[220, 400], [160, 309], [250, 263]],
    [[470, 298], [457, 164]],
    [[700, 334], [682, 317], [805, 273]],
    [[992, 308], [1047, 113]],
    [[1245, 368], [1285, 247]],
    [[1586, 319], [1525, 202], [1592, 169]],
    [[1840, 342], [1865, 328]],
    [[2082, 325], [2102, 206]]
  ],
  [TREE_SHEET.MID]: [
    [[187, 240], [207, 224], [127, 283]],
    [[418, 240], [366, 201], [358, 309], [410, 365]],
    [[595, 274], [677, 313]],
    [[879, 255], [938, 325]],
    [[1181, 355], [1164, 367], [1195, 210]],
    [[1400, 266], [1482, 285]],
    [[1697, 344], [1637, 365], [1687, 250]],
    [[1925, 366], [1905, 381], [1937, 267]]
  ],
  [TREE_SHEET.BIG]: [
    [[110, 359], [135, 362], [335, 395], [355, 312], [374, 302]],
    [[550, 365], [735, 334], [745, 327]],
    [[1235, 428], [1255, 417], [1245, 270], [1260, 260]],
    [[1660, 422], [1680, 408], [1530, 270]]
  ],
  [TREE_SHEET.DRY]: [
    [[90, 274], [232, 215], [236, 135]],
    [[362, 315], [452, 372], [452, 224], [362, 193]],
    [[602, 277], [748, 308], [765, 208], [608, 174]],
    [[908, 265], [1026, 226], [1016, 322], [908, 160]],
    [[1146, 287], [1318, 335], [1296, 182], [1160, 217]],
    [[1452, 264], [1592, 286], [1456, 204], [1604, 199]],
    [[1716, 370], [1822, 225], [1716, 242]],
    [[1962, 265], [2078, 357], [2082, 161], [2084, 246], [1938, 188]]
  ]
}
//
// A perch is lost when another tree of the row, drawn later, stands over it, or this high over it (picture px).
//
const PERCH_CLEAR = [0, 14, 28]
const PERCH_SOLID = 8
const TRUNK_SOLID_ALPHA = 128
//
// A fringe pixel's green or blue channel beats its red one by at least this
// much (the trees' own grey-green stays well under it).
//
const FRINGE_EXCESS = 45
const MIRROR_SHARE = 0.5
//
// Each kind's trees of the sheet (all, where none are named): young ones have slim trunks.
//
const FITS = { [KIND.YOUNG]: [1, 3, 5, 6], [KIND.LEANING]: [1, 4, 5, 7] }
//
// Dead wood: which share of the usual and the leaning trees has a dry branch or two on the trunk, how high (of the tree) and how
// long and thick (of its height; forest-dry-branch.js), how far `apart` from another. Only where the trunk is plain: no farther to its edge than `trunk` of its
// height, and only into free air: a branch that would run into the tree's own leaves, another tree or another such branch is laid out
// anew, `tries` times at most. The sheets' contours are `line` px wide.
//
const DRY = { share: 0.6, most: 2, tries: 10, from: 0.2, range: 0.24, len: [0.09, 0.17], thick: 0.015, apart: 0.05, out: 1.05, sway: 0.3, trunk: 0.055, line: 2 }
//
// Bare branches of two trees in one row must not run through each other: a leafless tree moves to the nearest place, up to `reach` of the
// row's step away, where no more than `free` of it lies over the others; where none is, it is left out. It looks every `step` px.
//
const CLEAR = { reach: 1.6, free: 0.03, step: 9 }
//
// What is solid of a tree's picture, by cells this big (px).
//
const CELL = 6
//
// A tree's tint: one of the colours, laid over it this strong. A perch this near the view's top (px) is no use.
//
const TINT = [0.05, 0.26]
const PERCH_UNDER_TOP = 24
//
// The kinds' own sheets are painted in the near rows' tones: in a paler row a veil of its air (cfg `veil`), this strong, brings their
// trees to its own.
//
const VEIL = 0.6
const ROOM = 4
//
// A tree's rect may hold bits of its neighbours: only its own figure is
// kept — the biggest 8-connected piece of pixels at least TREE_SOLID_ALPHA
// opaque, grown TREE_FRINGE_PX px into its soft edge — everything else in
// the rect is cleared (once per page).
//
const TREE_SOLID_ALPHA = 24
const TREE_FRINGE_PX = 2
const RGBA = 4
//
// Each picture's trees ready to draw once it has loaded: each cut out of
// the image (or of a copy with its backdrop fringes wiped out) on its own
// canvas.
//
const pictures = Object.fromEntries(Object.entries(SHEETS).map(([id, sheet]) => [id, lazyPicture(sheet.url, img => treesOf(img, sheet), true)]))
const ready = {}
const masks = new WeakMap()

/**
 * Waits for every tree picture (once per page).
 * @returns {Promise<void>}
 */
export async function loadForestPictureTrees() {
  await Promise.all(Object.entries(pictures).map(async ([id, picture]) => { ready[id] ??= await pictureOf(picture) }))
}

/**
 * Lets every tree picture go (a level that never draws them is running);
 * loadForestPictureTrees loads them again.
 */
export function releaseForestPictureTrees() {
  Object.entries(pictures).forEach(([id, picture]) => {
    forgetPicture(picture)
    delete ready[id]
  })
}

/**
 * Draws a row's trees as planned, their feet on the row's ground, the first ones behind the rest. Draws nothing until
 * loadForestPictureTrees() has resolved.
 * @param {CanvasRenderingContext2D} ctx - The row's canvas (world coordinates, moved by whole px only)
 * @param {string} sheetId - TREE_SHEET.*
 * @param {Array<Object>} trees - The trees and their shapes (forest-tree-plan.js, plan())
 * @param {Object} at
 * @param {(x: number) => number} at.baseAt - Y of the feet by X
 * @param {number} at.scale - World px per picture px
 * @param {number} at.step - About how far apart they stand (px)
 * @param {number} at.top - Y over which nothing is seen: what is higher is not drawn
 * @param {() => number} at.rng - Random in [0, 1)
 * @returns {{perches: Array<Array<{x: number, y: number}>>, crowns: Array<{x1: number, y1: number, x2: number, y2: number}>, seats: Array<{x: number, y: number}>}} Tree by tree where birds may sit, the boxes of the crowns, and where the dead branches on the trunks are
 */
export function drawForestPictureTrees(ctx, sheetId, trees, { baseAt, scale, step, top, rng }) {
  if (!Object.keys(SHEETS).every(id => ready[id])) return { perches: [], crowns: [], seats: [] }
  const rounds = {}
  const brush = document.createElement('canvas')
  const planned = trees.map(shape => standing(shape, sheetId, rounds, Math.round(shape.x), baseAt, scale, rng))
  const placed = planned.filter(({ kind }) => kind !== KIND.DEAD)
  planned.forEach(own => own.kind === KIND.DEAD && findRoom(own, placed, step, baseAt) && placed.push(own))
  const stood = planned.filter(own => placed.includes(own))
  const branches = []
  stood.forEach(own => paintTree(ctx, brush, own, sheetId, top, { trees: stood, branches }))
  brush.width = 0
  brush.height = 0
  return {
    perches: stood.map((own, i) => perchesOf(own, stood.slice(i + 1), top)),
    crowns: stood.filter(({ kind }) => kind !== KIND.DEAD).map(crownOf),
    seats: stood.flatMap(({ seats }) => seats)
  }
}
//
// A planned tree with its picture: one of those that fit its kind, each once a round. One of a kind's own sheet is drawn
// at its height among the row's (`usual`: the row's trees'). `s`: px a picture px, `sx`: the same, under 0 when mirrored;
// `sink`: how deep its foot goes for its lifted end to be in the ground.
//
function standing(shape, rowSheetId, rounds, x, baseAt, scale, rng) {
  const sheetId = OWN_SHEETS[shape.kind] ?? rowSheetId
  const sheet = SHEETS[sheetId]
  const rowSheet = SHEETS[rowSheetId]
  const fits = FITS[shape.kind] ?? sheet.trees.map((_, i) => i)
  rounds[shape.kind]?.length || (rounds[shape.kind] = shuffledCopy(fits, rng))
  const index = rounds[shape.kind].pop()
  const h = sheet.foot - sheet.top
  const usual = (rowSheet.foot - rowSheet.top) * rowSheet.scale * scale
  const s = usual / h * shape.tall
  const sx = s * (rng() < MIRROR_SHARE ? -1 : 1)
  const cos = Math.cos(shape.turn)
  const sin = Math.sin(shape.turn)
  const half = sheet.footHalf * s
  return { ...shape, rng, sheetId, index, tree: sheet.trees[index], picture: ready[sheetId][index], x, y: footY(baseAt, x, half), half, s, sx, cos, sin, sink: half * Math.abs(sin), h, height: usual * shape.tall, seats: [] }
}
//
// A broad foot stands as low as the lowest ground under it.
//
function footY(baseAt, x, half) {
  return Math.round(Math.max(baseAt(x - half), baseAt(x), baseAt(x + half)))
}
//
// Moves a leafless tree to the nearest place free of the others; false: there is none.
//
function findRoom(own, others, step, baseAt) {
  const { x } = own
  for (let off = 0; off <= step * CLEAR.reach; off += CLEAR.step) {
    for (const side of [1, -1]) {
      own.x = x + Math.round(off) * side
      own.y = footY(baseAt, own.x, own.half)
      if (isClear(own, others)) return true
    }
  }
  return false
}
function isClear(own, others) {
  const { x1, x2 } = spanOf(own)
  const near = others.filter(other => {
    const span = spanOf(other)
    return span.x1 < x2 && span.x2 > x1
  })
  if (!near.length) return true
  const { solid } = maskOf(own.picture)
  let most = solid.length * CLEAR.free
  return solid.every(({ col, row }) => {
    const at = placeOf(own, own.tree.x + col, own.h - row)
    near.some(other => isWoodAt(other, at.x, at.y)) && most--
    return most >= 0
  })
}
function spanOf(own) {
  const box = boxOf(own, 0, own.h)
  return { x1: own.x + box.x1, x2: own.x + box.x2 }
}
//
// Where a place of a tree's picture is in its row: `aside` picture px from the foot's middle, `up` over the foot (as {x, up} from where
// the tree stands).
//
function turned({ s, sx, cos, sin, sink }, aside, up) {
  return { x: aside * sx * cos + up * s * sin, up: up * s * cos - aside * sx * sin - sink }
}
//
// The box of a tree's part between two heights of its picture (px from where it stands).
//
function boxOf(own, low, high) {
  const { tree } = own
  const corners = [tree.x, tree.x + tree.w].flatMap(column => [low, high].map(up => turned(own, column - tree.footX, up)))
  const xs = corners.map(({ x }) => x)
  return { x1: Math.min(...xs), x2: Math.max(...xs), top: Math.max(...corners.map(({ up }) => up)) }
}
//
// One tree, painted on a canvas of its own size (the tint goes over it alone), then laid in the row.
//
function paintTree(ctx, brush, own, sheetId, top, wood) {
  const { x, y, h, height } = own
  const box = boxOf(own, 0, h)
  const seen = Math.min(Math.ceil(box.top), Math.ceil(y - top))
  if (seen <= 0) return
  const reach = Math.ceil(Math.max(-box.x1, box.x2) + height * DRY.len[1]) + ROOM
  brush.width = reach * 2
  brush.height = seen
  const own2d = brush.getContext('2d')
  own2d.imageSmoothingQuality = 'high'
  own2d.translate(reach, seen + own.sink)
  own2d.rotate(own.turn)
  paintPicture(own2d, own, wood)
  own2d.setTransform(1, 0, 0, 1, 0, 0)
  own2d.globalCompositeOperation = 'source-atop'
  const veil = own.sheetId !== sheetId && CFG.visual.forest.backTrees.veil[sheetId]
  if (veil) {
    own2d.globalAlpha = VEIL
    own2d.fillStyle = veil
    own2d.fillRect(0, 0, brush.width, brush.height)
  }
  own2d.globalAlpha = between(TINT, own.rng)
  const tints = CFG.visual.forest.backTrees.tints
  own2d.fillStyle = tints[Math.floor(own.rng() * tints.length)]
  own2d.fillRect(0, 0, brush.width, brush.height)
  ctx.drawImage(brush, x - reach, y - seen)
}
//
// The tree's picture, and dead branches on some. Its foot is cut off level by the brush's end.
//
function paintPicture(ctx, own, wood) {
  const { tree, picture, h, s, sx, kind } = own
  ctx.save()
  ctx.scale(sx, s)
  ctx.drawImage(picture, tree.x - tree.footX, -h)
  ctx.restore()
  const isDry = kind === KIND.USUAL || kind === KIND.LEANING
  isDry && own.rng() < DRY.share && paintDryBranches(ctx, own, wood)
}
//
// Dead branches low on a trunk, each noted in the row's `branches` (points in the row), a bird's place on it in the tree's `seats`.
//
function paintDryBranches(ctx, own, { trees, branches }) {
  const { wood, woodEdge } = CFG.visual.forest.backTrees
  const colors = { wood: wood[own.sheetId], edge: woodEdge[own.sheetId] }
  let left = 1 + Math.floor(own.rng() * DRY.most)
  for (let i = 0; i < DRY.tries && left; i++) {
    const branch = DryBranch.layOut(planBranch(own))
    if (!branch) continue
    const points = branch.points.map(({ x, y }) => rowPlace(own, x, y))
    if (!isFree(points, trees, branches, own.height * DRY.apart)) continue
    DryBranch.paint(ctx, branch, colors)
    branches.push(...points)
    own.seats.push(rowPlace(own, branch.seat.x, branch.seat.y))
    left--
  }
}
function planBranch(own) {
  const side = own.rng() < 0.5 ? -1 : 1
  return {
    edgeAt: y => trunkEdgeAt(own, -y, side),
    y: -(DRY.from + own.rng() * DRY.range) * own.height,
    angle: side * (DRY.out + (own.rng() - 0.5) * DRY.sway),
    len: between(DRY.len, own.rng) * own.height,
    thick: own.height * DRY.thick,
    line: DRY.line * own.s,
    rng: own.rng
  }
}
//
// Where a point of a tree not yet turned (px from its foot, Y down) is in the row.
//
function rowPlace(own, x, y) {
  const at = turned(own, x / own.sx, -y / own.s)
  return { x: own.x + at.x, y: own.y - at.up }
}
function isFree(points, trees, branches, apart) {
  return !points.some(({ x, y }) => trees.some(tree => isWoodAt(tree, x, y)) || branches.some(at => Math.hypot(at.x - x, at.y - y) < apart))
}
//
// How far aside of its foot the trunk's edge of a tree not turned is `up` px over it (side -1: the left one; null: no plain trunk there).
//
function trunkEdgeAt(own, up, side) {
  const { picture, tree, s, sx, h } = own
  const solid = picture.getContext('2d').getImageData(0, Math.floor(h - up / s), picture.width, 1).data
  const step = side * Math.sign(sx)
  const foot = Math.round(tree.footX - tree.x)
  const most = h * DRY.trunk
  let off = 0
  while (off <= most && solid[(foot + off * step) * RGBA + 3] >= TRUNK_SOLID_ALPHA) off++
  return off && off <= most ? off * step * sx : null
}
function between([least, most], rng) {
  return least + rng() * (most - least)
}
//
// A standing tree's perches, those on its dead branches too, which no later tree of its row hides.
//
function perchesOf(own, later, top) {
  if (own.kind === KIND.YOUNG) return []
  return PERCHES[own.sheetId][own.index]
    .map(([x, y]) => placeOf(own, x, SHEETS[own.sheetId].foot - y))
    .concat(own.seats)
    .filter(({ x, y }) => y > top + PERCH_UNDER_TOP && PERCH_CLEAR.every(up => !later.some(tree => isSolidAt(tree, x, y - up * own.s))))
}
//
// Where a place of the sheet is in the row: its column, `up` picture px over the foot.
//
function placeOf(own, column, up) {
  const at = turned(own, column - own.tree.footX, up)
  return { x: own.x + at.x, y: own.y - at.up }
}
function isSolidAt(own, px, py) {
  const { picture } = own
  const { col, row } = spotOf(own, px, py)
  if (col < 0 || row < 0 || col >= picture.width || row >= picture.height) return false
  return picture.getContext('2d').getImageData(col, row, 1, 1).data[RGBA - 1] >= PERCH_SOLID
}
//
// The same by the picture's cells: rougher and far quicker.
//
function isWoodAt(own, px, py) {
  const { col, row } = spotOf(own, px, py)
  const { cells, across } = maskOf(own.picture)
  return col >= 0 && col < own.picture.width && row >= 0 && cells[Math.floor(row / CELL) * across + Math.floor(col / CELL)] === 1
}
//
// Which px of a tree's picture lies at a place of the row.
//
function spotOf({ tree, x, y, s, sx, cos, sin, sink, h }, px, py) {
  const across = px - x
  const up = y - py + sink
  return {
    col: Math.floor((across * cos - up * sin) / sx + tree.footX - tree.x),
    row: Math.floor(h - (across * sin + up * cos) / s)
  }
}
function crownOf(own) {
  const { x, y, h } = own
  const low = h * (1 - SHEETS[own.sheetId].crown)
  const box = boxOf(own, low, h)
  return { x1: x + box.x1, y1: y - box.top, x2: x + box.x2, y2: y - low * own.s * own.cos }
}
//
// Each tree of a picture cut out on its own canvas, its neighbours' bits
// cleared (indexed as the sheet's trees).
//
//
// A sheet's trees cut out of it (its fringe wiped first where it has one:
// that copy of the whole sheet is given back once they are cut).
//
function treesOf(img, sheet) {
  if (!sheet.wipeFringe) return isolateTrees(img, sheet)
  const wiped = wipeFringe(img)
  const trees = isolateTrees(wiped, sheet)
  wiped.width = 0
  wiped.height = 0
  return trees
}
function isolateTrees(picture, sheet) {
  return sheet.trees.map(tree => isolateTree(picture, tree, sheet))
}
function isolateTree(picture, tree, sheet) {
  const w = tree.w
  const h = sheet.foot - sheet.top
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(picture, tree.x, sheet.top, w, h, 0, 0, w, h)
  const data = ctx.getImageData(0, 0, w, h)
  const keep = biggestPiece(data.data, w, h)
  for (let g = 0; g < TREE_FRINGE_PX; g++) growInto(keep, data.data, w, h)
  for (let i = 0; i < w * h; i++) keep[i] || (data.data[i * RGBA + 3] = 0)
  ctx.putImageData(data, 0, 0)
  return canvas
}
//
// Which cells of a picture have solid pixels: all of them (1: solid), `across` in a row, and the solid ones' middles.
//
// Worked out once a picture, when first asked for: on a later visit the cut trees come out of the browser's store, not from the sheet.
//
function maskOf(picture) {
  const known = masks.get(picture)
  if (known) return known
  const { width: w, height: h } = picture
  const px = picture.getContext('2d').getImageData(0, 0, w, h).data
  const across = Math.ceil(w / CELL)
  const cells = new Uint8Array(across * Math.ceil(h / CELL))
  for (let i = 0; i < w * h; i++) {
    if (px[i * RGBA + 3] < TRUNK_SOLID_ALPHA) continue
    const x = i % w
    cells[Math.floor((i - x) / w / CELL) * across + Math.floor(x / CELL)] = 1
  }
  const solid = []
  cells.forEach((is, i) => is && solid.push({ col: (i % across + 0.5) * CELL, row: (Math.floor(i / across) + 0.5) * CELL }))
  const mask = { cells, across, solid }
  masks.set(picture, mask)
  return mask
}
//
// The biggest 8-connected piece of solid pixels, as a mask.
//
function biggestPiece(px, w, h) {
  const label = new Int32Array(w * h).fill(-1)
  const stack = []
  let best = -1
  let bestSize = 0
  let next = 0
  for (let start = 0; start < w * h; start++) {
    if (label[start] >= 0 || px[start * RGBA + 3] < TREE_SOLID_ALPHA) continue
    const id = next++
    let size = 0
    label[start] = id
    stack.push(start)
    while (stack.length) {
      const i = stack.pop()
      size++
      const x = i % w
      const y = (i - x) / w
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx
          const ny = y + dy
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue
          const n = ny * w + nx
          if (label[n] >= 0 || px[n * RGBA + 3] < TREE_SOLID_ALPHA) continue
          label[n] = id
          stack.push(n)
        }
      }
    }
    size > bestSize && (best = id, bestSize = size)
  }
  const keep = new Uint8Array(w * h)
  for (let i = 0; i < w * h; i++) label[i] === best && (keep[i] = 1)
  return keep
}
//
// Grows a mask by one pixel into any pixel with some alpha (the soft edge).
//
function growInto(keep, px, w, h) {
  const add = []
  for (let i = 0; i < w * h; i++) {
    if (keep[i] || px[i * RGBA + 3] === 0) continue
    const x = i % w
    const near = (x > 0 && keep[i - 1]) || (x < w - 1 && keep[i + 1]) || (i >= w && keep[i - w]) || (i < w * (h - 1) && keep[i + w])
    near && add.push(i)
  }
  add.forEach(i => { keep[i] = 1 })
}
//
// Copy of a picture without its backdrop fringes (one pixel read of the
// loaded image, never of a drawn GPU canvas).
//
function wipeFringe(img) {
  const canvas = document.createElement('canvas')
  canvas.width = img.width
  canvas.height = img.height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(img, 0, 0)
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const px = data.data
  for (let i = 0; i < px.length; i += 4) {
    Math.max(px[i + 1], px[i + 2]) - px[i] >= FRINGE_EXCESS && (px[i + 3] = 0)
  }
  ctx.putImageData(data, 0, 0)
  return canvas
}
