import { COMPACT_ASSETS } from '../../../compact-assets.js'
import * as LoadProgress from '../../../utils/load-progress.js'
import { settledWithin } from '../../../utils/settled-within.js'
import { pictureUrl } from '../../../utils/picture-format.js'
import * as PageYield from '../../../utils/page-yield.js'
import * as PictureStore from '../../../utils/picture-store.js'
//
// Shared helpers for forest art cut from picture sheets: loading a sheet,
// wiping the stray backdrop fringe some sheets carry round their shapes
// (bright, saturated, nearly transparent pixels), cutting one rect out at
// a scale, wiping a rect out of such a cut and cutting a sheet's shapes
// apart.
//
// A fringe pixel is less opaque than FRINGE_ALPHA and its channels spread
// further than FRINGE_SATURATION (the shapes' own soft edges stay).
//
const FRINGE_ALPHA = 100
const FRINGE_SATURATION = 120
//
// A sheet pixel is part of a shape's solid body from this share of opacity.
//
const PIECE_SOLID_SHARE = 0.5
//
// A picture's URL as COMPACT_ASSETS names it: without a leading './'.
//
const LEADING_DOT = /^\.\//
const PICTURE_WAIT_MS = 12000
//
// Downloads run in parallel, the work on the pictures one after another: the
// cuts and pixel scans run as each picture's promise resolves. Between two
// the page's queue gets a turn, and a frame only once the work has taken
// long enough for one (a frame waited for before every picture was most of
// a second of a warm load spent idle).
//
let pictureFrame = Promise.resolve()
const pictureClock = { at: 0 }
//
// Pictures asked for while held (holdPictureWork: the ready screen loading
// the menu's) are only downloaded — into the browser's cache — and wait to
// be decoded and cut up till let go (releasePictureWork: the menu asked
// for, under its loader): done at once, on a tablet that work made the
// ready screen's first seconds stutter.
//
let held = null
function nextPictureFrame() {
  pictureFrame = pictureFrame.then(PageYield.turn).then(() => PageYield.pauseWhenDue(pictureClock))
  return pictureFrame
}

/**
 * Loads a picture (counted for the loader's bar: load-progress.js). A
 * compact copy (compact-assets.js: cropped and scaled down from its
 * original) comes back as a canvas of its original's size, the copy drawn
 * at its crop's place — so every rect cut out of it in the original's
 * pixels still holds. Any other comes as a bitmap (see bitmapOf): whoever is
 * done with it gives it back (letGoOfImage).
 * @param {string} url - Picture URL
 * @returns {Promise<ImageBitmap|HTMLImageElement|HTMLCanvasElement|null>} The picture (null if it fails to load)
 */
export function loadPictureImage(url) {
  return LoadProgress.track(loadSheet(url))
}

/**
 * A picture loaded as a copy (loadPictureCopy) drawn back to its
 * original's size, as loadPictureImage gives it — made again whenever
 * wanted, so a big canvas need not be kept: the copy itself is small.
 * @param {{img: HTMLImageElement, compact: {w: number, h: number, x: number, y: number, cw: number, ch: number}}} copy - From loadPictureCopy
 * @returns {HTMLImageElement|HTMLCanvasElement} The picture as loadPictureImage gives it
 */
export function expandPicture(copy) {
  const { img, compact } = copy
  const whole = compact.x === 0 && compact.y === 0 && compact.cw === compact.w && compact.ch === compact.h && compact.w === img.width && compact.h === img.height
  return whole ? img : expandCompact(img, compact)
}

/**
 * Holds the work on pictures asked for from now on: they are downloaded
 * only, and decoded and cut up once let go (releasePictureWork).
 */
export function holdPictureWork() {
  if (held) return
  held = {}
  held.promise = new Promise(resolve => (held.release = resolve))
}

