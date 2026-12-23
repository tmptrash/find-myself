import { FOREST_LAYER_GRADE, applyForestLayerGradeToCanvas } from './forest-parallax-grain.js'
import { forestFilmGrainBlockPxForTier } from './forest-pixel-density.js'
import { lazyPicture, pictureOf, pictureFringeAlpha } from './forest-picture.js'
import { loadForestGroundElements } from './forest-ground-element.js'
//
// Stones of forest level 0, cut from assets/forest/stones.png (its stray
// backdrop fringe wiped). Bare stones lie on the lake's bed; mossy ones and
// the ones with plants stand on the ground. The sheet's row of rectangular dry-stone wall pieces
// is not used. The sheet loads once first asked for (lazyPicture) and is cut
// once per page; sprites are baked per live k.
//
const URL = 'forest/compact/stones.webp'
//
// Each stone is cut from its rect plus CROP_PAD; what touches that crop's
// border, apart from the stone itself (the biggest piece), belongs to a
// neighbour and is dropped. A pixel is solid from SOLID_SHARE of opacity on.
//
const CROP_PAD = 2
const SOLID_SHARE = 0.5
export const STONE_KIND = { BARE: 'bare', MOSSY: 'mossy' }
//
// The stones on the sheet (px), left to right, row by row (the lake's
// lists below and its island, forest-island-stones.js, pick them by their index here).
//
const STONES = [
  { x: 12, y: 6, w: 379, h: 228, kind: STONE_KIND.MOSSY },
  { x: 401, y: 39, w: 334, h: 195, kind: STONE_KIND.MOSSY },
  { x: 746, y: 9, w: 338, h: 225, kind: STONE_KIND.MOSSY },
  { x: 1094, y: 10, w: 316, h: 223, kind: STONE_KIND.MOSSY },
  { x: 1417, y: 6, w: 295, h: 228, kind: STONE_KIND.MOSSY },
  { x: 1722, y: 13, w: 399, h: 221, kind: STONE_KIND.MOSSY },
  { x: 14, y: 243, w: 365, h: 146, kind: STONE_KIND.MOSSY },
  { x: 392, y: 243, w: 307, h: 145, kind: STONE_KIND.MOSSY },
  { x: 714, y: 245, w: 315, h: 144, kind: STONE_KIND.MOSSY },
  { x: 1050, y: 246, w: 338, h: 144, kind: STONE_KIND.BARE },
  { x: 1917, y: 253, w: 243, h: 137, kind: STONE_KIND.MOSSY },
  { x: 1405, y: 252, w: 254, h: 139, kind: STONE_KIND.MOSSY },
  { x: 1677, y: 250, w: 224, h: 141, kind: STONE_KIND.MOSSY },
  { x: 14, y: 399, w: 376, h: 116, kind: STONE_KIND.MOSSY },
  { x: 400, y: 402, w: 351, h: 116, kind: STONE_KIND.MOSSY },
  { x: 751, y: 407, w: 337, h: 111, kind: STONE_KIND.MOSSY },
  { x: 1111, y: 402, w: 320, h: 121, kind: STONE_KIND.MOSSY },
  { x: 1434, y: 420, w: 231, h: 97, kind: STONE_KIND.MOSSY },
  { x: 1681, y: 422, w: 186, h: 96, kind: STONE_KIND.MOSSY },
  { x: 1881, y: 403, w: 278, h: 117, kind: STONE_KIND.MOSSY },
  { x: 13, y: 693, w: 31, h: 20, kind: STONE_KIND.BARE },
  { x: 51, y: 687, w: 43, h: 26, kind: STONE_KIND.BARE },
  { x: 105, y: 674, w: 68, h: 40, kind: STONE_KIND.BARE },
  { x: 186, y: 654, w: 97, h: 60, kind: STONE_KIND.BARE },
  { x: 299, y: 655, w: 93, h: 59, kind: STONE_KIND.BARE },
  { x: 403, y: 638, w: 118, h: 76, kind: STONE_KIND.BARE },
  { x: 531, y: 651, w: 129, h: 63, kind: STONE_KIND.BARE },
  { x: 673, y: 638, w: 134, h: 76, kind: STONE_KIND.BARE },
  { x: 818, y: 655, w: 106, h: 58, kind: STONE_KIND.BARE },
  { x: 937, y: 632, w: 131, h: 82, kind: STONE_KIND.BARE },
  { x: 1079, y: 628, w: 117, h: 85, kind: STONE_KIND.BARE },
  { x: 1208, y: 642, w: 106, h: 71, kind: STONE_KIND.BARE },
  { x: 1324, y: 660, w: 81, h: 53, kind: STONE_KIND.BARE },
  { x: 1415, y: 690, w: 37, h: 23, kind: STONE_KIND.BARE },
  { x: 1465, y: 628, w: 136, h: 85, kind: STONE_KIND.BARE },
  { x: 1617, y: 622, w: 151, h: 91, kind: STONE_KIND.BARE },
  { x: 1786, y: 619, w: 196, h: 94, kind: STONE_KIND.BARE },
  { x: 1996, y: 628, w: 163, h: 85, kind: STONE_KIND.BARE }
]
//
// World px per sheet px: ground stones (a little random per stone) and the
// stones in the lake.
//
const GROUND_SCALE = 0.34
const GROUND_SCALE_JITTER = 0.15
const LAKE_SCALE = 0.3
//
// Stones lying on the lake bed (seen through the water): stone, where along
// the open water (0 = island shore, 1 = tree side; over 1: under the tree
// side's undercut bank) and how far down the bed face (0 = far rim, 1 =
// front edge). Few, with bare sand between: the bed is sand, not a heap of
// stones. The middle ones first, then the left end's and the right one's
// (each from its farthest stone to its nearest: a nearer one is drawn over
// a farther).
//
const LAKE_BED = [
  { id: 23, t: 0.55, depth: 0.75 },
  { id: 33, t: 0.5, depth: 0.9 },
  { id: 24, t: 0.3, depth: 0.7 },
  { id: 20, t: 0.15, depth: 0.85 },
  { id: 22, t: 0.11, depth: 0.95 },
  { id: 25, t: 0.25, depth: 0.95 },
  { id: 29, t: 0.91, depth: 0.9 },
  { id: 26, t: 1.1, depth: 0.95 },
  { id: 21, t: 0.96, depth: 0.98 }
]
const sheet = lazyPicture(URL, img => cutSheet(img, STONES), true)
let cuts = null

