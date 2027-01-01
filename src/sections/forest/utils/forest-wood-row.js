import { CFG } from '../../../cfg.js'
import { renderBushStrip } from './forest-bush-strip.js'
import { BUSH_SHEET, drawForestPictureBushes } from './forest-picture-bushes.js'
import { TREE_SHEET, drawForestPictureTrees } from './forest-picture-trees.js'
import * as TreePlan from './forest-tree-plan.js'
//
// The three rows of wood behind the forest, alike in the level and in the menu's backdrop. A row has ground of its own, in soft
// hills up to `up` px over the line (`seed`: which), its trees (`sheet`, how big) on it and bushes at their feet: from a sheet of
// pictures, or the far row's leafy strip. Before the near row's trees, behind them, see-through shrubs (SHRUBS): what stands farther shows in them.
// The near row runs down to the lake: its bank is all overgrown (BANK), so that no bare ground shows over the water.
//
const ROWS = {
  far: { sheet: TREE_SHEET.FAR, tree: 0.62, up: 46, seed: 31, bush: 1.55, sink: 8 },
  mid: { sheet: TREE_SHEET.MID, tree: 0.8, up: 40, seed: 47, bushes: BUSH_SHEET.MID, bush: 0.56, sink: 8 },
  near: { sheet: TREE_SHEET.MID, tree: 0.96, up: 30, seed: 59, bushes: BUSH_SHEET.NEAR, bush: 0.36, sink: 8, hasShrubs: true, hasBank: true }
}
const GROUND_STEP = 8
const NO_PULL = { x: 0, share: 0 }
//
// Trees stand this far past the row's ends too: their crowns reach in (world px).
//
const TREE_ROOM = 160
//
// The bank: hedges one before another down the slope (how far down, 0: the row's ground, 1: the water's edge, which is `down` px
// under the ground's flat line; how big), before the first of them saplings, one about `every` px, none nearer
// than `apart` px to a dead branch of the trees behind: it would seem to stick out of the sapling's leaves.
//
const BANK = { hedges: [{ at: 0.45, bush: 0.32 }, { at: 1, bush: 0.27 }], down: 6, every: 300, apart: 95 }
const SHRUBS = { scale: 0.86, alpha: 0.5, room: 240, down: 12 }

/**
 * Paints a row's ground, trees and bushes.
 * @param {CanvasRenderingContext2D} ctx - The row's canvas (moved by whole px only)
 * @param {string} name - far, mid or near
 * @param {Object} at
 * @param {number} at.x1 - Its left end
 * @param {number} at.x2 - Its right end
 * @param {number} at.floorY - Y of the ground's flat line
 * @param {number} at.top - Y over which nothing is seen
 * @param {number} at.bottom - Y down to which the row is filled
 * @param {number} at.every - About one big tree so many world px
 * @param {number} [at.scale=1] - Px a world px
 * @param {{x: number, share: number}} [at.pull] - Its trees stand nearer to that X, by this share of the way
 * @param {(x: number) => Object} at.bushColorAt - The far strip's colour by X
 * @param {number} [at.eastX] - From here on the far strip breaks into clumps
 * @param {() => number} [at.rng=Math.random] - Random in [0, 1): what stands where and how
 * @returns {Object} Where birds may sit on its trees, and their crowns (drawForestPictureTrees)
 */
export function paint(ctx, name, { x1, x2, floorY, top, bottom, every, scale = 1, pull = NO_PULL, bushColorAt, eastX, rng = Math.random }) {
  const row = ROWS[name]
  const groundAt = x => floorY - TreePlan.groundUp(x / scale, row.up, row.seed) * scale
  paintGround(ctx, name, x1, x2, groundAt, bottom)
  row.hasShrubs && paintShrubs(ctx, x1, x2, groundAt, floorY, scale, rng)
  const trees = drawForestPictureTrees(ctx, row.sheet, TreePlan.plan(outOf(x1 - TREE_ROOM * scale, pull), outOf(x2 + TREE_ROOM * scale, pull), every * scale, rng, x => x + (pull.x - x) * pull.share), {
    baseAt: x => groundAt(x) + row.sink * scale,
    scale: row.tree * scale,
    step: every * scale,
    top,
    rng
  })
  row.bushes
    ? drawForestPictureBushes(ctx, row.bushes, x1, x2, groundAt, row.bush * scale, rng)
    : renderBushStrip(ctx, { x1, x2, baseAt: groundAt, heightScale: row.bush * scale, colorAt: bushColorAt, eastX, rng })
  return row.hasBank ? overgrow(paintBank(ctx, row, x1, x2, groundAt, floorY, scale, top, trees.seats, rng), trees) : trees
}
//
// The overgrown slope from the row's ground down to the water; returns its saplings' crowns.
//
function paintBank(ctx, row, x1, x2, groundAt, floorY, scale, top, seats, rng) {
  const lineAt = at => x => groundAt(x) + (floorY + BANK.down * scale - groundAt(x)) * at
  const every = BANK.every * scale
  const saplings = TreePlan.saplings(x1, x2, every, rng).filter(({ x }) => !seats.some(seat => Math.abs(seat.x - x) < BANK.apart * scale))
  const { crowns } = drawForestPictureTrees(ctx, row.sheet, saplings, { baseAt: lineAt(BANK.hedges[0].at), scale: row.tree * scale, step: every, top, rng })
  BANK.hedges.forEach(({ at, bush }) => drawForestPictureBushes(ctx, row.bushes, x1, x2, lineAt(at), bush * scale, rng))
  return crowns
}
//
// The row's trees with the saplings before them: no bird sits where a sapling's leaves are.
//
function overgrow(crowns, trees) {
  const isFree = ({ x, y }) => !crowns.some(({ x1, y1, x2, y2 }) => x > x1 && x < x2 && y > y1 && y < y2)
  return { perches: trees.perches.map(tree => tree.filter(isFree)), crowns: [...trees.crowns, ...crowns] }
}
//
// Which planned X the pull brings to this one.
//
function outOf(x, { x: middle, share }) {
  return (x - middle * share) / (1 - share)
}
function paintGround(ctx, name, x1, x2, groundAt, bottom) {
  ctx.fillStyle = CFG.visual.forest.backTrees.ground[name]
  ctx.beginPath()
  ctx.moveTo(x1, bottom)
  for (let x = x1; x <= x2; x += GROUND_STEP) ctx.lineTo(x, groundAt(x))
  ctx.lineTo(x2, bottom)
  ctx.fill()
}
//
// The see-through shrubs, on a canvas of their own first: where two of them meet they are no denser.
//
function paintShrubs(ctx, x1, x2, groundAt, floorY, scale, rng) {
  const canvas = document.createElement('canvas')
  const left = Math.floor(x1)
  const top = Math.floor(floorY - SHRUBS.room * scale)
  canvas.width = Math.ceil(x2) - left
  canvas.height = Math.ceil((SHRUBS.room + SHRUBS.down) * scale)
  const own = canvas.getContext('2d')
  own.translate(-left, -top)
  drawForestPictureBushes(own, BUSH_SHEET.MID, x1, x2, groundAt, SHRUBS.scale * scale, rng)
  ctx.save()
  ctx.globalAlpha = SHRUBS.alpha
  ctx.drawImage(canvas, left, top)
  ctx.restore()
  canvas.width = 0
  canvas.height = 0
}
