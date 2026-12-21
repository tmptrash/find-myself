import * as BakeCache from '../../../utils/bake-cache.js'
import { pauseWhenDue } from '../../../utils/page-yield.js'
import { unloadSprite } from '../../../utils/sprite-unload.js'
import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { CAVE_CFG } from '../cfg.js'
import * as Layout from './cave-layout.js'
import * as Paint from './cave-rock-paint.js'
import * as Plan from './cave-rock-plan.js'
import * as Scene from './cave-scene.js'
//
// The back of the cave, drawn by code: the layers of cfg `rocks`
// (their shapes: cave-rock-plan.js, their look: cave-rock-paint.js), each
// going by its own `parallax` as fast as the world as the camera moves.
//
// A layer is cut into pieces of TILE painted px (a `texel` of the layer world
// px each), every one painted once, film-grained and loaded as a sprite; with
// PAD px of its neighbours round it, so that drawn smooth it meets them
// without a seam. Pieces with no rock are left out. They are kept between
// visits (bake-cache.js) — those painted with the layers panel's numbers are
// not.
//
// A layer's place is worked out of the camera's own place, never added up.
// Under the camera the world has moved by all of its way: a layer is put
// back by what it does not go (1 - parallax). It is put on a quarter of a
// pixel (SNAP), and half a step off: a far layer glides, and no edge between
// two pieces ever lies on a pixel's middle.
//
// The rocks are designed for a window DESIGN_H tall and grow or shrink with
// it, by one of SCALES (so windows of nearly one height share their pieces);
// the middle of their height is where the middle of the window looks when the
// camera is half way down. Up and down a low window's layers go less far, by
// its height: they would leave the design's edges.
//
const C = CAVE_CFG.rocks
const DESIGN_H = 900
const SCALES = [0.42, 0.5, 0.6, 0.72, 0.86, 1, 1.2, 1.45, 1.75, 2.1, 2.5]
const TILE = { w: 510, h: 350 }
const PAD = 1
const SNAP = 4
const GRAIN_SEED = 9400
const GRAIN = 0.4
const NAME = 'cave0-rocks'
const RGBA = 4
const HALF = 0.5
const SOIL_SHARE = 0.4
const plain = { plan: Plan.create(C), tag: '', kept: true }
const made = new Map()
const loadedFor = new WeakMap()
let tags = 0

/**
 * Paints every piece a window of this size can ever show, in steps with a
 * pause between them.
 * @param {{w: number, h: number}} view - The window's size (world px)
 * @param {(share: number) => void} [onProgress] - Told how far it is (0 … 1)
 * @param {boolean} [withSoil=false] - The soil's layers built as well, if a piece had to be painted
 * @returns {Promise<void>}
 */
export async function prewarm(view, onProgress = null, withSoil = false) {
  const clock = { at: performance.now() }
  const pieces = piecesFor(plain, view)
  takeBare(plain, pieces)
  const cold = pieces.some(piece => !made.has(piece.name) && !BakeCache.has(Layout.BAKE_SCOPE, piece.name))
  const own = withSoil && cold ? 1 - SOIL_SHARE : 1
  for (let i = 0; i < pieces.length; i++) {
    canvasOf(plain, pieces[i])
    onProgress?.((i + 1) / pieces.length * own)
    await pauseWhenDue(clock)
  }
  keepBare(plain, pieces)
  if (own === 1) return
  for (const share of Scene.layerSteps()) {
    onProgress?.(own + share * SOIL_SHARE)
    await pauseWhenDue(clock)
  }
}

/**
 * Whether the back wall is on this k already.
 * @param {Object} k - Kaplay instance
 * @returns {boolean}
 */
export function isLoaded(k) {
  return loadedFor.has(k)
}

/**
 * The back wall on this k for its window's size (loaded once per live k).
 * @param {Object} k - Kaplay instance
 * @param {{w: number, h: number}} view - Visible world window size
 * @returns {Object} Backdrop inst: `rocks` what is drawn, `asked` how many times other numbers were
 */
export function create(k, view) {
  return { k, view, rocks: designed(k, view), asked: 0 }
}

/**
 * Draws the window's part of every layer, the farthest first (nothing
 * allocated, nothing worked out but each layer's place).
 * @param {Object} inst - Backdrop inst
 * @param {{left: number, top: number, right: number, bottom: number}} view - Visible world rect
 */
