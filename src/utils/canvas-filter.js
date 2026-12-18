//
// A picture drawn through a filter — blurred, dimmed — on a 2D canvas, in
// a browser with the canvas's own `filter` and in one without. Safari (and
// with it every browser of an iPhone or an iPad) has no such property:
// what is assigned there becomes a plain field nothing reads, and the
// picture comes out as sharp and as bright as it was drawn — the loader's
// backdrop, the forest's far rows, the cave's deep steps. Where the
// browser has the filter, it draws (pixel for pixel what `ctx.filter`
// gave before); where it has none, the same look is worked out on the
// pixels — at bake time only, never in a frame:
// - the picture is drawn onto a canvas of the target's size with a margin
//   all round (BLUR_REACH blurs wide: what lies just past the target's
//   edge blurs into it, as the filter has it; past the picture itself
//   there is nothing, so its own edges fade out);
// - blurred along the rows, then down the columns, on colours weighted by
//   their alpha, by BOX_PASSES running averages one after another, each
//   BOX_SPREAD blurs wide — the filter standard's own stand-in for a
//   Gaussian, and what Chrome's filter does on a canvas kept in memory
//   (as every baked canvas of a phone is: software-canvas.js): measured
//   against it, no pixel is more than 3 of 255 off. Its cost does not grow
//   with the blur; a blur too small for an average 2 px wide (under about
//   0.8 px) changes nothing, there as here;
// - dimmed by DIM_COLOR laid over what is painted, as opaque as the
//   brightness is short of 1.
// Nothing here touches the page as the module loads.
//
// NO_FILTER takes a context's filter off; PROBE_FILTER is what a context
// is given to tell whether it takes filters at all. A running average is
// at least MIN_BOX px wide. A pixel is CHANNELS bytes, its alpha the
// ALPHA-th, OPAQUE at its fullest.
//
const NO_FILTER = 'none'
const PROBE_FILTER = 'blur(1px)'
const BLUR_REACH = 3
const BOX_PASSES = 3
const BOX_SPREAD = 3 * Math.sqrt(2 * Math.PI) / 4
const MIN_BOX = 2
const DIM_COLOR = '#000000'
const DIM_OVER = 'source-atop'
const CHANNELS = 4
const ALPHA = 3
const OPAQUE = 255
//
// Whether the browser's canvas takes a filter: found out on the first
// draw (null till then).
//
let filterWorks = null

/**
 * Draws a picture blurred and, if asked, dimmed: as `ctx.filter` with
 * `blur()` and `brightness()` does, in a browser without canvas filters
 * too (see the header). The context must have no transform of its own:
 * the blur is counted in the canvas's own px.
 * @param {CanvasRenderingContext2D} ctx - Where the picture is drawn
 * @param {Object} look - The filter
 * @param {number} look.blur - Gaussian blur in px (as CSS blur()), 0: none
 * @param {number} [look.brightness] - How bright, 0 … 1 (as CSS brightness()); as it is when left out
 * @param {CanvasImageSource} source - The picture
 * @param {...number} rect - Where it goes, as drawImage takes it: dx, dy[, dw, dh], or sx, sy, sw, sh, dx, dy, dw, dh
 */
