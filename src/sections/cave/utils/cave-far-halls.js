import { parseHex } from '../../../utils/helper.js'
import { CAVE_CFG } from '../cfg.js'
import * as Atlas from './cave-atlas.js'
//
// The halls behind the cave's openings (cave-backdrop.js), laid out of the
// owner's picture of them (halls.png): a huge misty cave, columns with wide
// feet, hills and spires far off. The openings look out into it.
//
// The world has three halls one over another (ROWS): the lake's and the
// corridor over it, the chamber with its slope and the passage, the depths.
// Behind each goes a strip of the picture, `scale` world px a px of it, its
// middle on that hall's own middle line (`line`: world [x, y] knots, eased
// between), so its ground runs up and down as the hall does. Half way
// between two rows' lines one strip goes over into the next (BLEND px): the
// ground of the upper one and the ceiling of the lower, both dark, right
// where the soil between the halls lies.
//
// A strip (paintStrip) is copies of the picture side by side from `from` on,
// all turned one way or the other (`flip`), so no copy meets its own mirror.
// Where two meet, a column cut out of the picture (PIECES: its outline, px of
// it, its foot fading into the mist from `fade`) stands over the seam, now
// one, now the other, some turned round — so the halls are not seen to
// repeat.
//
// Round the openings the rock is darker (EDGE: down to `dark` at the soil,
// gone `reach` world px off it): the platforms stand out against it, and
// the picture seems to go on behind them.
//
const C = CAVE_CFG.backdrop
const ROWS = [
  { scale: 1.25, from: 0, flip: false, line: [[0, 745], [1700, 745], [2650, 470], [4400, 450]], columns: ['RIGHT', 'LEFT'] },
  { scale: 1.12, from: -640, flip: true, line: [[0, 1730], [2000, 1720], [2500, 1520], [3200, 1130], [3700, 860], [4400, 820]], columns: ['LEFT', 'RIGHT'] },
  { scale: 1.12, from: -1010, flip: false, line: [[0, 2150], [600, 2280], [1200, 2400], [4400, 2420]], columns: ['LEFT', 'RIGHT'] }
]
const MIDDLE = 0.47
const BLEND = 170
const PIECES = {
  LEFT: {
    at: 455,
    fade: [585, 690],
    outline: [[322, 0], [334, 62], [350, 116], [368, 132], [378, 160], [392, 190], [405, 196], [414, 230], [413, 264], [398, 283], [391, 302], [392, 326], [402, 340], [407, 362], [404, 398], [395, 425], [381, 440], [366, 447], [357, 472], [354, 497], [357, 520], [345, 552], [318, 570], [302, 600], [285, 616], [270, 700], [580, 700], [552, 646], [540, 592], [511, 566], [497, 550], [487, 516], [483, 480], [490, 440], [502, 405], [517, 398], [525, 370], [527, 310], [545, 285], [560, 290], [572, 262], [588, 240], [597, 200], [612, 168], [640, 150], [690, 125], [722, 98], [745, 82], [760, 50], [772, 0]]
  },
  RIGHT: {
    at: 1025,
    fade: [590, 690],
    outline: [[990, 0], [999, 52], [1008, 60], [1018, 74], [1025, 110], [1020, 150], [1004, 178], [976, 192], [953, 200], [940, 216], [931, 245], [940, 270], [956, 284], [961, 310], [960, 336], [966, 360], [965, 400], [958, 452], [936, 470], [915, 488], [896, 495], [888, 515], [884, 550], [888, 592], [880, 632], [862, 700], [1078, 700], [1085, 650], [1078, 592], [1085, 520], [1090, 470], [1105, 445], [1110, 413], [1098, 402], [1099, 352], [1112, 330], [1119, 300], [1130, 295], [1145, 275], [1152, 235], [1165, 205], [1168, 150], [1180, 125], [1200, 105], [1218, 108], [1232, 88], [1241, 40], [1262, 14], [1275, 0]]
  }
}
const PIECE_PAD = 2
const EDGE = { reach: 70, dark: 0.34 }
const FAR = 1e9
const RGBA = 4
const RGB = 3
const OPAQUE = 255
const CHUNK = 160
const HALF = 0.5

/**
 * Paints the halls into a picture of the whole world.
 * @param {Uint8ClampedArray} px - RGBA pixels of a w × h picture, written
 * @param {Uint8Array} solid - Its soil: 1 a pixel (floating stones left out)
 * @param {number} w - Width (px)
 * @param {number} h - Height (px)
 * @param {number} down - World px a pixel of it
 * @yields {number} How much is painted (0 … 1)
 */
