//
// Drawing something less than whole as one: what a draw call draws (made
// of parts laid over one another — a body over its legs, a lid over an
// eye) is drawn whole first into a layer of its own, cleared to nothing,
// then the layer at the opacity asked for. Each part drawn at that
// opacity showed the one under it through it where they overlap (lines
// across the hero's legs, an eye's iris through its shut lid).
//
// One layer per live k, its pixels the screen's own (made anew bigger when
// a bigger rect is asked for: layers). The rect drawn's corner sits on a
// screen pixel; the matrix drawn into the layer with (layerMatrix) puts
// that corner at the layer's own, its pixels one to one on the screen's.
//
const layers = new WeakMap()
const BYTE_MAX = 255
const OPAQUE = 1

/**
 * Draws what `draw` draws, within a world rect, whole into this k's fade
 * layer, then the layer at `opacity` (its colours times `tint`, if given:
 * drawn dimmer, whole).
 * @param {Object} k - Kaplay instance
 * @param {{x: number, y: number, w: number, h: number}} rect - World rect all of the draw lies in
 * @param {number} opacity - How much of it shows (0 … 1)
 * @param {() => void} draw - Draws it (in the world, as ever)
 * @param {boolean} [fixed=false] - Drawn on the screen (no camera)
 * @param {Object|null} [tint=null] - Its colours multiplied by this (a Kaplay colour)
 */
export function drawFaded(k, rect, opacity, draw, fixed = false, tint = null) {
  const cam = fixed ? new k.Mat23() : k.getCamTransform()
  const layer = layerOf(k, rect.w * cam.a, rect.h * cam.a)
  const corner = cam.transform(k.vec2(rect.x, rect.y))
  corner.x = Math.floor(corner.x * layer.density) / layer.density
  corner.y = Math.floor(corner.y * layer.density) / layer.density
  layer.matrix = layerMatrix(k, cam, corner, layer)
  layer.draw = draw
  layer.canvas.draw(layer.paint)
  layer.draw = null
  const at = cam.inverse.transform(corner)
  const w = layer.w / cam.a
  const h = layer.h / cam.a
  k.drawCanvas({ canvas: layer.canvas, pos: k.vec2(at.x, at.y + h - k.height()), width: w, height: h, opacity, color: tint ?? undefined })
}
//
// The layer cleared to nothing (the engine clears to its background:
// set back to it after — read off the engine, opaque as every scene's
// is, not asked of the GL every frame), the draw into it under its
// matrix.
//
function paint(k, layer) {
  const gl = layer.gl
  gl.clearColor(0, 0, 0, 0)
  gl.clear(gl.COLOR_BUFFER_BIT)
  const bg = k.getBackground()
  bg ? gl.clearColor(bg.r / BYTE_MAX, bg.g / BYTE_MAX, bg.b / BYTE_MAX, OPAQUE) : gl.clearColor(0, 0, 0, OPAQUE)
  k.pushTransform()
  k.pushMatrix(layer.matrix)
  layer.draw()
  k.popTransform()
}
//
// The matrix drawn into the layer with: the camera's (the engine lays it
// over every draw) undone, the screen's point `corner` moved to the
// layer's top left and the layer's size stretched to the screen's (the
// engine maps the screen's size onto the layer's), the camera's again.
//
function layerMatrix(k, cam, corner, layer) {
  const sx = k.width() / layer.w
  const sy = k.height() / layer.h
  const fit = new k.Mat23(sx, 0, 0, sy, -corner.x * sx, -corner.y * sy)
  return cam.inverse.mul(fit).mul(cam)
}
//
// This k's layer, `w` x `h` screen px at least: its size in screen px,
// the buffer px per screen px, the engine's GL context.
//
function layerOf(k, w, h) {
  const had = layers.get(k)
  if (had && had.w >= w && had.h >= h) return had
  had?.canvas.free()
  const density = k.canvas.width / k.width()
  const pxW = Math.ceil(Math.max(w, had?.w ?? 0) * density) + 1
  const pxH = Math.ceil(Math.max(h, had?.h ?? 0) * density) + 1
  const layer = { canvas: k.makeCanvas(pxW, pxH), w: pxW / density, h: pxH / density, density, gl: k.canvas.getContext('webgl'), matrix: null, draw: null, paint: null }
  layer.paint = () => paint(k, layer)
  layers.set(k, layer)
  return layer
}
