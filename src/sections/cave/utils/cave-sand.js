import { fbm2 } from '../../../utils/gradient-noise.js'
import { noise1 } from '../../../utils/value-noise.js'
import { CAVE_CFG } from '../cfg.js'
//
// Sand settled on a bed under water (the upper lake's, the pool's), seen
// cut away from the side (CAVE_CFG.colors.sand). Its `look`: `h` px deep
// over the bed, swelling in drifts `drift` px more every `driftLen` px,
// rippled `ripple` px every `rippleLen` px — sharp little crests with round
// troughs between, here closer, there wider and flatter (WARP, WARP_LEN,
// FLAT_LEN), as water leaves them —, none where the bed is steeper
// than `steep` (its slope read SLOPE_DX px either side), its top never
// over `least` (world Y; none: any). It lies on down `under` px into the
// soil (UNDER if not given: a bed drawn under the soil hides it there).
//
// It is painted px by px (fill), each px a tone between the sand's own and
// its light or its dark: lit along its crest, more where the crest faces the
// light (upper left), LIT_DEEP px down; darker the deeper it lies (DEEP); in
// broad patches (PATCH, PATCH_LEN) and thin layers laid down one on another
// (LAYER, LAYER_LEN px thick, wandering); and grains all over it, some dark,
// some light (GRAIN …). Baked at BAKE px a world px.
//
const C = CAVE_CFG.colors.sand
const SLOPE_DX = 6
const UNDER = 6
const WARP = 9
const WARP_LEN = 41
const FLAT_LEN = 57
const FLAT_LEAST = 0.35
const RIPPLE_SEED = 7751
const FLAT_SEED = 7752
const PATCH_SEED = 7753
const LAYER_SEED = 7754
const LIT = 0.95
const LIT_DEEP = 2.2
const LIT_LEAST = 0.35
const LIT_SLOPE = 0.9
const FACE_DX = 1.5
const DEEP = 0.62
const DEEP_POW = 1.2
const PATCH = 0.3
const PATCH_LEN = 24
const LAYER = 0.13
const LAYER_LEN = 3.4
const LAYER_WANDER = 5
const LAYER_WANDER_LEN = 38
const GRAIN = 0.16
const GRAIN_DARK = 0.2
const GRAIN_LIGHT = 0.16
const GRAIN_DARK_BY = 0.8
const GRAIN_LIGHT_BY = 0.85
const BAKE = 2
const RGBA = 4
const OPAQUE = 255
const HALF = 0.5

/**
 * The sand's top at a world X over a bed (the bed itself where it is too
 * steep for any to lie on it).
 * @param {{h: number, drift: number, driftLen: number, ripple: number, rippleLen: number, steep: number, least?: number, under?: number}} look - Its look (see the module's note)
 * @param {(x: number) => number} bedAt - The bed's world Y at a world X
 * @param {number} x - World X
 * @returns {number} World Y
 */
export function topAt(look, bedAt, x) {
  const bed = bedAt(x)
  const slope = Math.abs(bedAt(x + SLOPE_DX) - bedAt(x - SLOPE_DX)) / (2 * SLOPE_DX)
  const lies = Math.max(0, 1 - slope / look.steep)
  const swell = noise1(x / look.driftLen, RIPPLE_SEED) * look.drift + rippleAt(look, x)
  return Math.min(bed, Math.max(look.least ?? -Infinity, bed - (look.h + swell) * lies))
}

/**
 * Paints the sand over a bed between two world X's, its body down into the
 * soil.
 * @param {CanvasRenderingContext2D} ctx - World-translated context
 * @param {() => number} rng - Random numbers for its grains
 * @param {Object} look - Its look (see topAt)
 * @param {(x: number) => number} bedAt - The bed's world Y at a world X
 * @param {number} x1 - World X it starts at
 * @param {number} x2 - World X it ends at
 */
export function paint(ctx, rng, look, bedAt, x1, x2) {
  const under = look.under ?? UNDER
  fill(ctx, rng, { x1, x2, topAt: x => topAt(look, bedAt, x), footAt: x => bedAt(x) + under, crestAt: x => topAt(look, bedAt, x) })
}

