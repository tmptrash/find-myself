import * as BakeCache from './bake-cache.js'
//
// What is cut out of a picture sheet (its fringe wiped, its pieces told apart,
// each on a canvas of its own: forest-picture.js), kept between visits in
// the bake store: the next visit neither decodes the sheet nor goes through its
// pixels. Each sheet has a folder of its own there (SCOPE and its URL), so a scene
// reads in only those it asks for. The pieces lie side by side on one picture (one
// file to read, not a hundred), in rows no wider than ROW_W, with their places
// beside it; a sheet made into one canvas is kept as it is, with no places.
//
const SCOPE = 'picture-'
const NOT_IN_NAMES = /[^\w-]+/g
const SHEET = 'sheet'
const PLACES = 'places'
const ROW_W = 2048
//
// The files are written once no sheet has been cut for QUIET_MS: not while a
// scene is loading.
//
const QUIET_MS = 2500
const unsaved = new Set()
const clock = { timer: 0 }

/**
 * What was cut out of a sheet at an earlier visit.
 * @param {string} url - The sheet's URL
 * @returns {Promise<HTMLCanvasElement|Array<HTMLCanvasElement>|null>} As it was cut (canvases of the caller's own), null if it is not kept
 */
export async function take(url) {
  const scope = scopeOf(url)
  await BakeCache.open(scope, false)
  const places = BakeCache.json(scope, PLACES)
  const sheet = BakeCache.image(scope, SHEET, true)
  if (!places || !sheet) return null
  if (!places.length) return sheet
  const pieces = places.map(place => cutPiece(sheet, place))
  BakeCache.freeCanvas(sheet)
  return pieces
}

/**
 * Keeps what was cut out of a sheet for the next visit.
 * @param {string} url - The sheet's URL
 * @param {HTMLCanvasElement|Array<HTMLCanvasElement>} made - The canvases (may be changed after this)
 */
export function keep(url, made) {
  const scope = scopeOf(url)
  const isWhole = !Array.isArray(made)
  const { places, w, h } = isWhole ? { places: [] } : layPieces(made)
  if (!isWhole && !places.length) return
  isWhole ? BakeCache.keepImage(scope, SHEET, made) : BakeCache.keepImage(scope, SHEET, packed(made, places, w, h), true)
  BakeCache.keepJson(scope, PLACES, places)
  unsaved.add(scope)
  clearTimeout(clock.timer)
  clock.timer = setTimeout(save, QUIET_MS)
}
function scopeOf(url) {
  return SCOPE + url.replace(NOT_IN_NAMES, '-')
}
function save() {
  unsaved.forEach(scope => BakeCache.save(scope))
  unsaved.clear()
}
//
// The pieces' places, row after row in the order they came.
//
function layPieces(pieces) {
  let x = 0
  let y = 0
  let rowH = 0
  let w = 0
  const places = pieces.map(({ width, height }) => {
    if (x > 0 && x + width > ROW_W) {
      x = 0
      y += rowH
      rowH = 0
    }
    const place = { x, y, w: width, h: height }
    x += width
    w = Math.max(w, x)
    rowH = Math.max(rowH, height)
    return place
  })
  return { places, w, h: y + rowH }
}
function packed(pieces, places, w, h) {
  const canvas = newCanvas(w, h)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  pieces.forEach((piece, i) => ctx.drawImage(piece, places[i].x, places[i].y))
  return canvas
}
function cutPiece(sheet, { x, y, w, h }) {
  const canvas = newCanvas(w, h)
  canvas.getContext('2d', { willReadFrequently: true }).drawImage(sheet, x, y, w, h, 0, 0, w, h)
  return canvas
}
function newCanvas(w, h) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas
}
