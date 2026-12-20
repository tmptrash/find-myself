import { createSeededRandom } from '../../../utils/seeded-random.js'
import * as BakeCache from '../../../utils/bake-cache.js'
import { drawFiltered } from '../../../utils/canvas-filter.js'
import { parseHex } from '../../../utils/helper.js'
import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { CAVE_CFG } from '../cfg.js'
import * as Atlas from './cave-atlas.js'
import * as Earth from './cave-earth.js'
import * as Layout from './cave-layout.js'
import * as Surface from './cave-surface.js'
import { lookOf } from './cave-view.js'
//
// The back of the cave: one picture behind the platforms on its own
// parallax layer (it goes by SPEED as fast as the world as the camera
// moves), drawn before the terrain, which hides it wherever the soil is.
// It is the platforms' own soil — the soil block (ground_block.png) with
// the stones of ground_stones.png laid in it — in layers stepping back
// into every opening: the soil within BANDS[0].reach px of a platform's
// face (its ceiling, its floor, its walls) is the nearest layer, the
// brightest; each next one, further out, darker and pulled more toward the
// cave's cool teal (the soil's own light and shade kept, its colour turned
// teal: COLORS.tint); the middle of each opening, past them all, the deepest
// and darkest (DEEP) — so the hero and the animals stand against the
// dark. Under the platforms' soil the nearest layer fades back to INNER
// over INNER_FADE px (shown there only as the layer goes by). Only the big
// soil steps so (a lump under ISLAND_MAX world px², a floating stone, is
// drawn round by nothing). Each layer's edge wanders (its reach WOBBLE of
// itself either way, along a few slow waves), its up-facing edges lit
// along a lip (LIP_W px, LIP_GAIN), the deeper layer under every edge
// shadowed (SHADOW_W px, SHADOW_DARK; less under a lit edge): steps of
// soil, no stalactites. The deeper a layer, the softer: every step back
// blurred more (BLUR), eased between the layers as their edges are — all
// in the one picture, on the one parallax layer.
// The picture of the whole world is painted once per page, BAKE_DOWN
// times smaller (drawn smooth), film-grained. Each live k lays it on its
// layer (the window plus SPEED of the camera's travel, per axis; an axis
// the camera cannot travel keeps the world's own size and moves with it)
// squeezed so that wherever the camera looks at the hero, the steps round
// him stand right behind the openings they belong to (see axisPieces):
// the picture's middle SPEED as large, its ends — where the camera stops
// at the world's edge — as they are. The layer is cut into columns under
// TILE_MAX painted px and drawn as just the window's part of it: one quad
// a column it crosses.
//
const COLORS = CAVE_CFG.backdrop
const SPRITE_PREFIX = 'cave0-backdrop-v22-'
const SPEED = 0.7
const BAKE_DOWN = 2
const TILE_MAX = 2048
const GRAIN_SEED = 9100
const NOISE_SEED = 9101
const STONE_SEED = 9102
//
// The layers, nearest first: how far from the soil each reaches (world
// px), how bright its soil is (share of the platforms') and how far it is
// pulled toward the cool colour — each further one darker; DEEP: past them
// all; INNER: deep under the soil.
//
const BANDS = [
  { reach: 30, level: 0.3, cool: 0.16 },
  { reach: 74, level: 0.2, cool: 0.27 },
  { reach: 134, level: 0.13, cool: 0.39 },
  { reach: 214, level: 0.08, cool: 0.5 }
]
const DEEP = { level: 0.04, cool: 0.6 }
const INNER = { level: 0.3, cool: 0.36 }
const INNER_FADE = 50
const ISLAND_MAX = 40000
//
// A layer's edge: its reach WOBBLE of itself either way along NOISE_WAVES
// (wavelength world px, share), read off a grid every NOISE_STEP painted
// px; drawn smooth over AA world px. Lip and shadow as in the header.
//
const WOBBLE = 0.55
const NOISE_WAVES = [[460, 0.6], [210, 0.28], [96, 0.12]]
const NOISE_STEP = 16
const AA = BAKE_DOWN
const LIP_W = 6
const LIP_GAIN = 0.35
const SHADOW_W = 14
const SHADOW_DARK = 0.35
//
// How soft each step back is (the blur's spread, painted px): the soil
// behind the platforms and the nearest layer sharp, each further one more,
// DEEP the most. A pixel's depth (0: the nearest layer … BLUR's last: DEEP)
// is kept a byte (DEPTH_SCALE a step) while it is graded; the picture is
// blurred BLUR_STRIP painted rows at a time (BLUR_REACH spreads of the
// softest blur over and under each strip read with it), so no few copies
// of the whole picture are ever held at once.
//
const BLUR = [0, 0.8, 1.6, 2.6, 3.8]
const DEPTH_SCALE = 60
const BLUR_STRIP = 192
const BLUR_REACH = 3
//
// The stones laid in the soil (see Earth.scatter): fewer and no small
// ones (they would not show, darkened and small).
//
const STONE_SIZES = [
  { hMin: 60, hRange: 50, density: 0.12 },
  { hMin: 30, hRange: 30, density: 0.5 },
  { hMin: 14, hRange: 12, density: 1.6 }
]
const STONE_CLOSEST = 1
const RGBA = 4
const LUMA = { r: 0.299, g: 0.587, b: 0.114 }
const RGB = 3
const HALF = 0.5
const TAU = Math.PI * 2
const FAR = 1e9
const PICTURE_BAKE = 'backdrop-teal-dark'
//
// What the back wall is made of (CAVE_CFG.backdrop.source): SOURCE.PICTURE —
// the painted back.png alone (Atlas.backPicture), laid over the whole world
// BACK_TILES of it across, each next one turned over (mirrored along x, and
// along y down the world), so the whole is symmetric left to right and no
// seam shows where two meet — or SOURCE.LAYERS: the soil layers of the
// header. Each is kept between visits under a name of its own.
//
const SOURCE = { PICTURE: 'picture', LAYERS: 'layers' }
const BACK_TILES = 2
const PICTURE_BAKE_BACK = 'backdrop-back-v2'
const layerFor = new WeakMap()
let baked = null
let painting = null