/**
 * Downloads a picture into the browser's cache, ahead of the load that will
 * use it: pictures worked on one after another were downloaded so too.
 * @param {string} url - Picture URL
 * @returns {Promise<void>} Resolves once it is in (or has failed: its load asks again)
 */
export async function downloadPicture(url) {
  await fetch(await pictureUrl(url)).then(res => res.arrayBuffer()).catch(() => null)
}

/**
 * Lets the held pictures be decoded and cut up (see holdPictureWork).
 */
export function releasePictureWork() {
  held?.release()
  held = null
}

/**
 * Loads a picture as it comes (counted as loadPictureImage's): a compact
 * copy not drawn back to its original's size — for who cuts it in its own
 * pixels — with where in its original it was cropped from (an identity
 * crop for a picture that has no compact copy).
 * @param {string} url - Picture URL
 * @returns {Promise<{img: HTMLImageElement, compact: {w: number, h: number, x: number, y: number, cw: number, ch: number}}|null>} The picture and its crop (null if it fails to load)
 */
export function loadPictureCopy(url) {
  return LoadProgress.track(loadCopy(url, false))
}

/**
 * As loadPictureCopy, the picture as a bitmap (see bitmapOf) as long as much is
 * cut from it, till letGoOfBitmap; drawn from the image itself after that.
 * @param {string} url - Picture URL
 * @returns {Promise<{img: ImageBitmap|HTMLImageElement, image: HTMLImageElement, compact: Object}|null>} The picture, its image and its crop (null if it fails to load)
 */
export function loadPictureBitmap(url) {
  return LoadProgress.track(loadCopy(url, true))
}

/**
 * Gives a copy's bitmap back (loadPictureBitmap); it may still be drawn from.
 * @param {{img: ImageBitmap|HTMLImageElement, image: HTMLImageElement}} copy - The copy
 */
export function letGoOfBitmap(copy) {
  letGoOfImage(copy.img)
  copy.img = copy.image
}

/**
 * Gives a picture's pixels back at once, if it is a bitmap.
 * @param {ImageBitmap|HTMLImageElement|HTMLCanvasElement|null} img - Picture nothing draws any more
 */
export function letGoOfImage(img) {
  img?.close?.()
}

async function loadSheet(url) {
  const copy = await loadCopy(url, true)
  if (!copy) return null
  if (!COMPACT_ASSETS[url.replace(LEADING_DOT, '')]) return copy.img
  const canvas = expandCompact(copy.img, copy.compact)
  letGoOfImage(copy.img)
  return canvas
}
async function loadCopy(url, isBitmap) {
  held && await downloadHeld(url)
  const image = await loadImage(url) ?? await loadImage(url)
  if (!image) return null
  const img = isBitmap ? await bitmapOf(image) : await decoded(image)
  await nextPictureFrame()
  const compact = COMPACT_ASSETS[url.replace(LEADING_DOT, '')] ?? { w: img.width, h: img.height, x: 0, y: 0, cw: img.width, ch: img.height }
  return { img, image, compact }
}
//
// A held picture: downloaded into the browser's cache (a failed download
// is the decode's to retry), then waited on till the hold is let go.
//
async function downloadHeld(url) {
  const hold = held
  await downloadPicture(url)
  await hold.promise
}
//
// A picture's download is waited for to its end however long it takes (a
// slow line: one cut off after PICTURE_WAIT_MS lost its picture, and with
// it whatever was made of it — on 3G whole parts of a level, and a level
// that could not do without one never started); a failed one is given
// one fresh request (loadSheet). Once it is in, its decode is waited for
// PICTURE_WAIT_MS at the most: a phone can leave decode() pending though
// the picture is drawable.
//
async function loadImage(url) {
  const img = new Image()
  const loaded = new Promise(resolve => {
    img.onload = () => resolve(true)
    img.onerror = () => resolve(false)
  })
  img.src = await pictureUrl(url)
  return await loaded && img.naturalWidth ? img : null
}
async function decoded(image) {
  await settledWithin(image.decode().catch(() => null), PICTURE_WAIT_MS)
  return image
}
//
// An image's pixels as a bitmap that can be given back by hand: an image once
// drawn stays decoded in the browser's memory, two copies of it, long after
// the last draw (62 MB for the ready scene's sheet). Made of the file's bytes
// (in the browser's cache by now, never asked of the site again) it is decoded
// off the page's thread; made of the image, on it: 0.2 s of the cave's load.
// The image itself where the browser makes none.
//
async function bitmapOf(image) {
  return await settledWithin(bitmapOfFile(image.src).catch(() => null), PICTURE_WAIT_MS) ?? decoded(image)
}
async function bitmapOfFile(url) {
  const file = await fetch(url, { cache: 'force-cache' })
  return createImageBitmap(await file.blob())
}