export function onDraw(inst, view) {
  const { k, layers, draw, quad, pos } = inst.rocks
  for (let n = 0; n < layers.length; n++) {
    const layer = layers[n]
    const ox = snapped(view.left * (1 - layer.speedX))
    const oy = snapped(view.top * (1 - layer.speedY) + layer.middle)
    for (let i = 0; i < layer.pieces.length; i++) {
      const piece = layer.pieces[i]
      const x = ox + piece.x
      const y = oy + piece.y
      if (x >= view.right || y >= view.bottom || x + piece.w <= view.left || y + piece.h <= view.top) continue
      pos.x = x
      pos.y = y
      draw.sprite = piece.name
      draw.width = piece.w
      draw.height = piece.h
      draw.quad = quad
      k.drawSprite(draw)
    }
  }
}

/**
 * Paints the back wall into a 2D canvas as a window over that rect shows it
 * (the forest's peek, the menu's pictures).
 * @param {CanvasRenderingContext2D} ctx - World-translated context
 * @param {{x1: number, y1: number, x2: number, y2: number}} rect - World rect
 */
export function paintBackdrop(ctx, rect) {
  const view = { w: rect.x2 - rect.x1, h: rect.y2 - rect.y1 }
  const pieces = piecesFor(plain, view)
  takeBare(plain, pieces)
  ctx.save()
  ctx.beginPath()
  ctx.rect(rect.x1, rect.y1, view.w, view.h)
  ctx.clip()
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  layersFor(plain, view).forEach((layer, n) => {
    const ox = Math.round(rect.x1 * (1 - layer.speedX))
    const oy = Math.round(rect.y1 * (1 - layer.speedY) + layer.middle)
    pieces.filter(piece => piece.n === n && ox + piece.x < rect.x2 && ox + piece.x + piece.w > rect.x1 && oy + piece.y < rect.y2 && oy + piece.y + piece.h > rect.y1).forEach(piece => {
      const canvas = canvasOf(plain, piece)
      canvas && ctx.drawImage(canvas, PAD, PAD, TILE.w, TILE.h, ox + piece.x, oy + piece.y, piece.w, piece.h)
    })
  })
  ctx.restore()
}

/**
 * Gives back the pieces' canvases (what paintBackdrop drew from).
 */
export function release() {
  made.forEach(canvas => canvas && BakeCache.freeCanvas(canvas))
  made.clear()
}

/**
 * The rocks painted anew with other numbers (the layers panel's), in steps
 * with a pause between them, the old ones drawn till then. Asked again
 * meanwhile, the last asked stays.
 * @param {Object} inst - Backdrop inst
 * @param {Object} numbers - Those of cfg `rocks` that are changed (none: as designed)
 * @returns {Promise<void>}
 */
