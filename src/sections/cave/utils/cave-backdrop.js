import { createSeededRandom } from '../../../utils/seeded-random.js'
import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { CAVE_CFG } from '../cfg.js'
import * as Atlas from './cave-atlas.js'
import * as Earth from './cave-earth.js'
import * as Layout from './cave-layout.js'
//
// The back of the cave room: one parallax layer, the far wall — the soil
// block (ground_block.png) studded with the stones of ground_stones.png,
// each laid in it as in the platforms, all pulled deep into the dark. It
// is softened by
// painting it small and scaling it up. The layer moves only with the
// camera — its share (its speed) of the camera's travel — so where the
// world in front stands still, so does the back. It is painted in its own
// space — the window plus its share of the travel — and baked once per
// live k, in columns under 2048 px, BAKE_DOWN times smaller than it is
// drawn (sampled smoothly): painted soft as it is, it holds no detail
// that fine, and a full-size bake of it took 10 MB of texture.
//
const COLORS = CAVE_CFG.backdrop
const SPRITE_PREFIX = 'cave0-backdrop-v12-'
const TILE_MAX = 2048
const BAKE_DOWN = 2
const GRAIN_SEED = 9100
//
// The layers back to front: speed (share of the travel), seed, how much
// smaller it is painted.
//
const LAYERS = [
  { id: 'wall', speed: 0.25, seed: 9101, blurDown: 3 }
]
//
// The far wall: ground stones of mixed sizes scattered at random over the
// soil (see Earth.scatter) and laid into it (Earth.embedStone) — a few
// big boulders among them —, all pulled toward the shade colour, and its
// rock's relief over that, in its own dark colours (so it still shows,
// soft and dim). The relief, so many per million px²
// of wall (PER_MPX): bulges (BULGE: radius px across, BULGE_FLAT of that
// up and down — a lumpy boss of BULGE_LUMPS points swelling by a few slow
// waves, lit from above: light at its top, dark at its foot, BULGE_ALPHA
// strong); ledges (LEDGE: px long, a ragged
// line across with a shadow under it, LEDGE_SHADOW px deep, and a lit lip
// over it); cracks (CRACK: a jagged line of a few kinks, each KINK px
// long, running mostly along the rock's grain (within GRAIN_TURN of
// level) and turned up to KINK_TURN rad at each kink, now and then
// (BRANCH) splitting, CRACK_W px wide, dark with a lit edge LIT_OFF px
// over it).
//
const PER_MPX = { bulge: 5, ledge: 2.5, crack: 9 }
const BULGE = [50, 130]
const BULGE_FLAT = 0.5
const BULGE_LUMPS = 18
const BULGE_WAVES = [[2, 0.18], [3, 0.12], [5, 0.08], [7, 0.05]]
const BULGE_ALPHA = 0.35
const LEDGE = [160, 420]
const LEDGE_STEP = 14
const LEDGE_JAG = 6
const LEDGE_SHADOW = 16
const LEDGE_ALPHA = 0.55
const CRACK = [4, 9]
const KINK = [6, 14]
const KINK_TURN = 0.5
const GRAIN_TURN = 0.5
const BRANCH = 0.08
const CRACK_W = [1.2, 2.2]
const LIT_OFF = 1.2
const CRACK_ALPHA = 0.75
const MPX = 1000000
const TAU = Math.PI * 2
const HALF = 0.5
const WALL_SIZES = [
  { hMin: 60, hRange: 50, density: 0.12 },
  { hMin: 30, hRange: 30, density: 0.6 },
  { hMin: 14, hRange: 12, density: 2.4 },
  { hMin: 6, hRange: 6, density: 6 }
]
const WALL_CLOSEST = 1
const WALL_SHADE = 0.62
const bakedFor = new WeakSet()

/**
 * Bakes the layers on this k (once).
 * @param {Object} k - Kaplay instance
 * @param {{w: number, h: number}} view - Visible world window size
 * @returns {Object} Backdrop instance
 */
export function create(k, view) {
  return { k, tiles: bakeLayers(k, view) }
}

/**
 * Draws the baked layers for the window whose top-left world point is
 * left / top.
 * @param {Object} inst - Backdrop instance
 * @param {{left: number, top: number}} view - Visible world rect
 */
