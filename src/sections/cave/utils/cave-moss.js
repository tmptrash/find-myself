import { createSeededRandom } from '../../../utils/seeded-random.js'
import { CAVE_CFG } from '../cfg.js'
import * as Ground from './cave-ground.js'
import * as Layout from './cave-layout.js'
//
// Moss along the edges of the ground — tops, ceilings, walls — but not in
// the water: none grows on the lake's bed. It is a ragged, uneven growth:
// thick here, a thin skin there, bare in between.
// Where it grows is one field of soft hills and hollows (WAVES waves of
// WAVE_MIN..+RANGE to a tile's side, roughened by GRAIN), and everything is
// cut from it: a band along the ground's edge is what is left of the ground
// once the ground itself, moved the band's depth each way (TURNS ways), is
// taken out; the band is mossy where the field stands high enough for its
// `share` of it to be (cfg earth.moss.bands) — a deeper band in less of it,
// so the moss is thick where the field is highest and thins out from there
// to nothing. The same way it sticks out of the ground's line in tufts (cfg
// earth.moss.fringe), so that line is broken by it, not followed. The deeper
// down in the cave, the smaller every share (cfg earth.moss.kept): a strip
// of STRIP px of world Y at a time, islands of it shrinking to nothing.
// No pixel read.
//
// The moss is a tile laid in the world (so the terrain's tiles meet), TILE
// px a side, seamless: STRANDS short strands of the moss's tones (cfg
// earth.moss.tones, dark to lit), STRAND_LEN..+RANGE px long, kept where the
// field lets them. One is made for every SHARE_STEP of share, when asked for.
//
const MOSS = CAVE_CFG.earth.moss
const TURNS = 8
const TILE = 512
const STRANDS = 64000
const STRAND_LEN = 1.5
const STRAND_LEN_RANGE = 3
const STRAND_W = 1.1
const STRIP = 24
const SHARE_STEP = 0.06
const SEED = 611
const WAVES = 18
const WAVE_MIN = 3
const WAVE_RANGE = 22
const WAVE_FADE = 0.55
const GRAIN = 0.9
const RANKS = 4096
const RGBA = 4
const OPAQUE = 255
const TAU = Math.PI * 2
//
// Over the lake's bed the moss is wiped away from the water's surface down to
// BED_UNDER px under the bed, the first SHORE_FADE px of it thinning out.
//
const BED_UNDER = 44
const SHORE_FADE = 14
const tiles = new Map()
let strands = null
let field = null

/**
 * Lays the moss over a painted ground.
 * @param {HTMLCanvasElement} ground - The ground, its light already taken off
 * @param {number} x - World X of its left
 * @param {number} y - World Y of its top
 */
export function paint(ground, x, y) {
  const band = canvasOf(ground.width, ground.height)
  const cut = canvasOf(ground.width, ground.height)
  const moss = canvasOf(ground.width, ground.height)
  const mossCtx = moss.getContext('2d')
  MOSS.bands.forEach(({ deep, share, alpha }) => {
    moved(cut, ground, deep, 'destination-in')
    paintBetween(band, ground, cut, share, x, y)
    mossCtx.globalAlpha = alpha
    mossCtx.drawImage(band, 0, 0)
  })
  MOSS.fringe.forEach(({ out, share, alpha }) => {
    moved(cut, ground, out, 'source-over')
    paintBetween(band, cut, ground, share, x, y)
    mossCtx.globalAlpha = alpha
    mossCtx.drawImage(band, 0, 0)
  })
  clearWater(mossCtx, x, y)
  const ctx = ground.getContext('2d')
  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.drawImage(moss, 0, 0)
  ctx.restore()
  for (const canvas of [band, cut, moss]) canvas.width = 0
}

/**
 * Lets go of the tiles of moss (another look: they are painted anew).
 */
export function release() {
  tiles.clear()
  strands = null
  field = null
}

