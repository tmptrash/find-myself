import { loadPictureCopy } from '../sections/forest/utils/forest-picture.js'
import * as BakeCache from '../utils/bake-cache.js'
import { drawFiltered } from '../utils/canvas-filter.js'
import { applyForestFilmGrainToCanvas } from '../sections/forest/utils/forest-parallax-grain.js'
import { CFG } from '../cfg.js'
//
// The menu's frame: a painted picture (menu.png, the game loads its
// compact copy) of four rings one over another — a tree's boughs, a root
// in soil, a ring of stones, cracked lava rock —, each with a see-through
// opening: a level's cell, the menu's backdrop showing through it and the
// hero standing in the one chosen.
// What is painted lies in ART (px of the picture). Each opening (CELLS,
// top to bottom) is given by the box round its see-through part, by its
// `floor`: the picture's row where the ring's lower rim begins under the
// opening's middle (what stands in the cell stands there, its feet
// FEET_SINK px behind the rim: the frame is drawn over it), and by its
// `head`: the lowest row the opening's top edge reaches over the width a
// standing hero takes (how tall a thing standing there can be).
// An opening's mask (onDrawMask: what is drawn in a cell alone is drawn
// through it) is that box grown by MASK_PAD px with its ends rounded all
// the way: it covers every see-through pixel of the opening and nothing
// outside the ring (checked against the picture), the ring drawn over
// the rest of it.
// A dark halo round the frame's outer silhouette sets it off the backdrop
// (HALO_WIDTH view px wide, dark at the frame's edge, fading to nothing):
// baked once per size from the picture's alpha — the silhouette is every
// pixel the picture's opaque part encloses (the openings filled, found by
// flooding the see-through pixels from the picture's border), grown
// HALO_GROW px, blurred HALO_BLUR px, with the silhouette itself taken
// out (the openings stay clear) — and kept in the bake cache.
//
// The frame is laid out by its height on the screen and the place of its
// painted part's top left corner; a point of the screen is in the cell
// whose band it lies in (cellAt: the bands meet half way between two
// openings), within the painted part's width.
//
const URL = 'compact/menu.webp'
const SPRITE = 'menu-frame'
const ART = { x1: 54, y1: 3, x2: 967, y2: 1530 }
const CELLS = [
  { x1: 232, y1: 130, x2: 783, y2: 387, floor: 388, head: 153 },
  { x1: 227, y1: 503, x2: 781, y2: 732, floor: 733, head: 535 },
  { x1: 216, y1: 866, x2: 794, y2: 1066, floor: 1063, head: 876 },
  { x1: 236, y1: 1202, x2: 764, y2: 1439, floor: 1424, head: 1216 }
]
const FEET_SINK = 6
const MASK_PAD = 10
const HALF = 0.5
const HALO_SPRITE = 'menu-frame-halo'
const HALO_BAKE = 'halo'
const HALO_WIDTH = 15
const HALO_GROW = 4
const HALO_BLUR = 4.5
const HALO_OPACITY = 0.7
const HALO_SIZE_DIGITS = 1
const HALO_GRAIN_SEED = 7719
const HALO_OPEN_ALPHA = 24
const HALO_GROW_RINGS = [1, HALF]
const HALO_GROW_STEPS = 16
const FULL_TURN = Math.PI * 2
const BYTE_MAX = 255
const CHANNELS = 4
const ALPHA_AT = 3
export const CELL_COUNT = CELLS.length
export const ASPECT = (ART.x2 - ART.x1) / (ART.y2 - ART.y1)
//
// The picture as loaded on each live engine (a fresh engine has an empty
// sprite registry): the promise of its load, then its crop.
//
const loads = new WeakMap()

/**
 * Creates the frame on the loaded picture (see load): `h` view px tall,
 * its painted part's top left corner at (x, y).
 * @param {Object} cfg - Frame configuration
 * @param {Object} cfg.k - Kaplay instance (the picture loaded on it)
 * @param {number} cfg.x - Its painted part's left edge (view px)
 * @param {number} cfg.y - Its painted part's top edge (view px)
 * @param {number} cfg.h - Its painted part's height (view px)
 * @returns {Object} Frame inst: its box (x, y, w, h), its scale, the column a standing hero's middle is on (heroX) and its cells — each its opening's box (x1, y1, x2, y2), middle (cx, cy), size (w, h), floor (view Y), feet line (feet, view Y) and band (top, bottom)
 */
