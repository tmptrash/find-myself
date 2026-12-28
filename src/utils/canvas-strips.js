//
// Big canvases read and written a strip at a time: read whole, a canvas takes
// a second copy of itself in memory for it (the cave's roots 63 MB), and one on
// the graphics card a buffer as large, which the browser keeps for as long as
// the page lives. The pixels are the same either way.
//
const STRIP_PX = 1 << 20
const RGBA = 4
const ALPHA = 3

/**
 * Works a canvas's pixels over, strip by strip from its top.
 * @param {CanvasRenderingContext2D} ctx - Its context
 * @param {number} width - Its width
 * @param {number} height - Its height
 * @param {(px: Uint8ClampedArray, width: number, rows: number, y: number) => void} work - Changes a strip's pixels; `y`: the strip's first row
 */
export function rework(ctx, width, height, work) {
  eachStrip(ctx, width, height, (image, y) => {
    work(image.data, width, image.height, y)
    ctx.putImageData(image, 0, y)
  })
}

/**
 * How opaque a canvas is, read strip by strip.
 * @param {CanvasRenderingContext2D} ctx - Its context
 * @param {number} width - Its width
 * @param {number} height - Its height
 * @returns {Uint8Array} Alpha, a byte a pixel
 */
export function alphaOf(ctx, width, height) {
  const alpha = new Uint8Array(width * height)
  eachStrip(ctx, width, height, ({ data }, y) => {
    for (let i = ALPHA, at = y * width; i < data.length; i += RGBA) alpha[at++] = data[i]
  })
  return alpha
}

function eachStrip(ctx, width, height, take) {
  const rows = Math.max(1, Math.floor(STRIP_PX / width))
  for (let y = 0; y < height; y += rows) take(ctx.getImageData(0, y, width, Math.min(rows, height - y)), y)
}
