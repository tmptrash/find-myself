import { loadPictureImage } from '../sections/forest/utils/forest-picture.js'
import { drawEyePupil } from './eye-pupil.js'
import { unloadSprite } from './sprite-unload.js'
//
// The watching eye: the big one of the ready screen and the small one in a
// level's top right corner (components/lesson-indicator.js). Each section
// has its own picture of it — one sheet holding its three blink frames
// side by side (open, half shut, shut): forest/eye_line.png and
// cave0/eye_line.png. Nothing about a picture is written down here: it is
// read off the picture itself, once per page (cutSheet), so a redrawn
// sheet needs no change in the code:
// - its backdrop is keyed out: what is reached from the picture's border
//   through pixels that are see-through (under PAPER_ALPHA) or paper white
//   (every channel PAPER_LIGHT or more, PAPER_NEUTRAL apart at the most),
//   then FRINGE_PX rings more of light pixels (FRINGE_LIGHT or more) round
//   it — the soft edge the paper leaves; and every pocket of paper the
//   ink shuts in (between roots, under a leaf: the flood from the border
//   cannot reach it) as big as POCKET_MIN px or bigger (a smaller one may
//   be a glint of the art's own);
// - its frames are the FRAMES runs of columns that hold ink (COL_INK px or
//   more; runs under FRAME_MIN_W px wide are stray dirt), left to right;
//   the frames are not drawn on an even grid, so each is cut about its own
//   ink's middle (the cuts as big as the biggest of them, CUT_PAD px
//   round), which lays the eye in one place in all of them;
// - the eye's white is found in the first (open) frame: the patch of
//   light pixels (WHITE_LUM or more) round the ink's middle (looked for
//   WHITE_SEEK px round it; smaller than WHITE_MIN of the cut it is no
//   white: one WHITE_GUESS of the cut's width round the middle is taken) —
//   its middle and radii are where the pupil is drawn (eye-pupil.js);
// - how far the upper lid covers that white: not at all in the first
//   frame, all of it in the last, in the one between down to the first
//   row that is light for LID_ROW of its width.
// The three cuts are laid on one sheet SHEET_H px tall (kept for every
// engine booted on the page): a whole picture is over 2048 px wide, more
// than a texture may be on a phone. A scene loads the sprite of the eye
// it draws itself (load), no bigger than it draws it — SHARP times the
// height it is drawn at, for a screen denser than its px, SHEET_H at the
// most; sampled smoothly — and only that eye's: the small eye of a level's
// corner needs a tenth of the texture the big one of the ready screen
// does. The eye blinks now and then — BLINK_FRAMES, each BLINK_STEP s,
// the next blink BLINK_EVERY s after the last (a time drawn between its
// two ends).
//
export const EYE_ART = { FOREST: 'forest', CAVE: 'cave' }
const ARTS = {
  [EYE_ART.FOREST]: { sprite: 'eye-line-forest', url: './forest/compact/eye_line.webp' },
  [EYE_ART.CAVE]: { sprite: 'eye-line-cave', url: './cave0/compact/eye_line.webp' }
}
const FRAMES = 3
const SHEET_H = 512
const SHARP = 2
const PAPER_ALPHA = 128
const PAPER_LIGHT = 236
const PAPER_NEUTRAL = 16
const FRINGE_PX = 2
const FRINGE_LIGHT = 205
const POCKET_MIN = 40
const COL_INK = 3
const FRAME_MIN_W = 80
const CUT_PAD = 6
const WHITE_LUM = 150
const WHITE_SEEK = 40
const WHITE_MIN = 0.02
const WHITE_GUESS = 0.23
const SOLID = 250
const LID_ROW = 0.5
const RGBA = 4
const RGB = 3
const HALF = 0.5
const BLINK_FRAMES = [0, 1, 2, 1, 0]
const BLINK_STEP = 0.09
const BLINK_EVERY = [10, 20]
const sheets = new Map()
const loadedFor = new WeakMap()

/**
 * Creates an eye's blink: open now, its first blink a while off.
 * @param {Object} k - Kaplay instance
 * @returns {Object} Blink state (its `frame` is the picture's frame to draw now)
 */
export function create(k) {
  return { k, frame: 0, step: -1, timer: 0, nextAt: k.time() + blinkDelay() }
}

