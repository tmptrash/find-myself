import { createSeededRandom } from '../../../utils/seeded-random.js'
import { noise1 } from '../../../utils/value-noise.js'
import { CAVE_CFG } from '../cfg.js'
import * as Atlas from './cave-atlas.js'
import * as Layout from './cave-layout.js'
import * as Strata from './cave-strata.js'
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
// - the loose topsoil: a band under the top TOPSOIL_DEEP..+RANGE px deep
//   (its bottom wandering over TOPSOIL_LEN px), of a darker earth
//   (TOPSOIL_ALPHA strong at the top, easing out down it), gritty — every
//   TOPSOIL_CELL px cell of it TOPSOIL_GRIT more or less of it: the
//   crumbly earth over the packed soil;
// - crumbs in it (CRUMBS a px of its width): many near the top, fewer the
//   deeper (their depth under it drawn out of an even spread, CRUMB_DEPTH
//   px on the average), CRUMB_R..+RANGE px round — most of them small, a
//   few big (the range's share to the power CRUMB_R_SKEW) —, each a lump
//   of CRUMB_SIDES..+RANGE corners at uneven reaches (CRUMB_JAG of its
//   radius either way), up to CRUMB_SQUASH flatter than high, turned any
//   way, CRUMB_ALPHA more or less by CRUMB_ALPHA_VARY of it: its shadow
//   cast under it (CRUMB_DROP of its radius down), its body, its lit top
//   (CRUMB_LIT of it, CRUMB_LIT_UP of its radius up) — lumps standing out
//   of the earth, never round holes in it;
// - small pebbles sunk in it (PEBBLES a px of its width: ground_stones.png's,
//   PEBBLE_H..+RANGE px tall, PEBBLE_SHADE pulled toward the earth's
//   shade), their foot at least their height under the top; the deeper
//   the top lies the more of them (Strata.depthDensity), the extra ones
//   within PEBBLE_COPY_SPREAD px of the first;
// - small pits (one a PIT_AREA px²: a dark hollow PIT_R..+RANGE px round,
//   a lit lip under it), few and only under the topsoil, and grains
//   (GRAINS a px of its width, near the top as the crumbs: a px light or
//   dark);
// - its top's lit edge (RIM_W..+RANGE px under the first soil of every
//   column — a ragged lip: a value noise over RIM_LEN px —, RIM_ALPHA
//   strong): the light from over the cave on its relief;
//   none of what follows the top (the layers, the clods, the grains, the
//   edge) where that top lies under a side wall's soil — a platform runs
//   on into the wall and is painted over it, so its top there is no top:
//   it showed as a lit line across the wall —, all of it growing to its
//   full strength over OPEN_FADE px out of the wall's face;
// - along an underside (a ledge's, the ceiling's) the same loose earth as
//   along the top, turned over (UNDER_EDGE of it: the band, the crumbs, the
//   grains, the lit edge — no layers, pits nor pebbles): the ceiling over
//   the hero is of the same soil as the ground under him;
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
const TOPSOIL_DEEP = 22
const TOPSOIL_RANGE = 26
const TOPSOIL_LEN = 90
const TOPSOIL_ALPHA = 0.55
const TOPSOIL_CELL = 2
const TOPSOIL_GRIT = 0.45
const TOPSOIL_SEED = 111
const CRUMBS = 2
const CRUMB_DEPTH = 14
const CRUMB_R = 0.8
const CRUMB_R_RANGE = 2.8
const CRUMB_R_SKEW = 3
const CRUMB_SIDES = 5
const CRUMB_SIDES_RANGE = 3
const CRUMB_JAG = 0.4
const CRUMB_SQUASH = 0.35
const CRUMB_ALPHA = 0.38
const CRUMB_ALPHA_VARY = 0.25
const CRUMB_DROP = 0.25
const CRUMB_LIT = 0.4
const CRUMB_LIT_UP = 0.3
const PEBBLES = 0.03
const PEBBLE_H = 3
const PEBBLE_H_RANGE = 5
const PEBBLE_SHADE = 0.3
const PEBBLE_COPY_SPREAD = 40
const MOUTH_PEBBLE_CLEAR = 16
const PIT_AREA = 4200
const PIT_R = 0.9
const PIT_R_RANGE = 1.3
const PIT_ALPHA = 0.5
const GRAINS = 0.8
const GRAIN_ALPHA = 0.35
const RIM_W = 1.5
const RIM_W_RANGE = 4
const RIM_LEN = 7
const RIM_SEED = 121
const RIM_ALPHA = 0.36
const OPEN_FADE = 14
const UNDER_EDGE = 0.8
const UNDER_SEED = 57
const UNDER_H = 16
const UNDER_ALPHA = 0.32
const BYTE_MAX = 255
const RGBA = 4
const ALPHA_AT = 3
const HALF = 0.5
const TAU = Math.PI * 2
const HEX_RADIX = 16
const HASH_X = 374761393
const HASH_Y = 668265263
const HASH_SEED = 1442695041
const HASH_SHIFT = 13
const HASH_MUL = 1274126177
const HASH_SPAN = 4294967296