//
// The ground with its copies moved `by` px every way: with
// 'destination-in' only what all of them cover (the ground less its edge),
// with 'source-over' what any does (the ground and a rim round it).
//
function moved(canvas, ground, by, how) {
  const ctx = canvas.getContext('2d')
  ctx.globalCompositeOperation = 'copy'
  ctx.drawImage(ground, 0, 0)
  ctx.globalCompositeOperation = how
  for (let i = 0; i < TURNS; i++) {
    const turn = i / TURNS * TAU
    ctx.drawImage(ground, Math.round(Math.cos(turn) * by), Math.round(Math.sin(turn) * by))
  }
}
//
// What lies in `whole` but not in `less`, filled with the moss of a share —
// strip by strip, its share smaller the deeper it lies.
//
function paintBetween(band, whole, less, share, x, y) {
  const ctx = band.getContext('2d')
  ctx.clearRect(0, 0, band.width, band.height)
  ctx.save()
  ctx.globalCompositeOperation = 'source-over'
  ctx.translate(-x, -y)
  const bottom = y + band.height
  for (let top = Math.floor(y / STRIP) * STRIP; top < bottom; top += STRIP) {
    const tile = mossTile(share * keptAt(top))
    if (!tile) continue
    ctx.fillStyle = ctx.createPattern(tile, 'repeat')
    ctx.fillRect(x, top, band.width, STRIP)
  }
  ctx.restore()
  ctx.globalCompositeOperation = 'destination-in'
  ctx.drawImage(whole, 0, 0)
  ctx.globalCompositeOperation = 'destination-out'
  ctx.drawImage(less, 0, 0)
}
//
// How much of the moss is left at a world Y (cfg earth.moss.kept: [Y, share]
// knots from the top down).
//
function keptAt(y) {
  const knots = MOSS.kept
  const i = knots.findIndex(([at]) => at > y)
  if (i === 0) return knots[0][1]
  if (i < 0) return knots[knots.length - 1][1]
  const [y1, a] = knots[i - 1]
  const [y2, b] = knots[i]
  return a + (b - a) * (y - y1) / (y2 - y1)
}
//
// No moss in the lake (see BED_UNDER).
//
function clearWater(ctx, x, y) {
  const { x0, tops, beds } = Ground.waterColumns()
  const from = Layout.LAKE_SURFACE_Y - SHORE_FADE / 2
  if (y + ctx.canvas.height < from || x > x0 + beds.length || x + ctx.canvas.width < x0) return
  const fade = ctx.createLinearGradient(0, from, 0, from + SHORE_FADE)
  fade.addColorStop(0, `${MOSS.tones[0]}00`)
  fade.addColorStop(1, MOSS.tones[0])
  ctx.save()
  ctx.translate(-x, -y)
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = 'destination-out'
  ctx.fillStyle = fade
  beds.forEach((bed, i) => bed > tops[i] && ctx.fillRect(x0 + i, from, 1, bed + BED_UNDER - from))
  ctx.restore()
}
//
// The tile of moss covering a share of it (null: none), once per page.
//
function mossTile(share) {
  const step = Math.round(share / SHARE_STEP)
  if (step <= 0) return null
  tiles.has(step) || tiles.set(step, newTile(Math.min(1, step * SHARE_STEP)))
  return tiles.get(step)
}
function newTile(share) {
  strands ??= paintStrands()
  field ??= growField()
  const least = field.ranks[Math.floor((1 - share) * (RANKS - 1))]
  const canvas = canvasOf(TILE, TILE)
  const ctx = canvas.getContext('2d')
  const mask = ctx.createImageData(TILE, TILE)
  for (let i = 0; i < field.at.length; i++) field.at[i] >= least && (mask.data[i * RGBA + RGBA - 1] = OPAQUE)
  ctx.putImageData(mask, 0, 0)
  ctx.globalCompositeOperation = 'source-in'
  ctx.drawImage(strands, 0, 0)
  return canvas
}
//
// The field over a tile (the waves whole to its side, so it is seamless) and
// its values in order: RANKS of them, evenly, for the height a share of it
// lies over.
//
function growField() {
  const rng = createSeededRandom(SEED)
  const waves = Array.from({ length: WAVES }, () => {
    const turn = rng() * TAU
    const many = WAVE_MIN + rng() * WAVE_RANGE
    return { kx: Math.round(Math.cos(turn) * many), ky: Math.round(Math.sin(turn) * many), phase: rng() * TAU, high: (WAVE_MIN / many) ** WAVE_FADE }
  })
  const at = new Float32Array(TILE * TILE)
  waves.forEach(({ kx, ky, phase, high }) => {
    for (let y = 0, i = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++, i++) at[i] += high * Math.sin((kx * x + ky * y) / TILE * TAU + phase)
    }
  })
  for (let i = 0; i < at.length; i++) at[i] += (rng() - 0.5) * GRAIN
  const order = Float32Array.from(at).sort()
  return { at, ranks: Float32Array.from({ length: RANKS }, (_, i) => order[Math.floor(i / (RANKS - 1) * (order.length - 1))]) }
}
function paintStrands() {
  const rng = createSeededRandom(SEED + 1)
  const canvas = canvasOf(TILE, TILE)
  const ctx = canvas.getContext('2d')
  ctx.lineWidth = STRAND_W
  for (let i = 0; i < STRANDS; i++) paintStrand(ctx, rng)
  return canvas
}
function paintStrand(ctx, rng) {
  const x = rng() * TILE
  const y = rng() * TILE
  const turn = rng() * TAU
  const len = STRAND_LEN + rng() * STRAND_LEN_RANGE
  ctx.strokeStyle = MOSS.tones[Math.floor(rng() * MOSS.tones.length)]
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(x + Math.cos(turn) * len, y + Math.sin(turn) * len)
  ctx.stroke()
}
function canvasOf(w, h) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas
}
