import { sampleSmoothly } from './fade-layer.js'
//
// A part of the screen shown out of focus: what the frame has drawn so
// far within a screen rect is taken into a layer of its own (the screen's
// own pixels, sampled smoothly), then that layer is laid back over the
// rect TAPS.length times, each a little off the rect's place (TAPS: steps
// of `blur` px) and as thin as leaves them all weighing the same — their
// mean, a soft blur of the picture — and dimmed (`shade`: its colours
// times that). At blur 0 and shade 1 it is the picture as it was, so a
// share of both eases it in and out with no cross-fade.
//
// The layer is filled by a copy of the frame's own pixels on the GPU
// (copyTexSubImage2D: no pixel comes back to the page), not by drawing the
// picture a second time: drawn again, the menu's backdrop cost its whole
// draw pass twice a frame (the cave's 0.7 ms and 31 draw calls more on a
// desktop, 1.3 ms on a phone four times slower), and whatever lives in
// the picture outside that pass (the forest's crawler, its apples, its
// bug) was missing from the soft part.
// It reads the frame as the engine draws it straight onto its canvas: a
// native-resolution scene's (game-engine.js), one layer pixel a screen
// pixel.
//
// One layer per live k, made anew bigger when a bigger rect is asked for
// (see fade-layer.js, whose layer this is kin to: that one is cleared to
// nothing and drawn into, sharp).
//
const TAPS = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]]
const BYTE_MAX = 255
const layers = new WeakMap()

/**
 * Takes what the frame has drawn so far on the screen within `rect` into
 * this k's soft layer (kept till the next capture): call it in a draw
 * pass, over everything that is to go out of focus, before onDraw.
 * @param {Object} k - Kaplay instance (a native-resolution engine's)
 * @param {{x: number, y: number, w: number, h: number}} rect - Screen rect (view px)
 */
export function capture(k, rect) {
  const layer = layerOf(k, rect.w, rect.h)
  const gl = layer.gl
  const tex = layer.canvas.fb.tex
  const left = Math.floor(rect.x * layer.density)
  const top = Math.floor(rect.y * layer.density)
  layer.x = left / layer.density
  layer.y = top / layer.density
  //
  // The part of the layer that lies on the screen (the frame's rows count
  // from its bottom, as the layer's do): a layer made for a bigger rect
  // may reach past the screen's edge.
  //
  const bottom = gl.drawingBufferHeight - top - tex.height
  const fromX = Math.max(0, -left)
  const fromY = Math.max(0, -bottom)
  const w = Math.min(tex.width, gl.drawingBufferWidth - left) - fromX
  const h = Math.min(tex.height, gl.drawingBufferHeight - bottom) - fromY
  if (w <= 0 || h <= 0) return
  flush(k)
  tex.bind()
  gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, fromX, fromY, left + fromX, bottom + fromY, w, h)
  tex.unbind()
}

/**
 * Lays the layer as last captured back over its rect, out of focus by
 * `blur` px and dimmed to `shade` (its taps: see the header).
 * @param {Object} k - Kaplay instance
 * @param {number} blur - How far off its place its taps lie (view px; 0: sharp)
 * @param {number} shade - Its colours times this (1: as it was)
 */
export function onDraw(k, blur, shade) {
  const layer = layers.get(k)
  if (!layer) return
  const tone = Math.round(BYTE_MAX * shade)
  layer.color.r = layer.color.g = layer.color.b = tone
  for (let i = 0; i < TAPS.length; i++) {
    layer.at.x = layer.x + TAPS[i][0] * blur
    layer.at.y = layer.y + TAPS[i][1] * blur + layer.h - k.height()
    k.drawCanvas({ canvas: layer.canvas, pos: layer.at, width: layer.w, height: layer.h, opacity: 1 / (i + 1), color: layer.color })
  }
}
//
// What the engine has batched so far is drawn (it draws a batch only when
// the next draw cannot join it): the frame's pixels are then all there to
// be taken.
//
function flush(k) {
  k._k.gfx.renderer.flush(k.width(), k.height())
}
//
// This k's layer, `w` x `h` view px at least: its size in view px, the
// buffer px per view px, the engine's GL context; its texture sampled
// smoothly (a tap lies a fraction of a pixel off: sampled to the nearest
// pixel, the taps fell on one another and blurred nothing).
//
function layerOf(k, w, h) {
  const had = layers.get(k)
  if (had && had.w >= w && had.h >= h) return had
  had?.canvas.free()
  const density = k.canvas.width / k.width()
  const pxW = Math.ceil(Math.max(w, had?.w ?? 0) * density) + 1
  const pxH = Math.ceil(Math.max(h, had?.h ?? 0) * density) + 1
  const layer = { canvas: k.makeCanvas(pxW, pxH), w: pxW / density, h: pxH / density, density, gl: k.canvas.getContext('webgl'), x: 0, y: 0, at: k.vec2(0, 0), color: k.rgb(BYTE_MAX, BYTE_MAX, BYTE_MAX) }
  sampleSmoothly(k, layer.canvas)
  layers.set(k, layer)
  return layer
}
