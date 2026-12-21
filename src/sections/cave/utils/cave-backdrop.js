import { CAVE_CFG } from '../cfg.js'
import * as Painted from './cave-painted-back.js'
import * as Rocks from './cave-rock-back.js'
//
// The back of the cave, one of two: the rocks drawn by code, three layers
// deep (cave-rock-back.js), or the owner's painted halls (cave-painted-back.js)
// — cfg `rocks.on`, or the layers panel's box while a level runs (choose).
// Everything else of the game asks here and does not know which it is.
//

/**
 * Bakes the back wall in steps, a pause between them, so a loader keeps
 * moving.
 * @param {{w: number, h: number}} view - The window's size (world px)
 * @param {(share: number) => void} [onProgress] - Told how far it is (0 … 1)
 * @param {boolean} [withSoil=false] - The soil's layers are wanted next, in one go: built here as well if the wall had to be baked
 * @returns {Promise<void>}
 */
export function prewarm(view, onProgress = null, withSoil = false) {
  return CAVE_CFG.rocks.on ? Rocks.prewarm(view, onProgress, withSoil) : Painted.prewarm(onProgress)
}

/**
 * Whether the back wall can be created with nothing baked.
 * @param {Object} k - Kaplay instance
 * @returns {boolean}
 */
export function isPainted(k) {
  return CAVE_CFG.rocks.on ? Rocks.isLoaded(k) : Painted.isPainted()
}

/**
 * The back wall on this k.
 * @param {Object} k - Kaplay instance
 * @param {{w: number, h: number}} view - Visible world window size
 * @returns {Object} Backdrop instance
 */
export function create(k, view) {
  const { on } = CAVE_CFG.rocks
  return { k, view, on, rocks: on ? Rocks.create(k, view) : null, painted: on ? null : Painted.create(k, view), asked: 0 }
}

/**
 * Draws the window's part of the back wall.
 * @param {Object} inst - Backdrop instance
 * @param {{left: number, top: number, right: number, bottom: number}} view - Visible world rect
 */
export function onDraw(inst, view) {
  inst.on ? Rocks.onDraw(inst.rocks, view) : Painted.onDraw(inst.painted, view)
}

/**
 * Paints the back wall over a world rect into a 2D canvas, as a window of
 * that size there shows it (the forest's peek, the menu's pictures).
 * @param {CanvasRenderingContext2D} ctx - World-translated context
 * @param {{x1: number, y1: number, x2: number, y2: number}} rect - World rect
 */
export function paintBackdrop(ctx, rect) {
  CAVE_CFG.rocks.on ? Rocks.paintOn(ctx, rect) : Painted.paintBackdrop(ctx, rect)
}

/**
 * Gives back what paintBackdrop drew from (it is on the picture now).
 */
export function release() {
  Rocks.release()
}

/**
 * The layers panel's choice: which of the two backs is drawn, and the rocks'
 * numbers (cfg `rocks`, those that are changed). Baked in steps while the old
 * one is still drawn; the choice made last is the one that stays.
 * @param {Object} inst - Backdrop instance
 * @param {{on: boolean, rocks: Object}} choice - The rocks or the painted halls; the rocks' changed numbers
 * @returns {Promise<void>}
 */
export async function choose(inst, { on, rocks }) {
  const mine = ++inst.asked
  const made = on ? await Rocks.remake(inst.k, inst.view, rocks, () => inst.asked === mine) : await paintedOne(inst)
  if (!made || inst.asked !== mine) return
  const old = inst.rocks
  inst[on ? 'rocks' : 'painted'] = made
  inst.on = on
  on && old && old !== made && Rocks.destroy(old, made)
}
async function paintedOne(inst) {
  if (inst.painted) return inst.painted
  await Painted.prewarm()
  return Painted.create(inst.k, inst.view)
}
