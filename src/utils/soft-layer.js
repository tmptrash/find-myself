//
// A part of the screen shown out of focus: what a draw call draws within
// a screen rect is drawn into a layer of its own first (the screen's own
// pixels, sampled smoothly), then that layer is laid back over the rect
// TAPS.length times, each a little off the rect's place (TAPS: steps of
// `blur` px) and as thin as leaves them all weighing the same — their
// mean, a soft blur of the picture — and dimmed (`shade`: its colours
// times that). At blur 0 and shade 1 it is the picture as it was, so a
// share of both eases it in and out with no cross-fade.
//
// One layer per live k, made anew bigger when a bigger rect is asked for.
// The matrix drawn into it with puts the rect's corner at the layer's own
// (see fade-layer.js, whose layer this is kin to: that one is cleared to
// nothing and drawn once, sharp).
//
const TAPS = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]]
const BYTE_MAX = 255
const layers = new WeakMap()

/**
 * Draws what `draw` draws on the screen within `rect` into this k's soft
 * layer (kept till the next render): call it in a draw pass, before
 * onDraw.
 * @param {Object} k - Kaplay instance
 * @param {{x: number, y: number, w: number, h: number}} rect - Screen rect (view px)
 * @param {() => void} draw - Draws the picture (on the screen, as ever)
 */
export function render(k, rect, draw) {
  const layer = layerOf(k, rect.w, rect.h)
  layer.x = Math.floor(rect.x * layer.density) / layer.density
  layer.y = Math.floor(rect.y * layer.density) / layer.density
  layer.matrix = new k.Mat23(k.width() / layer.w, 0, 0, k.height() / layer.h, -layer.x * k.width() / layer.w, -layer.y * k.height() / layer.h)
  layer.draw = draw
  layer.canvas.draw(layer.paint)
  layer.draw = null
}

/**
 * Lays the layer as last rendered back over its rect, out of focus by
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
// The picture drawn into the layer under its matrix (the engine maps the
// screen's size onto the layer's: undone, the rect's corner moved to the
// layer's own).
//
function paint(k, layer) {
  k.pushTransform()
  k.pushMatrix(layer.matrix)
  layer.draw()
  k.popTransform()
}
//
// This k's layer, `w` x `h` view px at least: its size in view px, the
// buffer px per view px; its texture sampled smoothly (a tap lies a
// fraction of a pixel off: sampled to the nearest pixel, the taps fell on
// one another and blurred nothing).
//
function layerOf(k, w, h) {
  const had = layers.get(k)
  if (had && had.w >= w && had.h >= h) return had
  had?.canvas.free()
  const density = k.canvas.width / k.width()
  const pxW = Math.ceil(Math.max(w, had?.w ?? 0) * density) + 1
  const pxH = Math.ceil(Math.max(h, had?.h ?? 0) * density) + 1
  const layer = { canvas: k.makeCanvas(pxW, pxH), w: pxW / density, h: pxH / density, density, x: 0, y: 0, at: k.vec2(0, 0), color: k.rgb(BYTE_MAX, BYTE_MAX, BYTE_MAX), matrix: null, draw: null, paint: null }
  layer.paint = () => paint(k, layer)
  sampleSmoothly(k, layer.canvas)
  layers.set(k, layer)
  return layer
}
function sampleSmoothly(k, canvas) {
  const gl = k.canvas.getContext('webgl')
  const tex = canvas.fb.tex
  tex.bind()
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  tex.unbind()
}