/**
 * Lays the soil's small life over a platform's built layer (see the
 * header): its world-translated context, its top (`surface`: the first
 * soil's world Y down each column, NaN where none).
 * @param {{canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, x: number, y: number, surface: Float32Array}} layer - The platform's layer
 * @param {Object} p - PLATFORMS entry
 * @param {Int32Array} lasts - The layer's row of the last solid pixel down each column (-1: none)
 */
export function paint(layer, p, lasts) {
  const rng = createSeededRandom(SEED + p.seed)
  const { ctx, canvas } = layer
  const under = lowestSoil(layer, lasts)
  const open = openLine(layer, layer.surface)
  const top = { line: layer.surface, open, way: 1 }
  ctx.save()
  ctx.globalCompositeOperation = 'source-atop'
  paintPatches(ctx, rng, layer)
  const deep = paintTopsoil(layer, top, p.seed)
  paintStrata(ctx, layer, open)
  paintCrumbs(ctx, rng, layer, top)
  paintPits(ctx, rng, layer, deep)
  paintGrains(ctx, rng, layer, top)
  paintPebbles(ctx, rng, layer, open, p)
  paintRim(ctx, layer, top)
  paintUnderEdge(layer, under, p.seed, p)
  ctx.globalCompositeOperation = 'destination-over'
  paintUnderShade(ctx, layer, under, canvas.width, p.fadeUnder)
  ctx.restore()
}

/**
 * Lays the loose earth of the grounds' tops along the underside of a mass of
 * soil that is no platform (the ceiling's: see the header).
 * @param {{canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, x: number, y: number}} layer - Its layer
 * @param {Int32Array} lasts - The layer's row of the last solid pixel down each column (-1: none)
 * @param {number} seed - The mass's seed
 */
