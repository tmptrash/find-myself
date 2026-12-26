import { loadPictureCopy } from '../sections/forest/utils/forest-picture.js'
import * as BakeCache from '../utils/bake-cache.js'
import { drawFiltered } from '../utils/canvas-filter.js'
import { isTouchDevice } from '../utils/touch-input.js'
import { applyForestFilmGrainToCanvas } from '../sections/forest/utils/forest-parallax-grain.js'
import { CFG } from '../cfg.js'
//
// The menu's frame: a painted picture (menu.png, the game loads its
// compact copy) of four rings one under another, joined by roots — a tree's
// boughs, earth, stones, lava rock —, each with a picture painted inside
// it: a level's cell. The hero is in the one chosen, in the middle of its
// height, drawn over the frame.
// What is painted lies in ART (px of the picture). Each cell (CELLS, top to
// bottom) is given by the outline of its painting, traced along the ring's
// inner edge (`edge`); what stands in a cell hangs CELL_MIDDLE of the way
// down its painting — a little over half way: the oval narrows to a point
// at its foot, and the eye reads its middle higher —, CELL_MARGIN px of the
// picture off its top and foot (narrower there than what stands in it). A
// cell's mask (onDrawMask: what is drawn in a cell alone is drawn through
// it) is that outline.
// A level closed yet has its cell dark inside, with a "?" in its middle
// (onDrawClosed): the insides stand on a picture of their own
// (menu_closed.png, on the same px as the frame's), cut out along the ring's
// painted inner edge, so what reaches in from the ring — roots, moss,
// stones — stays before the dark. A new menu.png needs a new one of it.
// A dark halo round the frame's outer silhouette sets it off the backdrop
// (HALO_WIDTH view px wide, dark at the frame's edge, fading to nothing):
// baked once per size from the picture's alpha — the silhouette is every
// pixel the picture's opaque part encloses (holes filled, found by
// flooding the see-through pixels from the picture's border), grown
// HALO_GROW px, blurred HALO_BLUR px, with the silhouette itself taken
// out — but for its rim, HALO_UNDER px in: the picture's soft edge, half
// see-through, lies over the halo, not over the backdrop (over a light
// one, the forest's, its pixels showed as a light seam all round the
// frame) — and kept in the bake cache. On a phone or a tablet, where the
// frame is small, the halo is HALO_TOUCH as wide: at its full width it was
// a black cloud wider than the rings themselves.
//
// The frame is laid out by its height on the screen and the place of its
// painted part's top left corner; a point of the screen is in the cell
// whose band it lies in (cellAt: the bands meet half way between two
// cells), within the painted part's width.
//
const URL = 'compact/menu.webp'
const CLOSED_URL = 'compact/menu_closed.webp'
const SPRITE = 'menu-frame'
const CLOSED_SPRITE = 'menu-frame-closed'
const CLOSED_PAD = 14
const ART = { x1: 374, y1: 9, x2: 704, y2: 1441 }
const CELLS = [
  { edge: [[547, 78], [575, 81], [597, 87], [614, 102], [618, 125], [628, 132], [639, 148], [649, 167], [654, 192], [652, 212], [648, 232], [648, 252], [639, 268], [629, 286], [613, 299], [592, 313], [572, 327], [554, 335], [541, 332], [524, 321], [510, 311], [503, 303], [485, 289], [465, 275], [449, 258], [442, 242], [438, 222], [435, 202], [437, 185], [442, 165], [449, 145], [459, 128], [472, 115], [490, 97], [510, 91], [527, 82]] },
  { edge: [[551, 431], [578, 438], [606, 451], [626, 465], [639, 485], [649, 509], [653, 532], [653, 552], [650, 575], [644, 595], [629, 615], [613, 636], [595, 653], [575, 663], [557, 670], [544, 680], [534, 676], [510, 666], [490, 656], [469, 643], [452, 622], [442, 602], [435, 579], [433, 552], [434, 529], [440, 507], [450, 489], [465, 469], [486, 454], [510, 441], [524, 433]] },
  { edge: [[547, 782], [578, 791], [606, 808], [619, 831], [636, 842], [641, 869], [647, 892], [649, 916], [644, 932], [636, 946], [633, 962], [628, 976], [619, 989], [606, 1000], [588, 1010], [572, 1020], [554, 1035], [547, 1038], [534, 1030], [516, 1023], [498, 1017], [490, 1007], [469, 989], [452, 972], [440, 956], [434, 932], [430, 906], [431, 892], [434, 882], [445, 859], [455, 836], [464, 819], [480, 808], [506, 795], [527, 790]] },
  { edge: [[544, 1143], [562, 1148], [592, 1162], [614, 1178], [626, 1196], [639, 1219], [644, 1239], [648, 1256], [649, 1276], [644, 1296], [636, 1313], [633, 1326], [619, 1336], [603, 1349], [588, 1367], [572, 1380], [557, 1390], [544, 1392], [534, 1389], [513, 1374], [493, 1365], [472, 1360], [460, 1346], [449, 1329], [445, 1303], [446, 1281], [448, 1246], [452, 1229], [464, 1206], [475, 1186], [490, 1165], [513, 1153], [531, 1145]] }
]
const HALF = 0.5
const CELL_MARGIN = 20
const CELL_MIDDLE = 0.43
const MARK_MIDDLE = 0.49
const HALO_SPRITE = 'menu-frame-halo'
const HALO_BAKE = 'halo'
const HALO_WIDTH = 42
const HALO_GROW = 13
const HALO_BLUR = 13.5
const HALO_TOUCH = 0.72
const HALO_OPACITY = 0.9
const HALO_SIZE_DIGITS = 1
const HALO_GRAIN_SEED = 7719
const HALO_OPEN_ALPHA = 24
const HALO_GROW_RINGS = [1, HALF]
const HALO_GROW_STEPS = 16
const HALO_UNDER = 3
const FULL_TURN = Math.PI * 2
const BYTE_MAX = 255
const CHANNELS = 4
const ALPHA_AT = 3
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
 * @returns {Object} Frame inst: its box (x, y, w, h), its scale, the column a standing hero's middle is on (heroX) and its cells — each its painting's box (x1, y1, x2, y2), size (w, h), middle (mid, view Y), outline (pts) and band (top, bottom)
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
    heroX: across(place, CELLS.reduce((sum, cell) => sum + (leftOf(cell) + rightOf(cell)) * HALF, 0) / CELLS.length),
    cells: CELLS.map((cell, i) => layCell(k, place, cell, i)),
    draw: { sprite: SPRITE, pos: k.vec2(across(place, crop.x), down(place, crop.y)), width: crop.cw * scale, height: crop.ch * scale, opacity: 1 },
    halo: haloDraw(k, place, crop),
    closed: CELLS.map(cell => closedDraw(k, place, cell, loads.get(k).closed))
  }
}

