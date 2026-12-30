import { nextSeed } from './seeded-random.js'
import * as MossCushion from './moss-cushion.js'
//
// Canvas2D ground rim: the thin lit edge of the ground's top and on it cushions
// of green and of yellow moss (moss-cushion.js) with bare stretches between. It lies on the walkable line floorY or, where the
// ground is uneven (riseAt), as far over it as the ground rises there.
//
const EDGE = { over: 1, wide: 2.3, sway: 0.7, wave: 0.11 }
const RIM_PATCH_MIN = 14
const RIM_PATCH_RANGE = 46
const RIM_PATCH_GAP_MAX = 18
const RIM_PATCH_MOSS_CHANCE = 0.5
const RIM_PATCH_DRY_CHANCE = 0.35
const RIM_PATCH_RISE_MIN = 2.5
const RIM_PATCH_RISE_RANGE = 3.5
const RIM_PATCH_HANG_MIN = 2
const RIM_PATCH_HANG_RANGE = 5
const RIM_BOUNDS_UP = 10
const RIM_BOUNDS_DOWN = 12

/**
 * Paints the ground rim along [x1, x2] at floorY.
 * @param {CanvasRenderingContext2D} ctx
 * @param {Object} opts
 * @param {number} opts.x1 - Left world X
 * @param {number} opts.x2 - Right world X
 * @param {number} opts.floorY - Walkable ground Y
 * @param {function(number): number} [opts.riseAt] - How far the ground rises over it at an X (px)
 * @param {() => number} opts.rng - Seeded random in [0, 1)
 * @param {Object} opts.colors - CSS colours
 * @param {string} opts.colors.edge - The lit edge
 * @param {string[]} opts.colors.moss - Green moss, dark to lit
 * @param {string[]} opts.colors.dry - Yellow moss, dark to lit
 * @param {Object} [opts.parts] - Separate targets per part, painted with the
 *   same random run as the whole rim: {ground, cushions} contexts
 *   (ground = the edge, cushions = moss); a missing one falls back to ctx
 */
export function drawGroundRimToCanvas(ctx, opts) {
  const { x1, x2, floorY, riseAt = flat, rng, colors, parts = {} } = opts
  const lineAt = x => floorY - riseAt(x)
  paintEdge(parts.ground ?? ctx, x1, x2, lineAt, colors.edge)
  paintPatches(parts.cushions ?? ctx, { x1, x2, lineAt, rng, colors })
}

/**
 * World bounds of a rim run.
 * @param {number} x1 - Left world X
 * @param {number} x2 - Right world X
 * @param {number} floorY - Walkable ground Y
 * @param {number} [rise=0] - The most the ground rises over it (px)
 * @returns {{x1: number, y1: number, x2: number, y2: number}}
 */
export function groundRimBounds(x1, x2, floorY, rise = 0) {
  return { x1: x1 - RIM_BOUNDS_UP, y1: floorY - rise - RIM_BOUNDS_UP, x2: x2 + RIM_BOUNDS_UP, y2: floorY + RIM_BOUNDS_DOWN }
}
function flat() {
  return 0
}
//
// The ground's top edge, dry and lit: a thin line, here a little wider, there thinner.
//
function paintEdge(ctx, x1, x2, lineAt, color) {
  ctx.fillStyle = color
  for (let x = Math.floor(x1); x < x2; x++) ctx.fillRect(x, lineAt(x) - EDGE.over, 1, EDGE.wide + Math.sin(x * EDGE.wave) * EDGE.sway)
}
//
// Alternating green-moss / yellow-moss / bare runs along the line.
//
function paintPatches(ctx, { x1, x2, lineAt, rng, colors }) {
  let x = x1
  while (x < x2) {
    const len = RIM_PATCH_MIN + rng() * RIM_PATCH_RANGE
    const roll = rng()
    const tones = roll < RIM_PATCH_MOSS_CHANCE ? colors.moss : colors.dry
    roll < RIM_PATCH_MOSS_CHANCE + RIM_PATCH_DRY_CHANCE && MossCushion.paint(ctx, {
      x1: x,
      x2: Math.min(x2, x + len),
      y: lineAt,
      rise: RIM_PATCH_RISE_MIN + rng() * RIM_PATCH_RISE_RANGE,
      hang: RIM_PATCH_HANG_MIN + rng() * RIM_PATCH_HANG_RANGE,
      tones,
      seed: nextSeed(rng)
    })
    x += len + rng() * RIM_PATCH_GAP_MAX
  }
}
