//
// The cut of a watching eye's picture (eye-hud.js tells what it is for): one
// sheet holding its three blink frames side by side (open, half shut,
// shut), cut into a sheet of its own, SHEET_H px tall. Nothing about a
// picture is written down here: it is read off the picture itself, so a
// redrawn sheet needs no change in the code:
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
//   nothing inside it is backdrop: a white's brightest spot reads as a
//   pocket of paper and left black holes round the pupil, so it is put
//   back, in every frame, WHITE_KEPT of the white's radii out;
// - how far the upper lid covers that white: not at all in the first
//   frame, all of it in the last, in the one between down to the first
//   row that is light for LID_ROW of its width.
//
// Used by the page (eye-hud.js) and by the loader's worker
// (loader-worker.js), so it imports nothing and touches nothing of the
// page: the canvases are made by who asks. The sheet is kept for as long as
// the page lives, so it is held in plain memory (willReadFrequently on an
// OffscreenCanvas): a phone that takes the GPU's memory back while the game
// is in the background empties every other canvas, and the eye came up as a
// lone pupil.
//
export const FRAMES = 3
export const SHEET_H = 512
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
const WHITE_KEPT = 0.95
const OPAQUE = 255
const RGBA = 4
const RGB = 3
const HALF = 0.5

/**
 * A picture's sheet: its three frames keyed out of their backdrop and cut
 * about their ink's middle onto one canvas, SHEET_H px tall, a cell `w` px
 * wide — with the eye's white in a cell (px of the sheet) and how far the
 * lid covers it in each frame.
 * @param {HTMLImageElement|HTMLCanvasElement|OffscreenCanvas} img - The picture, at its original's size
 * @param {(width: number, height: number) => HTMLCanvasElement|OffscreenCanvas} newCanvas - Makes a canvas
 * @returns {{canvas: HTMLCanvasElement|OffscreenCanvas, w: number, white: {x: number, y: number, rx: number, ry: number}, cover: Array<number>}}
 */
export function cutSheet(img, newCanvas) {
  const full = newCanvas(img.width, img.height)
  const ctx = full.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(img, 0, 0)
  const image = ctx.getImageData(0, 0, full.width, full.height)
  const paper = keyOut(image)
  const frames = frameRuns(paper, image.width, image.height).map(run => inkOf(paper, image.width, image.height, run))
  const halfW = Math.max(...frames.map(f => Math.max(f.cx - f.x1, f.x2 - f.cx))) + CUT_PAD
  const halfH = Math.max(...frames.map(f => Math.max(f.cy - f.y1, f.y2 - f.cy))) + CUT_PAD
  const scale = SHEET_H / (halfH * 2)
  const w = Math.round(halfW * 2 * scale)
  const white = whiteOf(image, paper, frames[0], halfW)
  frames.forEach(f => keepWhite(image, paper, white, f.cx - frames[0].cx, f.cy - frames[0].cy))
  ctx.putImageData(image, 0, 0)
  const canvas = newCanvas(w * FRAMES, SHEET_H)
  const sheet = canvas.getContext('2d', { willReadFrequently: true })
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
// Puts back what was keyed out inside the eye's white (see the header) in a
// frame whose ink's middle lies (dx, dy) off the open frame's.
//
function keepWhite(image, paper, white, dx, dy) {
  const { width: w, height: h, data: px } = image
  const cx = white.x + dx
  const cy = white.y + dy
  const rx = white.rx * WHITE_KEPT
  const ry = white.ry * WHITE_KEPT
  for (let y = Math.max(0, Math.ceil(cy - ry)); y <= Math.min(h - 1, Math.floor(cy + ry)); y++) {
    const half = rx * Math.sqrt(Math.max(0, 1 - ((y - cy) / ry) ** 2))
    for (let x = Math.max(0, Math.ceil(cx - half)); x <= Math.min(w - 1, Math.floor(cx + half)); x++) {
      const j = y * w + x
      if (!paper[j]) continue
      paper[j] = 0
      px[j * RGBA + RGB] = OPAQUE
    }
  }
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