/**
 * A picture loaded only once it is first asked for (pictureOf) — not as
 * its module loads: then every picture of the game began loading at boot,
 * the first screen's own waiting behind all of them on a slow line.
 * @param {string} url - Picture URL
 * @param {(img: HTMLImageElement|HTMLCanvasElement) => *} [prepare] - What is made of it once loaded (not called if it fails)
 * @param {boolean} [cuts=false] - `prepare` (not async) cuts copies of its own out of the picture and keeps nothing of the picture itself: drawn back to its original's size for the cutting, it is given back the moment that is done (left to the garbage collector, a screen's sheets all stood in memory at once), and what was cut, a canvas or a list of them, is kept for the next visit (picture-store.js)
 * @returns {{url: string, prepare: Function|null, cuts: boolean, load: Promise|null}}
 */
export function lazyPicture(url, prepare = null, cuts = false) {
  return { url, prepare, cuts, load: null }
}

/**
 * A lazy picture's load (made ready by its `prepare`), started the first
 * time it is asked for.
 * @param {Object} lazy - From lazyPicture
 * @returns {Promise<*>} The image or what `prepare` made of it (null if it failed to load)
 */
export function pictureOf(lazy) {
  lazy.load ??= lazy.cuts ? cutsOf(lazy.url, lazy.prepare) : loadPictureImage(lazy.url).then(img => preparedOf(lazy, img))
  return lazy.load
}

/**
 * What is cut out of a sheet, the caller's own (asked again: cut again): taken
 * from what an earlier visit kept (picture-store.js), else the sheet is loaded, cut, given back at
 * once, and what was cut is kept.
 * @param {string} url - Picture URL
 * @param {(img: HTMLImageElement|HTMLCanvasElement) => HTMLCanvasElement|Array<HTMLCanvasElement>} cut - Cuts it (not async; keeps nothing of the picture itself)
 * @returns {Promise<HTMLCanvasElement|Array<HTMLCanvasElement>|null>} What was cut (null if the picture failed to load)
 */
export async function cutsOf(url, cut) {
  held && await downloadHeld(url)
  const kept = await LoadProgress.track(PictureStore.take(url))
  if (kept) {
    await nextPictureFrame()
    return kept
  }
  const img = await loadPictureImage(url)
  if (!img) return null
  const made = cut(img)
  freeLoaded(img)
  PictureStore.keep(url, made)
  return made
}

/**
 * Lets a lazy picture go (a level that never draws it is running): the
 * canvas its load made is given back at once, and the next pictureOf loads
 * it anew.
 * @param {Object} lazy - From lazyPicture
 */
export function forgetPicture(lazy) {
  const load = lazy.load
  lazy.load = null
  load?.then(freeLoaded)
}

/**
 * How much of a sheet pixel to keep (0..1): its own alpha, none for a
 * fringe pixel.
 * @param {Uint8ClampedArray} data - RGBA pixels
 * @param {number} i - Index of the pixel's red byte
 * @returns {number}
 */
