import { createSeededRandom } from '../../../utils/seeded-random.js'
import * as Atlas from '../../cave/utils/cave-atlas.js'
import { FOREST_PAL } from './forest-palette.js'
//
// What lies in the forest's soil right under its top, as in the cave's: small pebbles of the cave's own stones and grains a pixel
// big, lighter and darker, the fewer the deeper. No layer of another colour: the soil is one from the top down.
// They are scattered by CELL px wide stretches, each with its own randomness: a picture painted beside another goes on from it.
//
const CELL = 64
const PEBBLES = { count: 2, h: 3, range: 5, deep: 3, spread: 7, shade: 0.45 }
const GRAINS = { count: 22, deep: 2, spread: 9, alpha: 0.45 }
const SEED = 8123

/**
 * Paints them along the ground's line, on soil that is there (its pictures not let go of yet: Soil.release).
 * @param {CanvasRenderingContext2D} ctx
 * @param {Object} opts
 * @param {number} opts.x1 - Where they begin
 * @param {number} opts.x2 - Where they end
 * @param {(x: number) => number} opts.lineAt - The hills' line's Y at an X
 */
export function paint(ctx, { x1, x2, lineAt }) {
  for (let cell = Math.floor(x1 / CELL); cell * CELL < x2; cell++) {
    const rng = createSeededRandom(SEED + cell)
    const spots = count => Array.from({ length: count }, () => ({ x: (cell + rng()) * CELL, deep: -Math.log(1 - rng()) }))
    spots(PEBBLES.count).forEach(spot => paintPebble(ctx, spot, lineAt, rng))
    spots(GRAINS.count).forEach(spot => paintGrain(ctx, spot, lineAt, rng))
  }
}
function paintPebble(ctx, { x, deep }, lineAt, rng) {
  const h = PEBBLES.h + rng() * PEBBLES.range
  const name = Atlas.SOIL_STONES[Math.floor(rng() * Atlas.SOIL_STONES.length)]
  const { pebble } = FOREST_PAL.forestFloor.topsoil
  Atlas.drawPiece(ctx, name, x, lineAt(x) + PEBBLES.deep + deep * PEBBLES.spread + h, h, { flip: rng() < 0.5, shade: pebble, shadeAmount: PEBBLES.shade })
}
function paintGrain(ctx, { x, deep }, lineAt, rng) {
  const { light, dark } = FOREST_PAL.forestFloor.topsoil
  ctx.save()
  ctx.globalAlpha = GRAINS.alpha
  ctx.fillStyle = rng() < 0.5 ? light : dark
  ctx.fillRect(x, lineAt(x) + GRAINS.deep + deep * GRAINS.spread, 1, 1)
  ctx.restore()
}