export function* paint(px, solid, w, h, down) {
  const steps = ROWS.length + Math.ceil(h / CHUNK)
  const near = distance(solid, w, h)
  const strips = []
  for (let n = 0; n < ROWS.length; n++) {
    strips.push(stripOf(ROWS[n], w * down))
    yield (n + 1) / steps
  }
  const lines = ROWS.map(row => lineOf(row.line, w, down))
  const dark = parseHex(C.dark)
  for (let y = 0; y < h; y += CHUNK) {
    layRows({ px, w, down, near, strips, lines, dark }, y, Math.min(h, y + CHUNK))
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
// A column cut out of the picture (see PIECES), on a canvas of its size.
//
function cutPiece(picture, { outline, fade }) {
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
  ctx.globalCompositeOperation = 'destination-out'
  const gone = ctx.createLinearGradient(0, fade[0], 0, fade[1])
  gone.addColorStop(0, 'rgba(0,0,0,0)')
  gone.addColorStop(1, 'rgba(0,0,0,1)')
  ctx.fillStyle = gone
  ctx.fillRect(0, fade[0], canvas.width, canvas.height - fade[0])
  return canvas
}
function freeCanvas(canvas) {
  canvas.width = 0
  canvas.height = 0
}
//
// A hall's middle line, the world's Y at every pixel's column.
//
function lineOf(knots, w, down) {
  const line = new Float32Array(w)
  let k = 0
  for (let x = 0; x < w; x++) {
    const at = x * down
    while (k < knots.length - 2 && at > knots[k + 1][0]) k++
    const [x1, y1] = knots[k]
    const [x2, y2] = knots[k + 1]
    line[x] = y1 + (y2 - y1) * ramp((at - x1) / (x2 - x1))
  }
  return line
}
//
// Rows y0 … y1 of the picture: at each pixel the strip whose hall it lies
// in, near the border of two both.
//
function layRows({ px, w, down, near, strips, lines, dark }, y0, y1) {
  const own = [0, 0, 0]
  const other = [0, 0, 0]
  for (let y = y0; y < y1; y++) {
    for (let x = 0; x < w; x++) {
      const at = y * down
      let n = 0
      while (n < strips.length - 1 && at > (lines[n][x] + lines[n + 1][x]) * HALF) n++
      read(strips[n], x * down, at - lines[n][x], own)
      for (let m = Math.max(0, n - 1); m <= Math.min(strips.length - 1, n + 1); m++) {
        if (m === n) continue
        const off = Math.abs(at - (lines[n][x] + lines[m][x]) * HALF)
        if (off >= BLEND * HALF) continue
        read(strips[m], x * down, at - lines[m][x], other)
        const share = ramp(HALF - off / BLEND)
        for (let c = 0; c < RGB; c++) own[c] += (other[c] - own[c]) * share
      }
      const i = y * w + x
      const shade = EDGE.dark * (1 - ramp(near[i] * down / EDGE.reach))
      const q = i * RGBA
      for (let c = 0; c < RGB; c++) px[q + c] = own[c] + (dark[c] - own[c]) * shade
      px[q + RGB] = OPAQUE
    }
  }
}
//
// A strip's colour `x` world px along it, `y` off its middle (past its top
// and foot: as at them), between its pixels.
//
function read({ data, w, h, scale }, x, y, out) {
  const u = Math.max(0, Math.min(w - 2, x / scale))
  const v = Math.max(0, Math.min(h - 2, y / scale + h * MIDDLE))
  const i = Math.floor(u)
  const j = Math.floor(v)
  const a = u - i
  const b = v - j
  const q = (j * w + i) * RGBA
  const r = q + w * RGBA
  for (let c = 0; c < RGB; c++) out[c] = (data[q + c] * (1 - a) + data[q + RGBA + c] * a) * (1 - b) + (data[r + c] * (1 - a) + data[r + RGBA + c] * a) * b
}
//
// How far each pixel lies from the soil (0 in it): two passes over the grid,
// a step across or down 1, a diagonal one √2.
//
function distance(solid, w, h) {
  const d = new Float32Array(w * h)
  for (let i = 0; i < d.length; i++) d[i] = solid[i] ? 0 : FAR
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x
      if (d[i] === 0) continue
      let v = d[i]
      x > 0 && (v = Math.min(v, d[i - 1] + 1))
      y > 0 && (v = Math.min(v, d[i - w] + 1))
      x > 0 && y > 0 && (v = Math.min(v, d[i - w - 1] + Math.SQRT2))
      x < w - 1 && y > 0 && (v = Math.min(v, d[i - w + 1] + Math.SQRT2))
      d[i] = v
    }
  }
  for (let y = h - 1; y >= 0; y--) {
    for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x
      if (d[i] === 0) continue
      let v = d[i]
      x < w - 1 && (v = Math.min(v, d[i + 1] + 1))
      y < h - 1 && (v = Math.min(v, d[i + w] + 1))
      x < w - 1 && y < h - 1 && (v = Math.min(v, d[i + w + 1] + Math.SQRT2))
      x > 0 && y < h - 1 && (v = Math.min(v, d[i + w - 1] + Math.SQRT2))
      d[i] = v
    }
  }
  return d
}
function ramp(v) {
  const t = Math.max(0, Math.min(1, v))
  return t * t * (3 - 2 * t)
}