export function create(cfg) {
  const { k, x, y, h } = cfg
  const crop = loads.get(k).crop
  const scale = h / (ART.y2 - ART.y1)
  const place = { x, y, h, scale }
  return {
    k,
    x,
    y,
    w: (ART.x2 - ART.x1) * scale,
    h,
    scale,
    heroX: across(place, CELLS.reduce((sum, cell) => sum + (cell.x1 + cell.x2) * HALF, 0) / CELLS.length),
    cells: CELLS.map((cell, i) => layCell(place, cell, i)),
    pad: MASK_PAD * scale,
    draw: { sprite: SPRITE, pos: k.vec2(across(place, crop.x), down(place, crop.y)), width: crop.cw * scale, height: crop.ch * scale, opacity: 1 },
    halo: haloDraw(k, place, crop),
    mask: { pos: k.vec2(0, 0), width: 0, height: 0, radius: 0 }
  }
}

/**
 * How tall a thing standing in the tightest cell can be in a frame `h`
 * view px tall (its feet on the feet line, its head under the opening's
 * top): what stands in a cell is sized by it before the frame is made.
 * @param {number} h - The frame's painted part's height (view px)
 * @returns {number} View px
 */
export function leastRoom(h) {
  return Math.min(...CELLS.map(roomOf)) * h / (ART.y2 - ART.y1)
}

/**
 * How tall the frame has to be for a thing `room` view px tall to just
 * stand in its tightest cell (the inverse of leastRoom).
 * @param {number} room - View px
 * @returns {number} The frame's painted part's height (view px)
 */
export function heightFor(room) {
  return room * (ART.y2 - ART.y1) / Math.min(...CELLS.map(roomOf))
}

/**
 * Loads the frame's picture as a sprite of its own on this engine (once a
 * live k): a texture of its exact size, sampled smoothly (it is drawn
 * scaled down).
 * @param {Object} k - Kaplay instance
 * @returns {Promise<void>} Resolves once the sprite is loaded
 */
export function load(k) {
  if (loads.has(k)) return loads.get(k).promise
  const entry = { crop: null, copy: null, promise: null }
  entry.promise = loadPictureCopy(URL).then(copy => onLoaded(k, entry, copy))
  loads.set(k, entry)
  return entry.promise
}

/**
 * Bakes the halo for a frame `h` view px tall (or takes it from the bake
 * cache) and loads it as a sprite on this engine, once: the frame's
 * picture has to be loaded first (see load).
 * @param {Object} k - Kaplay instance
 * @param {number} h - The frame's painted part's height (view px)
 * @param {string} scope - The bake cache scope the halo is kept in (opened by the caller)
 */
export function loadHalo(k, h, scope) {
  const name = haloName(h)
  if (k.getSprite(name)) return
  const bake = `${HALO_BAKE}-${h.toFixed(HALO_SIZE_DIGITS)}`
  const canvas = BakeCache.image(scope, bake) ?? keptHalo(scope, bake, bakeHalo(loads.get(k), h / (ART.y2 - ART.y1)))
  k.loadSprite(name, canvas, { singular: true, filter: 'linear' })
}

/**
 * Draws the frame (on the screen), the halo under it.
 * @param {Object} inst - Frame inst
 * @param {number} [opacity=1] - How much of it shows
 */
export function onDraw(inst, opacity = 1) {
  inst.halo.opacity = HALO_OPACITY * opacity
  inst.k.drawSprite(inst.halo)
  inst.draw.opacity = opacity
  inst.k.drawSprite(inst.draw)
}

/**
 * Draws a cell's mask (see the header): what k.drawMasked draws by it
 * shows in that cell's opening alone, once the frame is drawn over it.
 * @param {Object} inst - Frame inst
 * @param {number} i - The cell (0: the top one)
 */
export function onDrawMask(inst, i) {
  const cell = inst.cells[i]
  const mask = inst.mask
  mask.pos.x = cell.x1 - inst.pad
  mask.pos.y = cell.y1 - inst.pad
  mask.width = cell.w + inst.pad * 2
  mask.height = cell.h + inst.pad * 2
  mask.radius = mask.height * HALF
  inst.k.drawRect(mask)
}