/**
 * Cuts the stones out of the sheet (once per page; waits for it to load) —
 * and the buried elements (bones, fossils...) out of theirs.
 * @returns {Promise<Array<{canvas: HTMLCanvasElement, kind: string}>|null>} Stones in
 *   sheet order at sheet size (null if the sheet failed to load)
 */
export async function loadForestStones() {
  if (cuts) return cuts
  const [stones] = await Promise.all([pictureOf(sheet), loadForestGroundElements()])
  cuts = stones
  return cuts
}

/**
 * The stones that stand on the ground (mossy ones and the ones with
 * plants), cut at sheet size; empty until loadForestStones() has
 * resolved.
 * @returns {Array<{canvas: HTMLCanvasElement, kind: string}>}
 */
export function forestGroundStones() {
  return (cuts ?? []).filter(s => s.kind !== STONE_KIND.BARE)
}

/**
 * The bare stones (no moss, no plants), cut at sheet size — the source of
 * the small pebbles on the ground; empty until loadForestStones() has
 * resolved.
 * @returns {Array<{canvas: HTMLCanvasElement, kind: string}>}
 */
export function forestBareStones() {
  return (cuts ?? []).filter(s => s.kind === STONE_KIND.BARE)
}

/**
 * One stone of the sheet, cut at sheet size; null until loadForestStones()
 * has resolved.
 * @param {number} id - Its index on the sheet (STONES)
 * @returns {HTMLCanvasElement|null}
 */
export function forestStone(id) {
  return cuts?.[id]?.canvas ?? null
}

/**
 * The world px per sheet px of a ground stone before its random tweak.
 * @returns {number}
 */
export function forestGroundStoneScale() {
  return GROUND_SCALE
}

/**
 * One ground stone at world size (its sheet size times the ground scale and
 * a random tweak), graded and grained like the forest's baked material.
 * @param {{canvas: HTMLCanvasElement}} stone - A cut stone
 * @param {() => number} rng - Random in [0, 1)
 * @param {number} seed - Grain seed
 * @param {number} [sizeMul=1] - Extra size factor
 * @returns {HTMLCanvasElement}
 */
export function bakeForestGroundStone(stone, rng, seed, sizeMul = 1) {
  const scale = GROUND_SCALE * sizeMul * (1 + (rng() * 2 - 1) * GROUND_SCALE_JITTER)
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(stone.canvas.width * scale))
  canvas.height = Math.max(1, Math.round(stone.canvas.height * scale))
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(stone.canvas, 0, 0, canvas.width, canvas.height)
  applyForestLayerGradeToCanvas(canvas, {
    ...FOREST_LAYER_GRADE.material,
    grainBlockSize: forestFilmGrainBlockPxForTier('gameplay')
  }, seed)
  return canvas
}

