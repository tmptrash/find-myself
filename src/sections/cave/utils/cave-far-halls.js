import { noise1 } from '../../../utils/value-noise.js'
import { CAVE_CFG } from '../cfg.js'
import * as Atlas from './cave-atlas.js'
//
// The halls behind the cave's openings (cave-backdrop.js), laid out of the
// owner's picture of them (halls.png): a huge misty cave, columns with wide
// feet, hills and spires far off. The openings look out into it.
//
// Its planes lie one before another as solid things: the nearer the darker,
// the farther the lighter, and no plane is seen through another — nothing
// here is laid over with less than all of its strength (two strips faded
// into each other, a column's foot faded out, a soft shade round the soil
// laid over all the planes at once: each looked like a plane seen through).
//
// The world has three halls one over another (ROWS): the lake's with the
// chamber beside it, the passage, the depths. Behind each goes a strip of the
// picture, `scale` world px a px of it, its middle at the world's Y `middle`.
// Between two rows, half way, the upper one ends (its foreground, its darkest)
// and the lower one begins (its ceiling, as dark) at a ragged edge (EDGE_WAVES:
// px high, px long).
//
// A strip (stripOf) is copies of the picture side by side from `from` on, all
// turned one way or the other (`flip`), so no copy meets its own mirror.
// Where two meet, a column cut out of the picture (PIECES) stands before the
// seam, now one, now the other, some turned round — so the halls are not
// seen to repeat. The column is a plane nearer than the picture's own: a
// little darker (NEARER). Its foot is a hill of its own: from `foot[0]` to
// `foot[1]` its painting goes over into the hill's tone (C.near), solid down
// to the picture's bottom (the outline: px of the picture).
//
const C = CAVE_CFG.backdrop
const ROWS = [
  { scale: 1.25, from: 0, flip: false, middle: 745, columns: ['RIGHT', 'LEFT'] },
  { scale: 1, from: -640, flip: true, middle: 1730, columns: ['LEFT', 'RIGHT'] },
  { scale: 1, from: -1010, flip: false, middle: 2420, columns: ['LEFT', 'RIGHT'] }
]
const MIDDLE = 0.47
const EDGE_WAVES = [{ high: 46, long: 210, seed: 401 }, { high: 18, long: 61, seed: 409 }, { high: 6, long: 17, seed: 419 }]
const PIECES = {
  LEFT: {
    at: 455,
    foot: [560, 690],
    outline: [[322, 0], [334, 62], [350, 116], [368, 132], [378, 160], [392, 190], [405, 196], [414, 230], [413, 264], [398, 283], [391, 302], [392, 326], [402, 340], [407, 362], [404, 398], [395, 425], [381, 440], [366, 447], [357, 472], [354, 497], [357, 520], [345, 552], [318, 570], [302, 600], [270, 628], [226, 668], [190, 690], [150, 734], [96, 778], [60, 830], [10, 887], [900, 887], [846, 838], [790, 800], [744, 752], [690, 724], [640, 690], [586, 668], [556, 636], [540, 592], [511, 566], [497, 550], [487, 516], [483, 480], [490, 440], [502, 405], [517, 398], [525, 370], [527, 310], [545, 285], [560, 290], [572, 262], [588, 240], [597, 200], [612, 168], [640, 150], [690, 125], [722, 98], [745, 82], [760, 50], [772, 0]]
  },
  RIGHT: {
    at: 1025,
    foot: [560, 690],
    outline: [[990, 0], [999, 52], [1008, 60], [1018, 74], [1025, 110], [1020, 150], [1004, 178], [976, 192], [953, 200], [940, 216], [931, 245], [940, 270], [956, 284], [961, 310], [960, 336], [966, 360], [965, 400], [958, 452], [936, 470], [915, 488], [896, 495], [888, 515], [884, 550], [882, 592], [866, 628], [832, 664], [790, 690], [752, 738], [694, 776], [650, 826], [590, 887], [1470, 887], [1410, 836], [1352, 800], [1300, 752], [1236, 720], [1184, 684], [1120, 660], [1090, 630], [1078, 592], [1085, 520], [1090, 470], [1105, 445], [1110, 413], [1098, 402], [1099, 352], [1112, 330], [1119, 300], [1130, 295], [1145, 275], [1152, 235], [1165, 205], [1168, 150], [1180, 125], [1200, 105], [1218, 108], [1232, 88], [1241, 40], [1262, 14], [1275, 0]]
  }
}
const PIECE_PAD = 2
const NEARER = 0.14
const RGBA = 4
const RGB = 3
const OPAQUE = 255
const CHUNK = 160
const HALF = 0.5

/**
 * Paints the halls into a picture of the whole world.
 * @param {Uint8ClampedArray} px - RGBA pixels of a w × h picture, written
 * @param {number} w - Width (px)
 * @param {number} h - Height (px)
 * @param {number} down - World px a pixel of it
 * @yields {number} How much is painted (0 … 1)
 */