/**
 * The screen box a cell's mask lies in (what is drawn in the cell need
 * be drawn no farther), written to `out`.
 * @param {Object} inst - Frame inst
 * @param {number} i - The cell
 * @param {{x: number, y: number, w: number, h: number}} out - Written
 * @returns {{x: number, y: number, w: number, h: number}} out
 */
export function maskBox(inst, i, out) {
  const cell = inst.cells[i]
  out.x = cell.x1 - inst.pad
  out.y = cell.y1 - inst.pad
  out.w = cell.w + inst.pad * 2
  out.h = cell.h + inst.pad * 2
  return out
}

/**
 * The cell a screen point lies in (see the header).
 * @param {Object} inst - Frame inst
 * @param {number} x - View X
 * @param {number} y - View Y
 * @returns {number} The cell's index, -1 off the frame
 */
export function cellAt(inst, x, y) {
  if (x < inst.x || x > inst.x + inst.w || y < inst.y || y > inst.y + inst.h) return -1
  return inst.cells.findIndex(cell => y >= cell.top && y <= cell.bottom)
}

/**
 * Whether a screen point lies in a cell's opening (its box).
 * @param {Object} inst - Frame inst
 * @param {number} i - The cell
 * @param {number} x - View X
 * @param {number} y - View Y
 * @returns {boolean}
 */