/**
 * Decodes eyes' pictures and cuts their sheets (once per page each) — all
 * of them, or the ones asked for (the engine's boot loads the forest's
 * only: the cave's is the cave level's to load). Call before load().
 * @param {Array<string>} [arts] - EYE_ART values (default: every one)
 * @returns {Promise<void>}
 */
export async function loadPictures(arts = Object.values(EYE_ART)) {
  await Promise.all(arts.map(art => loadSheet(ARTS[art])))
}

/**
 * Whether an eye's picture has been decoded and cut (loadPictures).
 * @param {string} art - One of EYE_ART
 * @returns {boolean}
 */
export function hasPicture(art) {
  return sheets.has(ARTS[art].url)
}

/**
 * Loads an eye's sprite into a live Kaplay instance for drawing it
 * `height` px tall (see SHARP) — once: again only for a bigger one than
 * it has. Does nothing for a picture that has not been decoded
 * (loadPictures).
 * @param {Object} k - Kaplay instance
 * @param {string} art - One of EYE_ART
 * @param {number} height - How tall it will be drawn (px)
 */
export function load(k, art, height) {
  const sheet = sheets.get(ARTS[art].url)
  const own = loadedFor.get(k) ?? loadedFor.set(k, {}).get(k)
  const tall = Math.min(SHEET_H, Math.ceil(height * SHARP))
  if (!sheet || own[art] >= tall) return
  const w = Math.round(sheet.w * tall / SHEET_H)
  const canvas = document.createElement('canvas')
  canvas.width = w * FRAMES
  canvas.height = tall
  const ctx = canvas.getContext('2d')
  for (let i = 0; i < FRAMES; i++) ctx.drawImage(sheet.canvas, i * sheet.w, 0, sheet.w, SHEET_H, i * w, 0, w, tall)
  k.loadSprite(ARTS[art].sprite, canvas, { sliceX: FRAMES, singular: true, filter: 'linear' })
  canvas.width = 0
  canvas.height = 0
  own[art] = tall
}

/**
 * Takes an eye's sprite off a live Kaplay instance (a scene that drew it
 * big is left: the next one loads its own).
 * @param {Object} k - Kaplay instance
 * @param {string} art - One of EYE_ART
 */
export function unload(k, art) {
  const own = loadedFor.get(k)
  if (!own?.[art]) return
  unloadSprite(k, ARTS[art].sprite)
  own[art] = 0
}

/**
 * Moves an eye's blink on.
 * @param {Object} inst - Blink state
 * @param {number} dt - Seconds
 */
export function onUpdate(inst, dt) {
  if (inst.step < 0) {
    if (inst.k.time() < inst.nextAt) return
    inst.step = 0
    inst.timer = 0
  }
  inst.timer += dt
  inst.step += Math.floor(inst.timer / BLINK_STEP)
  inst.timer %= BLINK_STEP
  if (inst.step < BLINK_FRAMES.length) {
    inst.frame = BLINK_FRAMES[inst.step]
    return
  }
  inst.step = -1
  inst.frame = 0
  inst.nextAt = inst.k.time() + blinkDelay()
}

/**
 * How wide an eye's picture is drawn at a height (as wide as tall while
 * its picture is not decoded).
 * @param {string} art - One of EYE_ART
 * @param {number} height - Px
 * @returns {number} Px
 */
export function widthAt(art, height) {
  const sheet = sheets.get(ARTS[art].url)
  return sheet ? sheet.w * height / SHEET_H : height
}

/**
 * Draws an eye — its picture's frame, and its pupil turned toward what it
 * watches.
 * @param {Object} k - Kaplay instance
 * @param {Object} eye
 * @param {string} eye.art - One of EYE_ART
 * @param {number} eye.x - Left edge
 * @param {number} eye.y - Top edge
 * @param {number} eye.height - How tall it is drawn (its width follows: widthAt)
 * @param {number} eye.frame - Blink frame (a blink state's `frame`)
 * @param {number} eye.targetX - X of what it watches (in the space it is drawn in)
 * @param {number} eye.targetY - Y of it
 * @param {number} [eye.opacity=1]
 * @param {boolean} [eye.fixed=false] - Drawn in screen space
 */