export function* paint(px, w, h, down) {
  const steps = ROWS.length + Math.ceil(h / CHUNK)
  const strips = []
  for (let n = 0; n < ROWS.length; n++) {
    strips.push(stripOf(ROWS[n], w * down))
    yield (n + 1) / steps
  }
  const borders = ROWS.slice(1).map((row, n) => borderOf((ROWS[n].middle + row.middle) * HALF, n, w, down))
  for (let y = 0; y < h; y += CHUNK) {
    layRows({ px, w, down, strips, borders }, y, Math.min(h, y + CHUNK))
    yield (ROWS.length + y / CHUNK + 1) / steps
  }
}
//
// A row's strip, as long as the world: the picture's copies, the columns
// over their seams; its pixels.
//
function stripOf(row, long) {
  const picture = Atlas.hallsPicture()
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(long / row.scale) + 2
  canvas.height = picture.height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const seams = []
  for (let x = row.from; x < canvas.width; x += picture.width) {
    drawTurned(ctx, picture, x, row.flip)
    x > 0 && seams.push(x)
  }
  seams.forEach((x, i) => {
    const piece = PIECES[row.columns[i % row.columns.length]]
    const cut = cutPiece(picture, piece)
    const turned = i % 2 === (row.flip ? 0 : 1)
    drawTurned(ctx, cut, x - (turned ? picture.width - piece.at : piece.at), turned)
    freeCanvas(cut)
  })
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const strip = { data, w: canvas.width, h: canvas.height, scale: row.scale }
  freeCanvas(canvas)
  return strip
}
//
// A picture drawn with its left side at x, turned round (mirrored) or not.
//
function drawTurned(ctx, picture, x, turned) {
  ctx.save()
  ctx.translate(turned ? x + picture.width : x, 0)
  ctx.scale(turned ? -1 : 1, 1)
  ctx.drawImage(picture, 0, 0)
  ctx.restore()
}
//
// A column cut out of the picture (see PIECES), on a canvas of its size:
// solid all over, its foot painted over into its hill.
//
function cutPiece(picture, { outline, foot }) {
  const canvas = document.createElement('canvas')
  canvas.width = picture.width
  canvas.height = picture.height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.beginPath()
  outline.forEach(([x, y]) => ctx.lineTo(x, y === 0 ? -PIECE_PAD : y))
  ctx.closePath()
  ctx.fill()
  ctx.globalCompositeOperation = 'source-in'
  ctx.drawImage(picture, 0, 0)
  ctx.globalCompositeOperation = 'source-atop'
  ctx.globalAlpha = NEARER
  ctx.fillStyle = C.dark
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.globalAlpha = 1
  const hill = ctx.createLinearGradient(0, foot[0], 0, foot[1])
  hill.addColorStop(0, `${C.near}00`)
  hill.addColorStop(1, C.near)
  ctx.fillStyle = hill
  ctx.fillRect(0, foot[0], canvas.width, canvas.height - foot[0])
  return canvas
}
function freeCanvas(canvas) {
  canvas.width = 0
  canvas.height = 0
}
//
// Where a row ends and the next one begins: the world's Y at every pixel's
// column (see EDGE_WAVES).
//
function borderOf(middle, n, w, down) {
  return Float32Array.from({ length: w }, (_, x) => EDGE_WAVES.reduce((y, wave) => y + (noise1(x * down / wave.long, wave.seed + n) - HALF) * wave.high * 2, middle))
}
//
// Rows y0 … y1 of the picture: at each pixel the strip whose hall it lies in.
//
function layRows({ px, w, down, strips, borders }, y0, y1) {
  const own = [0, 0, 0]
  for (let y = y0; y < y1; y++) {
    for (let x = 0; x < w; x++) {
      const at = y * down
      let n = 0
      while (n < borders.length && at > borders[n][x]) n++
      read(strips[n], x * down, at - ROWS[n].middle, own)
      const q = (y * w + x) * RGBA
      for (let c = 0; c < RGB; c++) px[q + c] = own[c]
      px[q + RGB] = OPAQUE
    }
  }
}
//
// A strip's colour `x` world px along it, `y` off its middle (past its top
// and foot turned back into it: its columns go on), between its pixels.
//
function read({ data, w, h, scale }, x, y, out) {
  const u = Math.max(0, Math.min(w - 2, x / scale))
  const v = Math.max(0, Math.min(h - 2, within(y / scale + h * MIDDLE, h - 2)))
  const i = Math.floor(u)
  const j = Math.floor(v)
  const a = u - i
  const b = v - j
  const q = (j * w + i) * RGBA
  const r = q + w * RGBA
  for (let c = 0; c < RGB; c++) out[c] = (data[q + c] * (1 - a) + data[q + RGBA + c] * a) * (1 - b) + (data[r + c] * (1 - a) + data[r + RGBA + c] * a) * b
}
function within(v, most) {
  return v < 0 ? -v : v > most ? most * 2 - v : v
}
