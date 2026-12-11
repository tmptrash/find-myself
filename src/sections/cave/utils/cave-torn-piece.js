//
// A piece of a body something has bitten through (a runner's, a
// grasshopper's: cave-runner.js, cave-hopper.js): the body's picture
// between two cuts across it. A cut is torn, not sliced: its line runs
// ragged down the body — so many sheet px toward the head off the cut at
// each of rows + 1 evenly spaced heights of the picture, the same line
// for the piece either side of it, so the two fit — and flesh shows along
// it, widest at the picture's middle height, none from its first and
// last row out (where the body's picture is partly empty). The piece is a
// strip of rows — a pair of points a row, its hind end and its front end,
// each moved by its cut's tear there, each with its place on the atlas
// page — and the flesh along a torn end a strip of its own over the rows
// between the first and the last, from the torn line into the piece. Its
// points are told off the body's origin (sheet px), so it is drawn under
// the same transform as the whole picture is.
//

/**
 * Creates a body's piece between two cuts (made once per piece and kept).
 * @param {Object} k - Kaplay instance
 * @param {{quad: {x: number, y: number, w: number, h: number}, w: number, h: number}} part - The body's picture on its atlas: its quad on the page, its sheet size
 * @param {{x: number, y: number, w: number, h: number}} q - The atlas page's own quad on its texture
 * @param {{x: number, y: number}} origin - The body's origin in its picture (sheet px)
 * @param {number} x0 - The piece's hind end (sheet px off the origin toward the head)
 * @param {number} x1 - Its front end
 * @param {Array<number>|null} hind - The hind end's torn line (see the header; null: the body simply ends there)
 * @param {Array<number>|null} front - The front end's torn line
 * @param {number} rows - Rows of the strip
 * @param {number} fleshW - How wide the flesh shows along a torn end at the picture's middle height (sheet px)
 * @returns {Object} Piece inst
 */
export function create(k, part, q, origin, x0, x1, hind, front, rows, fleshW) {
  const inst = { k, pts: [], uv: [], indices: [], fleshLo: hind && [], fleshHi: front && [], fleshIndices: [] }
  for (let row = 0; row <= rows; row++) {
    const y = part.h * row / rows
    const v = q.y + q.h * (part.quad.y + part.quad.h * row / rows)
    const inner = row > 0 && row < rows
    const flesh = fleshW * Math.sin(Math.PI * (row - 1) / (rows - 2))
    const xa = x0 + (hind?.[row] ?? 0)
    const xb = x1 + (front?.[row] ?? 0)
    for (const x of [xa, xb]) {
      inst.pts.push(k.vec2(x, y - origin.y))
      inst.uv.push(k.vec2(q.x + q.w * (part.quad.x + part.quad.w * (origin.x + x) / part.w), v))
    }
    hind && inner && inst.fleshLo.push(k.vec2(xa, y - origin.y), k.vec2(xa + flesh, y - origin.y))
    front && inner && inst.fleshHi.push(k.vec2(xb - flesh, y - origin.y), k.vec2(xb, y - origin.y))
    row && inst.indices.push(row * 2 - 2, row * 2 - 1, row * 2, row * 2 - 1, row * 2 + 1, row * 2)
  }
  inst.fleshIndices = inst.indices.slice(0, (rows - 2) * inst.indices.length / rows)
  return inst
}

/**
 * Draws a piece (under the body's own transform): its picture, then the
 * flesh along each torn end.
 * @param {Object} inst - Piece inst
 * @param {Object} tex - The atlas page's texture
 * @param {Object} color - The body's tint
 * @param {Object} flesh - The flesh's colour
 */
export function onDraw(inst, tex, color, flesh) {
  const k = inst.k
  k.drawPolygon({ pts: inst.pts, uv: inst.uv, indices: inst.indices, tex, color })
  inst.fleshLo && k.drawPolygon({ pts: inst.fleshLo, indices: inst.fleshIndices, color: flesh })
  inst.fleshHi && k.drawPolygon({ pts: inst.fleshHi, indices: inst.fleshIndices, color: flesh })
}