export function drawFiltered(ctx, look, source, ...rect) {
  filterWorks ??= takesFilter(ctx)
  if (!filterWorks) return drawWorkedOut(ctx, look, source, rect)
  ctx.filter = filterOf(look)
  ctx.drawImage(source, ...rect)
  ctx.filter = NO_FILTER
}
//
// Whether a context takes a filter: the property is there, and gives back
// what it was given (one that is not there keeps any value as a field of
// the object; one that ignores what it is given stays at 'none').
//
function takesFilter(ctx) {
  if (!('filter' in ctx)) return false
  ctx.filter = PROBE_FILTER
  const taken = ctx.filter === PROBE_FILTER
  ctx.filter = NO_FILTER
  return taken
}
//
// The look as a CSS filter.
//
function filterOf(look) {
  const dim = look.brightness === undefined ? '' : `brightness(${look.brightness}) `
  return `${dim}blur(${look.blur}px)`
}
//
// The picture through the look with no filter of the browser's: drawn on
// a canvas with a margin, its pixels blurred, then dimmed, and laid on
// the target.
//
function drawWorkedOut(ctx, look, source, rect) {
  const passes = passesOf(look.blur)
  const dimmed = look.brightness < 1
  if (!passes.length && !dimmed) return ctx.drawImage(source, ...rect)
  const margin = Math.ceil(look.blur * BLUR_REACH)
  const w = ctx.canvas.width + margin * 2
  const h = ctx.canvas.height + margin * 2
  const scratch = document.createElement('canvas')
  scratch.width = w
  scratch.height = h
  const sctx = scratch.getContext('2d', { willReadFrequently: true })
  sctx.translate(margin, margin)
  sctx.drawImage(source, ...rect)
  sctx.setTransform(1, 0, 0, 1, 0, 0)
  passes.length && blurCanvas(sctx, w, h, passes)
  dimmed && dimCanvas(sctx, w, h, look.brightness)
  ctx.drawImage(scratch, -margin, -margin)
  scratch.width = 0
  scratch.height = 0
}
//
// A canvas's pixels blurred: every row, then every column, through the
// passes.
//
function blurCanvas(ctx, w, h, passes) {
  const image = ctx.getImageData(0, 0, w, h)
  const px = image.data
  const longest = Math.max(w, h) * CHANNELS
  const lines = [new Float64Array(longest), new Float64Array(longest)]
  for (let y = 0; y < h; y++) blurLine(px, y * w * CHANNELS, CHANNELS, w, passes, lines)
  for (let x = 0; x < w; x++) blurLine(px, x * CHANNELS, w * CHANNELS, h, passes, lines)
  ctx.putImageData(image, 0, 0)
}
//
// What is painted on a canvas dimmed to `brightness` of itself (its alpha
// as it was).
//
function dimCanvas(ctx, w, h, brightness) {
  ctx.globalCompositeOperation = DIM_OVER
  ctx.globalAlpha = 1 - brightness
  ctx.fillStyle = DIM_COLOR
  ctx.fillRect(0, 0, w, h)
}
//
// The running averages a blur is made of along a line, each with its width
// (`size`) and how many pixels before the one it is worked out for it
// begins (`left`): of an odd width all centred; of an even one the first
// two half a pixel off either way and the third a pixel wider, centred
// (the filter standard's rule). None for a blur too small to average two
// pixels.
//
function passesOf(blur) {
  const d = Math.round(blur * BOX_SPREAD)
  const half = Math.floor(d / 2)
  if (d < MIN_BOX) return []
  if (d % 2) return Array.from({ length: BOX_PASSES }, () => ({ left: half, size: d }))
  return [{ left: half, size: d }, { left: half - 1, size: d }, { left: half, size: d + 1 }]
}
//
// One line of pixels (a row or a column: `n` of them from `start`, `step`
// apart) blurred in place: its colours weighted by their alpha taken into
// a buffer, every pass run from one buffer into the other, the result put
// back as plain colours. A line with nothing painted on it is left as it
// is.
//
function blurLine(px, start, step, n, passes, lines) {
  let [from, into] = lines
  let painted = 0
  for (let i = 0, o = start; i < n; i++, o += step) {
    const at = i * CHANNELS
    const alpha = px[o + ALPHA]
    const share = alpha / OPAQUE
    from[at] = px[o] * share
    from[at + 1] = px[o + 1] * share
    from[at + 2] = px[o + 2] * share
    from[at + ALPHA] = alpha
    painted += alpha
  }
  if (!painted) return
  for (const pass of passes) {
    averageLine(from, into, n, pass)
    const done = into
    into = from
    from = done
  }
  for (let i = 0, o = start; i < n; i++, o += step) {
    const at = i * CHANNELS
    const alpha = from[at + ALPHA]
    const back = alpha > 0 ? OPAQUE / alpha : 0
    px[o] = from[at] * back
    px[o + 1] = from[at + 1] * back
    px[o + 2] = from[at + 2] * back
    px[o + ALPHA] = alpha
  }
}
//
// A running average along a line (its four channels side by side): each
// pixel the mean of the `size` pixels from `left` before it on — none
// past the line's ends: nothing is there.
//
function averageLine(from, into, n, pass) {
  const share = 1 / pass.size
  const end = n * CHANNELS
  const ahead = (pass.size - pass.left) * CHANNELS
  const behind = pass.left * CHANNELS
  let r = 0
  let g = 0
  let b = 0
  let a = 0
  for (let o = 0; o < ahead && o < end; o += CHANNELS) {
    r += from[o]
    g += from[o + 1]
    b += from[o + 2]
    a += from[o + ALPHA]
  }
  for (let o = 0; o < end; o += CHANNELS) {
    into[o] = r * share
    into[o + 1] = g * share
    into[o + 2] = b * share
    into[o + ALPHA] = a * share
    const next = o + ahead
    const gone = o - behind
    if (next < end) {
      r += from[next]
      g += from[next + 1]
      b += from[next + 2]
      a += from[next + ALPHA]
    }
    if (gone >= 0) {
      r -= from[gone]
      g -= from[gone + 1]
      b -= from[gone + 2]
      a -= from[gone + ALPHA]
    }
  }
}