export function isInOpening(inst, i, x, y) {
  const cell = inst.cells[i]
  return x >= cell.x1 && x <= cell.x2 && y >= cell.y1 && y <= cell.y2
}
//
// The halo's sprite as placed: the frame's picture grown by its margin all
// round.
//
function haloDraw(k, place, crop) {
  const pad = haloPad()
  return {
    sprite: haloName(place.h),
    pos: k.vec2(across(place, crop.x) - pad, down(place, crop.y) - pad),
    width: haloSize(crop.cw * place.scale),
    height: haloSize(crop.ch * place.scale),
    opacity: HALO_OPACITY
  }
}
function haloName(h) {
  return `${HALO_SPRITE}-${h.toFixed(HALO_SIZE_DIGITS)}`
}
function haloPad() {
  return Math.ceil(HALO_WIDTH)
}
function haloSize(picture) {
  return Math.ceil(picture) + haloPad() * 2
}
//
// The halo as baked, kept for the next visit.
//
function keptHalo(scope, bake, canvas) {
  BakeCache.keepImage(scope, bake, canvas)
  return canvas
}
//
// The halo's canvas: the picture drawn at its screen size inside its
// margin, the silhouette worked out of its alpha, grown, blurred and
// cleared of the silhouette, then given the film grain.
//
function bakeHalo(entry, scale) {
  const { crop, copy } = entry
  const pad = haloPad()
  const w = haloSize(crop.cw * scale)
  const h = haloSize(crop.ch * scale)
  const picture = document.createElement('canvas')
  picture.width = w
  picture.height = h
  const pctx = picture.getContext('2d', { willReadFrequently: true })
  pctx.drawImage(copy.img, pad, pad, crop.cw * scale, crop.ch * scale)
  const silhouette = silhouetteOf(pctx.getImageData(0, 0, w, h), w, h)
  const solid = document.createElement('canvas')
  solid.width = w
  solid.height = h
  solid.getContext('2d').putImageData(silhouette, 0, 0)
  const grown = document.createElement('canvas')
  grown.width = w
  grown.height = h
  const gctx = grown.getContext('2d')
  growInto(gctx, solid)
  const halo = document.createElement('canvas')
  halo.width = w
  halo.height = h
  const hctx = halo.getContext('2d')
  drawFiltered(hctx, { blur: HALO_BLUR }, grown, 0, 0)
  hctx.globalCompositeOperation = 'destination-out'
  hctx.drawImage(solid, 0, 0)
  hctx.globalCompositeOperation = 'source-over'
  applyForestFilmGrainToCanvas(halo, HALO_GRAIN_SEED)
  freeCanvas(picture)
  freeCanvas(solid)
  freeCanvas(grown)
  return halo
}
//
// The silhouette as an image: the halo's colour, opaque wherever the
// picture's see-through pixels do not reach the border (the openings
// filled in), as the picture's own alpha on the rest (its soft edge).
//
function silhouetteOf(image, w, h) {
  const px = image.data
  const outside = floodOutside(px, w, h)
  const [r, g, b] = haloRgb()
  for (let i = 0; i < w * h; i++) {
    const at = i * CHANNELS
    const alpha = outside[i] ? px[at + ALPHA_AT] : BYTE_MAX
    px[at] = r
    px[at + 1] = g
    px[at + 2] = b
    px[at + ALPHA_AT] = alpha
  }
  return image
}
//
// The see-through pixels (alpha under HALO_OPEN_ALPHA) joined to the
// picture's border, as a flag per pixel.
//
function floodOutside(px, w, h) {
  const outside = new Uint8Array(w * h)
  const stack = []
  for (let x = 0; x < w; x++) {
    markOutside(px, outside, stack, x)
    markOutside(px, outside, stack, (h - 1) * w + x)
  }
  for (let y = 0; y < h; y++) {
    markOutside(px, outside, stack, y * w)
    markOutside(px, outside, stack, y * w + w - 1)
  }
  while (stack.length) {
    const i = stack.pop()
    const x = i % w
    x > 0 && markOutside(px, outside, stack, i - 1)
    x < w - 1 && markOutside(px, outside, stack, i + 1)
    i >= w && markOutside(px, outside, stack, i - w)
    i < w * (h - 1) && markOutside(px, outside, stack, i + w)
  }
  return outside
}
function markOutside(px, outside, stack, i) {
  if (outside[i] || px[i * CHANNELS + ALPHA_AT] >= HALO_OPEN_ALPHA) return
  outside[i] = 1
  stack.push(i)
}
function haloRgb() {
  const hex = CFG.visual.colors.menu.halo.replace('#', '')
  return [0, 2, 4].map(at => parseInt(hex.slice(at, at + 2), 16))
}
//
// The silhouette laid over itself HALO_GROW px out in every direction
// (two rings of offsets: no scallops on the edge).
//
function growInto(ctx, solid) {
  HALO_GROW_RINGS.forEach(ring => {
    for (let step = 0; step < HALO_GROW_STEPS; step++) {
      const angle = FULL_TURN * step / HALO_GROW_STEPS
      ctx.drawImage(solid, Math.cos(angle) * HALO_GROW * ring, Math.sin(angle) * HALO_GROW * ring)
    }
  })
  ctx.drawImage(solid, 0, 0)
}
function freeCanvas(canvas) {
  canvas.width = 0
  canvas.height = 0
}
//
// A cell of the frame as placed on the screen (see create).
//
function layCell(place, cell, i) {
  return {
    x1: across(place, cell.x1),
    y1: down(place, cell.y1),
    x2: across(place, cell.x2),
    y2: down(place, cell.y2),
    cx: across(place, (cell.x1 + cell.x2) * HALF),
    cy: down(place, (cell.y1 + cell.y2) * HALF),
    w: (cell.x2 - cell.x1) * place.scale,
    h: (cell.y2 - cell.y1) * place.scale,
    floor: down(place, cell.floor),
    feet: down(place, cell.floor + FEET_SINK),
    top: i ? down(place, (CELLS[i - 1].y2 + cell.y1) * HALF) : place.y,
    bottom: i < CELLS.length - 1 ? down(place, (cell.y2 + CELLS[i + 1].y1) * HALF) : place.y + place.h
  }
}
//
// The picture px from a cell's feet line up to its opening's top.
//
function roomOf(cell) {
  return cell.floor + FEET_SINK - cell.head
}
//
// A picture's column and row on the screen, the frame placed so.
//
function across(place, px) {
  return place.x + (px - ART.x1) * place.scale
}
function down(place, py) {
  return place.y + (py - ART.y1) * place.scale
}
//
// The picture is in: its sprite loaded, its crop kept (a picture that
// failed to load is an error the scene shows, never a missing frame).
//
function onLoaded(k, entry, copy) {
  if (!copy) throw new Error(`Menu frame picture failed to load: ${URL}`)
  entry.crop = copy.compact
  entry.copy = copy
  k.loadSprite(SPRITE, copy.img, { singular: true, filter: 'linear' })
}
