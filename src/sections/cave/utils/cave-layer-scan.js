//
// A pixel of a soil layer is solid from this alpha.
//
const SOLID_ALPHA = 128
const RGBA = 4
const ALPHA_OFFSET = 3

/**
 * What of a finished soil layer is solid, read off it once and kept on it:
 * its tops, its water and the level's mask are all worked out of this, each
 * of which else read the layer's millions of pixels anew. Its solid pixels
 * are kept as runs (a layer's are a few thousand; a byte a pixel would be
 * tens of MB for the whole level). Nothing may be painted on the layer
 * after it.
 * @param {{canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, x: number, y: number}} layer - A layer (its context reads back fast)
 * @returns {{tops: Float32Array, runs: {from: Int32Array, to: Int32Array, row: Int32Array}}} The world Y of the first solid pixel down each column (NaN: none), and its rows' solid runs (from … to: its columns, `to` past the last)
 */
export function create(layer) {
  layer.scan ??= read(layer)
  return layer.scan
}

/**
 * The first and the last solid pixel down each column of a layer, as it is
 * painted now (nothing kept: more may be painted on it).
 * @param {Object} layer - As for create()
 * @returns {{tops: Float32Array, lasts: Int32Array}} The world Y of each column's first (NaN: none) and the layer's row of its last (-1: none)
 */
export function columns(layer) {
  const { width: w, height: h } = layer.canvas
  const data = layer.ctx.getImageData(0, 0, w, h).data
  return { tops: topsOf(data, w, h, layer.y), lasts: lastsOf(data, w, h) }
}
function read(layer) {
  const { width: w, height: h } = layer.canvas
  const data = layer.ctx.getImageData(0, 0, w, h).data
  return { tops: topsOf(data, w, h, layer.y), runs: runsOf(data, w, h) }
}
function topsOf(data, w, h, y0) {
  const tops = new Float32Array(w).fill(NaN)
  const step = w * RGBA
  for (let x = 0; x < w; x++) {
    let y = 0
    for (let at = x * RGBA + ALPHA_OFFSET; y < h && data[at] < SOLID_ALPHA; at += step) y++
    y < h && (tops[x] = y0 + y)
  }
  return tops
}
function lastsOf(data, w, h) {
  const lasts = new Int32Array(w)
  const step = w * RGBA
  for (let x = 0; x < w; x++) {
    let y = h - 1
    for (let at = y * step + x * RGBA + ALPHA_OFFSET; y >= 0 && data[at] < SOLID_ALPHA; at -= step) y--
    lasts[x] = y
  }
  return lasts
}
function runsOf(data, w, h) {
  const from = []
  const to = []
  const row = []
  for (let y = 0, at = ALPHA_OFFSET; y < h; y++) {
    for (let x = 0; x < w; x++, at += RGBA) {
      if (data[at] < SOLID_ALPHA) continue
      from.push(x)
      while (x < w && data[at] >= SOLID_ALPHA) {
        x++
        at += RGBA
      }
      to.push(x)
      row.push(y)
      x--
      at -= RGBA
    }
  }
  return { from: Int32Array.from(from), to: Int32Array.from(to), row: Int32Array.from(row) }
}
