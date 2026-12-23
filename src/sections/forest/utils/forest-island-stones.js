import { FOREST_LAYER_GRADE, applyForestLayerGradeToCanvas } from './forest-parallax-grain.js'
import { forestStone } from './forest-stones.js'
//
// The lake island's rock: a heap of the forest's own painted stones
// (forest-stones.js), the same ones that lie on the ground right of the tree.
// Low mossy slabs make its walkable crest, boulders stand behind them, small
// bare stones lie along its foot and go down into the water at its shore.
// They are laid from the farthest to the nearest.
//
// `id` is the stone on the sheet, `dx` its middle from the lake's left edge,
// `up` how high its top stands over the water, `w` its width (px), `flip` whether it is
// mirrored.
//
const HEAP = [
  { id: 2, dx: -300, up: 62, w: 130 },
  { id: 6, dx: -205, up: 50, w: 150 },
  { id: 0, dx: -112, up: 60, w: 150 },
  { id: 9, dx: -22, up: 47, w: 128 },
  { id: 13, dx: -275, up: 30, w: 150 },
  { id: 16, dx: -165, up: 29, w: 140 },
  { id: 14, dx: -62, up: 30, w: 142 },
  { id: 19, dx: 118, up: 29, w: 118, flip: true },
  { id: 15, dx: 42, up: 30, w: 138 },
  { id: 17, dx: 156, up: 26, w: 84 },
  { id: 27, dx: -232, up: 4, w: 48 },
  { id: 31, dx: -118, up: 6, w: 44 },
  { id: 25, dx: -8, up: 7, w: 44 },
  { id: 29, dx: 84, up: 7, w: 46 },
  { id: 22, dx: 114, up: 0, w: 28 },
  { id: 33, dx: 183, up: 8, w: 40 },
  { id: 21, dx: 214, up: -1, w: 22 }
]
const RGBA = 4
const SOLID_ALPHA = 128
const GRADE = { ...FOREST_LAYER_GRADE.material, grain: 0 }

/**
 * Lays the heap on a canvas of its own (ungrained: the island's bake grains
 * it) and measures its top.
 * @param {Object} cfg
 * @param {number} cfg.lakeX1 - The lake's left edge, world X
 * @param {number} cfg.waterY - Its surface, world Y
 * @param {{x1: number, y1: number, x2: number, y2: number}} cfg.bounds - The canvas's world extent
 * @returns {{canvas: HTMLCanvasElement, x: number, y: number, tops: Array<number>}} The heap, its canvas's place, and
 *   the world Y of its topmost pixel in each of its columns (Infinity: none)
 */
export function create({ lakeX1, waterY, bounds }) {
  const x = Math.floor(bounds.x1)
  const y = Math.floor(bounds.y1)
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(bounds.x2) - x
  canvas.height = Math.ceil(bounds.y2) - y
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.imageSmoothingQuality = 'high'
  ctx.translate(-x, -y)
  HEAP.forEach(spot => layStone(ctx, spot, lakeX1, waterY))
  applyForestLayerGradeToCanvas(canvas, GRADE)
  return { canvas, x, y, tops: topsOf(ctx, canvas, y) }
}

/**
 * The heap's top at a world X.
 * @param {{x: number, tops: Array<number>}} heap - create()'s
 * @param {number} x - World X
 * @returns {number} World Y (Infinity: no stone there)
 */
export function topAt(heap, x) {
  return heap.tops[Math.round(x) - heap.x] ?? Infinity
}
//
// One stone, its top where it is meant to stand.
//
function layStone(ctx, { id, dx, up, w, flip }, lakeX1, waterY) {
  const stone = forestStone(id)
  if (!stone) return
  ctx.save()
  ctx.translate(lakeX1 + dx, waterY - up)
  flip && ctx.scale(-1, 1)
  ctx.drawImage(stone, -w / 2, 0, w, w * stone.height / stone.width)
  ctx.restore()
}
//
// Each column's topmost solid pixel.
//
function topsOf(ctx, { width, height }, y) {
  const px = ctx.getImageData(0, 0, width, height).data
  return Array.from({ length: width }, (_, col) => {
    for (let row = 0; row < height; row++) {
      if (px[(row * width + col) * RGBA + 3] >= SOLID_ALPHA) return y + row
    }
    return Infinity
  })
}
