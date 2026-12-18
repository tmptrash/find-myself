import { loadPictureCopy } from '../sections/forest/utils/forest-picture.js'
//
// The ready screen's title, "rootward": a painted picture (title.png, the
// game loads its compact copy) — cream letters with moss, sprouts,
// mushrooms and roots hanging under them. It is drawn LETTERS_W view px
// across its letters (their cream runs from LETTERS_X1 to LETTERS_X2 px
// of the picture), placed by its letters' middle: across, the middle of
// that run; up and down, the middle of their x-height (MIDDLE_Y px of the
// picture, the round letters' cream from top to foot). What is painted
// of it lies from PAINT_TOP (the mushrooms' caps) to PAINT_FOOT (the
// roots' tips) px of the picture: ABOVE view px over the letters' middle
// and BELOW under it, at full size (a short screen draws it smaller: the
// size a create is given).
//
const URL = 'compact/title.webp'
const SPRITE = 'ready-title'
const LETTERS_W = 450
const LETTERS_X1 = 433
const LETTERS_X2 = 1751
const MIDDLE_Y = 406
const PAINT_TOP = 112
const PAINT_FOOT = 637
const SCALE = LETTERS_W / (LETTERS_X2 - LETTERS_X1)
export const ABOVE = (MIDDLE_Y - PAINT_TOP) * SCALE
export const BELOW = (PAINT_FOOT - MIDDLE_Y) * SCALE
const HALF = 0.5
const MIN_OPACITY = 0.001
//
// The picture as loaded on each live engine (a fresh engine has an empty
// sprite registry): the promise of its load, then its crop.
//
const loads = new WeakMap()

/**
 * Creates the title on the loaded picture (see load): its size and the
 * place of its letters' middle in it, in view px.
 * @param {Object} cfg - Title configuration
 * @param {Object} cfg.k - Kaplay instance (the picture loaded on it)
 * @param {number} cfg.size - Its size, a share of the full one (ABOVE, BELOW)
 * @returns {Object} Title inst: k, w, h (view px), ox, oy (where its letters' middle lies in it)
 */
export function create(cfg) {
  const { k, size } = cfg
  const crop = loads.get(k).crop
  const scale = SCALE * size
  return {
    k,
    w: crop.cw * scale,
    h: crop.ch * scale,
    ox: ((LETTERS_X1 + LETTERS_X2) * HALF - crop.x) * scale,
    oy: (MIDDLE_Y - crop.y) * scale
  }
}

/**
 * Loads the title's picture as a sprite of its own on this engine (once a
 * live k): a texture of its exact size (a packed one would open a whole
 * 2048² page), sampled smoothly (it is drawn scaled down).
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
 * Draws the title with its letters' middle at (x, y) (screen-fixed), at
 * `opacity`.
 * @param {Object} inst - Title inst
 * @param {number} x - The letters' middle X (view px)
 * @param {number} y - The letters' middle Y (view px)
 * @param {number} opacity - Its light now (its flicker)
 */
export function onDraw(inst, x, y, opacity) {
  if (opacity <= MIN_OPACITY) return
  const k = inst.k
  k.drawSprite({ sprite: SPRITE, pos: k.vec2(x - inst.ox, y - inst.oy), width: inst.w, height: inst.h, opacity, fixed: true })
}
//
// The picture is in: its sprite loaded, its crop kept (a picture that
// failed to load is an error the scene shows, never a missing title).
//
function onLoaded(k, entry, copy) {
  if (!copy) throw new Error(`Title picture failed to load: ${URL}`)
  entry.crop = copy.compact
  k.loadSprite(SPRITE, copy.img, { singular: true, filter: 'linear' })
}