/**
 * How tall a thing standing in the tightest cell can be in a frame `h`
 * view px tall (see CELL_MARGIN): what stands in a cell is sized by it
 * before the frame is made.
 * @param {number} h - The frame's painted part's height (view px)
 * @returns {number} View px
 */
export function leastRoom(h) {
  return leastHeight() * h / (ART.y2 - ART.y1)
}

/**
 * How tall the frame has to be for a thing `room` view px tall to just
 * stand in its tightest cell (the inverse of leastRoom).
 * @param {number} room - View px
 * @returns {number} The frame's painted part's height (view px)
 */
export function heightFor(room) {
  return room * (ART.y2 - ART.y1) / leastHeight()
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
  const entry = { crop: null, copy: null, closed: null, promise: null }
  entry.promise = Promise.all([loadPictureCopy(URL), loadPictureCopy(CLOSED_URL)]).then(copies => onLoaded(k, entry, ...copies))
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
  const bake = `${HALO_BAKE}-${haloShare()}-${h.toFixed(HALO_SIZE_DIGITS)}`
  const canvas = BakeCache.image(scope, bake) ?? keptHalo(scope, bake, bakeHalo(loads.get(k), h / (ART.y2 - ART.y1)))
  k.loadSprite(name, canvas, { singular: true, filter: 'linear' })
}

/**
 * Draws the frame (on the screen), the halo under it.
 * @param {Object} inst - Frame inst
 * @param {number} halo - How much of the halo shows (0 … 1)
 */
export function onDraw(inst, halo) {
  inst.halo.opacity = HALO_OPACITY * halo
  halo > 0 && inst.k.drawSprite(inst.halo)
  inst.k.drawSprite(inst.draw)
}

/**
 * Draws the dark inside of a level closed yet and the "?" in its middle.
 * @param {Object} inst - Frame inst
 * @param {number} i - The cell (0: the top one)
 * @param {string} mark - The "?" glyph's sprite
 * @param {number} opacity - How much of the "?" shows (0 … 1)
 */
export function onDrawClosed(inst, i, mark, opacity) {
  const closed = inst.closed[i]
  inst.k.drawSprite(closed.dark)
  closed.mark.sprite = mark
  closed.mark.opacity = opacity
  opacity > 0 && inst.k.drawSprite(closed.mark)
}

/**
 * Draws a cell's mask (see the header): what k.drawMasked draws by it
 * shows in that cell's painting alone.
 * @param {Object} inst - Frame inst
 * @param {number} i - The cell (0: the top one)
 */
