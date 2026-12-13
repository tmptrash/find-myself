import { createSeededRandom } from '../../../utils/seeded-random.js'
import { noise1 } from '../../../utils/value-noise.js'
import { CAVE_CFG } from '../cfg.js'
import * as Layout from './cave-layout.js'
//
// The soil's own small life, laid over a platform's layer once it is
// painted (paint): earth, not rock — nothing of it a hard edge. All of it
// on the soil only (drawn atop what is there: a layer's outline, its
// solid pixels, stay as they were — what reads the layer reads the same),
// but the shade under an overhang, behind it:
// - patches of a darker or a lighter brown (one a PATCH_AREA px² of the
//   layer, PATCH_R..+RANGE px round, PATCH_ALPHA strong at their middle):
//   no stretch of it one tone;
// - faint layers along its top (STRATA: each about `deep` px under the
//   top, wandering up to `wave` px off it over about `len` px — a value
//   noise, finer ripples STRATA_RIPPLE of that over STRATA_RIPPLE_LEN of
//   its length on it —, and every piece of it a little higher or lower
//   than the next, up to STRATA_SHIFT px (a noise over STRATA_SHIFT_LEN
//   px): a dark line, a lit one under it, STRATA_ALPHA strong, now thin,
//   now thick — STRATA_W..+RANGE px by a noise over STRATA_W_LEN px) —
//   never a whole line: only in pieces, where a value noise along it
//   (STRATA_PIECE px a step, a seed a layer) is over STRATA_GAP, coming up
//   over STRATA_SOFT of it (a line all along the slope, even and parallel
//   to it, read as drawn, not grown);
// - clods (CLODS a px of its width): many near the top, fewer the deeper
//   (their depth under it drawn out of an even spread, CLOD_DEPTH px on
//   the average), CLOD_R..+RANGE px round — most of them small, a few
//   big (the range's share to the power CLOD_R_SKEW) —, up to CLOD_SQUASH
//   flatter than round, turned any way, CLOD_ALPHA more or less by
//   CLOD_ALPHA_VARY of it; each lit at its top left (CLOD_LIT of its
//   radius off its middle) and shaded under its bottom right (its shade
//   CLOD_SHADE of its radius off);
// - small pits (one a PIT_AREA px²: a dark hollow PIT_R..+RANGE px round,
//   a lit lip under it) and grains (GRAINS a px of its width, near the
//   top as the clods: a px light or dark);
// - its top's lit edge (RIM_W px under the first soil of every column,
//   RIM_ALPHA strong): the light from over the cave on its relief;
//   none of what follows the top (the layers, the clods, the grains, the
//   edge) where that top lies under a side wall's soil — a platform runs
//   on into the wall and is painted over it, so its top there is no top:
//   it showed as a lit line across the wall —, all of it growing to its
//   full strength over OPEN_FADE px out of the wall's face;
// - under a ledge (its lowest soil in a column with nothing under it),
//   behind it on the far wall, a soft shade UNDER_H px down from it
//   (UNDER_ALPHA at the most, never as strong as the soil is solid).
// Seeded by the platform (built again, a layer gets the same).
//
const C = CAVE_CFG.earth.detail
const SEED = 4100
const PATCH_AREA = 9000
const PATCH_R = 40
const PATCH_R_RANGE = 90
const PATCH_ALPHA = 0.14
const PATCH_LIGHT = 0.45
const STRATA = [{ deep: 24, wave: 4, len: 70 }, { deep: 52, wave: 6, len: 110 }, { deep: 92, wave: 7, len: 150 }, { deep: 150, wave: 9, len: 190 }]
const STRATA_ALPHA = 0.16
const STRATA_W = 0.5
const STRATA_W_RANGE = 2
const STRATA_W_LEN = 26
const STRATA_RIPPLE = 0.45
const STRATA_RIPPLE_LEN = 0.22
const STRATA_SHIFT = 6
const STRATA_SHIFT_LEN = 34
const STRATA_STEP = 4
const STRATA_PIECE = 38
const STRATA_GAP = 0.56
const STRATA_SOFT = 0.12
const STRATA_SEED = 61
const STRATA_WAVE_SEED = 71
const STRATA_RIPPLE_SEED = 81
const STRATA_SHIFT_SEED = 91
const STRATA_W_SEED = 101
const CLODS = 1.8
const CLOD_DEPTH = 40
const CLOD_R = 0.6
const CLOD_R_RANGE = 3.8
const CLOD_R_SKEW = 3.6
const CLOD_SQUASH = 0.4
const CLOD_ALPHA_VARY = 0.35
const CLOD_LIT = 0.4
const CLOD_SHADE = 0.36
const CLOD_ALPHA = 0.32
const PIT_AREA = 1400
const PIT_R = 0.9
const PIT_R_RANGE = 1.3
const PIT_ALPHA = 0.5
const GRAINS = 0.8
const GRAIN_ALPHA = 0.35
const RIM_W = 2
const RIM_ALPHA = 0.32
const OPEN_FADE = 14
const UNDER_H = 16
const UNDER_ALPHA = 0.32
const SOLID_ALPHA = 128
const RGBA = 4
const ALPHA_AT = 3
const HALF = 0.5
const TAU = Math.PI * 2