export async function retune(inst, numbers) {
  const { k, view } = inst
  const mine = ++inst.asked
  const isDesigned = Object.keys(numbers).length === 0
  const design = isDesigned ? plain : { plan: Plan.create({ ...C, ...numbers }), tag: `-t${++tags}`, kept: false }
  const clock = { at: performance.now() }
  for (const piece of isDesigned && loadedFor.has(k) ? [] : piecesFor(design, view)) {
    if (inst.asked !== mine) return
    canvasOf(design, piece)
    await pauseWhenDue(clock)
  }
  if (inst.asked !== mine) return
  const old = inst.rocks
  inst.rocks = isDesigned ? designed(k, view) : load(k, view, design)
  old === loadedFor.get(k) || old.layers.forEach(layer => layer.pieces.forEach(piece => unloadSprite(k, piece.name)))
}
//
// The rocks as designed: the engine's to its end.
//
function designed(k, view) {
  const rocks = loadedFor.get(k) ?? load(k, view, plain)
  loadedFor.set(k, rocks)
  return rocks
}
//
// Every piece loaded, its canvas given back; the layers with their pieces.
//
function load(k, view, design) {
  const pieces = piecesFor(design, view)
  takeBare(design, pieces)
  const shown = pieces.filter(piece => {
    const canvas = canvasOf(design, piece)
    canvas && k.loadSprite(piece.name, canvas, { singular: true, filter: 'linear' })
    return canvas
  })
  keepBare(design, pieces)
  release()
  const layers = layersFor(design, view).map((layer, n) => ({ ...layer, pieces: shown.filter(piece => piece.n === n) }))
  const w = TILE.w + PAD * 2
  const h = TILE.h + PAD * 2
  const pos = k.vec2(0, 0)
  return { k, layers, pos, quad: k.quad(PAD / w, PAD / h, TILE.w / w, TILE.h / h), draw: { sprite: '', quad: null, pos, width: 0, height: 0 } }
}
//
// How each layer goes with the camera in a window of this size (see the
// header), and where the middle of its design lies with the camera at 0.
//
function layersFor({ plan }, view) {
  const low = Math.min(1, view.h / DESIGN_H)
  return layersOf(plan).map(layer => {
    const speedX = view.w >= Layout.WORLD_W ? 1 : layer.parallax[0]
    const speedY = view.h >= Layout.WORLD_H ? 1 : layer.parallax[1] * low
    const long = view.h + speedY * Math.max(0, Layout.WORLD_H - view.h)
    return { speedX, speedY, middle: long * HALF, tall: long, wide: view.w + speedX * Math.max(0, Layout.WORLD_W - view.w) }
  })
}
function layersOf(plan) {
  return plan.cfg.layers.slice(0, Math.max(1, plan.cfg.layerCount))
}
//
// Every piece a window of this size can show: its layer, its place on the
// layer (world px off its middle line), its name.
//
function piecesFor(design, view) {
  const scale = scaleFor(view.h)
  const out = []
  layersFor(design, view).forEach((layer, n) => {
    const texel = design.plan.cfg.layers[n].texel / design.plan.cfg.resolution
    const w = TILE.w * texel
    const h = TILE.h * texel
    const rows = Math.ceil(layer.middle / h)
    for (let j = -rows; j < rows; j++) {
      for (let i = 0; i * w < layer.wide; i++) out.push({ n, x: i * w, y: j * h, w, h, texel: texel / scale, name: `${NAME}${design.tag}-${scale}-${n}-${i}-${j}` })
    }
  })
  return out
}
function scaleFor(h) {
  const want = h / DESIGN_H
  return SCALES.reduce((best, scale) => Math.abs(Math.log(scale / want)) < Math.abs(Math.log(best / want)) ? scale : best)
}
//
// A piece's canvas: painted already, or kept, or painted now — null for one
// with no rock in it.
//
function canvasOf(design, piece) {
  if (made.has(piece.name)) return made.get(piece.name)
  const canvas = (design.kept && BakeCache.image(Layout.BAKE_SCOPE, piece.name)) || paintPiece(design, piece)
  made.set(piece.name, canvas)
  return canvas
}
function paintPiece(design, piece) {
  const w = TILE.w + PAD * 2
  const h = TILE.h + PAD * 2
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const image = new ImageData(new Uint8ClampedArray(w * h * RGBA), w, h)
  const scale = piece.w / TILE.w / piece.texel
  const { empty } = Paint.paint(design.plan, piece.n, { x: piece.x / scale - PAD * piece.texel, y: piece.y / scale - PAD * piece.texel, w, h, texel: piece.texel }, image.data)
  if (empty) {
    BakeCache.freeCanvas(canvas)
    return null
  }
  ctx.putImageData(image, 0, 0)
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED + piece.n, { strengthScale: GRAIN })
  design.kept && BakeCache.keepImage(Layout.BAKE_SCOPE, piece.name, canvas)
  return canvas
}
//
// Which pieces of a window's size have no rock, kept beside those that have:
// a warm load paints none to find out.
//
function takeBare(design, pieces) {
  const bare = design.kept && BakeCache.json(Layout.BAKE_SCOPE, bareName(pieces))
  bare && bare.forEach(name => made.has(name) || made.set(name, null))
}
function keepBare(design, pieces) {
  design.kept && BakeCache.keepJson(Layout.BAKE_SCOPE, bareName(pieces), pieces.filter(piece => made.get(piece.name) === null).map(piece => piece.name))
}
function bareName(pieces) {
  return `${NAME}-bare-${pieces.length}-${pieces.at(-1).name}`
}
function snapped(v) {
  return (Math.round(v * SNAP) + HALF) / SNAP
}
