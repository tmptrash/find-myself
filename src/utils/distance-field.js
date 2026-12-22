//
// How far every point of a rect lies from a shape's edge, read off a grid:
// a chamfer distance (1 straight, DIAGONAL across a cell) spread over it in
// two passes, both out of the shape and into it, smooth between the cells.
// For bakes only.
//
const DIAGONAL = Math.SQRT2
const HALF = 0.5

/**
 * Measures the distances to a shape.
 * @param {Object} cfg
 * @param {number} cfg.x - The grid's left edge (world)
 * @param {number} cfg.y - The grid's top edge (world)
 * @param {number} cfg.cell - A cell's size (px)
 * @param {number} cfg.cols - Cells across
 * @param {number} cfg.rows - Cells down
 * @param {function(number, number): boolean} cfg.isIn - Whether the cell (column, row) lies in the shape
 * @returns {Object} Field inst for at()
 */
export function create(cfg) {
  const { cols, rows, isIn, cell } = cfg
  const out = new Float32Array(cols * rows)
  const into = new Float32Array(cols * rows)
  for (let i = 0; i < out.length; i++) {
    const inside = isIn(i % cols, Math.floor(i / cols))
    out[i] = inside ? 0 : Infinity
    into[i] = inside ? Infinity : 0
  }
  spread(out, cols, rows)
  spread(into, cols, rows)
  return { ...cfg, far: out.map((d, i) => (d - into[i]) * cell) }
}

/**
 * The distance at a point.
 * @param {Object} inst - Field inst
 * @param {number} x - World X
 * @param {number} y - World Y
 * @returns {number} Px from the shape, under 0 inside it
 */
export function at({ cols, rows, cell, far, x: left, y: top }, x, y) {
  const fx = Math.max(0, Math.min(cols - 1, (x - left) / cell - HALF))
  const fy = Math.max(0, Math.min(rows - 1, (y - top) / cell - HALF))
  const cx = Math.min(cols - 2, Math.floor(fx))
  const cy = Math.min(rows - 2, Math.floor(fy))
  const u = fx - cx
  const v = fy - cy
  const i = cy * cols + cx
  const over = far[i] + (far[i + 1] - far[i]) * u
  const under = far[i + cols] + (far[i + cols + 1] - far[i + cols]) * u
  return over + (under - over) * v
}

/**
 * Spreads distances (in cells) from the cells that hold 0 to all the others.
 * @param {Float32Array} far - 0 in the shape, Infinity elsewhere; filled in place
 * @param {number} cols - Cells across
 * @param {number} rows - Cells down
 */
export function spread(far, cols, rows) {
  for (let cy = 0; cy < rows; cy++) {
    for (let cx = 0; cx < cols; cx++) {
      const i = cy * cols + cx
      cx > 0 && (far[i] = Math.min(far[i], far[i - 1] + 1))
      cy > 0 && (far[i] = Math.min(far[i], far[i - cols] + 1))
      cx > 0 && cy > 0 && (far[i] = Math.min(far[i], far[i - cols - 1] + DIAGONAL))
      cx < cols - 1 && cy > 0 && (far[i] = Math.min(far[i], far[i - cols + 1] + DIAGONAL))
    }
  }
  for (let cy = rows - 1; cy >= 0; cy--) {
    for (let cx = cols - 1; cx >= 0; cx--) {
      const i = cy * cols + cx
      cx < cols - 1 && (far[i] = Math.min(far[i], far[i + 1] + 1))
      cy < rows - 1 && (far[i] = Math.min(far[i], far[i + cols] + 1))
      cx < cols - 1 && cy < rows - 1 && (far[i] = Math.min(far[i], far[i + cols + 1] + DIAGONAL))
      cx > 0 && cy < rows - 1 && (far[i] = Math.min(far[i], far[i + cols - 1] + DIAGONAL))
    }
  }
}
