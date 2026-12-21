/**
 * Clears the small loose lumps of a grid of cells in place: every
 * 4-connected lump of solid cells of `most` cells or fewer is set to 0.
 * Worked a run of solid cells at a time, not a cell at a time: a run
 * joins the lumps of the runs it touches in the row above it, so a body
 * of millions of cells costs a few thousand joins.
 * @param {Uint8Array|Uint8ClampedArray} data - The cells, row by row
 * @param {number} w - Cells in a row
 * @param {number} h - Rows
 * @param {Object} opts
 * @param {number} opts.solid - A cell is solid from this value
 * @param {number} opts.most - The biggest lump cleared (cells)
 * @param {number} [opts.stride=1] - Values a cell (4: a picture's pixels)
 * @param {number} [opts.offset=0] - Which of them is read and cleared (3: a pixel's alpha)
 */
export function clear(data, w, h, opts) {
  const { solid, most, stride = 1, offset = 0 } = opts
  const runs = { from: [], to: [], lump: [], size: [] }
  let above = 0
  for (let y = 0; y < h; y++) {
    const first = runs.from.length
    addRuns(runs, data, y * w, w, solid, stride, offset)
    joinRows(runs, above, first, w)
    above = first
  }
  for (let r = 0; r < runs.from.length; r++) {
    if (runs.size[lumpOf(runs.lump, r)] > most) continue
    for (let p = runs.from[r]; p < runs.to[r]; p++) data[p * stride + offset] = 0
  }
}
//
// The runs of solid cells of the row starting at cell `row`, each a lump
// of its own so far.
//
function addRuns(runs, data, row, w, solid, stride, offset) {
  const end = row + w
  for (let p = row, at = row * stride + offset; p < end; p++, at += stride) {
    if (data[at] < solid) continue
    const from = p
    while (p < end && data[at] >= solid) {
      p++
      at += stride
    }
    runs.lump.push(runs.from.length)
    runs.from.push(from)
    runs.to.push(p)
    runs.size.push(p - from)
  }
}
//
// The runs of a row (from `first` on) joined with those of the row above
// it (`above` … `first`) they share a column with.
//
function joinRows(runs, above, first, w) {
  const { from, to } = runs
  let a = above
  let b = first
  while (a < first && b < from.length) {
    from[a] + w < to[b] && from[b] < to[a] + w && join(runs, a, b)
    to[a] + w < to[b] ? a++ : b++
  }
}
function join(runs, a, b) {
  const p = lumpOf(runs.lump, a)
  const q = lumpOf(runs.lump, b)
  if (p === q) return
  runs.lump[q] = p
  runs.size[p] += runs.size[q]
}
//
// The run a lump is known by (the way to it halved as it is walked).
//
function lumpOf(lump, r) {
  let at = r
  while (lump[at] !== at) {
    lump[at] = lump[lump[at]]
    at = lump[at]
  }
  return at
}
