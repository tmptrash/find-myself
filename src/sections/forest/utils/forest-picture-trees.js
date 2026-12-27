import { shuffledCopy } from '../../../utils/helper.js'
import { forgetPicture, lazyPicture, pictureOf } from './forest-picture.js'
//
// Trees of forest level 0's parallax rows, cut from pictures: the far row
// from assets/forest/trees_far.png, the middle and near rows from
// assets/forest/trees_mid.png. Each row stands its trees on the ground line,
// each a little bigger or smaller and some mirrored so repeats do not read as
// copies; the row's baked canvas then gets its depth blur, grade and haze.
// The pictures load once first asked for (lazyPicture) and are prepared
// once per page.
//
export const TREE_SHEET = { FAR: 'far', MID: 'mid' }
//
// Per picture: the trees (rect x / width and the middle of the trunk's foot,
// px), the rows they span (top to the feet), whether stray backdrop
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
  }
}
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
  ]
}
//
// A perch is lost when another tree of the row, drawn later, stands over it, or this high over it (picture px).
//
const PERCH_CLEAR = [0, 14, 28]
const PERCH_SOLID = 8
//
// How much of a tree's height its leaves take, from the top.
//
const CROWN_SHARE = 0.6
//
// A fringe pixel's green or blue channel beats its red one by at least this
// much (the trees' own grey-green stays well under it).
//
const FRINGE_EXCESS = 45
//
// Per tree: its size varies this much around the row's scale, and this share
// of the trees is drawn mirrored.
//
const TREE_SCALE_JITTER = 0.08
const MIRROR_SHARE = 0.5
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
 * Draws a row's trees, their trunks' feet on the ground line: the picture's
 * trees in turn (each round in a new random order), each at a slightly
 * random size, some mirrored. Draws nothing until loadForestPictureTrees()
 * has resolved.
 * @param {CanvasRenderingContext2D} ctx - The row's canvas (world coordinates)
 * @param {string} sheetId - TREE_SHEET.*
 * @param {Array<number>} xs - World X of each tree's foot
 * @param {number} baseY - World Y of the feet
 * @param {number} scale - World px per picture px
 * @returns {{perches: Array<Array<{x: number, y: number}>>, crowns: Array<{x1: number, y1: number, x2: number, y2: number}>}} Tree by tree where birds may sit, and the boxes of the crowns
 */
export function drawForestPictureTrees(ctx, sheetId, xs, baseY, scale) {
  const trees = ready[sheetId]
  if (!trees) return { perches: [], crowns: [] }
  const sheet = SHEETS[sheetId]
  const h = sheet.foot - sheet.top
  let round = []
  const stood = xs.map(x => {
    round.length || (round = shuffledCopy(sheet.trees))
    const tree = round.pop()
    const s = scale * sheet.scale * (1 + (Math.random() * 2 - 1) * TREE_SCALE_JITTER)
    const mirror = Math.random() < MIRROR_SHARE ? -1 : 1
    ctx.save()
    ctx.imageSmoothingQuality = 'high'
    ctx.translate(x, baseY)
    ctx.scale(s * mirror, s)
    const index = sheet.trees.indexOf(tree)
    ctx.drawImage(trees[index], tree.x - tree.footX, -h, tree.w, h)
    ctx.restore()
    return { index, tree, picture: trees[index], x, y: baseY, s, mirror, h }
  })
  return {
    perches: stood.map((own, i) => perchesOf(own, sheetId, stood.slice(i + 1))),
    crowns: stood.map(crownOf)
  }
}
//
// A standing tree's perches no later one of its row hides.
//
function perchesOf(own, sheetId, later) {
  return PERCHES[sheetId][own.index]
    .map(([x, y]) => ({ x: own.x + (x - own.tree.footX) * own.s * own.mirror, y: own.y + (y - SHEETS[sheetId].foot) * own.s }))
    .filter(({ x, y }) => PERCH_CLEAR.every(up => !later.some(tree => isSolidAt(tree, x, y - up * own.s))))
}
function isSolidAt({ picture, tree, x, y, s, mirror, h }, px, py) {
  const col = Math.floor((px - x) / s * mirror + tree.footX - tree.x)
  const row = Math.floor((py - y) / s + h)
  if (col < 0 || row < 0 || col >= picture.width || row >= picture.height) return false
  return picture.getContext('2d').getImageData(col, row, 1, 1).data[RGBA - 1] >= PERCH_SOLID
}
function crownOf({ tree, x, y, s, mirror, h }) {
  const one = x + (tree.x - tree.footX) * s * mirror
  const other = one + tree.w * s * mirror
  return { x1: Math.min(one, other), y1: y - h * s, x2: Math.max(one, other), y2: y - h * s * (1 - CROWN_SHARE) }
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
