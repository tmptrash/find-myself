//
// A side-view picture turned towards the viewer: every row of it is taken
// for a slice of a round body (an ellipse as long as the row is and as deep
// as `depth` says), its paint wrapped round that slice, and the slice is
// looked at from its new angle. So a creature drawn only from its side
// shows its breadth, its front and both its flanks as it turns.
//
// Pixels fainter than SOLID_ALPHA (0..255) do not count as the body's edge,
// and the paint is taken only from EDGE_INSET of the way out to it: the soft
// rim of the side view would be a see-through seam down the front.
//
const SOLID_ALPHA = 60
const EDGE_INSET = 0.94
const CHANNELS = 4

/**
 * Turns a side view by each of the angles (at bake time only: it reads the
 * picture's pixels once).
 * @param {HTMLCanvasElement} side - Side view, facing right
 * @param {Object} cfg
 * @param {number} cfg.pivotX - The upright axis it turns round (px on the picture)
 * @param {number} cfg.depth - Half its breadth where it is longest (px of the picture)
 * @param {Array<number>} cfg.yaws - Angles from the side view towards the viewer (radians, 0..PI / 2)
 * @returns {Array<HTMLCanvasElement>} One canvas per angle, as tall as the picture, the axis in its middle
 */
export function create(side, { pivotX, depth, yaws }) {
  const { width, height } = side
  const src = side.getContext('2d').getImageData(0, 0, width, height)
  const rows = rowsOf(src, pivotX)
  const longest = Math.max(1, ...rows.map(row => row?.half ?? 0))
  rows.forEach(row => row && (row.depth = depth * row.half / longest))
  return yaws.map(yaw => turned(src, rows, pivotX, yaw))
}
//
// Every row's solid stretch: its middle from the axis and half its length.
//
function rowsOf(src, pivotX) {
  const { width, height, data } = src
  return Array.from({ length: height }, (_, y) => {
    let x1 = width
    let x2 = -1
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * CHANNELS + CHANNELS - 1] < SOLID_ALPHA) continue
      x1 = Math.min(x1, x)
      x2 = x
    }
    return x2 < x1 ? null : { mid: (x1 + x2 + 1) * 0.5 - pivotX, half: (x2 - x1 + 1) * 0.5, depth: 0 }
  })
}
function turned(src, rows, pivotX, yaw) {
  const cos = Math.cos(yaw)
  const sin = Math.sin(yaw)
  const reach = Math.ceil(Math.max(1, ...rows.map(row => row ? Math.abs(row.mid) * cos + Math.hypot(row.half * cos, row.depth * sin) : 0)))
  const canvas = document.createElement('canvas')
  canvas.width = reach * 2
  canvas.height = src.height
  const ctx = canvas.getContext('2d')
  const out = ctx.createImageData(canvas.width, canvas.height)
  rows.forEach((row, y) => row && turnRow(src, out, row, y, pivotX, reach, cos, sin))
  ctx.putImageData(out, 0, 0)
  return canvas
}
//
// One slice seen from the angle: a point t round the ellipse stands
// half * cos(t) along the body and depth * sin(t) towards the viewer of the
// side view, so across the turned view it lies at wide * cos(t + lean).
//
function turnRow(src, out, row, y, pivotX, reach, cos, sin) {
  const wide = Math.hypot(row.half * cos, row.depth * sin)
  const lean = Math.atan2(row.depth * sin, row.half * cos)
  const mid = reach + row.mid * cos
  const x1 = Math.max(0, Math.floor(mid - wide))
  const x2 = Math.min(out.width, Math.ceil(mid + wide))
  for (let x = x1; x < x2; x++) {
    const u = (x + 0.5 - mid) / wide
    if (Math.abs(u) > 1) continue
    const from = Math.floor(pivotX + row.mid + row.half * EDGE_INSET * Math.cos(Math.acos(u) - lean))
    const i = (y * src.width + Math.max(0, Math.min(src.width - 1, from))) * CHANNELS
    const o = (y * out.width + x) * CHANNELS
    for (let c = 0; c < CHANNELS; c++) out.data[o + c] = src.data[i + c]
  }
}