export function onDraw(k, eye) {
  const art = ARTS[eye.art]
  const sheet = sheets.get(art.url)
  const { x, y, height, frame, opacity = 1, fixed = false } = eye
  if (!sheet || !k.getSprite(art.sprite)) return
  const scale = height / SHEET_H
  k.drawSprite({ sprite: art.sprite, frame, pos: k.vec2(x, y), width: sheet.w * scale, height, opacity, fixed })
  drawEyePupil(k, {
    x: x + sheet.white.x * scale,
    y: y + sheet.white.y * scale,
    rx: sheet.white.rx * scale,
    ry: sheet.white.ry * scale,
    cover: sheet.cover[frame],
    targetX: eye.targetX,
    targetY: eye.targetY,
    opacity,
    fixed
  })
}
//
// A picture decoded and cut into its sheet, kept for every engine booted
// on this page.
//
async function loadSheet(art) {
  if (sheets.has(art.url)) return
  const img = await loadPictureImage(art.url)
  img && sheets.set(art.url, cutSheet(img))
}
//
// A picture's sheet (see the header): its three frames keyed out of their
// backdrop and cut about their ink's middle onto one canvas, SHEET_H px
// tall, a cell `w` px wide — with the eye's white in a cell (px of the
// sheet) and how far the lid covers it in each frame.
//
function cutSheet(img) {
  const full = document.createElement('canvas')
  full.width = img.width
  full.height = img.height
  const ctx = full.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(img, 0, 0)
  const image = ctx.getImageData(0, 0, full.width, full.height)
  const paper = keyOut(image)
  ctx.putImageData(image, 0, 0)
  const frames = frameRuns(paper, image.width, image.height).map(run => inkOf(paper, image.width, image.height, run))
  const halfW = Math.max(...frames.map(f => Math.max(f.cx - f.x1, f.x2 - f.cx))) + CUT_PAD
  const halfH = Math.max(...frames.map(f => Math.max(f.cy - f.y1, f.y2 - f.cy))) + CUT_PAD
  const scale = SHEET_H / (halfH * 2)
  const w = Math.round(halfW * 2 * scale)
  const white = whiteOf(image, paper, frames[0], halfW)
  const canvas = document.createElement('canvas')
  canvas.width = w * FRAMES
  canvas.height = SHEET_H
  const sheet = canvas.getContext('2d')
  frames.forEach((f, i) => sheet.drawImage(full, f.cx - halfW, f.cy - halfH, halfW * 2, halfH * 2, i * w, 0, w, SHEET_H))
  full.width = 0
  full.height = 0
  return {
    canvas,
    w,
    white: { x: (white.x - frames[0].cx + halfW) * scale, y: (white.y - frames[0].cy + halfH) * scale, rx: white.rx * scale, ry: white.ry * scale },
    cover: frames.map((f, i) => (i === FRAMES - 1 ? 1 : i && lidCover(image, paper, white, f.cx - frames[0].cx, f.cy - frames[0].cy)))
  }
}
//
// Keys a picture's backdrop out (its pixels made clear): what is reached
// from its border through paper pixels, and the light fringe round that.
// Which pixels were keyed out comes back (1 each).
//
function keyOut(image) {
  const { width: w, height: h, data: px } = image
  const paper = new Uint8Array(w * h)
  const stack = new Int32Array(w * h)
  let n = 0
  for (let x = 0; x < w; x++) {
    stack[n++] = x
    stack[n++] = (h - 1) * w + x
  }
  for (let y = 1; y < h - 1; y++) {
    stack[n++] = y * w
    stack[n++] = y * w + w - 1
  }
  for (let i = 0; i < n; i++) paper[stack[i]] = isPaper(px, stack[i]) ? 1 : 0
  spread(paper, stack, n, w, h, j => isPaper(px, j))
  keyPockets(paper, px, stack, w, h)
  for (let ring = 0; ring < FRINGE_PX; ring++) fringe(paper, stack, px, w, h)
  for (let j = 0; j < paper.length; j++) paper[j] && (px[j * RGBA + RGB] = 0)
  return paper
}
//
// Floods `paper` on from the `n` pixels on the stack (those of them marked
// in it) through every neighbour `fits` takes. How many pixels it holds
// comes back.
//
function spread(paper, stack, n, w, h, fits) {
  let count = 0
  while (n > 0) {
    const j = stack[--n]
    if (!paper[j]) continue
    count++
    const x = j % w
    n = take(paper, stack, n, x > 0 ? j - 1 : -1, fits)
    n = take(paper, stack, n, x < w - 1 ? j + 1 : -1, fits)
    n = take(paper, stack, n, j >= w ? j - w : -1, fits)
    n = take(paper, stack, n, j < w * (h - 1) ? j + w : -1, fits)
  }
  return count
}
function take(paper, stack, n, j, fits) {
  if (j < 0 || paper[j] || !fits(j)) return n
  paper[j] = 1
  stack[n] = j
  return n + 1
}
//
// The pockets of paper the ink shuts in (see the header), keyed out: each
// 4-connected run of paper pixels the border's flood left, POCKET_MIN px
// or bigger.
//
function keyPockets(paper, px, stack, w, h) {
  const seen = new Uint8Array(w * h)
  for (let start = 0; start < paper.length; start++) {
    if (paper[start] || seen[start] || !isPaper(px, start)) continue
    const size = floodPocket(paper, seen, stack, px, start, w, h)
    if (size < POCKET_MIN) continue
    for (let i = 0; i < size; i++) paper[stack[i]] = 1
  }
}
//
// One pocket from `start`: marked seen, its pixels left at the start of
// `stack`; how many.
//
function floodPocket(paper, seen, stack, px, start, w, h) {
  let size = 1
  stack[0] = start
  seen[start] = 1
  for (let head = 0; head < size; head++) {
    const j = stack[head]
    const x = j % w
    size = pocketStep(paper, seen, stack, px, size, x > 0 ? j - 1 : -1)
    size = pocketStep(paper, seen, stack, px, size, x < w - 1 ? j + 1 : -1)
    size = pocketStep(paper, seen, stack, px, size, j >= w ? j - w : -1)
    size = pocketStep(paper, seen, stack, px, size, j < w * (h - 1) ? j + w : -1)
  }
  return size
}
function pocketStep(paper, seen, stack, px, size, j) {
  if (j < 0 || seen[j] || paper[j] || !isPaper(px, j)) return size
  seen[j] = 1
  stack[size] = j
  return size + 1
}
//
// One more ring of the backdrop: the light pixels right beside it (found
// first, marked after, so the ring is one pixel deep).
//
function fringe(paper, stack, px, w, h) {
  let n = 0
  for (let j = 0; j < paper.length; j++) {
    if (paper[j] || !isLight(px, j, FRINGE_LIGHT)) continue
    const x = j % w
    const beside = (x > 0 && paper[j - 1]) || (x < w - 1 && paper[j + 1]) || (j >= w && paper[j - w]) || (j < w * (h - 1) && paper[j + w])
    beside && (stack[n++] = j)
  }
  for (let i = 0; i < n; i++) paper[stack[i]] = 1
}
function isPaper(px, j) {
  const i = j * RGBA
  if (px[i + RGB] < PAPER_ALPHA) return true
  const low = Math.min(px[i], px[i + 1], px[i + 2])
  return low >= PAPER_LIGHT && Math.max(px[i], px[i + 1], px[i + 2]) - low <= PAPER_NEUTRAL
}
function isLight(px, j, from) {
  const i = j * RGBA
  return px[i + RGB] >= SOLID && (px[i] + px[i + 1] + px[i + 2]) / RGB >= from
}
//
// The frames' runs of inked columns, left to right ({x1, x2} each): the
// FRAMES widest of them — or, a picture that does not part into that many,
// even shares of its width.
//
function frameRuns(paper, w, h) {
  const runs = []
  let from = -1
  for (let x = 0; x <= w; x++) {
    const inked = x < w && columnInk(paper, w, h, x) >= COL_INK
    inked && from < 0 && (from = x)
    if (inked || from < 0) continue
    x - from >= FRAME_MIN_W && runs.push({ x1: from, x2: x - 1 })
    from = -1
  }
  if (runs.length < FRAMES) return Array.from({ length: FRAMES }, (_, i) => ({ x1: Math.round(w * i / FRAMES), x2: Math.round(w * (i + 1) / FRAMES) - 1 }))
  return runs.sort((a, b) => b.x2 - b.x1 - (a.x2 - a.x1)).slice(0, FRAMES).sort((a, b) => a.x1 - b.x1)
}
function columnInk(paper, w, h, x) {
  let ink = 0
  for (let y = 0; y < h; y++) ink += paper[y * w + x] ? 0 : 1
  return ink
}
//
// A frame's ink: its box (x1, y1, x2, y2) and its middle (cx, cy: the
// mean of its inked pixels).
//
function inkOf(paper, w, h, run) {
  const ink = { x1: run.x1, x2: run.x2, y1: h, y2: 0, cx: 0, cy: 0 }
  let count = 0
  for (let y = 0; y < h; y++) {
    for (let x = run.x1; x <= run.x2; x++) {
      if (paper[y * w + x]) continue
      count++
      ink.cx += x
      ink.cy += y
      ink.y1 = Math.min(ink.y1, y)
      ink.y2 = Math.max(ink.y2, y)
    }
  }
  ink.cx = count ? ink.cx / count : (run.x1 + run.x2) * HALF
  ink.cy = count ? ink.cy / count : h * HALF
  return ink
}
//
// The eye's white in the open frame (px of the picture): the patch of
// light pixels round the ink's middle — its box's middle and half sizes.
//
function whiteOf(image, paper, frame, halfW) {
  const { width: w, height: h, data: px } = image
  const seen = new Uint8Array(w * h)
  const stack = new Int32Array(w * h)
  const seed = lightNear(px, paper, w, h, Math.round(frame.cx), Math.round(frame.cy))
  const guess = { x: frame.cx, y: frame.cy, rx: halfW * 2 * WHITE_GUESS, ry: halfW * 2 * WHITE_GUESS }
  if (seed < 0) return guess
  seen[seed] = 1
  stack[0] = seed
  const box = { x1: w, x2: 0, y1: h, y2: 0 }
  const count = spread(seen, stack, 1, w, h, j => !paper[j] && isLight(px, j, WHITE_LUM) && grow(box, j % w, Math.floor(j / w)))
  if (count < WHITE_MIN * (halfW * 2) ** 2) return guess
  return { x: (box.x1 + box.x2) * HALF, y: (box.y1 + box.y2) * HALF, rx: (box.x2 - box.x1 + 1) * HALF, ry: (box.y2 - box.y1 + 1) * HALF }
}
function grow(box, x, y) {
  box.x1 = Math.min(box.x1, x)
  box.x2 = Math.max(box.x2, x)
  box.y1 = Math.min(box.y1, y)
  box.y2 = Math.max(box.y2, y)
  return true
}
//
// A light pixel at (x, y) or the nearest one up or down from it within
// WHITE_SEEK px (its index; -1: none).
//
function lightNear(px, paper, w, h, x, y) {
  for (let off = 0; off <= WHITE_SEEK; off++) {
    for (const at of [y - off, y + off]) {
      const j = at * w + x
      if (at >= 0 && at < h && !paper[j] && isLight(px, j, WHITE_LUM)) return j
    }
  }
  return -1
}
//
// How far the upper lid covers the white in a frame whose ink's middle
// lies (dx, dy) off the open frame's: the first row down the white that
// is light for LID_ROW of its width, as a share of the white's height
// (1: none is).
//
function lidCover(image, paper, white, dx, dy) {
  const { width: w, height: h, data: px } = image
  const cx = white.x + dx
  const top = white.y + dy - white.ry
  for (let row = 0; row < white.ry * 2; row++) {
    const y = Math.round(top + row)
    const half = white.rx * Math.sqrt(Math.max(0, 1 - ((row - white.ry) / white.ry) ** 2))
    let light = 0
    for (let x = Math.round(cx - half); x <= Math.round(cx + half); x++) light += y >= 0 && y < h && x >= 0 && x < w && !paper[y * w + x] && isLight(px, y * w + x, WHITE_LUM) ? 1 : 0
    if (half >= 1 && light >= (half * 2 + 1) * LID_ROW) return row / (white.ry * 2)
  }
  return 1
}
function blinkDelay() {
  return BLINK_EVERY[0] + Math.random() * (BLINK_EVERY[1] - BLINK_EVERY[0])
}