/**
 * Lays the soil's small life over a platform's built layer (see the
 * header): its world-translated context, its top (`surface`: the first
 * soil's world Y down each column, NaN where none).
 * @param {{canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, x: number, y: number, surface: Float32Array}} layer - The platform's layer
 * @param {Object} p - PLATFORMS entry
 */
export function paint(layer, p) {
  const rng = createSeededRandom(SEED + p.seed)
  const { ctx, canvas } = layer
  const under = lowestSoil(layer)
  const open = openTops(layer)
  ctx.save()
  ctx.globalCompositeOperation = 'source-atop'
  paintPatches(ctx, rng, layer)
  paintStrata(ctx, layer, open)
  paintClods(ctx, rng, layer, open)
  paintPits(ctx, rng, layer)
  paintGrains(ctx, rng, layer, open)
  paintRim(ctx, layer, open)
  ctx.globalCompositeOperation = 'destination-over'
  paintUnderShade(ctx, layer, under, canvas.width)
  ctx.restore()
}
//
// Darker and lighter patches over the whole layer (see PATCH_AREA).
//
function paintPatches(ctx, rng, layer) {
  const { width: w, height: h } = layer.canvas
  const count = Math.round(w * h / PATCH_AREA)
  for (let i = 0; i < count; i++) {
    const x = layer.x + rng() * w
    const y = layer.y + rng() * h
    const r = PATCH_R + rng() * PATCH_R_RANGE
    const color = rng() < PATCH_LIGHT ? C.patchLight : C.patchDark
    const soft = ctx.createRadialGradient(x, y, 0, x, y, r)
    soft.addColorStop(0, color)
    soft.addColorStop(1, C.clear)
    ctx.globalAlpha = PATCH_ALPHA
    ctx.fillStyle = soft
    ctx.fillRect(x - r, y - r, r * 2, r * 2)
  }
  ctx.globalAlpha = 1
}
//
// Faint layers along the top (see STRATA), in pieces, broken off where it
// is not open (`open`: see openTops).
//
function paintStrata(ctx, layer, open) {
  STRATA.forEach((band, n) => {
    strataLine(ctx, layer, open, band, n, false, C.strata)
    strataLine(ctx, layer, open, band, n, true, C.strataLit)
  })
  ctx.globalAlpha = 1
}
//
// One line of a layer, a step at a time (each as strong as its piece is
// there at its middle, as thick as the line is there); the lit one
// (`lit`) lies under the dark one by its thickness.
//
function strataLine(ctx, layer, open, band, n, lit, color) {
  ctx.strokeStyle = color
  let last = null
  for (let i = 0; i < layer.surface.length; i += STRATA_STEP) {
    const x = layer.x + i
    const w = strataWidth(x - STRATA_STEP * HALF, n)
    const y = layer.surface[i] + strataDepth(x, band, n) + (lit ? w : 0)
    const shown = open[i] ? pieceAt(x - STRATA_STEP * HALF, n) : 0
    if (last && shown > 0) {
      ctx.globalAlpha = STRATA_ALPHA * shown * Math.min(open[i], open[i - STRATA_STEP])
      ctx.lineWidth = w
      ctx.beginPath()
      ctx.moveTo(last.x, last.y)
      ctx.lineTo(x, y)
      ctx.stroke()
    }
    last = open[i] ? { x, y } : null
  }
}
//
// How deep under the top a layer's line lies at a world x (see STRATA,
// STRATA_RIPPLE, STRATA_SHIFT).
//
function strataDepth(x, band, n) {
  const wander = (noise1(x / band.len, STRATA_WAVE_SEED + n) * 2 - 1) * band.wave
  const ripple = (noise1(x / (band.len * STRATA_RIPPLE_LEN), STRATA_RIPPLE_SEED + n) * 2 - 1) * band.wave * STRATA_RIPPLE
  const shift = (noise1(x / STRATA_SHIFT_LEN, STRATA_SHIFT_SEED + n) * 2 - 1) * STRATA_SHIFT
  return band.deep + wander + ripple + shift
}
//
// How thick a layer's line is at a world x (see STRATA_W).
//
function strataWidth(x, n) {
  return STRATA_W + noise1(x / STRATA_W_LEN, STRATA_W_SEED + n) * STRATA_W_RANGE
}
//
// How much of a layer's line shows at a world x (see STRATA_GAP).
//
function pieceAt(x, n) {
  return Math.max(0, Math.min(1, (noise1(x / STRATA_PIECE, STRATA_SEED + n) - STRATA_GAP) / STRATA_SOFT))
}
//
// Clods, thick near the top (see CLODS): each its shade, its body, its lit
// top left; as faint as its column's top is open (`open`: see openTops).
//
function paintClods(ctx, rng, layer, open) {
  const count = Math.round(layer.surface.length * CLODS)
  for (let n = 0; n < count; n++) {
    const i = Math.floor(rng() * layer.surface.length)
    const top = layer.surface[i]
    const r = CLOD_R + Math.pow(rng(), CLOD_R_SKEW) * CLOD_R_RANGE
    const deep = -Math.log(1 - rng()) * CLOD_DEPTH
    const squash = 1 - rng() * CLOD_SQUASH
    const turn = rng() * Math.PI
    const strength = 1 + (rng() * 2 - 1) * CLOD_ALPHA_VARY
    if (!open[i]) continue
    ctx.globalAlpha = CLOD_ALPHA * strength * open[i]
    const x = layer.x + i
    const y = top + deep + r
    blob(ctx, x + r * CLOD_SHADE, y + r * CLOD_SHADE, r, squash, turn, C.clodDark)
    blob(ctx, x, y, r, squash, turn, C.clod)
    blob(ctx, x - r * CLOD_LIT, y - r * CLOD_LIT, r * HALF, squash, turn, C.clodLight)
  }
  ctx.globalAlpha = 1
}
//
// Small pits (see PIT_AREA): a dark hollow, a lit lip under it.
//
function paintPits(ctx, rng, layer) {
  const { width: w, height: h } = layer.canvas
  const count = Math.round(w * h / PIT_AREA)
  ctx.globalAlpha = PIT_ALPHA
  for (let n = 0; n < count; n++) {
    const x = layer.x + rng() * w
    const y = layer.y + rng() * h
    const r = PIT_R + rng() * PIT_R_RANGE
    disc(ctx, x, y + r * HALF, r, C.pitLip)
    disc(ctx, x, y, r, C.pit)
  }
  ctx.globalAlpha = 1
}
//
// Grains near the top (see GRAINS): a px light or dark, as faint as its
// column's top is open (`open`: see openTops).
//
function paintGrains(ctx, rng, layer, open) {
  const count = Math.round(layer.surface.length * GRAINS)
  for (let n = 0; n < count; n++) {
    const i = Math.floor(rng() * layer.surface.length)
    const top = layer.surface[i]
    const deep = -Math.log(1 - rng()) * CLOD_DEPTH
    const light = rng() < HALF
    if (!open[i]) continue
    ctx.globalAlpha = GRAIN_ALPHA * open[i]
    ctx.fillStyle = light ? C.clodLight : C.pit
    ctx.fillRect(layer.x + i, Math.round(top + deep), 1, 1)
  }
  ctx.globalAlpha = 1
}
//
// The top's lit edge (see RIM_W), as strong as the top is open (`open`:
// see openTops).
//
function paintRim(ctx, layer, open) {
  ctx.fillStyle = C.rim
  for (let i = 0; i < layer.surface.length; i++) {
    if (!open[i]) continue
    ctx.globalAlpha = RIM_ALPHA * open[i]
    ctx.fillRect(layer.x + i, layer.surface[i], 1, RIM_W)
  }
  ctx.globalAlpha = 1
}
//
// How open the layer's top is, a column: 0 where the column holds no soil
// or its top lies in a side wall's soil (inside the wall's face at its
// height: the layer is painted over the wall there), 1 from OPEN_FADE px
// out of the face on.
//
function openTops(layer) {
  const open = new Float32Array(layer.surface.length)
  for (let i = 0; i < open.length; i++) {
    const y = layer.surface[i]
    if (Number.isNaN(y)) continue
    const x = layer.x + i
    const out = Math.min(x - Layout.leftWallX(y), Layout.rightWallX(y) - x)
    open[i] = Math.max(0, Math.min(1, out / OPEN_FADE))
  }
  return open
}
//
// The soft shade under the layer's lowest soil (see UNDER_H), where
// nothing is under it in its column (`under`: that soil's world Y a
// column, NaN where none).
//
function paintUnderShade(ctx, layer, under, w) {
  for (let i = 0; i < w; i++) {
    const y = under[i]
    if (Number.isNaN(y)) continue
    const shade = ctx.createLinearGradient(0, y, 0, y + UNDER_H)
    shade.addColorStop(0, C.under)
    shade.addColorStop(1, C.clear)
    ctx.globalAlpha = UNDER_ALPHA
    ctx.fillStyle = shade
    ctx.fillRect(layer.x + i, y, 1, UNDER_H)
  }
  ctx.globalAlpha = 1
}
//
// The lowest solid px of every column (world Y, NaN where a column holds
// no soil or its soil runs on to the layer's bottom: a ground, no ledge).
//
function lowestSoil(layer) {
  const { width: w, height: h } = layer.canvas
  const data = layer.ctx.getImageData(0, 0, w, h).data
  const out = new Float32Array(w).fill(NaN)
  for (let x = 0; x < w; x++) {
    let y = h - 1
    while (y >= 0 && data[(y * w + x) * RGBA + ALPHA_AT] < SOLID_ALPHA) y--
    y >= 0 && y < h - UNDER_H && (out[x] = layer.y + y + 1)
  }
  return out
}
function disc(ctx, x, y, r, color) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(x, y, r, 0, TAU)
  ctx.fill()
}
//
// A disc r px round flattened to `squash` of its height, turned by `turn`.
//
function blob(ctx, x, y, r, squash, turn, color) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.ellipse(x, y, r, r * squash, turn, 0, TAU)
  ctx.fill()
}