/**
 * Builds the shared picture in stages so the menu loader can keep moving.
 * A synchronous caller can finish the same picture between frames.
 * @returns {Promise<void>}
 */
export async function prewarm() {
  while (!baked) {
    paintNextStage()
    await new Promise(resolve => requestAnimationFrame(resolve))
  }
}

/**
 * The back wall on this k: its layer laid out for the window's size and
 * loaded once per live k (the picture painted once per page).
 * @param {Object} k - Kaplay instance
 * @param {{w: number, h: number}} view - Visible world window size
 * @returns {Object} Backdrop instance
 */
export function create(k, view) {
  const layer = layerFor.get(k) ?? bakeLayer(k, view)
  layerFor.set(k, layer)
  const pos = k.vec2(0, 0)
  return { k, layer, pos, draw: { sprite: '', quad: null, pos, width: 0, height: 0 } }
}

/**
 * Draws the window's part of the back wall's layer, where its share of
 * the camera's travel puts it: one quad a column (nothing allocated per
 * frame).
 * @param {Object} inst - Backdrop instance
 * @param {{left: number, top: number, right: number, bottom: number}} view - Visible world rect
 */
export function onDraw(inst, view) {
  const layer = inst.layer
  const ox = Math.round(view.left * (1 - layer.speedX))
  const oy = Math.round(view.top * (1 - layer.speedY))
  const top = Math.max(view.top, oy)
  const bottom = Math.min(view.bottom, oy + layer.h)
  if (bottom <= top) return
  const draw = inst.draw
  for (let i = 0; i < layer.tiles.length; i++) {
    const tile = layer.tiles[i]
    const x0 = ox + tile.x
    const left = Math.max(view.left, x0)
    const right = Math.min(view.right, x0 + tile.w)
    if (right <= left) continue
    tile.quad.x = (left - x0) / tile.w
    tile.quad.y = (top - oy) / layer.h
    tile.quad.w = (right - left) / tile.w
    tile.quad.h = (bottom - top) / layer.h
    inst.pos.x = left
    inst.pos.y = top
    draw.sprite = tile.name
    draw.quad = tile.quad
    draw.width = right - left
    draw.height = bottom - top
    inst.k.drawSprite(draw)
  }
}

/**
 * Paints the back wall over a world rect into a 2D canvas (the forest's
 * peek, the menu's pictures): the picture's part there, still, the cool
 * colour past the world's edges.
 * @param {CanvasRenderingContext2D} ctx - World-translated context
 * @param {{x1: number, y1: number, x2: number, y2: number}} rect - World rect
 */
