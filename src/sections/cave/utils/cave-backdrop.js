import * as BakeCache from '../../../utils/bake-cache.js'
import { parseHex } from '../../../utils/helper.js'
import { pauseWhenDue } from '../../../utils/page-yield.js'
import { unloadSprite } from '../../../utils/sprite-unload.js'
import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { CAVE_CFG } from '../cfg.js'
import * as Cover from './cave-cover.js'
import * as Layout from './cave-layout.js'
import * as Haze from './cave-haze.js'
import * as Paint from './cave-rock-paint.js'
import * as Plan from './cave-rock-plan.js'
import * as Scene from './cave-scene.js'
import * as Solid from './cave-solid.js'
//
// The back of the cave, drawn by code: the layers of cfg `rocks`
// (their shapes: cave-rock-plan.js, their look: cave-rock-paint.js), each going by its own `parallax` as fast as the world
// as the camera moves, and the haze between them (cave-haze.js).
//
// A layer is one picture, just as large as the camera's travel can show of
// it in a window of this size (PAD painted px more a side), a `texel` of the
// layer world px a painted px — more where that would pass TEXTURE_MOST px
// a side. It is painted once, film-grained, loaded as a sprite of its own
// and kept between visits under the window's size (bake-cache.js; one
// painted with the layers panel's numbers is not kept). A frame draws of a
// layer and of the haze on it only what no solid soil nor a nearer layer's
// solid rock hides (cave-cover.js), by the cells of SOLID_CELL painted px read
// off each picture as it is baked (cave-solid.js).
//
// The painting is a second of arithmetic: a worker does it
// (cave-rock-worker.js, one a bake, ended with it), the largest layer first,
// while the page goes on with the load; each picture comes back as pixels
// and is grained and kept here. With no worker — none in this browser, one
// that fails, one that has not said `ready` in WORKER_WAIT ms — the page
// paints what is left itself, a few rows at a time with pauses
// (page-yield.js). A still asked for with nothing baked (paintBackdrop: the
// forest's peek) is painted here and now.
//
// A layer's place is worked out of the camera's own place, never added up.
// Under the camera the world has moved by all of its way: a layer is put
// back by what it does not go (1 - parallax), on a quarter of a pixel
// (SNAP) and half a step off: a far layer glides.
//
// The rocks are designed for a window DESIGN_H tall and grow or shrink with
// it, by one of SCALES; the middle of their height is where the middle of
// the window looks when the camera is half way down. Up and down a low
// window's layers go less far, by its height: they would leave the design's
// edges.
//
const C = CAVE_CFG.rocks
const DESIGN_H = 900
const SCALES = [0.42, 0.5, 0.6, 0.72, 0.86, 1, 1.2, 1.45, 1.75, 2.1, 2.5]
const TEXTURE_MOST = 2048
const PAD = 1
const SNAP = 4
const GRAIN_SEED = 9400
const GRAIN = 0.4
const NAME = 'cave0-rocks'
const SOLID_CELL = 4
const SOLID_TAG = '-solid'
const WORKER_WAIT = 5000
const RGBA = 4
const HALF = 0.5
const plain = { plan: Plan.create(C, inksOf(C)), tag: '', kept: true }
const made = new Map()
const baking = new Map()
const loadedFor = new WeakMap()
let tags = 0

/**
 * Paints every layer for a window of this size (or takes them from the
 * store) ahead of create, off the page's thread where it can.
 * @param {{w: number, h: number}} view - The window's size (world px)
 * @param {boolean} [withSoil=false] - The soil's layers are wanted next, in one go: built meanwhile, in steps, if a layer had to be painted
 * @returns {Promise<void>}
 */
export async function prewarm(view, withSoil = false) {
  const cold = layersFor(plain, view).some(layer => !made.has(layer.name) && !BakeCache.has(Layout.BAKE_SCOPE, layer.name))
  const rocks = bake(plain, view)
  withSoil && cold && await buildSoil()
  await rocks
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
  return { k, view, rocks: designed(k, view), asked: 0, haze: Haze.create(k), cover: Cover.create(k, C.layers.length), live: { hidden: [], haze: { ...C.haze } } }
}

