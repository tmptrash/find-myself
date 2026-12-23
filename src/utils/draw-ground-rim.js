import { nextSeed } from './seeded-random.js'
import * as MossCushion from './moss-cushion.js'
//
// Canvas2D ragged ground rim: replaces a ruler-straight ground line with the
// reference's busy edge — a dark wavy soil lip, crumbly earth lumps, cushions
// of green and of yellow moss (moss-cushion.js) with bare stretches between,
// and a few fallen twigs. It lies on the walkable line floorY or, where the
// ground is uneven (riseAt), as far over it as the ground rises there.
//
const RIM_STEP = 3
const RIM_LIP_DEPTH_MIN = 3.5
const RIM_LIP_DEPTH_RANGE = 4
const RIM_LIP_WAVE_A = 0.09
const RIM_LIP_WAVE_B = 0.23
const RIM_LIP_WAVE_A_AMP = 1.6
const RIM_LIP_WAVE_B_AMP = 1
const RIM_LIP_JITTER = 1.4
const RIM_PATCH_MIN = 14
const RIM_PATCH_RANGE = 46
const RIM_PATCH_GAP_MAX = 18
const RIM_PATCH_MOSS_CHANCE = 0.5
const RIM_PATCH_DRY_CHANCE = 0.35
const RIM_PATCH_RISE_MIN = 2.5
const RIM_PATCH_RISE_RANGE = 3.5
const RIM_PATCH_HANG_MIN = 2
const RIM_PATCH_HANG_RANGE = 5
const RIM_LUMP_SPACING_MIN = 10
const RIM_LUMP_SPACING_RANGE = 22
const RIM_LUMP_R_MIN = 1.5
const RIM_LUMP_R_RANGE = 2.5
const RIM_TWIG_SPACING_MIN = 70
const RIM_TWIG_SPACING_RANGE = 120
const RIM_TWIG_LEN_MIN = 6
const RIM_TWIG_LEN_RANGE = 9
const RIM_TWIG_PX = 1.2
const RIM_BOUNDS_UP = 10
const RIM_BOUNDS_DOWN = 12

/**
 * Paints the ragged ground rim along [x1, x2] at floorY.
 * @param {CanvasRenderingContext2D} ctx
 * @param {Object} opts
 * @param {number} opts.x1 - Left world X
 * @param {number} opts.x2 - Right world X
 * @param {number} opts.floorY - Walkable ground Y
 * @param {function(number): number} [opts.riseAt] - How far the ground rises over it at an X (px)
 * @param {() => number} opts.rng - Seeded random in [0, 1)
 * @param {Object} opts.colors - CSS colours
 * @param {string} opts.colors.soil - Dark soil lip
 * @param {string} opts.colors.earth - Crumbly lumps
 * @param {string[]} opts.colors.moss - Green moss, dark to lit
 * @param {string[]} opts.colors.dry - Yellow moss, dark to lit
 * @param {Object} [opts.parts] - Separate targets per part, painted with the
 *   same random run as the whole rim: {ground, cushions, twigs} contexts
 *   (ground = soil lip and lumps, cushions = moss); a
 *   missing one falls back to ctx
 */
export function drawGroundRimToCanvas(ctx, opts) {
  const { x1, x2, floorY, riseAt = flat, rng, colors, parts = {} } = opts
  const lineAt = x => floorY - riseAt(x)
  const ground = parts.ground ?? ctx
  paintSoilLip(ground, x1, x2, lineAt, rng, colors.soil)
  paintLumps(ground, x1, x2, lineAt, rng, colors.earth)
  paintPatches(parts.cushions ?? ctx, { x1, x2, lineAt, rng, colors })
  paintTwigs(parts.twigs ?? ctx, x1, x2, lineAt, rng, colors.soil)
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
// Dark band hugging the ground line; its lower edge waves and steps so the
// topsoil reads torn rather than ruled.
//
function paintSoilLip(ctx, x1, x2, lineAt, rng, color) {
  const phase = rng() * Math.PI * 2
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(x1, lineAt(x1) - 1)
  for (let x = x1 + 1; x < x2; x++) ctx.lineTo(x, lineAt(x) - 1)
  ctx.lineTo(x2, lineAt(x2) - 1)
  for (let x = x2; x >= x1; x -= RIM_STEP) {
    const wave = Math.sin(x * RIM_LIP_WAVE_A + phase) * RIM_LIP_WAVE_A_AMP + Math.sin(x * RIM_LIP_WAVE_B) * RIM_LIP_WAVE_B_AMP
    const depth = RIM_LIP_DEPTH_MIN + RIM_LIP_DEPTH_RANGE * (0.5 + wave / (2 * (RIM_LIP_WAVE_A_AMP + RIM_LIP_WAVE_B_AMP)))
    ctx.lineTo(x, lineAt(x) + depth + (rng() - 0.5) * RIM_LIP_JITTER)
  }
  ctx.closePath()
  ctx.fill()
}
function paintLumps(ctx, x1, x2, lineAt, rng, color) {
  ctx.fillStyle = color
  for (let x = x1 + rng() * RIM_LUMP_SPACING_MIN; x < x2; x += RIM_LUMP_SPACING_MIN + rng() * RIM_LUMP_SPACING_RANGE) {
    const r = RIM_LUMP_R_MIN + rng() * RIM_LUMP_R_RANGE
    ctx.beginPath()
    ctx.arc(x, lineAt(x) + r * 0.3, r, Math.PI, 0)
    ctx.fill()
  }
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
function paintTwigs(ctx, x1, x2, lineAt, rng, color) {
  ctx.strokeStyle = color
  ctx.lineWidth = RIM_TWIG_PX
  ctx.lineCap = 'round'
  for (let x = x1 + rng() * RIM_TWIG_SPACING_MIN; x < x2; x += RIM_TWIG_SPACING_MIN + rng() * RIM_TWIG_SPACING_RANGE) {
    const len = RIM_TWIG_LEN_MIN + rng() * RIM_TWIG_LEN_RANGE
    const tilt = (rng() - 0.5) * 0.5
    ctx.beginPath()
    const y = lineAt(x) - 1
    ctx.moveTo(x, y)
    ctx.lineTo(x + Math.cos(tilt) * len, y + Math.sin(tilt) * len)
    ctx.stroke()
  }
}