export function paintBackdrop(ctx, rect) {
  const canvas = picture()
  const x1 = Math.max(0, rect.x1)
  const y1 = Math.max(0, rect.y1)
  const x2 = Math.min(Layout.WORLD_W, rect.x2)
  const y2 = Math.min(Layout.WORLD_H, rect.y2)
  ctx.save()
  ctx.fillStyle = COLORS.cool
  ctx.fillRect(rect.x1, rect.y1, rect.x2 - rect.x1, rect.y2 - rect.y1)
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  x2 > x1 && y2 > y1 && ctx.drawImage(canvas, x1 / BAKE_DOWN, y1 / BAKE_DOWN, (x2 - x1) / BAKE_DOWN, (y2 - y1) / BAKE_DOWN, x1, y1, x2 - x1, y2 - y1)
  ctx.restore()
}
//
// The layer for a window's size: the picture laid on it piece by piece
// (see axisPieces), cut into columns, loaded; the columns' places on it
// (world px) and its own shares of the camera's travel.
//
function bakeLayer(k, view) {
  const pic = picture()
  const xs = axisPieces(view.w, Layout.WORLD_W, 0)
  const ys = axisPieces(view.h, Layout.WORLD_H, lookOf(view.h))
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(xs.len / BAKE_DOWN)
  canvas.height = Math.ceil(ys.len / BAKE_DOWN)
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  xs.pieces.forEach(px => ys.pieces.forEach(py => ctx.drawImage(
    pic,
    px.from / BAKE_DOWN, py.from / BAKE_DOWN, (px.to - px.from) / BAKE_DOWN, (py.to - py.from) / BAKE_DOWN,
    px.at / BAKE_DOWN, py.at / BAKE_DOWN, (px.to - px.from) * px.scale / BAKE_DOWN, (py.to - py.from) * py.scale / BAKE_DOWN
  )))
  const count = Math.ceil(canvas.width / TILE_MAX)
  const tileW = Math.ceil(canvas.width / count)
  const tiles = []
  for (let c = 0; c < count; c++) {
    const name = `${SPRITE_PREFIX}${c}`
    const w = Math.min(tileW, canvas.width - c * tileW)
    k.loadSprite(name, count > 1 ? columnOf(canvas, c * tileW, w) : canvas, { singular: true, filter: 'linear' })
    tiles.push({ name, x: c * tileW * BAKE_DOWN, w: w * BAKE_DOWN, quad: { x: 0, y: 0, w: 1, h: 1 } })
  }
  const layer = { tiles, h: canvas.height * BAKE_DOWN, speedX: xs.speed, speedY: ys.speed }
  canvas.width = 0
  canvas.height = 0
  return layer
}
function columnOf(canvas, x, w) {
  const out = document.createElement('canvas')
  out.width = w
  out.height = canvas.height
  out.getContext('2d').drawImage(canvas, x, 0, w, canvas.height, 0, 0, w, canvas.height)
  return out
}
//
// How the picture lies on the layer along one axis (a window `view` px
// long over a world `world` px long; `look`: how far past the hero's
// point the camera's middle stays): the camera looking at a point X stands
// at home(X) = X - view / 2 + look, kept within the world; the layer shows
// X right where the world has it then — at X - (1 - SPEED) · home(X). So
// the picture's start, till the camera can move, lies as it is; its
// middle squeezed SPEED times; its end, past where the camera stops, as it
// is again. An axis the window spans whole moves with the world.
//
function axisPieces(view, world, look) {
  if (world <= view) return { speed: 1, len: world, pieces: [{ from: 0, to: world, at: 0, scale: 1 }] }
  const a = Math.max(0, view / 2 - look)
  const b = a + world - view
  const pieces = [
    { from: 0, to: a, at: 0, scale: 1 },
    { from: a, to: b, at: a, scale: SPEED },
    { from: b, to: world, at: a + SPEED * (b - a), scale: 1 }
  ]
  return { speed: SPEED, len: view + SPEED * (world - view), pieces: pieces.filter(p => p.to > p.from) }
}
//
// The picture of the whole world (once per page): the soil with its
// stones, graded into its layers by how far each pixel lies from the soil
// (or into it), film-grained — kept between visits (PICTURE_BAKE,
// bake-cache.js): taken from the store, it is not painted.
//
function picture() {
  while (!baked) paintNextStage()
  return baked
}
function paintNextStage() {
  const fromPicture = COLORS.source === SOURCE.PICTURE
  const name = fromPicture ? PICTURE_BAKE_BACK : PICTURE_BAKE
  if (!painting) {
    baked = BakeCache.image(Layout.BAKE_SCOPE, name)
    if (baked) return
    painting = fromPicture ? paintBackPicture() : paintPicture()
  }
  const step = painting.next()
  if (!step.done) return
  baked = step.value
  painting = null
  BakeCache.keepImage(Layout.BAKE_SCOPE, name, baked)
}
//
// The whole world's picture made of back.png alone (see SOURCE), film-grained.
//
function* paintBackPicture() {
  const pic = Atlas.backPicture()
  const w = Math.ceil(Layout.WORLD_W / BAKE_DOWN)
  const h = Math.ceil(Layout.WORLD_H / BAKE_DOWN)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  const tw = w / BACK_TILES
  const th = tw * pic.height / pic.width
  for (let j = 0; j * th < h; j++) {
    for (let i = 0; i < BACK_TILES; i++) {
      ctx.save()
      ctx.translate(i * tw + (i % 2 ? tw : 0), j * th + (j % 2 ? th : 0))
      ctx.scale(i % 2 ? -1 : 1, j % 2 ? -1 : 1)
      ctx.drawImage(pic, 0, 0, tw, th)
      ctx.restore()
    }
  }
  ctx.globalAlpha = COLORS.pictureDark
  ctx.fillStyle = COLORS.cool
  ctx.fillRect(0, 0, w, h)
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED)
  return canvas
}
function* paintPicture() {
  const w = Math.ceil(Layout.WORLD_W / BAKE_DOWN)
  const h = Math.ceil(Layout.WORLD_H / BAKE_DOWN)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.scale(1 / BAKE_DOWN, 1 / BAKE_DOWN)
  paintSoil(ctx)
  yield
  const solid = solidMask(w, h)
  yield
  const out = distanceField(withoutIslands(solid, w, h), w, h, 1)
  yield
  const into = distanceField(solid, w, h, 0)
  const image = ctx.getImageData(0, 0, w, h)
  yield
  const rng = createSeededRandom(NOISE_SEED)
  const depth = new Uint8Array(w * h)
  grade(image.data, depth, out, into, BANDS.map(() => noiseGrid(rng, w, h)), w, h)
  ctx.putImageData(image, 0, 0)
  yield
  const soft = yield* blurByDepth(canvas, depth, w, h)
  canvas.width = 0
  applyForestFilmGrainToCanvas(soft, GRAIN_SEED)
  return soft
}
//
// The graded picture blurred by depth (see BLUR) into a new canvas, a
// strip of rows at a time (a yield a strip): each pixel eased between
// the two blurs its depth lies between.
//
function* blurByDepth(src, depth, w, h) {
  const out = document.createElement('canvas')
  out.width = w
  out.height = h
  const octx = out.getContext('2d')
  const margin = Math.ceil(BLUR[BLUR.length - 1] * BLUR_REACH)
  const tmp = document.createElement('canvas')
  tmp.width = w
  tmp.height = BLUR_STRIP + margin * 2
  const tctx = tmp.getContext('2d', { willReadFrequently: true })
  const sctx = src.getContext('2d', { willReadFrequently: true })
  for (let y0 = 0; y0 < h; y0 += BLUR_STRIP) {
    const rows = Math.min(BLUR_STRIP, h - y0)
    const result = sctx.getImageData(0, y0, w, rows)
    let prev = Uint8ClampedArray.from(result.data)
    for (let step = 1; step < BLUR.length; step++) {
      tctx.clearRect(0, 0, w, tmp.height)
      drawFiltered(tctx, { blur: BLUR[step] }, src, 0, y0 - margin, w, rows + margin * 2, 0, 0, w, rows + margin * 2)
      const cur = tctx.getImageData(0, margin, w, rows).data
      easeStep(result.data, prev, cur, depth, y0 * w, step)
      prev = cur
    }
    octx.putImageData(result, 0, y0)
    yield
  }
  tmp.width = 0
  return out
}
//
// The pixels whose depth lies between step - 1 and step: eased from the
// one blur (`prev`) to the next (`cur`).
//
function easeStep(out, prev, cur, depth, from, step) {
  for (let p = 0; p < out.length / RGBA; p++) {
    const t = depth[from + p] / DEPTH_SCALE - (step - 1)
    if (t <= 0 || t > 1) continue
    const q = p * RGBA
    for (let c = 0; c < RGB; c++) out[q + c] = prev[q + c] + (cur[q + c] - prev[q + c]) * t
  }
}
//
// The soil over the whole world, with its stones laid in it, as the
// platforms have them.
//
function paintSoil(ctx) {
  const rng = createSeededRandom(STONE_SEED)
  ctx.fillStyle = Earth.soilPattern(ctx)
  ctx.fillRect(0, 0, Layout.WORLD_W, Layout.WORLD_H)
  Earth.scatter(rng, { x1: 0, y1: 0, w: Layout.WORLD_W, h: Layout.WORLD_H }, Atlas.GROUND_ROCKS, STONE_SIZES, STONE_CLOSEST, () => true)
    .forEach(stone => Earth.embedStone(ctx, rng, stone))
}
//
// Which painted pixels lie in the soil (1), read at each one's middle.
//
function solidMask(w, h) {
  const solid = new Uint8Array(w * h)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) solid[y * w + x] = Surface.isSoil((x + HALF) * BAKE_DOWN, (y + HALF) * BAKE_DOWN) ? 1 : 0
  }
  return solid
}
//
// A copy of the soil mask without its islands: each 4-connected lump of
// soil under ISLAND_MAX world px² cleared.
//
function withoutIslands(solid, w, h) {
  const big = Uint8Array.from(solid)
  const seen = new Uint8Array(w * h)
  const stack = new Int32Array(w * h)
  const most = ISLAND_MAX / (BAKE_DOWN * BAKE_DOWN)
  for (let start = 0; start < solid.length; start++) {
    if (!solid[start] || seen[start]) continue
    const lump = floodLump(solid, seen, stack, start, w, h)
    if (lump > most) continue
    for (let i = 0; i < lump; i++) big[stack[i]] = 0
  }
  return big
}
//
// The 4-connected lump of soil from `start`: marked seen, its pixels left
// at the start of `stack`; how many.
//
function floodLump(solid, seen, stack, start, w, h) {
  let size = 0
  let head = 0
  stack[size++] = start
  seen[start] = 1
  while (head < size) {
    const i = stack[head++]
    const x = i % w
    const near = [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i >= w ? i - w : -1, i < w * (h - 1) ? i + w : -1]
    for (let n = 0; n < near.length; n++) {
      const j = near[n]
      if (j < 0 || !solid[j] || seen[j]) continue
      seen[j] = 1
      stack[size++] = j
    }
  }
  return size
}
//
// How far (painted px) each pixel lies from the nearest one whose mask is
// `target` (0 on those): two passes over the grid, a step across or down
// 1, a diagonal one √2.
//
function distanceField(mask, w, h, target) {
  const d = new Float32Array(w * h)
  for (let i = 0; i < d.length; i++) d[i] = mask[i] === target ? 0 : FAR
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x
      if (d[i] === 0) continue
      let v = d[i]
      x > 0 && (v = Math.min(v, d[i - 1] + 1))
      y > 0 && (v = Math.min(v, d[i - w] + 1))
      x > 0 && y > 0 && (v = Math.min(v, d[i - w - 1] + Math.SQRT2))
      x < w - 1 && y > 0 && (v = Math.min(v, d[i - w + 1] + Math.SQRT2))
      d[i] = v
    }
  }
  for (let y = h - 1; y >= 0; y--) {
    for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x
      if (d[i] === 0) continue
      let v = d[i]
      x < w - 1 && (v = Math.min(v, d[i + 1] + 1))
      y < h - 1 && (v = Math.min(v, d[i + w] + 1))
      x < w - 1 && y < h - 1 && (v = Math.min(v, d[i + w + 1] + Math.SQRT2))
      x > 0 && y < h - 1 && (v = Math.min(v, d[i + w - 1] + Math.SQRT2))
      d[i] = v
    }
  }
  return d
}
//
// A layer's edge's wander: a grid (every NOISE_STEP painted px, one cell
// spare past each edge) of NOISE_WAVES, each turned and shifted at
// random.
//
function noiseGrid(rng, w, h) {
  const gw = Math.ceil(w / NOISE_STEP) + 2
  const gh = Math.ceil(h / NOISE_STEP) + 2
  const waves = NOISE_WAVES.map(([len, share]) => {
    const turn = rng() * TAU
    const k = TAU / len * BAKE_DOWN * NOISE_STEP
    return { kx: Math.cos(turn) * k, ky: Math.sin(turn) * k, share, at: rng() * TAU }
  })
  const grid = new Float32Array(gw * gh)
  for (let gy = 0; gy < gh; gy++) {
    for (let gx = 0; gx < gw; gx++) grid[gy * gw + gx] = waves.reduce((sum, wave) => sum + wave.share * Math.sin(wave.kx * gx + wave.ky * gy + wave.at), 0)
  }
  return { grid, gw }
}
//
// The wander at a painted pixel, between its grid's points.
//
function noiseAt(noise, x, y) {
  const fx = x / NOISE_STEP
  const fy = y / NOISE_STEP
  const ix = Math.floor(fx)
  const iy = Math.floor(fy)
  const u = fx - ix
  const v = fy - iy
  const g = noise.grid
  const i = iy * noise.gw + ix
  return (g[i] * (1 - u) + g[i + 1] * u) * (1 - v) + (g[i + noise.gw] * (1 - u) + g[i + noise.gw + 1] * u) * v
}
//
// Every pixel graded by its layer (see the header): the soil darkened to
// its layer's brightness (its edges smooth, lit or shadowed) and pulled
// toward the cool colour. In the soil: the nearest layer's, fading back
// to INNER deeper in. Its depth kept (`depth`, see DEPTH_SCALE): how
// many layers' edges it lies past, eased as they are.
//
function grade(px, depth, out, into, noises, w, h) {
  const cool = parseHex(COLORS.cool)
  const tint = parseHex(COLORS.tint)
  const mean = Atlas.soilColor()
  const meanLight = mean.r * LUMA.r + mean.g * LUMA.g + mean.b * LUMA.b
  const steps = BANDS.map((band, i) => ({ reach: band.reach, level: band.level - (BANDS[i + 1] ?? DEEP).level, cool: band.cool - (BANDS[i + 1] ?? DEEP).cool }))
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x
      const d = out[p] * BAKE_DOWN
      const deep = Math.min(1, into[p] * BAKE_DOWN / INNER_FADE)
      let level = BANDS[0].level + (INNER.level - BANDS[0].level) * deep
      let chill = BANDS[0].cool + (INNER.cool - BANDS[0].cool) * deep
      if (d > 0) {
        const up = upward(out, p, x, y, w, h)
        let lip = 0
        let shadow = 0
        let past = steps.length
        level = DEEP.level
        chill = DEEP.cool
        for (let i = 0; i < steps.length; i++) {
          const e = steps[i].reach * (1 + WOBBLE * noiseAt(noises[i], x, y)) - d
          const t = Math.max(0, Math.min(1, e / AA + HALF))
          level += t * steps[i].level
          chill += t * steps[i].cool
          past -= t
          e >= 0 && e < LIP_W && (lip = Math.max(lip, 1 - e / LIP_W))
          e < 0 && e > -SHADOW_W && (shadow = Math.max(shadow, 1 + e / SHADOW_W))
        }
        level *= (1 + LIP_GAIN * lip * up) * (1 - SHADOW_DARK * shadow * (1 - HALF * up))
        depth[p] = Math.round(past * DEPTH_SCALE)
      }
      const q = p * RGBA
      const light = (px[q] * LUMA.r + px[q + 1] * LUMA.g + px[q + 2] * LUMA.b) / meanLight
      for (let c = 0; c < RGB; c++) px[q + c] = tint[c] * light * level * (1 - chill) + cool[c] * chill
    }
  }
}
//
// How much a pixel's way out from the soil points up (0 … 1): a layer's
// edge there faces up.
//
function upward(out, p, x, y, w, h) {
  if (x < 1 || y < 1 || x >= w - 1 || y >= h - 1) return 0
  const gx = out[p + 1] - out[p - 1]
  const gy = out[p - w] - out[p + w]
  const len = Math.hypot(gx, gy)
  return len > 0 ? Math.max(0, gy / len) : 0
}
