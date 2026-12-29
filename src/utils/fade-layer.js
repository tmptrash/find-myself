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
// What is laid back at another size (`smooth`: under a scale the caller
// pushed) takes a second layer of its own, its texture sampled smoothly
// (smoothLayers): a picture the engine scales itself is sampled to the
// nearest pixel, and a hero drawn at 0.63 of his size lost bits of his
// eyes' rings and of his outline.
//
// Pictures kept to be laid back later (keep) have a layer each, by the slot
// the caller gives them: all of a frame's are drawn before anything else of it is.
// Switching to a layer in the middle of a frame costs a tablet's GPU the whole
// screen, written out to memory and read back.
//
const layers = new WeakMap()
const smoothLayers = new WeakMap()
const keptLayers = []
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
 * @param {boolean} [smooth=false] - Laid back through the smoothly sampled layer (for a caller that lays it back scaled)
 */
export function drawFaded(k, rect, opacity, draw, fixed = false, tint = null, smooth = false) {
  layBack(k, drawInto(k, smooth ? smoothLayers : layers, rect, draw, fixed), { opacity, color: tint ?? undefined })
}

/**
 * Draws what `draw` draws, within a world rect, into a layer kept for that, to be
 * laid back as often as wanted (layKept) till the next one is kept in its slot:
 * best before anything of the frame is drawn.
 * @param {Object} k - Kaplay instance
 * @param {{x: number, y: number, w: number, h: number}} rect - World rect all of the draw lies in
 * @param {() => void} draw - Draws it (in the world, as ever)
 * @param {number} slot - Which of the pictures kept at a time (from 0 on)
 */
export function keep(k, rect, draw, slot) {
  keptLayers[slot] ??= new WeakMap()
  drawInto(k, keptLayers[slot], rect, draw, false)
}

/**
 * Lays back what was last kept in a slot.
 * @param {Object} k - Kaplay instance
 * @param {Object} paint - What it is laid with: opacity, colour, shader, blend
 * @param {number} slot - Its slot
 */
export function layKept(k, paint, slot) {
  const layer = keptLayers[slot]?.get(k)
  layer && layBack(k, layer, paint)
}

/**
 * How far some world px reach across what was last kept in a slot, in shares of
 * its picture (for a shader that looks round itself in it).
 * @param {Object} k - Kaplay instance
 * @param {number} px - World px
 * @param {number} slot - Its slot
 * @returns {Object} Vec2: across, down
 */
export function keptReach(k, px, slot) {
  const { at } = keptLayers[slot].get(k)
  return k.vec2(px / at.w, px / at.h)
}

/**
 * Has a layer's texture sampled smoothly (the engine's own way is to the
 * nearest pixel): for a layer laid back scaled, or a fraction of a pixel
 * off its place.
 * @param {Object} k - Kaplay instance
 * @param {Object} canvas - A k.makeCanvas() layer
 */
export function sampleSmoothly(k, canvas) {
  const gl = k.canvas.getContext('webgl')
  const tex = canvas.fb.tex
  tex.bind()
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  tex.unbind()
}

/**
 * Clears the layer being drawn into to nothing (the engine clears to its
 * background: set back to it after — read off the engine, opaque as every
 * scene's is, not asked of the GL every frame).
 * @param {Object} k - Kaplay instance
 * @param {WebGLRenderingContext} gl - The engine's GL context
 */
export function clearLayer(k, gl) {
  gl.clearColor(0, 0, 0, 0)
  gl.clear(gl.COLOR_BUFFER_BIT)
  const bg = k.getBackground()
  bg ? gl.clearColor(bg.r / BYTE_MAX, bg.g / BYTE_MAX, bg.b / BYTE_MAX, OPAQUE) : gl.clearColor(0, 0, 0, OPAQUE)
}
//
// The draw, whole, in a layer of a kind; the world rect the layer covers is left on it (`at`).
//
function drawInto(k, kept, rect, draw, fixed) {
  const cam = fixed ? new k.Mat23() : k.getCamTransform()
  const layer = layerOf(k, kept, rect.w * cam.a, rect.h * cam.a)
  const corner = cam.transform(k.vec2(rect.x, rect.y))
  corner.x = Math.floor(corner.x * layer.density) / layer.density
  corner.y = Math.floor(corner.y * layer.density) / layer.density
  layer.matrix = layerMatrix(k, cam, corner, layer)
  layer.draw = draw
  layer.canvas.draw(layer.paint)
  layer.draw = null
  const at = cam.inverse.transform(corner)
  layer.at = { x: at.x, y: at.y, w: layer.w / cam.a, h: layer.h / cam.a }
  return layer
}
function layBack(k, { canvas, at }, paint) {
  k.drawCanvas({ canvas, pos: k.vec2(at.x, at.y + at.h - k.height()), width: at.w, height: at.h, ...paint })
}
//
// The layer cleared to nothing, the draw into it under its matrix.
//
function paint(k, layer) {
  clearLayer(k, layer.gl)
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
// This k's layer of a kind (`kept`: layers, smoothLayers or one of keptLayers), `w` x `h`
// screen px at least: its size in screen px, the buffer px per screen px,
// the engine's GL context.
//
function layerOf(k, kept, w, h) {
  const had = kept.get(k)
  if (had && had.w >= w && had.h >= h) return had
  had?.canvas.free()
  const density = k.canvas.width / k.width()
  const pxW = Math.ceil(Math.max(w, had?.w ?? 0) * density) + 1
  const pxH = Math.ceil(Math.max(h, had?.h ?? 0) * density) + 1
  const layer = { canvas: k.makeCanvas(pxW, pxH), w: pxW / density, h: pxH / density, density, gl: k.canvas.getContext('webgl'), matrix: null, draw: null, paint: null }
  layer.paint = () => paint(k, layer)
  kept === smoothLayers && sampleSmoothly(k, layer.canvas)
  kept.set(k, layer)
  return layer
}