/**
 * Sets what of the back wall needs no new painting (the layers panel).
 * @param {Object} inst - Backdrop inst
 * @param {{hidden: Array<boolean>, haze: {amount: number, moving: number}}} live - Layers left out, the haze's numbers
 */
export function setLive(inst, live) {
  Object.assign(inst.live, live)
  Cover.forget(inst.cover)
}

/**
 * Draws every layer where the camera's place puts it, the farthest first,
 * the haze between them, each only where it shows (nothing allocated).
 * @param {Object} inst - Backdrop inst
 * @param {{left: number, top: number, right: number, bottom: number}} view - Visible world rect
 * @param {Object} ground - The solid cells of the soil drawn over it (Terrain inst's `solid`)
 */
export function onDraw(inst, view, ground) {
  const { layers, draw } = inst.rocks
  const { hidden, haze } = inst.live
  for (let n = 0; n < layers.length; n++) placeLayer(layers[n], view, hidden[n])
  Cover.onUpdate(inst.cover, view, ground, layers)
  for (let n = 0; n < layers.length; n++) {
    const layer = layers[n]
    if (hidden[n]) continue
    draw.sprite = layer.name
    draw.pos = layer.spot
    draw.width = layer.w
    draw.height = layer.h
    draw.opacity = layer.opacity
    Cover.onDraw(inst.cover, n, draw)
    Haze.onDraw(inst.haze, view, n, haze, inst.cover)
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
  ctx.save()
  ctx.beginPath()
  ctx.rect(rect.x1, rect.y1, view.w, view.h)
  ctx.clip()
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  layersFor(plain, view).forEach(layer => {
    ctx.globalAlpha = layer.opacity
    ctx.drawImage(canvasOf(plain, layer), Math.round(rect.x1 * (1 - layer.speedX)) + layer.x, Math.round(rect.y1 * (1 - layer.speedY)) + layer.y, layer.w, layer.h)
  })
  ctx.restore()
}

/**
 * Gives back the layers' canvases (what paintBackdrop drew from).
 */
export function release() {
  made.forEach(canvas => BakeCache.freeCanvas(canvas))
  made.clear()
}

/**
 * The rocks painted anew with other numbers (the layers panel's), the old
 * ones drawn till then. Asked again meanwhile, the last asked stays.
 * @param {Object} inst - Backdrop inst
 * @param {Object} numbers - Those of cfg `rocks` that are changed (none: as designed)
 * @returns {Promise<void>}
 */
export async function retune(inst, numbers) {
  const { k, view } = inst
  const mine = ++inst.asked
  const isDesigned = Object.keys(numbers).length === 0
  const cfg = { ...C, ...numbers }
  const design = isDesigned ? plain : { plan: Plan.create(cfg, inksOf(cfg)), tag: `-t${++tags}`, kept: false }
  isDesigned && loadedFor.has(k) || await bake(design, view, () => inst.asked === mine)
  if (inst.asked !== mine) {
    isDesigned || forget(layersFor(design, view))
    return
  }
  const old = inst.rocks
  inst.rocks = isDesigned ? designed(k, view) : load(k, view, design)
  Cover.forget(inst.cover)
  old === loadedFor.get(k) || old.layers.forEach(layer => unloadSprite(k, layer.name))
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
// Every layer loaded, its canvas given back.
//
function load(k, view, design) {
  const layers = layersFor(design, view)
  layers.forEach(layer => {
    const canvas = canvasOf(design, layer)
    layer.solid = solidOf(design, layer, canvas)
    k.loadSprite(layer.name, canvas, { singular: true, filter: 'linear' })
  })
  forget(layers)
  return { layers, draw: { sprite: '', pos: null, width: 0, height: 0, opacity: 1 } }
}
//
// The solid cells of a layer's picture: kept, or read off it.
//
function solidOf(design, { name, tw, th }, canvas) {
  const bake = name + SOLID_TAG
  const kept = design.kept && Solid.fromStore(bake, tw, th, SOLID_CELL)
  if (kept) return kept
  const solid = Solid.create(tw, th, SOLID_CELL)
  Solid.take(solid, canvas)
  design.kept && Solid.keep(solid, bake)
  return Solid.finish(solid)
}
//
// Where the camera's place puts a layer, and whether it hides what is behind it.
//
function placeLayer(layer, view, isHidden) {
  layer.spot.x = snapped(view.left * (1 - layer.speedX)) + layer.x
  layer.spot.y = snapped(view.top * (1 - layer.speedY)) + layer.y
  layer.isHiding = !isHidden && layer.opacity >= 1
}
//
// The layers of a design in a window of this size: each one's share of the
// camera's way (see the header), its picture's name and size (tw × th
// painted px), where it lies with the camera at 0 and how large (x, y, w, h:
// world px), where it lies now (`spot`), its solid cells once it is loaded,
// and its place in the design for the painter (`at`: Paint.steps)
// — whole painted px over and under the middle of its height.
//
function layersFor({ plan, tag }, view) {
  const { cfg } = plan
  const low = Math.min(1, view.h / DESIGN_H)
  const scale = scaleFor(view.h)
  return cfg.layers.map((layer, n) => {
    const speedX = view.w >= Layout.WORLD_W ? 1 : layer.parallax[0]
    const speedY = view.h >= Layout.WORLD_H ? 1 : layer.parallax[1] * low
    const wide = view.w + speedX * Math.max(0, Layout.WORLD_W - view.w)
    const middle = (view.h + speedY * Math.max(0, Layout.WORLD_H - view.h)) * HALF
    const most = TEXTURE_MOST - PAD * 2
    const texel = Math.max(layer.texel / cfg.resolution, wide / most, middle * 2 / most)
    const tw = Math.ceil(wide / texel) + PAD * 2
    const rows = Math.ceil(middle / texel) + PAD
    const x = -PAD * texel
    const y = middle - rows * texel
    return { n, name: `${NAME}${tag}-${view.w}x${view.h}-${n}`, speedX, speedY, opacity: layer.opacity, spot: { x, y }, solid: null, isHiding: false, tw, th: rows * 2, x, y, w: tw * texel, h: rows * 2 * texel, at: { x: x / scale, y: -rows * texel / scale, w: tw, h: rows * 2, texel: texel / scale } }
  })
}
function scaleFor(h) {
  const want = h / DESIGN_H
  return SCALES.reduce((best, scale) => Math.abs(Math.log(scale / want)) < Math.abs(Math.log(best / want)) ? scale : best)
}
//
// A design's colours as the painter takes them (Plan.create).
//
function inksOf(cfg) {
  return { layers: cfg.layers.map(layer => parseHex(layer.color)), mist: parseHex(cfg.colors.mist), lit: parseHex(cfg.colors.lit), deep: parseHex(cfg.colors.deep) }
}
//
// The soil's layers built a step at a time, a pause after each.
//
async function buildSoil() {
  const clock = { at: performance.now() }
  const soil = Scene.layerSteps()
  while (!soil.next().done) await pauseWhenDue(clock)
}
//
// Every layer of a design for a window's size painted, or taken from the
// store (once at a time for one design and size: asked again meanwhile, the
// same bake is waited for).
//
function bake(design, view, isWanted = always) {
  const key = `${design.tag}-${view.w}x${view.h}`
  baking.has(key) || baking.set(key, paintMissing(design, view, isWanted).finally(() => baking.delete(key)))
  return baking.get(key)
}
function always() {
  return true
}
async function paintMissing(design, view, isWanted) {
  const todo = layersFor(design, view).filter(layer => !taken(design, layer)).sort((a, b) => b.tw * b.th - a.tw * a.th)
  todo.length && await new Promise(resolve => hire({ design, todo, isWanted, resolve, left: todo.length, worker: null, wait: null, onPage: false }))
}
//
// Whether a layer's canvas is here: painted already, or kept and taken now.
//
function taken(design, layer) {
  const kept = !made.has(layer.name) && design.kept && BakeCache.image(Layout.BAKE_SCOPE, layer.name)
  kept && made.set(layer.name, kept)
  return made.has(layer.name)
}
//
// A bake's worker started and given the bake — or, with none to start, the
// page paints.
//
function hire(job) {
  try {
    job.worker = new Worker(new URL('./cave-rock-worker.js', import.meta.url), { type: 'module' })
  } catch {
    paintOnPage(job)
    return
  }
  const { cfg, inks } = job.design.plan
  job.worker.onmessage = event => onWorkerMessage(job, event.data)
  job.worker.onerror = () => paintOnPage(job)
  job.wait = setTimeout(() => paintOnPage(job), WORKER_WAIT)
  job.worker.postMessage({ cfg, inks, pieces: job.todo.map(({ n, at }) => ({ n, at })) })
}
//
// The worker's word: it is in (`ready`: it is waited for no more), or a
// layer is painted (`at`: which, `data`: its pixels) — the bake's last, or
// one of a bake not wanted any more, ends it.
//
function onWorkerMessage(job, { ready, at, data }) {
  ready && clearTimeout(job.wait)
  if (!data || !job.worker) return
  keepPainted(job, at, new Uint8ClampedArray(data))
  job.left > 0 && job.isWanted() || finish(job)
}
//
// The page paints what is left of a bake itself (its worker, if it had one,
// ended), a few rows at a time, while the bake is wanted.
//
async function paintOnPage(job) {
  if (job.onPage) return
  job.onPage = true
  dismiss(job)
  const clock = { at: performance.now() }
  const scratch = {}
  for (let at = 0; at < job.todo.length; at++) {
    const layer = job.todo[at]
    if (!layer) continue
    const data = new Uint8ClampedArray(layer.tw * layer.th * RGBA)
    const steps = Paint.steps(job.design.plan, layer.n, layer.at, data, scratch)
    while (job.isWanted() && !steps.next().done) await pauseWhenDue(clock)
    job.isWanted() && keepPainted(job, at, data)
  }
  job.resolve()
}
//
// A layer's pixels made its canvas: grained, kept for the next visit.
//
function keepPainted(job, at, data) {
  const layer = job.todo[at]
  job.todo[at] = null
  job.left--
  made.set(layer.name, canvasFrom(layer, data, job.design.kept))
}
function finish(job) {
  dismiss(job)
  job.resolve()
}
function dismiss(job) {
  clearTimeout(job.wait)
  job.worker?.terminate()
  job.worker = null
}
//
// A layer's canvas: painted already, or kept, or — nothing baked ahead —
// painted here and now in one go (not kept: a still's window is not a
// level's).
//
function canvasOf(design, layer) {
  if (taken(design, layer)) return made.get(layer.name)
  const data = new Uint8ClampedArray(layer.tw * layer.th * RGBA)
  const steps = Paint.steps(design.plan, layer.n, layer.at, data)
  while (!steps.next().done) continue
  made.set(layer.name, canvasFrom(layer, data, false))
  return made.get(layer.name)
}
function canvasFrom(layer, data, keep) {
  const canvas = document.createElement('canvas')
  canvas.width = layer.tw
  canvas.height = layer.th
  canvas.getContext('2d', { willReadFrequently: true }).putImageData(new ImageData(data, layer.tw, layer.th), 0, 0)
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED + layer.n, { strengthScale: GRAIN })
  keep && BakeCache.keepImage(Layout.BAKE_SCOPE, layer.name, canvas)
  return canvas
}
//
// Layers' canvases given back, those that are here.
//
function forget(layers) {
  layers.forEach(layer => made.has(layer.name) && BakeCache.freeCanvas(made.get(layer.name)))
  layers.forEach(layer => made.delete(layer.name))
}
function snapped(v) {
  return (Math.round(v * SNAP) + HALF) / SNAP
}
