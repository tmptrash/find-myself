import * as BakeCache from '../../../utils/bake-cache.js'
import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { CAVE_CFG } from '../cfg.js'
import * as Atlas from './cave-atlas.js'
import * as Layout from './cave-layout.js'
import { lookOf } from './cave-view.js'
//
// The back of the cave: one picture behind the platforms on its own
// parallax layer (it goes by SPEED as fast as the world as the camera
// moves), drawn before the terrain, which hides it wherever the soil is.
// The picture is nothing but the painted back.png (Atlas.backPicture), laid
// over the whole world BACK_TILES of it across, each next one turned over
// (mirrored along x, and along y down the world) — so the whole is
// symmetric left to right and no seam shows where two meet — film-grained.
// It is painted once per page, BAKE_DOWN times smaller (drawn smooth), and
// kept between visits (PICTURE_BAKE, bake-cache.js). Each live k lays it on
// its layer (the window plus SPEED of the camera's travel, per axis; an
// axis the camera cannot travel keeps the world's own size and moves with
// it) squeezed so that wherever the camera looks at the hero, the picture
// lies right behind the openings it belongs to (see axisPieces): its middle
// SPEED as large, its ends — where the camera stops at the world's edge —
// as they are. The layer is cut into columns under
// TILE_MAX painted px and drawn as just the window's part of it: one quad
// a column it crosses.
//
const COLORS = CAVE_CFG.backdrop
const SPRITE_PREFIX = 'cave0-backdrop-v20-'
const SPEED = 0.7
const BAKE_DOWN = 2
const TILE_MAX = 2048
const GRAIN_SEED = 9100
const BACK_TILES = 2
const PICTURE_BAKE = 'backdrop-v3'
const layerFor = new WeakMap()
let baked = null

/**
 * Builds the shared picture (the menu's loader calls it before the scene).
 * @returns {Promise<void>}
 */
export async function prewarm() {
  picture()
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
// The picture of the whole world (once per page): back.png tiled and
// mirrored (see the header), film-grained — kept between visits
// (PICTURE_BAKE, bake-cache.js): taken from the store, it is not painted.
//
function picture() {
  if (baked) return baked
  baked = BakeCache.image(Layout.BAKE_SCOPE, PICTURE_BAKE)
  if (baked) return baked
  baked = paintPicture()
  BakeCache.keepImage(Layout.BAKE_SCOPE, PICTURE_BAKE, baked)
  return baked
}
function paintPicture() {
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
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED)
  return canvas
}
