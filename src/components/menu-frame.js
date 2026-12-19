import { loadPictureCopy } from '../sections/forest/utils/forest-picture.js'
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
  const entry = { crop: null, promise: null }
  entry.promise = loadPictureCopy(URL).then(copy => onLoaded(k, entry, copy))
  loads.set(k, entry)
  return entry.promise
}

/**
 * Draws the frame (on the screen).
 * @param {Object} inst - Frame inst
 * @param {number} [opacity=1] - How much of it shows
 */
export function onDraw(inst, opacity = 1) {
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
  k.loadSprite(SPRITE, copy.img, { singular: true, filter: 'linear' })
}
