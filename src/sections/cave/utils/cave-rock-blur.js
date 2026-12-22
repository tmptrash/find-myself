//
// A picture's pixels made softer (the layers behind the cave): a Gaussian
// across, then down, a few lines at a time. Nothing here touches the page.
//
const ROWS = 24
const KERNEL_REACH = 2.5
const KERNEL_LEAST = 0.2
const RGBA = 4
const RGB = 3

/**
 * Softens a picture in place.
 * @param {Uint8ClampedArray} out - Its RGBA pixels
 * @param {{w: number, h: number}} at - Its size
 * @param {number} spread - The Gaussian's spread (px; hardly any: left as it is)
 * @yields {undefined} After every few lines: a moment to pause at
 */
export function* steps(out, at, spread) {
  const kernel = kernelOf(spread)
  if (kernel.length < 2) return
  for (let i = 0; i < at.h; i += ROWS) {
    blurLines(out, kernel, { from: i, to: Math.min(at.h, i + ROWS), step: at.w, long: at.w, next: 1 })
    yield
  }
  for (let i = 0; i < at.w; i += ROWS) {
    blurLines(out, kernel, { from: i, to: Math.min(at.w, i + ROWS), step: 1, long: at.h, next: at.w })
    yield
  }
}
//
// A Gaussian's weights from its middle out to KERNEL_REACH times its spread
// (px), their sum over both sides 1; only the middle for none.
//
function kernelOf(spread) {
  if (spread < KERNEL_LEAST) return [1]
  const weights = Array.from({ length: Math.ceil(spread * KERNEL_REACH) + 1 }, (_, i) => Math.exp(-i * i / (2 * spread * spread)))
  const sum = weights.reduce((all, weight, i) => all + (i ? weight * 2 : weight), 0)
  return weights.map(weight => weight / sum)
}
//
// Lines of the picture blurred in place: line `from` … `to`, the first px of
// each `step` px from the last one's, its `long` px `next` apart. A clear px
// lends no colour (each counts by how much of it is there), and past an end
// the last px goes on.
//
function blurLines(out, kernel, { from, to, step, long, next }) {
  const line = new Float32Array(long * RGBA)
  for (let l = from; l < to; l++) {
    const start = l * step
    for (let i = 0; i < long; i++) {
      const o = (start + i * next) * RGBA
      const a = out[o + RGB]
      for (let c = 0; c < RGB; c++) line[i * RGBA + c] = out[o + c] * a
      line[i * RGBA + RGB] = a
    }
    for (let i = 0; i < long; i++) {
      const q = i * RGBA
      let r = line[q] * kernel[0]
      let g = line[q + 1] * kernel[0]
      let b = line[q + 2] * kernel[0]
      let a = line[q + RGB] * kernel[0]
      for (let k = 1; k < kernel.length; k++) {
        const before = Math.max(0, i - k) * RGBA
        const after = Math.min(long - 1, i + k) * RGBA
        r += (line[before] + line[after]) * kernel[k]
        g += (line[before + 1] + line[after + 1]) * kernel[k]
        b += (line[before + 2] + line[after + 2]) * kernel[k]
        a += (line[before + RGB] + line[after + RGB]) * kernel[k]
      }
      const o = (start + i * next) * RGBA
      out[o] = a > 0 ? r / a : 0
      out[o + 1] = a > 0 ? g / a : 0
      out[o + 2] = a > 0 ? b / a : 0
      out[o + RGB] = a
    }
  }
}