export function paintUnder(layer, lasts, seed) {
  layer.ctx.save()
  layer.ctx.globalCompositeOperation = 'source-atop'
  paintUnderEdge(layer, lowestSoil(layer, lasts), seed)
  layer.ctx.restore()
}
//
// The loose earth along an underside (`under`: its world Y a column) — none
// where it runs inside another mass or fades into it (a platform's
// `edgeGap`, `fadeUnder`).
//
function paintUnderEdge(layer, under, seed, { edgeGap, fadeUnder } = {}) {
  const rng = createSeededRandom(SEED + UNDER_SEED + seed)
  const open = openLine(layer, under).map((share, i) => (isInside(layer.x + i, under[i], edgeGap, fadeUnder) ? 0 : share * UNDER_EDGE))
  const edge = { line: under, open, way: -1 }
  paintTopsoil(layer, edge, seed + UNDER_SEED)
  paintCrumbs(layer.ctx, rng, layer, edge)
  paintGrains(layer.ctx, rng, layer, edge)
  paintRim(layer.ctx, layer, edge)
}
function isInside(x, y, gap, fade) {
  return Boolean((gap && x >= gap.x1 && x <= gap.x2 && y >= gap.y1 && y <= gap.y2) || (fade && x >= fade.x1 - fade.width && x <= fade.x2 + fade.width))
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
// is not open (`open`: see openLine).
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
// The loose topsoil (see TOPSOIL_DEEP) laid into the layer's pixels — on
// its soil only, along an edge of it (`line`: its world Y a column; `way`:
// 1 a top, the soil under it, -1 an underside, the soil over it), as faint
// as it is open there (`open`: see openLine); how deep it reaches a column
// (px from the edge, 0 where no soil).
//
function paintTopsoil(layer, { line, open, way }, seed) {
  const { canvas, ctx } = layer
  const w = canvas.width
  const h = canvas.height
  const image = ctx.getImageData(0, 0, w, h)
  const px = image.data
  const c = rgbOf(C.topsoil)
  const deep = new Float32Array(w)
  for (let i = 0; i < w; i++) {
    const top = line[i]
    if (Number.isNaN(top) || !open[i]) continue
    deep[i] = TOPSOIL_DEEP + noise1((layer.x + i) / TOPSOIL_LEN, TOPSOIL_SEED + seed) * TOPSOIL_RANGE
    const end = top - layer.y + way * deep[i]
    const y0 = Math.max(0, Math.floor(Math.min(top - layer.y, end)))
    const y1 = Math.min(h, Math.ceil(Math.max(top - layer.y, end)))
    for (let y = y0; y < y1; y++) {
      const at = (y * w + i) * RGBA
      if (px[at + ALPHA_AT] === 0) continue
      const t = Math.min(1, Math.abs(layer.y + y - top) / deep[i])
      const grit = 1 + (cellHash(layer.x + i, layer.y + y, seed) * 2 - 1) * TOPSOIL_GRIT
      const a = TOPSOIL_ALPHA * (1 - t) * (1 - t) * grit * open[i]
      px[at] += (c.r - px[at]) * a
      px[at + 1] += (c.g - px[at + 1]) * a
      px[at + 2] += (c.b - px[at + 2]) * a
    }
  }
  ctx.putImageData(image, 0, 0)
  return deep
}
//
// Crumbs, thick near the top (see CRUMBS): each its cast shadow, its body,
// its lit top; along an edge (see paintTopsoil).
//
function paintCrumbs(ctx, rng, layer, { line, open, way }) {
  const count = Math.round(line.length * CRUMBS)
  for (let n = 0; n < count; n++) {
    const i = Math.floor(rng() * line.length)
    const top = line[i]
    const r = CRUMB_R + Math.pow(rng(), CRUMB_R_SKEW) * CRUMB_R_RANGE
    const deep = -Math.log(1 - rng()) * CRUMB_DEPTH
    const shape = crumbShape(rng, r)
    const strength = 1 + (rng() * 2 - 1) * CRUMB_ALPHA_VARY
    if (!open[i]) continue
    const x = layer.x + i
    const y = top + way * (deep + r)
    ctx.globalAlpha = Math.min(1, CRUMB_ALPHA * strength) * open[i]
    lump(ctx, shape, x, y + r * CRUMB_DROP, 1, C.clodDark)
    lump(ctx, shape, x, y, 1, C.clod)
    lump(ctx, shape, x, y - r * CRUMB_LIT_UP, CRUMB_LIT, C.clodLight)
  }
  ctx.globalAlpha = 1
}
//
// A crumb's outline round its middle (see CRUMB_SIDES): its corners at
// uneven reaches, flattened and turned.
//
function crumbShape(rng, r) {
  const sides = CRUMB_SIDES + Math.floor(rng() * (CRUMB_SIDES_RANGE + 1))
  const squash = 1 - rng() * CRUMB_SQUASH
  const turn = rng() * TAU
  const pts = []
  for (let k = 0; k < sides; k++) {
    const a = turn + (k + (rng() - HALF) * HALF) / sides * TAU
    const reach = r * (1 + (rng() * 2 - 1) * CRUMB_JAG)
    pts.push({ x: Math.cos(a) * reach, y: Math.sin(a) * reach * squash })
  }
  return pts
}
function lump(ctx, shape, x, y, scale, color) {
  ctx.fillStyle = color
  ctx.beginPath()
  shape.forEach((pt, k) => (k ? ctx.lineTo(x + pt.x * scale, y + pt.y * scale) : ctx.moveTo(x + pt.x * scale, y + pt.y * scale)))
  ctx.closePath()
  ctx.fill()
}
//
// Small pits under the topsoil (see PIT_AREA; `deep`: how deep the
// topsoil reaches a column): a dark hollow, a lit lip under it.
//
function paintPits(ctx, rng, layer, deep) {
  const { width: w, height: h } = layer.canvas
  const count = Math.round(w * h / PIT_AREA)
  ctx.globalAlpha = PIT_ALPHA
  for (let n = 0; n < count; n++) {
    const i = Math.floor(rng() * w)
    const y = layer.y + rng() * h
    const r = PIT_R + rng() * PIT_R_RANGE
    if (y < layer.surface[i] + deep[i]) continue
    disc(ctx, layer.x + i, y + r * HALF, r, C.pitLip)
    disc(ctx, layer.x + i, y, r, C.pit)
  }
  ctx.globalAlpha = 1
}
//
// Small pebbles sunk in the topsoil (see PEBBLES), where its column's top
// is open.
//
function paintPebbles(ctx, rng, layer, open, p) {
  const names = Atlas.GROUND_ROCKS
  const count = Math.round(layer.surface.length * PEBBLES)
  for (let n = 0; n < count && names.length; n++) {
    const first = Math.floor(rng() * layer.surface.length)
    for (let copy = Strata.depthCopies(rng, layer.surface[first]); copy > 0; copy--) {
      const i = copy > 1 ? Math.max(0, Math.min(layer.surface.length - 1, first + Math.round((rng() - HALF) * PEBBLE_COPY_SPREAD))) : first
      layPebble(ctx, rng, layer, open, names, i, barePebbles(p, layer.x + i))
    }
  }
}
//
// Whether a platform's column at world x takes no pebbles: on a bank of the
// glowing pool, within Layout.GLOW_POOL_STONE_CLEAR of its water (its bowl
// keeps its own bed pebbles), or over a burrow's mouth (Layout.BURROW_AT, its
// half width and MOUTH_PEBBLE_CLEAR px more).
//
function barePebbles(p, x) {
  const pool = Layout.GLOW_POOL
  const byPool = p.id === pool.on && (x > pool.x1 - Layout.GLOW_POOL_STONE_CLEAR && x <= pool.x1 || x >= pool.x2 && x < pool.x2 + Layout.GLOW_POOL_STONE_CLEAR)
  return byPool || p.id === Layout.BURROW_AT.floor && Layout.BURROW_XS.some(mouth => Math.abs(mouth - x) < Layout.BURROW_HALF + MOUTH_PEBBLE_CLEAR)
}
//
// One pebble sunk in the topsoil at column i of a layer, drawn unless
// `bare` (its draws are made all the same, so the rest lie where they did).
//
function layPebble(ctx, rng, layer, open, names, i, bare) {
  const h = PEBBLE_H + rng() * PEBBLE_H_RANGE
  const name = names[Math.floor(rng() * names.length)]
  const foot = layer.surface[i] + h + rng() * CRUMB_DEPTH
  const flip = rng() < HALF
  open[i] >= 1 && !bare && Atlas.drawPiece(ctx, name, layer.x + i, foot, h, { flip, shade: C.clodDark, shadeAmount: PEBBLE_SHADE })
}
//
// Grains near an edge (see GRAINS, paintTopsoil): a px light or dark.
//
function paintGrains(ctx, rng, layer, { line, open, way }) {
  const count = Math.round(line.length * GRAINS)
  for (let n = 0; n < count; n++) {
    const i = Math.floor(rng() * line.length)
    const top = line[i]
    const deep = -Math.log(1 - rng()) * CRUMB_DEPTH
    const light = rng() < HALF
    if (!open[i]) continue
    ctx.globalAlpha = GRAIN_ALPHA * open[i]
    ctx.fillStyle = light ? C.clodLight : C.pit
    ctx.fillRect(layer.x + i, Math.round(top + way * deep), 1, 1)
  }
  ctx.globalAlpha = 1
}
//
// The lit edge (see RIM_W) along a top or an underside (see paintTopsoil).
//
function paintRim(ctx, layer, { line, open, way }) {
  ctx.fillStyle = C.rim
  for (let i = 0; i < line.length; i++) {
    if (!open[i]) continue
    ctx.globalAlpha = RIM_ALPHA * open[i]
    const wide = RIM_W + noise1((layer.x + i) / RIM_LEN, RIM_SEED) * RIM_W_RANGE
    ctx.fillRect(layer.x + i, way > 0 ? line[i] : line[i] - wide, 1, wide)
  }
  ctx.globalAlpha = 1
}
//
// How open an edge of the layer (`line`) is, a column: 0 where the column
// holds no soil or the edge lies in a side wall's soil (inside the wall's face at its
// height: the layer is painted over the wall there), 1 from OPEN_FADE px
// out of the face on.
//
function openLine(layer, line) {
  const open = new Float32Array(line.length)
  for (let i = 0; i < open.length; i++) {
    const y = line[i]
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
// column, NaN where none) — none where its underside fades into a ledge
// growing out of it (`fade`, the platform's `fadeUnder`): there it lies
// on that ledge, a dark line across its root.
//
function paintUnderShade(ctx, layer, under, w, fade) {
  for (let i = 0; i < w; i++) {
    const y = under[i]
    const x = layer.x + i
    if (Number.isNaN(y) || (fade && x >= fade.x1 && x <= fade.x2)) continue
    const shade = ctx.createLinearGradient(0, y, 0, y + UNDER_H)
    shade.addColorStop(0, C.under)
    shade.addColorStop(1, C.clear)
    ctx.globalAlpha = UNDER_ALPHA
    ctx.fillStyle = shade
    ctx.fillRect(x, y, 1, UNDER_H)
  }
  ctx.globalAlpha = 1
}
//
// The lowest solid px of every column (world Y, NaN where a column holds
// no soil or its soil runs on to the layer's bottom: a ground, no ledge).
//
function lowestSoil(layer, lasts) {
  const last = layer.canvas.height - UNDER_H
  return Float32Array.from(lasts, y => (y >= 0 && y < last ? layer.y + y + 1 : NaN))
}
function disc(ctx, x, y, r, color) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(x, y, r, 0, TAU)
  ctx.fill()
}
//
// A px cell's own steady random in [0, 1) (see TOPSOIL_CELL).
//
function cellHash(x, y, seed) {
  let n = (Math.floor(x / TOPSOIL_CELL) * HASH_X + Math.floor(y / TOPSOIL_CELL) * HASH_Y + seed * HASH_SEED) | 0
  n = Math.imul(n ^ (n >>> HASH_SHIFT), HASH_MUL)
  return ((n ^ (n >>> HASH_SHIFT)) >>> 0) / HASH_SPAN
}
function rgbOf(hex) {
  const v = parseInt(hex.slice(1), HEX_RADIX)
  return { r: (v >> 16) & BYTE_MAX, g: (v >> 8) & BYTE_MAX, b: v & BYTE_MAX }
}
