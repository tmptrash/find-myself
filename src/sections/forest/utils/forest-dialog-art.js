import { CFG } from '../../../cfg.js'
import * as Branch from '../../../utils/loader-branch.js'
import { settledWithin, FONT_WAIT_MS } from '../../../utils/settled-within.js'
import { loadPictureCopy } from './forest-picture.js'
//
// The forest look of the Yes / No dialog (components/confirm-dialog.js), cut
// out of one painting (assets/forest/dialog.png, made of refs/dialog.png: its
// lettering wiped, its moving parts laid beside it): a board of wood in a
// frame of living branches with the flower, the mushrooms and the hero
// looking over it, the two roots it hangs on, its answers — a golden plank for the
// chosen one, a green one for the other — and its cross. The words are written on them by the
// dialog. All sizes given out are the dialog's design px, SCALE to one of
// the painting: the caller scales the context.
//
const SHEET_URL = 'forest/compact/dialog.webp'
const SCALE = 0.5
const HALF = 0.5
const COLORS = CFG.visual.colors.palette.confirmDialog
//
// The pieces on the painting's sheet (px).
//
const BOARD = { x: 0, y: 0, w: 1470, h: 675 }
const ROOTS = [{ x: 0, y: 683, w: 264, h: 388 }, { x: 272, y: 683, w: 264, h: 388 }]
const PLANKS = { selected: { x: 544, y: 683, w: 404, h: 150 }, normal: { x: 956, y: 683, w: 408, h: 150 } }
const CROSS = { x: 1372, y: 683, w: 120, h: 120 }
const HOVER_TINT = 0.3
//
// The frame's top middle on the board's piece: where the dialog's board-local points
// are counted from.
//
const ORIGIN = { x: 740, y: 115 }
//
// The size the letters' font is asked for at (px): any loads it.
//
const FONT_TRY = 20
let loading = null
let sheet = null

/**
 * The board's sizes and what lies where on it, board-local design px (from the
 * frame's top middle).
 */
export const LAYOUT = {
  w: BOARD.w * SCALE,
  h: 250,
  picture: { x: -ORIGIN.x * SCALE, y: -ORIGIN.y * SCALE, w: BOARD.w * SCALE, h: BOARD.h * SCALE },
  question: { y: 66, size: 37, most: 470 },
  note: { y: 105, size: 20, most: 480 },
  tags: { w: 204, h: 75, at: [{ x: -115, y: 173 }, { x: 111, y: 173 }], size: 31, most: 160 },
  cross: { w: CROSS.w * SCALE, x: 276, y: 45 },
  ties: [{ x: -207.5, y: -12 }, { x: 202.5, y: -12 }],
  rootW: ROOTS[0].w * SCALE
}

/**
 * Loads the picture the dialog is cut out of and the font its words are written in (once a page).
 * @returns {Promise<void>} Resolves once they are in (or have failed: plain wood and the game's own font then)
 */
export function load() {
  loading ??= Promise.all([loadPictureCopy(SHEET_URL), settledWithin(document.fonts?.load?.(`${FONT_TRY}px ${CFG.visual.fonts.dialog}`), FONT_WAIT_MS)]).then(keepSheet)
  return loading
}

/**
 * Paints the board in its frame.
 * @param {CanvasRenderingContext2D} ctx - Context, the picture's top left corner (LAYOUT.picture) at its origin
 */
export function paintBoard(ctx) {
  paintPiece(ctx, BOARD, COLORS.wood)
}

/**
 * Paints a root the board hangs on: its picture from the tie at the bottom up, over and
 * over, every other time upside down, so that it goes on into itself.
 * @param {CanvasRenderingContext2D} ctx - Context
 * @param {number} h - The root's length
 * @param {number} i - Which root: 0 the left, 1 the right
 */
export function paintRoot(ctx, h, i) {
  const root = ROOTS[i]
  const tall = root.h * SCALE
  for (let n = 0; n * tall < h; n++) {
    const isTurned = n % 2 === 1
    ctx.save()
    ctx.translate(0, h - (isTurned ? n : n + 1) * tall)
    ctx.scale(1, isTurned ? -1 : 1)
    paintPiece(ctx, root, null)
    ctx.restore()
  }
}

/**
 * Paints an answer's plank without its label.
 * @param {CanvasRenderingContext2D} ctx - Context, the plank's middle at its origin
 * @param {boolean} selected - It is the chosen one
 */
export function paintTag(ctx, selected) {
  paintMiddle(ctx, selected ? PLANKS.selected : PLANKS.normal, selected ? COLORS.tagSelected : COLORS.tag)
}

/**
 * Paints the cross that closes the board, lit under the cursor.
 * @param {CanvasRenderingContext2D} ctx - Context, the cross's middle at its origin
 * @param {boolean} hovered - The cursor is on it
 */
export function paintCross(ctx, hovered) {
  paintMiddle(ctx, CROSS, COLORS.tag)
  if (!hovered) return
  const w = CROSS.w * SCALE
  ctx.save()
  ctx.globalCompositeOperation = 'source-atop'
  ctx.globalAlpha = HOVER_TINT
  ctx.fillStyle = COLORS.tagSelected
  ctx.fillRect(-w * HALF, -w * HALF, w, w)
  ctx.restore()
}
function keepSheet([copy]) {
  sheet = copy && Branch.kitOf(copy.img, copy.compact)
}
function paintMiddle(ctx, piece, plain) {
  ctx.save()
  ctx.translate(-piece.w * SCALE * HALF, -piece.h * SCALE * HALF)
  paintPiece(ctx, piece, plain)
  ctx.restore()
}
//
// A piece of the sheet at the context's origin; with no sheet its plain
// colour (null: nothing).
//
function paintPiece(ctx, { x, y, w, h }, plain) {
  if (sheet) {
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(sheet.img, (x - sheet.x) * sheet.share, (y - sheet.y) * sheet.share, w * sheet.share, h * sheet.share, 0, 0, w * SCALE, h * SCALE)
  } else if (plain) {
    ctx.fillStyle = plain
    ctx.fillRect(0, 0, w * SCALE, h * SCALE)
  }
}
