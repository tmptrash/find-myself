import { CFG } from '../cfg.js'
import * as Branch from './loader-branch.js'
import { settledWithin, FONT_WAIT_MS } from './settled-within.js'
import { loadPictureCopy } from '../sections/forest/utils/forest-picture.js'
//
// The painted pieces of the Yes / No dialog (components/confirm-dialog.js), cut out of its
// level's sheet by that level's plan (forest-dialog-plan.js, cave-dialog-plan.js). The words
// are written on them by the dialog. A plan:
//   sheet: the picture's address
//   board, roots, tails, planks (selected, normal), cross: the pieces on it (its px)
//   origin: the board's top middle on its piece — the dialog's board-local points are counted from it
// and, in design px (SCALE to one of the sheet), board-local:
//   boardH: how tall the board is
//   ties: where its roots come to it, a root's piece ending there
//   tailTies: where the tails hang down from under it (none: it has no tails)
//   tags: the answers' middles, how large each is to the touch, its letters' size and the most width for them
//   crossAt: the cross's middle
//   question, note: the lines' heights, sizes and the most width for them
// The caller scales the context.
//
const SCALE = 0.5
const HALF = 0.5
const HOVER_TINT = 0.3
//
// The size the letters' font is asked for at (px): any loads it.
//
const FONT_TRY = 20

/**
 * Creates a look's art, not loaded yet.
 * @param {Object} plan - Its pieces and what lies where (see above)
 * @param {Object} colors - Its palette: plain colours for its pieces while the sheet is not in
 * @returns {Object} Art inst; its `layout` is the plan's design px with the pieces' sizes
 */
export function create(plan, colors) {
  const { board, origin, roots, tails, planks, cross } = plan
  const layout = {
    ...plan,
    picture: { x: -origin.x * SCALE, y: -origin.y * SCALE, ...sizeOf(board) },
    root: sizeOf(roots[0]),
    tail: tails.length ? sizeOf(tails[0]) : null,
    plank: { w: Math.max(planks.selected.w, planks.normal.w) * SCALE, h: planks.selected.h * SCALE },
    crossW: cross.w * SCALE
  }
  return { plan, colors, layout, loading: null, sheet: null }
}

/**
 * Loads the picture the look is cut out of and the font its words are written in (once a page).
 * @param {Object} inst - Art inst
 * @returns {Promise<void>} Resolves once they are in (or have failed: plain colours and the game's own font then)
 */
export function load(inst) {
  inst.loading ??= Promise.all([loadPictureCopy(inst.plan.sheet), settledWithin(document.fonts?.load?.(`${FONT_TRY}px ${CFG.visual.fonts.dialog}`), FONT_WAIT_MS)]).then(loads => keepSheet(inst, loads))
  return inst.loading
}

/**
 * Paints the board.
 * @param {Object} inst - Art inst
 * @param {CanvasRenderingContext2D} ctx - Context, the picture's top left corner (layout.picture) at its origin
 */
export function paintBoard(inst, ctx) {
  paintPiece(inst, ctx, inst.plan.board, inst.colors.board)
}

/**
 * Paints a root the board hangs on: its picture from the tie at the bottom up, over and
 * over, every other time upside down, so that it goes on into itself.
 * @param {Object} inst - Art inst
 * @param {CanvasRenderingContext2D} ctx - Context
 * @param {number} h - The root's length
 * @param {number} i - Which root: 0 the left, 1 the right
 */
export function paintRoot(inst, ctx, h, i) {
  const root = inst.plan.roots[i]
  const tall = root.h * SCALE
  for (let n = 0; n * tall < h; n++) {
    const isTurned = n % 2 === 1
    ctx.save()
    ctx.translate(0, h - (isTurned ? n : n + 1) * tall)
    ctx.scale(1, isTurned ? -1 : 1)
    paintPiece(inst, ctx, root, null)
    ctx.restore()
  }
}

/**
 * Paints the tail of a root under the board.
 * @param {Object} inst - Art inst
 * @param {CanvasRenderingContext2D} ctx - Context
 * @param {number} i - Which root: 0 the left, 1 the right
 */
export function paintTail(inst, ctx, i) {
  paintPiece(inst, ctx, inst.plan.tails[i], null)
}

/**
 * Paints an answer's plank without its label.
 * @param {Object} inst - Art inst
 * @param {CanvasRenderingContext2D} ctx - Context, the plank's middle at its origin
 * @param {boolean} selected - It is the chosen one
 */
export function paintTag(inst, ctx, selected) {
  const { plan, colors } = inst
  paintMiddle(inst, ctx, selected ? plan.planks.selected : plan.planks.normal, selected ? colors.tagSelected : colors.tag)
}

/**
 * Paints the cross that closes the board, lit under the cursor.
 * @param {Object} inst - Art inst
 * @param {CanvasRenderingContext2D} ctx - Context, the cross's middle at its origin
 * @param {boolean} hovered - The cursor is on it
 */
export function paintCross(inst, ctx, hovered) {
  const { plan, colors, layout } = inst
  paintMiddle(inst, ctx, plan.cross, colors.tag)
  if (!hovered) return
  const w = layout.crossW
  ctx.save()
  ctx.globalCompositeOperation = 'source-atop'
  ctx.globalAlpha = HOVER_TINT
  ctx.fillStyle = colors.tagSelected
  ctx.fillRect(-w * HALF, -w * HALF, w, w)
  ctx.restore()
}
function sizeOf({ w, h }) {
  return { w: w * SCALE, h: h * SCALE }
}
function keepSheet(inst, [copy]) {
  inst.sheet = copy && Branch.kitOf(copy.img, copy.compact)
}
function paintMiddle(inst, ctx, piece, plain) {
  ctx.save()
  ctx.translate(-piece.w * SCALE * HALF, -piece.h * SCALE * HALF)
  paintPiece(inst, ctx, piece, plain)
  ctx.restore()
}
//
// A piece of the sheet at the context's origin; with no sheet its plain
// colour (null: nothing).
//
function paintPiece({ sheet }, ctx, { x, y, w, h }, plain) {
  if (sheet) {
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(sheet.img, (x - sheet.x) * sheet.share, (y - sheet.y) * sheet.share, w * sheet.share, h * sheet.share, 0, 0, w * SCALE, h * SCALE)
  } else if (plain) {
    ctx.fillStyle = plain
    ctx.fillRect(0, 0, w * SCALE, h * SCALE)
  }
}
