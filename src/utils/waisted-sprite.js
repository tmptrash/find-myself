//
// A sprite drawn narrower in places: its rows, each as wide as it is told to be, as one mesh of its picture (the hero in the
// grip of the eye-flower's vines). Its height stays as it is. Its points are made once and used again.
// Each row is cut into COLUMNS: a row whose sides lean is no rectangle, and of two triangles alone its
// picture was torn along the contour.
//
const ROW = 1
const COLUMNS = 8
const PER_ROW = COLUMNS + 1
const INDICES_A_CELL = 6

/**
 * Creates the mesh of one such sprite.
 * @param {Object} k - Kaplay inst
 * @returns {Object} Waisted-sprite inst
 */
export function create(k) {
  return { k, pts: [], uv: [], indices: [] }
}

/**
 * Draws the sprite's upper part, upright about its middle.
 * @param {Object} inst - Waisted-sprite inst
 * @param {Object} cfg
 * @param {string} cfg.sprite - Sprite name
 * @param {number} cfg.x - World X of its middle
 * @param {number} cfg.y - World Y of its whole picture's middle
 * @param {number} cfg.size - The picture's side (world px)
 * @param {number} cfg.cut - How much of it is drawn, from its top (px)
 * @param {boolean} cfg.flipX - Mirrored
 * @param {number} cfg.opacity - 0 … 1
 * @param {(y: number) => number} cfg.widthAt - How wide it is (1: as it is) so many px under its middle
 */
export function onDraw(inst, { sprite, x, y, size, cut, flipX, opacity, widthAt }) {
  const frame = inst.k.getSprite(sprite)?.data?.frames[0]
  if (!frame) return
  const { q } = frame
  const rows = Math.ceil(cut / ROW)
  layRows(inst, rows)
  const left = flipX ? q.x + q.w : q.x
  const right = flipX ? q.x : q.x + q.w
  const half = size / 2
  for (let i = 0; i <= rows; i++) {
    const down = Math.min(cut, i * ROW)
    const reach = half * widthAt(down - half)
    const v = q.y + q.h * down / size
    for (let j = 0; j < PER_ROW; j++) {
      const across = j / COLUMNS
      inst.pts[i * PER_ROW + j].set(x + reach * (across * 2 - 1), y - half + down)
      inst.uv[i * PER_ROW + j].set(left + (right - left) * across, v)
    }
  }
  inst.k.drawPolygon({ pts: inst.pts, uv: inst.uv, indices: inst.indices, tex: frame.tex, opacity })
}
//
// As many points and triangles as the rows take.
//
function layRows({ k, pts, uv, indices }, rows) {
  if (indices.length === rows * COLUMNS * INDICES_A_CELL) return
  pts.length = 0
  uv.length = 0
  indices.length = 0
  for (let n = 0; n < (rows + 1) * PER_ROW; n++) {
    pts.push(k.vec2(0, 0))
    uv.push(k.vec2(0, 0))
  }
  for (let n = 0; n < rows * PER_ROW; n++) {
    const under = n + PER_ROW
    n % PER_ROW < COLUMNS && indices.push(n, n + 1, under, n + 1, under + 1, under)
  }
}
