import * as BakeCache from './bake-cache.js'
import * as MeshSink from './mesh-sink.js'
import { unloadSprite } from './sprite-unload.js'
//
// A big baked picture with much nothing in it (the cave's soil round its halls, a row of trees far behind),
// kept on the GPU and drawn as the strips of it that hold anything. Its owner says which
// (`strips`: rects of the picture, of a few heights only); they lie side by side on pages PAGE_W x PAGE_H px at the most, each with EDGE px
// of what lies round it (past the picture's own side: its last pixels once more), so none shows its
// neighbour. Drawn, each lies where it was, a page's in one mesh: the same picture to the pixel, and nothing painted where
// there is nothing.
//
const PAGE_W = 2048
const PAGE_H = 1024
const EDGE = 1
const LIT = 255
const ROW = 2

/**
 * How wide the pages for a picture are to be: as it is, if it fits, so that a row of it all inked fills a shelf.
 * @param {number} width - The picture's width (px)
 * @returns {number}
 */
export function pageFor(width) {
  return Math.min(PAGE_W, width + EDGE * 2)
}

/**
 * The longest a strip may be on such pages: anything where the picture fits a shelf, else a half of one.
 * @param {number} width - The picture's width (px)
 * @returns {number}
 */
export function longestOf(width) {
  return width + EDGE * 2 <= PAGE_W ? Infinity : PAGE_W / 2 - EDGE * 2
}

/**
 * Starts an empty set of pages, filled picture by picture (take) and closed by finish().
 * @param {Object} k - Kaplay instance
 * @param {string} prefix - Its sprites' names, each with its page's number after it
 * @param {Object} [cfg]
 * @param {number} [cfg.wide] - The pages' width (px)
 * @param {(name: string, page: HTMLCanvasElement) => void} [cfg.keep] - Given each page once it is on the GPU, to keep it and give its canvas back (none: it is given back)
 * @returns {Object} Strip pages inst
 */
export function create(k, prefix, { wide = PAGE_W, keep = null } = {}) {
  return { k, prefix, wide, keep, pages: [], strips: [], page: null, shelves: [], seen: { left: NaN, top: NaN, right: NaN, bottom: NaN }, uv: { x: 0, y: 0 }, shift: k.vec2(0, 0) }
}

/**
 * The pages as they were kept, loaded on this k.
 * @param {Object} k - Kaplay instance
 * @param {string} prefix - As create's
 * @param {{pages: number, strips: Array<Array<number>>}} kept - What listOf gave
 * @param {(name: string) => HTMLCanvasElement|null} take - Gives a page's picture by its sprite's name
 * @returns {Object|null} Strip pages inst (null: a page is missing)
 */
export function fromKept(k, prefix, kept, take) {
  const inst = create(k, prefix)
  const pages = Array.from({ length: kept.pages }, (_, i) => take(prefix + i))
  const isWhole = pages.every(Boolean)
  pages.forEach(page => {
    isWhole && loadPage(inst, page)
    page && BakeCache.freeCanvas(page)
  })
  inst.strips = kept.strips.map(([page, x, y, w, h, ax, ay]) => ({ page, x, y, w, h, ax, ay }))
  return isWhole ? inst : null
}

/**
 * What to keep of a finished set beside its pages' pictures.
 * @param {Object} inst - Strip pages inst
 * @returns {{pages: number, strips: Array<Array<number>>}}
 */
export function listOf({ pages, strips }) {
  return { pages: pages.length, strips: strips.map(({ page, x, y, w, h, ax, ay }) => [page, x, y, w, h, ax, ay]) }
}

/**
 * Takes the strips of a picture, the longest first: the shorter ones fill what those leave.
 * @param {Object} inst - Strip pages inst
 * @param {HTMLCanvasElement} canvas - The picture
 * @param {{x: number, y: number}} at - Where its top left lies
 * @param {Array<{x: number, y: number, w: number, h: number}>} strips - What to take of it (in the same px as `at`, none longer than a shelf)
 */
export function take(inst, canvas, at, strips) {
  strips.sort((a, b) => b.w - a.w).forEach(({ x, y, w, h }) => {
    const strip = { page: 0, x, y, w, h, ax: 0, ay: 0 }
    place(inst, strip)
    copy(inst.page.getContext('2d'), canvas, strip, x - at.x, y - at.y)
    inst.strips.push(strip)
  })
}

/**
 * Loads the last page.
 * @param {Object} inst - Strip pages inst
 */
export function finish(inst) {
  inst.page && closePage(inst)
}

/**
 * Draws the strips that are in view, a page at a time (laid anew only once the view of them has moved).
 * @param {Object} inst - Strip pages inst
 * @param {{left: number, top: number, right: number, bottom: number}} view - What is seen, in the strips' own px: nothing is painted under its bottom
 * @param {number} [x=0] - How far off its place the picture stands now
 * @param {number} [y=0] - And how far down
 */