/**
 * Fills a band with sand: column by column from its top to its foot (none
 * where the one is not over the other).
 * @param {CanvasRenderingContext2D} ctx - World-translated context
 * @param {() => number} rng - Random numbers for its grains
 * @param {Object} band
 * @param {number} band.x1 - World X it starts at
 * @param {number} band.x2 - World X it ends at
 * @param {(x: number) => number} band.topAt - World Y of its top
 * @param {(x: number) => number} band.footAt - World Y of its foot
 * @param {(x: number) => number} band.crestAt - World Y of the sand's crest over it (what it is lit from: its top, or higher for a band under other sand)
 */
export function fill(ctx, rng, { x1, x2, topAt: topOf, footAt, crestAt }) {
  const w = Math.ceil((x2 - x1) * BAKE)
  const cols = Array.from({ length: w }, (_, i) => columnOf(x1 + i / BAKE, topOf, footAt, crestAt))
  const y1 = Math.floor(Math.min(...cols.map(col => col.top)))
  const y2 = Math.ceil(Math.max(...cols.map(col => col.foot)))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = Math.max(1, (y2 - y1) * BAKE)
  const own = canvas.getContext('2d')
  const image = own.createImageData(canvas.width, canvas.height)
  const tones = [C.dark, C.sand, C.light].map(rgbOf)
  cols.forEach((col, i) => fillColumn(image, rng, col, i, y1, tones))
  own.putImageData(image, 0, 0)
  ctx.drawImage(canvas, x1, y1, w / BAKE, canvas.height / BAKE)
  canvas.width = 0
  canvas.height = 0
}
//
// How much the ripples add at x (see WARP): a crest is a sharp cusp, a trough
// a round hollow.
//
function rippleAt(look, x) {
  const at = x + noise1(x / WARP_LEN, RIPPLE_SEED) * WARP
  const tall = FLAT_LEAST + noise1(x / FLAT_LEN, FLAT_SEED) * (1 - FLAT_LEAST) * 2
  return look.ripple * tall * (1 - 2 * Math.abs(Math.sin(Math.PI * at / look.rippleLen)))
}
//
// A column of sand: where it lies, how far its crest faces the light (0 …
// 1) and how far its layers have wandered there.
//
function columnOf(x, topOf, footAt, crestAt) {
  const facing = (crestAt(x - FACE_DX) - crestAt(x + FACE_DX)) / (2 * FACE_DX)
  return {
    x,
    top: topOf(x),
    foot: footAt(x),
    crest: crestAt(x),
    lit: Math.max(LIT_LEAST, Math.min(1, HALF + facing * LIT_SLOPE)),
    wander: noise1(x / LAYER_WANDER_LEN, LAYER_SEED) * LAYER_WANDER
  }
}
function fillColumn(image, rng, col, i, y1, [dark, sand, light]) {
  if (col.foot <= col.top) return
  const from = Math.max(0, Math.round((col.top - y1) * BAKE))
  const to = Math.min(image.height, Math.round((col.foot - y1) * BAKE))
  for (let row = from; row < to; row++) {
    const tone = toneAt(rng, col, y1 + row / BAKE)
    const toward = tone > 0 ? light : dark
    const by = Math.min(1, Math.abs(tone))
    const at = (row * image.width + i) * RGBA
    for (let c = 0; c < 3; c++) image.data[at + c] = sand[c] + (toward[c] - sand[c]) * by
    image.data[at + 3] = OPAQUE
  }
}
//
// The tone of a px of the sand: -1 its dark … 0 its own … 1 its light.
//
function toneAt(rng, col, y) {
  const deep = y - col.crest
  const share = Math.max(0, Math.min(1, deep / Math.max(1, col.foot - col.crest)))
  const layer = Math.sin((deep + col.wander) * Math.PI * 2 / LAYER_LEN) * LAYER * share
  const patch = fbm2(col.x / PATCH_LEN, y / PATCH_LEN * 2, PATCH_SEED, 2) * PATCH
  const roll = rng()
  let grain = (rng() * 2 - 1) * GRAIN
  roll < GRAIN_DARK && (grain -= GRAIN_DARK_BY * rng())
  roll > 1 - GRAIN_LIGHT && (grain += GRAIN_LIGHT_BY * rng())
  return LIT * col.lit * Math.exp(-Math.max(0, deep) / LIT_DEEP) - DEEP * share ** DEEP_POW + layer + patch + grain
}
function rgbOf(hex) {
  return [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16))
}