export function pictureFringeAlpha(data, i) {
  const a = data[i + 3]
  const spread = Math.max(data[i], data[i + 1], data[i + 2]) - Math.min(data[i], data[i + 1], data[i + 2])
  return a < FRINGE_ALPHA && spread > FRINGE_SATURATION ? 0 : a / 255
}

/**
 * Copy of a picture without its backdrop fringe (one pixel read of the
 * loaded image, never of a drawn GPU canvas).
 * @param {HTMLImageElement|HTMLCanvasElement} img - Loaded picture
 * @returns {HTMLCanvasElement}
 */
export function wipePictureFringe(img) {
  const canvas = document.createElement('canvas')
  canvas.width = img.width
  canvas.height = img.height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(img, 0, 0)
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const px = data.data
  for (let i = 0; i < px.length; i += 4) px[i + 3] = Math.round(pictureFringeAlpha(px, i) * 255)
  ctx.putImageData(data, 0, 0)
  return canvas
}

/**
 * One rect of a picture on its own canvas at a scale.
 * @param {CanvasImageSource} src - Picture
 * @param {{x: number, y: number, w: number, h: number}} rect - Rect on the picture (px)
 * @param {number} scale - Canvas px per picture px across
 * @param {number} [scaleY=scale] - Canvas px per picture px down
 * @returns {HTMLCanvasElement}
 */
export function cutPicture(src, rect, scale, scaleY = scale) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.ceil(rect.w * scale))
  canvas.height = Math.max(1, Math.ceil(rect.h * scaleY))
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(src, rect.x, rect.y, rect.w, rect.h, 0, 0, canvas.width, canvas.height)
  return canvas
}

/**
 * Wipes a rect of the picture out of a canvas cut from it, rounded out to
 * whole pixels so no partly covered column or row of it is left.
 * @param {HTMLCanvasElement} canvas - Canvas holding a rect of the picture
 * @param {{x: number, y: number}} rect - That rect's top-left on the picture (px)
 * @param {{x: number, y: number, w: number, h: number}} clear - Rect to wipe on the picture (px)
 * @param {number} scale - Canvas px per picture px
 */
export function clearPictureRect(canvas, rect, clear, scale) {
  const x1 = Math.floor((clear.x - rect.x) * scale)
  const y1 = Math.floor((clear.y - rect.y) * scale)
  const x2 = Math.ceil((clear.x + clear.w - rect.x) * scale)
  const y2 = Math.ceil((clear.y + clear.h - rect.y) * scale)
  canvas.getContext('2d').clearRect(x1, y1, x2 - x1, y2 - y1)
}

/**
 * Cuts the shapes of a sheet out onto their own canvases: every connected
 * piece of solid pixels (backdrop fringe wiped) goes to the rect holding the
 * centre of its bounding box (of several, the one centred nearest), with the soft pixels on its rim, so a rect
 * that overlaps a neighbour's never takes a piece of it (one pixel read of
 * the loaded image, never of a drawn GPU canvas).
 * @param {HTMLImageElement|HTMLCanvasElement} img - Loaded sheet
 * @param {Array<{x: number, y: number, w: number, h: number}>} rects - Shape rects on the sheet (px)
 * @returns {Array<HTMLCanvasElement>} One canvas per rect, rect-sized
 */