/**
 * The stones lying on the lake bed, for Lake.create's bedStones (ungrained:
 * the bed bake grains them with the bed); empty until loadForestStones()
 * has resolved.
 * @returns {Array<{t: number, depth: number, canvas: HTMLCanvasElement, w: number, h: number}>}
 */
export function forestLakeBedStones() {
  if (!cuts) return []
  return LAKE_BED.map(spot => {
    const canvas = cuts[spot.id].canvas
    return { t: spot.t, depth: spot.depth, canvas, w: canvas.width * LAKE_SCALE, h: canvas.height * LAKE_SCALE }
  })
}

//
// Every stone of a sheet cut out onto its own canvas, its backdrop fringe
// wiped (one pixel read of the loaded image, never of a drawn GPU canvas).
//
function cutSheet(img, rects) {
  const canvas = document.createElement('canvas')
  canvas.width = img.width
  canvas.height = img.height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(img, 0, 0)
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data
  const w = canvas.width
  const h = canvas.height
  canvas.width = 0
  canvas.height = 0
  return rects.map(rect => ({ canvas: cutStone(data, w, h, rect), kind: rect.kind }))
}
//
// One stone: its crop's pixels keyed, the stone's pieces kept (the biggest
// and every one clear of the crop border) with their soft edges.
//
function cutStone(data, sheetW, sheetH, rect) {
  const x0 = Math.max(0, rect.x - CROP_PAD)
  const y0 = Math.max(0, rect.y - CROP_PAD)
  const w = Math.min(sheetW, rect.x + rect.w + CROP_PAD) - x0
  const h = Math.min(sheetH, rect.y + rect.h + CROP_PAD) - y0
  const alpha = new Float32Array(w * h)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) alpha[y * w + x] = pictureFringeAlpha(data, ((y0 + y) * sheetW + x0 + x) * 4)
  }
  const kept = keptPieces(alpha, w, h)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  const out = ctx.createImageData(w, h)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x
      if (!kept[i]) continue
      const src = ((y0 + y) * sheetW + x0 + x) * 4
      out.data[i * 4] = data[src]
      out.data[i * 4 + 1] = data[src + 1]
      out.data[i * 4 + 2] = data[src + 2]
      out.data[i * 4 + 3] = Math.round(alpha[i] * 255)
    }
  }
  ctx.putImageData(out, 0, 0)
  return canvas
}
//
// Which crop pixels belong to the stone: solid pixels are grouped into
// 8-connected pieces; the biggest piece and the pieces clear of the border
// are kept, plus the soft pixels next to a kept one.
//
function keptPieces(alpha, w, h) {
  const label = new Int32Array(w * h).fill(-1)
  const pieces = []
  const stack = []
  for (let start = 0; start < w * h; start++) {
    if (label[start] >= 0 || alpha[start] < SOLID_SHARE) continue
    const piece = { size: 0, border: false }
    const id = pieces.push(piece) - 1
    label[start] = id
    stack.push(start)
    while (stack.length) {
      const i = stack.pop()
      const x = i % w
      const y = (i - x) / w
      piece.size++
      piece.border ||= x === 0 || y === 0 || x === w - 1 || y === h - 1
      forNeighbours(x, y, w, h, n => {
        if (label[n] >= 0 || alpha[n] < SOLID_SHARE) return
        label[n] = id
        stack.push(n)
      })
    }
  }
  const biggest = pieces.reduce((best, p, id) => (p.size > (pieces[best]?.size ?? -1) ? id : best), -1)
  const keepPiece = pieces.map((p, id) => id === biggest || !p.border)
  const kept = new Uint8Array(w * h)
  for (let i = 0; i < w * h; i++) label[i] >= 0 && keepPiece[label[i]] && (kept[i] = 1)
  for (let i = 0; i < w * h; i++) {
    if (kept[i] || label[i] >= 0 || alpha[i] <= 0) continue
    const x = i % w
    forNeighbours(x, (i - x) / w, w, h, n => { label[n] >= 0 && keepPiece[label[n]] && (kept[i] = 2) })
  }
  return kept
}
//
// Calls fn with the index of each of the 8 neighbours of (x, y) in a w x h grid.
//
function forNeighbours(x, y, w, h, fn) {
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx
      const ny = y + dy
      if ((dx || dy) && nx >= 0 && ny >= 0 && nx < w && ny < h) fn(ny * w + nx)
    }
  }
}