export function onDrawMask(inst, i) {
  inst.k.drawPolygon({ pts: inst.cells[i].pts })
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
  out.x = cell.x1
  out.y = cell.y1
  out.w = cell.w
  out.h = cell.h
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
//
// The dark inside of a cell and the place of its "?".
//
function closedDraw(k, place, cell, crop) {
  const x = leftOf(cell) - CLOSED_PAD
  const y = topOf(cell) - CLOSED_PAD
  const w = rightOf(cell) + CLOSED_PAD - x
  const h = bottomOf(cell) + CLOSED_PAD - y
  return {
    dark: {
      sprite: CLOSED_SPRITE,
      quad: { x: (x - crop.x) / crop.cw, y: (y - crop.y) / crop.ch, w: w / crop.cw, h: h / crop.ch },
      pos: k.vec2(across(place, x), down(place, y)),
      width: w * place.scale,
      height: h * place.scale
    },
    mark: {
      sprite: null,
      pos: k.vec2(across(place, (leftOf(cell) + rightOf(cell)) * HALF), down(place, topOf(cell) + (bottomOf(cell) - topOf(cell)) * MARK_MIDDLE)),
      anchor: 'center',
      opacity: 1
    }
  }
}
function haloName(h) {
  return `${HALO_SPRITE}-${haloShare()}-${h.toFixed(HALO_SIZE_DIGITS)}`
}
function haloPad() {
  return Math.ceil(HALO_WIDTH * haloShare())
}
//
// How wide the halo is on this device, as a share of its full width.
//
function haloShare() {
  return isTouchDevice() ? HALO_TOUCH : 1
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
  const core = document.createElement('canvas')
  core.width = w
  core.height = h
  shrinkInto(core.getContext('2d'), solid)
  const halo = document.createElement('canvas')
  halo.width = w
  halo.height = h
  const hctx = halo.getContext('2d')
  drawFiltered(hctx, { blur: HALO_BLUR * haloShare() }, grown, 0, 0)
  hctx.globalCompositeOperation = 'destination-out'
  hctx.drawImage(core, 0, 0)
  hctx.globalCompositeOperation = 'source-over'
  applyForestFilmGrainToCanvas(halo, HALO_GRAIN_SEED)
  freeCanvas(picture)
  freeCanvas(solid)
  freeCanvas(grown)
  freeCanvas(core)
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
// The silhouette worn HALO_UNDER px in from its edge (only what it covers
// shifted that far every way): the part of the halo cut out under the
// frame, its soft rim left over the halo.
//
function shrinkInto(ctx, solid) {
  ctx.drawImage(solid, 0, 0)
  ctx.globalCompositeOperation = 'destination-in'
  for (let step = 0; step < HALO_GROW_STEPS; step++) {
    const angle = FULL_TURN * step / HALO_GROW_STEPS
    ctx.drawImage(solid, Math.cos(angle) * HALO_UNDER, Math.sin(angle) * HALO_UNDER)
  }
  ctx.globalCompositeOperation = 'source-over'
}
//
// The silhouette laid over itself HALO_GROW px (its share of it) out in every direction
// (two rings of offsets: no scallops on the edge).
//
function growInto(ctx, solid) {
  const grow = HALO_GROW * haloShare()
  HALO_GROW_RINGS.forEach(ring => {
    for (let step = 0; step < HALO_GROW_STEPS; step++) {
      const angle = FULL_TURN * step / HALO_GROW_STEPS
      ctx.drawImage(solid, Math.cos(angle) * grow * ring, Math.sin(angle) * grow * ring)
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
function layCell(k, place, cell, i) {
  const x1 = across(place, leftOf(cell))
  const x2 = across(place, rightOf(cell))
  const y1 = down(place, topOf(cell))
  const y2 = down(place, bottomOf(cell))
  return {
    x1,
    y1,
    x2,
    y2,
    w: x2 - x1,
    h: y2 - y1,
    pts: cell.edge.map(([px, py]) => k.vec2(across(place, px), down(place, py))),
    mid: y1 + (y2 - y1) * CELL_MIDDLE,
    top: i ? down(place, (bottomOf(CELLS[i - 1]) + topOf(cell)) * HALF) : place.y,
    bottom: i < CELLS.length - 1 ? down(place, (bottomOf(cell) + topOf(CELLS[i + 1])) * HALF) : place.y + place.h
  }
}
//
// The height of the least cell's painting its margins leave, in the
// picture's px.
//
function leastHeight() {
  return Math.min(...CELLS.map(cell => bottomOf(cell) - topOf(cell))) - CELL_MARGIN * 2
}
//
// The box of a cell's outline, in the picture's px.
//
function leftOf(cell) {
  return Math.min(...cell.edge.map(p => p[0]))
}
function rightOf(cell) {
  return Math.max(...cell.edge.map(p => p[0]))
}
function topOf(cell) {
  return Math.min(...cell.edge.map(p => p[1]))
}
function bottomOf(cell) {
  return Math.max(...cell.edge.map(p => p[1]))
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
function onLoaded(k, entry, copy, closed) {
  if (!copy || !closed) throw new Error(`Menu frame picture failed to load: ${copy ? CLOSED_URL : URL}`)
  entry.crop = copy.compact
  entry.copy = copy
  entry.closed = closed.compact
  k.loadSprite(SPRITE, copy.img, { singular: true, filter: 'linear' })
  k.loadSprite(CLOSED_SPRITE, closed.img, { singular: true, filter: 'linear' })
}
