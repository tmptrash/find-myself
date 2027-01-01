import * as BakeCache from '../../../utils/bake-cache.js'
import * as RowStrip from './forest-row-strip.js'
//
// Bakes the static earth band and the static sprites drawn over it under the
// ground line (tree roots, the bug's burrow, buoy stalks) into
// one picture, once per live Kaplay instance. Each of those sprites otherwise
// covers its rect of the screen again every frame on top of the band. The picture is wider than a
// texture may be on a phone (2048 px): it goes to the GPU in strips (forest-row-strip.js).
//
const MERGED_SPRITE = 'forest-earth-merged'
const RGBA = 4
const ALPHA_MAX = 255
const mergedByK = new WeakMap()

/**
 * Merges the band and the given layers (back to front, in the order the game
 * drew them) into one picture. It starts at the highest layer top, so
 * rows of a layer tucked above the band's top edge survive. Pixels are read
 * back from the layers' textures, so callers keep their usual bakes. A layer
 * whose texture cannot be read stays out of the merge and keeps being drawn
 * by its owner (see isMerged). Cached per live k: a scene restart reuses it.
 * Owners are marked with markMerged, never per k: other scenes on the same
 * engine (the menu) draw the same sprites on their own.
 * @param {Object} cfg - Merge configuration
 * @param {Object} cfg.k - Kaplay instance
 * @param {HTMLCanvasElement} cfg.band - The earth band's picture: painted on and given back here
 * @param {number} cfg.bandY - World Y of the band's top edge (its left edge is world x 0)
 * @param {Array<{sprite: string, x: number, y: number, opacity?: number}>} cfg.layers - Static layers over the band
 * @param {Array<{x1: number, x2: number}>} [cfg.excludeSpans=[]] - World X spans where something live draws between the band and the layers
 * @returns {{strips: Object, y: number, merged: Set<string>}} The picture's strips (strip-page.js), its world top and the sprites it holds
 */
export function create(cfg) {
  const { k, band, bandY, layers, excludeSpans = [] } = cfg
  const cached = mergedByK.get(k)
  if (cached) return cached
  const topY = Math.min(bandY, ...layers.map(layer => Math.round(layer.y)))
  const canvas = topY === bandY ? band : raised(band, bandY - topY)
  const merged = layInto(canvas.getContext('2d'), k, layers, topY, excludeSpans)
  const inst = { strips: RowStrip.create(k, MERGED_SPRITE, canvas), y: topY, merged }
  BakeCache.freeCanvas(canvas)
  mergedByK.set(k, inst)
  return inst
}

/**
 * The merged picture this engine has already (an entry made it), or none.
 * @param {Object} k - Kaplay instance
 * @returns {Object|undefined} Result of create
 */
export function madeOn(k) {
  return mergedByK.get(k)
}

/**
 * Tells the level's decor owners which of their sprites the merged earth
 * already holds.
 * @param {Array<Object|null>} owners - Component insts whose layers were passed to create
 * @param {{merged: Set<string>}} earth - Result of create
 */
export function markMerged(owners, earth) {
  owners.forEach(owner => { owner && (owner.earthMerged = earth.merged) })
}

/**
 * Whether the merged earth already holds this owner's sprite (the
 * owner then skips drawing it).
 * @param {Object} owner - Component inst marked by markMerged
 * @param {string} sprite - Sprite name
 * @returns {boolean}
 */
export function isMerged(owner, sprite) {
  return owner.earthMerged?.has(sprite) ?? false
}

/**
 * A sprite's pixels read back from its texture (rows top down, colour
 * premultiplied by alpha): what of it is drawn where — e.g. the trees'
 * roots that the stalk-eyes' roots keep clear of.
 * @param {Object} k - Kaplay instance
 * @param {string} name - Sprite name
 * @returns {{w: number, h: number, pixels: Uint8ClampedArray}|null} Null where its texture cannot be read
 */
export function readSpritePixels(k, name) {
  const frame = k.getSprite(name)?.data?.frames?.[0]
  const tex = frame?.tex
  if (!tex?.glTex) return null
  const x = Math.round(frame.q.x * tex.width)
  const y = Math.round(frame.q.y * tex.height)
  const w = Math.round(frame.q.w * tex.width)
  const h = Math.round(frame.q.h * tex.height)
  if (!(w > 0 && h > 0)) return null
  return { w, h, pixels: readTexturePixels(tex.ctx.gl, tex.glTex, x, y, w, h) }
}
//
// Copies one sprite's frame out of its (possibly shared atlas) texture into a
// 2D canvas. Kaplay uploads textures with premultiplied alpha, so colours are
// divided back by alpha for the canvas.
//
function readSpriteCanvas(k, name) {
  const read = readSpritePixels(k, name)
  if (!read) return null
  const { w, h, pixels } = read
  unpremultiply(pixels)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  canvas.getContext('2d').putImageData(new ImageData(pixels, w, h), 0, 0)
  return canvas
}
//
// Reads a texture region through a throwaway framebuffer, restoring whatever
// framebuffer Kaplay had bound.
//
function readTexturePixels(gl, glTex, x, y, w, h) {
  const prev = gl.getParameter(gl.FRAMEBUFFER_BINDING)
  const fb = gl.createFramebuffer()
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, glTex, 0)
  const pixels = new Uint8ClampedArray(w * h * RGBA)
  gl.readPixels(x, y, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
  gl.bindFramebuffer(gl.FRAMEBUFFER, prev)
  gl.deleteFramebuffer(fb)
  return pixels
}
//
// The band with so many empty rows over it, itself given back.
//
function raised(band, rows) {
  const canvas = document.createElement('canvas')
  canvas.width = band.width
  canvas.height = band.height + rows
  canvas.getContext('2d').drawImage(band, 0, rows)
  BakeCache.freeCanvas(band)
  return canvas
}
//
// Paints the layers, each read back and given back in its turn (all of them at once were 20 MB more
// for a phone to hold), and tells which were. The context comes as its painter left it.
//
function layInto(ctx, k, layers, topY, excludeSpans) {
  const merged = new Set()
  ctx.save()
  ctx.resetTransform()
  ctx.globalCompositeOperation = 'source-over'
  layers.forEach(({ sprite, x, y, opacity = 1 }) => {
    const part = readSpriteCanvas(k, sprite)
    if (!part) return
    if (!excludeSpans.some(span => x < span.x2 && x + part.width > span.x1)) {
      ctx.globalAlpha = opacity
      ctx.drawImage(part, Math.round(x), Math.round(y) - topY)
      merged.add(sprite)
    }
    BakeCache.freeCanvas(part)
  })
  ctx.restore()
  return merged
}
function unpremultiply(pixels) {
  for (let i = 0; i < pixels.length; i += RGBA) {
    const a = pixels[i + 3]
    if (a === 0 || a === ALPHA_MAX) continue
    const f = ALPHA_MAX / a
    pixels[i] *= f
    pixels[i + 1] *= f
    pixels[i + 2] *= f
  }
}