export function cutSheetPieces(img, rects) {
  const w = img.width
  const h = img.height
  const sheet = document.createElement('canvas')
  sheet.width = w
  sheet.height = h
  const ctx = sheet.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(img, 0, 0)
  const px = ctx.getImageData(0, 0, w, h).data
  const alpha = new Float32Array(w * h)
  for (let i = 0; i < w * h; i++) alpha[i] = pictureFringeAlpha(px, i * 4)
  const owner = pieceOwners(alpha, w, h, rects)
  sheet.width = 0
  sheet.height = 0
  return rects.map((rect, r) => {
    const canvas = document.createElement('canvas')
    canvas.width = rect.w
    canvas.height = rect.h
    const out = canvas.getContext('2d')
    const image = out.createImageData(rect.w, rect.h)
    for (let y = 0; y < rect.h; y++) {
      for (let x = 0; x < rect.w; x++) {
        const i = (rect.y + y) * w + rect.x + x
        if (owner[i] !== r) continue
        const o = (y * rect.w + x) * 4
        image.data[o] = px[i * 4]
        image.data[o + 1] = px[i * 4 + 1]
        image.data[o + 2] = px[i * 4 + 2]
        image.data[o + 3] = Math.round(alpha[i] * 255)
      }
    }
    out.putImageData(image, 0, 0)
    return canvas
  })
}
//
// Owning rect of every sheet pixel (-1: none): solid pixels grouped into
// 4-connected pieces, each piece given to a rect by its bounding box's
// centre (rectAt); soft pixels take the owner of a solid 8-neighbour.
//
function pieceOwners(alpha, w, h, rects) {
  const label = new Int32Array(w * h).fill(-1)
  const pieceOwner = []
  const stack = []
  for (let start = 0; start < w * h; start++) {
    if (label[start] >= 0 || alpha[start] < PIECE_SOLID_SHARE) continue
    const id = pieceOwner.length
    let x1 = w
    let y1 = h
    let x2 = 0
    let y2 = 0
    label[start] = id
    stack.push(start)
    while (stack.length) {
      const i = stack.pop()
      const x = i % w
      const y = (i - x) / w
      x < x1 && (x1 = x)
      x > x2 && (x2 = x)
      y < y1 && (y1 = y)
      y > y2 && (y2 = y)
      const next = [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1]
      next.forEach(n => {
        if (n < 0 || label[n] >= 0 || alpha[n] < PIECE_SOLID_SHARE) return
        label[n] = id
        stack.push(n)
      })
    }
    const cx = (x1 + x2) / 2
    const cy = (y1 + y2) / 2
    pieceOwner.push(rectAt(rects, cx, cy))
  }
  const owner = new Int32Array(w * h).fill(-1)
  for (let i = 0; i < w * h; i++) label[i] >= 0 && (owner[i] = pieceOwner[label[i]])
  for (let i = 0; i < w * h; i++) {
    if (owner[i] >= 0 || alpha[i] <= 0) continue
    const x = i % w
    const y = (i - x) / w
    for (let dy = -1; dy <= 1 && owner[i] < 0; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx
        const ny = y + dy
        if (nx < 0 || ny < 0 || nx >= w || ny >= h || label[ny * w + nx] < 0) continue
        owner[i] = pieceOwner[label[ny * w + nx]]
        break
      }
    }
  }
  return owner
}
//
// The rect holding a point (-1: none); where they overlap, the one whose
// own centre is nearest to it.
//
function rectAt(rects, x, y) {
  let best = -1
  let bestD = Infinity
  rects.forEach((r, i) => {
    if (x < r.x || x >= r.x + r.w || y < r.y || y >= r.y + r.h) return
    const d = Math.hypot(r.x + r.w / 2 - x, r.y + r.h / 2 - y)
    if (d < bestD) {
      best = i
      bestD = d
    }
  })
  return best
}
//
// What a lazy picture's `prepare` makes of it (the picture itself with
// none).
//
function preparedOf(lazy, img) {
  return img && lazy.prepare ? lazy.prepare(img) : img
}
function freePicture(canvas) {
  canvas.width = 0
  canvas.height = 0
}
//
// A forgotten picture's canvas or bitmap given back (what a prepare made of
// it that is neither is left to the garbage collector).
//
function freeLoaded(made) {
  made?.getContext ? freePicture(made) : letGoOfImage(made)
}
//
// A compact copy drawn back on a canvas of its original's size, at its
// crop's place, smoothly scaled up.
//
function expandCompact(img, compact) {
  const canvas = document.createElement('canvas')
  canvas.width = compact.w
  canvas.height = compact.h
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, compact.x, compact.y, compact.cw, compact.ch)
  return canvas
}