export function onDraw(inst, view, x = 0, y = 0) {
  const { k, pages, shift } = inst
  hasMoved(inst.seen, view) && layInView(inst, view)
  shift.x = x
  shift.y = y
  k.pushTransform()
  k.pushTranslate(shift)
  for (let i = 0; i < pages.length; i++) {
    const { name, mesh } = pages[i]
    const tex = mesh.used ? k.getSprite(name)?.data?.frames?.[0]?.tex : null
    tex && MeshSink.onDraw(mesh, tex)
  }
  k.popTransform()
}

/**
 * Gives its textures back.
 * @param {Object} inst - Strip pages inst
 */
export function release(inst) {
  inst.pages.forEach(({ name }) => unloadSprite(inst.k, name))
}
//
// A strip's place: on the first shelf of its height with room for it, on a new one, or on a new page.
//
function place(inst, strip) {
  const wide = strip.w + EDGE * 2
  const shelf = shelfFor(inst, wide, strip.h + EDGE * 2)
  strip.page = inst.pages.length
  strip.ax = shelf.x + EDGE
  strip.ay = shelf.y + EDGE
  shelf.x += wide
}
function shelfFor(inst, wide, tall) {
  const open = inst.shelves.find(shelf => shelf.tall === tall && shelf.x + wide <= inst.wide)
  if (open) return open
  bottomOf(inst) + tall > PAGE_H && closePage(inst)
  inst.page ??= newPage(inst.wide)
  const shelf = { x: 0, y: bottomOf(inst), tall }
  inst.shelves.push(shelf)
  return shelf
}
function bottomOf({ shelves }) {
  const last = shelves.at(-1)
  return last ? last.y + last.tall : 0
}
//
// A strip with its edges copied off the picture; where that ends, its last row or column once more.
//
function copy(ctx, canvas, { ax, ay, w, h }, x, y) {
  const left = Math.min(EDGE, x)
  const top = Math.min(EDGE, y)
  const right = Math.min(EDGE, canvas.width - x - w)
  const bottom = Math.min(EDGE, canvas.height - y - h)
  const wide = w + left + right
  const tall = h + top + bottom
  ctx.drawImage(canvas, x - left, y - top, wide, tall, ax - left, ay - top, wide, tall)
  left || ctx.drawImage(canvas, x, y - top, EDGE, tall, ax - EDGE, ay - top, EDGE, tall)
  right || ctx.drawImage(canvas, x + w - EDGE, y - top, EDGE, tall, ax + w, ay - top, EDGE, tall)
  top || ctx.drawImage(canvas, x - left, y, wide, EDGE, ax - left, ay - EDGE, wide, EDGE)
  bottom || ctx.drawImage(canvas, x - left, y + h - EDGE, wide, EDGE, ax - left, ay + h, wide, EDGE)
}
function newPage(wide) {
  const page = document.createElement('canvas')
  page.width = wide
  page.height = PAGE_H
  return page
}
//
// The page that is full, or the last one, goes to the GPU, no taller than its shelves.
//
function closePage(inst) {
  const page = cropped(inst.page, bottomOf(inst))
  const name = loadPage(inst, page)
  inst.keep ? inst.keep(name, page) : BakeCache.freeCanvas(page)
  inst.page = null
  inst.shelves = []
}
function cropped(page, tall) {
  if (tall === page.height) return page
  const out = document.createElement('canvas')
  out.width = page.width
  out.height = tall
  out.getContext('2d').drawImage(page, 0, 0)
  BakeCache.freeCanvas(page)
  return out
}
function loadPage({ k, prefix, pages }, page) {
  const name = prefix + pages.length
  k.loadSprite(name, page, { singular: true })
  pages.push({ name, wide: page.width, tall: page.height, mesh: MeshSink.create(k) })
  return name
}
function hasMoved(seen, { left, top, right, bottom }) {
  if (seen.left === left && seen.top === top && seen.right === right && seen.bottom === bottom) return false
  seen.left = left
  seen.top = top
  seen.right = right
  seen.bottom = bottom
  return true
}
function layInView({ pages, strips, uv }, { left, top, right, bottom }) {
  for (let i = 0; i < pages.length; i++) MeshSink.clear(pages[i].mesh)
  for (let i = 0; i < strips.length; i++) {
    const strip = strips[i]
    strip.x < right && strip.x + strip.w > left && strip.y < bottom && strip.y + strip.h > top && layStrip(pages[strip.page], strip, Math.min(strip.h, bottom - strip.y), uv)
  }
}
//
// `h`: how much of its height shows.
//
function layStrip({ mesh, wide, tall }, { x, y, w, ax, ay }, h, uv) {
  uv.y = ay / tall
  addRow(mesh, x, y, w, ax, wide, uv)
  uv.y = (ay + h) / tall
  addRow(mesh, x, y + h, w, ax, wide, uv)
  MeshSink.joinRows(mesh, ROW)
}
function addRow(mesh, x, y, w, ax, wide, uv) {
  uv.x = ax / wide
  MeshSink.addPoint(mesh, x, y, uv, LIT, 1)
  uv.x = (ax + w) / wide
  MeshSink.addPoint(mesh, x + w, y, uv, LIT, 1)
}