export function onDraw(inst, view) {
  const k = inst.k
  inst.tiles.forEach(tile => k.drawSprite({
    sprite: tile.name,
    pos: k.vec2(Math.round(view.left * (1 - tile.speed)) + tile.x, Math.round(view.top * (1 - tile.speed))),
    width: tile.w,
    height: tile.h
  }))
}

/**
 * Paints the layers into a 2D canvas as seen by a window over rect (the
 * forest's peek, the menu picture).
 * @param {CanvasRenderingContext2D} ctx - World-translated context
 * @param {{x1: number, y1: number, x2: number, y2: number}} rect - Window rect
 */
export function paintBackdrop(ctx, rect) {
  const view = { w: rect.x2 - rect.x1, h: rect.y2 - rect.y1 }
  LAYERS.forEach(layer => {
    ctx.save()
    ctx.translate(rect.x1 * (1 - layer.speed), rect.y1 * (1 - layer.speed))
    paintLayer(ctx, layer, view)
    ctx.restore()
  })
}
//
// Layer size: the window plus its share of the camera's travel.
//
function layerSize(layer, view) {
  return {
    w: Math.ceil(view.w + Math.max(0, Layout.WORLD_W - view.w) * layer.speed),
    h: Math.ceil(view.h + Math.max(0, Layout.WORLD_H - view.h) * layer.speed)
  }
}
//
// Each layer painted once, cut into columns under the texture limit (the
// screen size is fixed for a live k: a resize reboots the engine).
//
function bakeLayers(k, view) {
  const tiles = []
  LAYERS.forEach((layer, i) => {
    const size = layerSize(layer, view)
    const count = Math.ceil(size.w / TILE_MAX)
    const tileW = Math.ceil(size.w / count)
    for (let c = 0; c < count; c++) tiles.push({ name: `${SPRITE_PREFIX}${layer.id}-${c}`, speed: layer.speed, x: c * tileW, w: Math.min(tileW, size.w - c * tileW), h: size.h, layer, seed: GRAIN_SEED + i * count + c })
  })
  if (bakedFor.has(k)) return tiles
  bakedFor.add(k)
  tiles.forEach(tile => bakeTile(k, tile, view))
  return tiles
}
function bakeTile(k, tile, view) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(tile.w / BAKE_DOWN)
  canvas.height = Math.ceil(tile.h / BAKE_DOWN)
  const ctx = canvas.getContext('2d')
  ctx.scale(1 / BAKE_DOWN, 1 / BAKE_DOWN)
  ctx.translate(-tile.x, 0)
  paintLayer(ctx, tile.layer, view)
  applyForestFilmGrainToCanvas(canvas, tile.seed)
  k.loadSprite(tile.name, canvas, { singular: true, filter: 'linear' })
}
//
// A layer painted small (blurDown times) on a scratch canvas, then scaled
// up into place, which softens it.
//
function paintLayer(ctx, layer, view) {
  const size = layerSize(layer, view)
  const rng = createSeededRandom(layer.seed)
  const down = layer.blurDown
  const scratch = document.createElement('canvas')
  scratch.width = Math.ceil(size.w / down)
  scratch.height = Math.ceil(size.h / down)
  const sctx = scratch.getContext('2d')
  sctx.scale(1 / down, 1 / down)
  paintWall(sctx, rng, size)
  ctx.save()
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(scratch, 0, 0, size.w, size.h)
  ctx.restore()
}
//
// The far wall: the soil block, the ground stones laid into it, all
// pulled toward the shade colour, its rock's relief over that.
//
function paintWall(ctx, rng, size) {
  ctx.fillStyle = Earth.soilPattern(ctx)
  ctx.fillRect(0, 0, size.w, size.h)
  Earth.scatter(rng, { x1: 0, y1: 0, w: size.w, h: size.h }, Atlas.GROUND_ROCKS, WALL_SIZES, WALL_CLOSEST, () => true)
    .forEach(stone => Earth.embedStone(ctx, rng, stone))
  ctx.save()
  ctx.globalAlpha = WALL_SHADE
  ctx.fillStyle = COLORS.wallShade
  ctx.fillRect(0, 0, size.w, size.h)
  ctx.restore()
  paintRelief(ctx, rng, size)
}
//
// The far wall's rock: bulges lit from above, ragged ledges with their
// shadows, jagged cracks — so many of each as its area holds.
//
function paintRelief(ctx, rng, size) {
  const area = size.w * size.h / MPX
  ctx.save()
  for (let n = Math.round(area * PER_MPX.bulge); n > 0; n--) paintBulge(ctx, rng, rng() * size.w, rng() * size.h)
  for (let n = Math.round(area * PER_MPX.ledge); n > 0; n--) paintLedge(ctx, rng, rng() * size.w, rng() * size.h)
  for (let n = Math.round(area * PER_MPX.crack); n > 0; n--) paintCrack(ctx, rng, rng() * size.w, rng() * size.h, between(rng, CRACK))
  ctx.restore()
}
//
// A bulge of rock: a lumpy round, light at its top going dark at its foot.
//
function paintBulge(ctx, rng, x, y) {
  const r = between(rng, BULGE)
  const waves = BULGE_WAVES.map(([turns, share]) => ({ turns, share, at: rng() * TAU }))
  const light = ctx.createLinearGradient(x, y - r * BULGE_FLAT, x, y + r * BULGE_FLAT)
  light.addColorStop(0, COLORS.bulgeLight)
  light.addColorStop(HALF, `${COLORS.bulgeLight}00`)
  light.addColorStop(1, COLORS.bulgeDark)
  ctx.globalAlpha = BULGE_ALPHA
  ctx.fillStyle = light
  ctx.beginPath()
  for (let i = 0; i < BULGE_LUMPS; i++) {
    const turn = i / BULGE_LUMPS * TAU
    const swell = 1 + waves.reduce((sum, w) => sum + w.share * Math.sin(turn * w.turns + w.at), 0)
    const px = x + Math.cos(turn) * r * swell
    const py = y + Math.sin(turn) * r * swell * BULGE_FLAT
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)
  }
  ctx.closePath()
  ctx.fill()
}
//
// A ledge across the wall: a ragged line with a shadow under it and a
// lit lip along its top.
//
function paintLedge(ctx, rng, x, y) {
  const long = between(rng, LEDGE)
  const pts = []
  for (let d = 0; d <= long; d += LEDGE_STEP) pts.push([x + d, y + (rng() - HALF) * 2 * LEDGE_JAG])
  ctx.globalAlpha = LEDGE_ALPHA
  ctx.fillStyle = COLORS.crack
  ctx.beginPath()
  pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)))
  for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i][0], pts[i][1] + LEDGE_SHADOW * Math.sin((i + HALF) / pts.length * Math.PI))
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = COLORS.lit
  ctx.lineWidth = CRACK_W[0]
  ctx.beginPath()
  pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py - LIT_OFF) : ctx.moveTo(px, py - LIT_OFF)))
  ctx.stroke()
}
//
// A crack: a jagged line of `kinks` pieces from (x, y), now and then
// splitting off a shorter one; dark, with a lit edge over it.
//
function paintCrack(ctx, rng, x, y, kinks) {
  const pts = [[x, y]]
  let way = (rng() < HALF ? 0 : Math.PI) + (rng() - HALF) * 2 * GRAIN_TURN
  for (let i = 0; i < kinks; i++) {
    way += (rng() - HALF) * 2 * KINK_TURN
    const [px, py] = pts[pts.length - 1]
    const long = between(rng, KINK)
    pts.push([px + Math.cos(way) * long, py + Math.sin(way) * long])
    rng() < BRANCH && kinks > 2 && paintCrack(ctx, rng, pts[pts.length - 1][0], pts[pts.length - 1][1], Math.floor(kinks * HALF))
  }
  ctx.globalAlpha = CRACK_ALPHA
  ctx.lineJoin = 'miter'
  ctx.strokeStyle = COLORS.lit
  ctx.lineWidth = CRACK_W[0]
  strokeLine(ctx, pts, -LIT_OFF)
  ctx.strokeStyle = COLORS.crack
  ctx.lineWidth = between(rng, CRACK_W)
  strokeLine(ctx, pts, 0)
}
function strokeLine(ctx, pts, dy) {
  ctx.beginPath()
  pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py + dy) : ctx.moveTo(px, py + dy)))
  ctx.stroke()
}
function between(rng, [from, to]) {
  return from + rng() * (to - from)
}
