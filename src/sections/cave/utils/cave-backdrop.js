import * as BakeCache from '../../../utils/bake-cache.js'
import { pauseWhenDue } from '../../../utils/page-yield.js'
import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { CAVE_CFG } from '../cfg.js'
import * as FarHalls from './cave-far-halls.js'
import * as Islands from './cave-islands.js'
import * as Layout from './cave-layout.js'
import * as Scene from './cave-scene.js'
import * as Surface from './cave-surface.js'
import { lookOf } from './cave-view.js'
//
// The back of the cave: one picture behind the platforms on its own
// parallax layer (it goes by SPEED as fast as the world as the camera
// moves), drawn before the terrain, which hides it wherever the soil is:
// the misty halls behind the openings (cave-far-halls.js). A lump of soil under ISLAND_MAX world px², a floating
// stone, has none round it.
// The picture of the whole world is painted once per page, BAKE_DOWN
// times smaller (drawn smooth), film-grained. Each live k lays it on its
// layer (the window plus SPEED of the camera's travel, per axis; an axis
// the camera cannot travel keeps the world's own size and moves with it)
// squeezed so that wherever the camera looks at the hero, the halls round
// him stand right behind the openings they belong to (see axisPieces):
// the picture's middle SPEED as large, its ends — where the camera stops
// at the world's edge — as they are. The layer is cut into columns under
// TILE_MAX painted px and drawn as just the window's part of it: one quad
// a column it crosses.
//
const COLORS = CAVE_CFG.backdrop
const SPRITE_PREFIX = 'cave0-backdrop-v23-'
const SPEED = 0.7
const BAKE_DOWN = 1.5
const TILE_MAX = 2048
const GRAIN_SEED = 9100
const ISLAND_MAX = 40000
const HALF = 0.5
const PICTURE_BAKE = 'backdrop-halls'
const LAYERS_SHARE = 0.6
const layerFor = new WeakMap()
let baked = null
let painting = null

/**
 * Builds the shared picture in stages so a loader can keep moving (a level
 * built in one go held the page for tens of seconds in Safari's engine).
 * A synchronous caller can finish the same picture between frames.
 * @param {(share: number) => void} [onProgress] - Told how far it is (0 … 1)
 * @returns {Promise<void>}
 */
export async function prewarm(onProgress = null) {
  const clock = { at: performance.now() }
  while (!baked) {
    const share = paintNextStage() ?? 1
    onProgress?.(share)
    await pauseWhenDue(clock)
  }
}

/**
 * Whether the shared picture is painted.
 * @returns {boolean}
 */
export function isPainted() {
  return Boolean(baked)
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
 * peek, the menu's pictures): the picture's part there, still, its dark
 * tone past the world's edges.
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
  ctx.fillStyle = COLORS.dark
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
// The picture of the whole world (once per page), film-grained — kept
// between visits (PICTURE_BAKE, bake-cache.js): taken from the store, it is
// not painted. It is painted in stages (prewarm), each telling how far it
// is — the soil's layers, which its mask is read off, are LAYERS_SHARE of it.
//
function picture() {
  while (!baked) paintNextStage()
  return baked
}
function paintNextStage() {
  if (!painting) {
    baked = BakeCache.image(Layout.BAKE_SCOPE, PICTURE_BAKE)
    if (baked) return
    painting = paintPicture()
  }
  const step = painting.next()
  if (!step.done) return step.value
  baked = step.value
  painting = null
  BakeCache.keepImage(Layout.BAKE_SCOPE, PICTURE_BAKE, baked)
}
function* paintPicture() {
  const w = Math.ceil(Layout.WORLD_W / BAKE_DOWN)
  const h = Math.ceil(Layout.WORLD_H / BAKE_DOWN)
  for (const share of Scene.layerSteps()) yield share * LAYERS_SHARE
  const solid = withoutIslands(solidMask(w, h), w, h)
  yield LAYERS_SHARE
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  const image = ctx.createImageData(w, h)
  for (const share of FarHalls.paint(image.data, solid, w, h, BAKE_DOWN)) yield LAYERS_SHARE + (1 - LAYERS_SHARE) * share
  ctx.putImageData(image, 0, 0)
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED)
  return canvas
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
  Islands.clear(big, w, h, { solid: 1, most: ISLAND_MAX / (BAKE_DOWN * BAKE_DOWN) })
  return big
}
