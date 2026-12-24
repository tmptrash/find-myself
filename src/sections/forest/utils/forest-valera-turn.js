import { mix } from '../../../utils/measured-way.js'
import { parseHex } from '../../../utils/helper.js'

//
// Valera turning round, as a round body does and not as a flat picture: what of
// it the viewer sees then.
//
// Its yaw goes from 0 (facing right) by a quarter (facing the viewer) to a half
// (facing left). The body is a round stem: painted from its side, it is baked as
// seen rolled too, ROLL.steps views from its back (-90 degrees) over its side to
// its belly (90), each pixel read off the painted side at the place of the skin
// that shows there — the other side of it is the same one mirrored —, a little
// darker toward the edges (ROLL.dark) the more it is rolled, and read from within
// ROLL.inside of its breadth, clear of the outline. Facing left it is the same
// views mirrored.
//
const QUARTER = Math.PI / 2
const HALF = 0.5
const ROLL = { steps: 21, dark: 0.3, inside: 0.86 }
//
// The head is a ball painted turned FACE.aside from the viewer (rad); FACE.steps
// more views bring it round to look straight at them. What the painted side does
// not show is the near half of the face mirrored: the far half goes over into
// that by FACE.even of the way. The skin is read from within FACE.inside of its
// breadth, clear of the outline, which is laid anew.
//
const FACE = { aside: 0.576, steps: 6, even: 0.35, inside: 0.92 }
const OUTLINE_WAYS = 16
const SOLID = 128

/**
 * The yaw of a turn, slower at its ends.
 * @param {number} turn - 1 facing right … -1 facing left
 * @returns {number} Rad: 0 … π
 */
export function yawOf(turn) {
  return (1 - Math.sin(turn * QUARTER)) * QUARTER
}

/**
 * Which rolled view of the body shows.
 * @param {number} slope - How the body rises there toward its head (rad)
 * @param {number} yaw - Its yaw there (rad)
 * @returns {number} Index into rolledViews
 */
export function rollView(slope, yaw) {
  const roll = Math.atan2(Math.sin(slope) * Math.sin(yaw), Math.abs(Math.cos(yaw)))
  return Math.round((roll / QUARTER + 1) * HALF * (ROLL.steps - 1))
}

/**
 * Which view of the head shows.
 * @param {number} yaw - Its yaw (rad)
 * @returns {number} Index into turnedHeads: 0 as painted … the last looking at the viewer
 */
export function faceView(yaw) {
  return Math.round((1 - Math.abs(yaw / QUARTER - 1)) * FACE.steps)
}

/**
 * The body's strip rolled round its length, view by view (rollView).
 * @param {HTMLCanvasElement} strip - The painted side, straight, its back up
 * @param {number} line - Its outline, px
 * @param {string} outline - The outline's hex colour
 * @returns {HTMLCanvasElement[]} The views (the painted one is the strip itself)
 */
export function rolledViews(strip, line, outline) {
  const { width: w, height: h } = strip
  const { data } = strip.getContext('2d').getImageData(0, 0, w, h)
  const columns = Array.from({ length: w }, (_, x) => solidIn(data, x * 4, w * 4, h))
  const ink = parseHex(outline)
  return Array.from({ length: ROLL.steps }, (_, step) => {
    const roll = (step / (ROLL.steps - 1) * 2 - 1) * QUARTER
    if (roll === 0) return strip
    const canvas = newCanvas(w, h)
    const ctx = canvas.getContext('2d')
    const pixels = ctx.createImageData(w, h)
    columns.forEach((column, x) => column && rollColumn(pixels.data, data, { x, w, h, line, roll, ink }, column))
    ctx.putImageData(pixels, 0, 0)
    return canvas
  })
}

/**
 * The head turned toward the viewer, view by view (faceView).
 * @param {HTMLCanvasElement} head - As painted
 * @param {{x: number, y: number, rx: number}} ball - Its middle and half its breadth there, px
 * @param {number} line - Its outline, px
 * @param {string} outline - The outline's hex colour
 * @returns {HTMLCanvasElement[]} The views (the first is the head itself)
 */
export function turnedHeads(head, ball, line, outline) {
  const { width: w, height: h } = head
  const { data } = head.getContext('2d').getImageData(0, 0, w, h)
  const rows = Array.from({ length: h }, (_, y) => solidIn(data, y * w * 4, 4, w))
  return Array.from({ length: FACE.steps + 1 }, (_, step) => step === 0 ? head : turnedHead(data, rows, { w, h, ball, line, outline }, step / FACE.steps))
}

/**
 * Where a pair of eyes painted on the head is, view by view (faceView).
 * @param {Array<{x: number, y: number, rx: number, ry: number}>} eyes - The near and the far one as painted, off the head's middle; how far a pupil roams in each
 * @param {number} rx - Half the head's breadth, in the same px
 * @returns {Array<Array<{x: number, y: number, rx: number, ry: number}>>} Both eyes, for each view
 */
export function turnedEyes([near, far], rx) {
  const breadth = rx * FACE.inside
  const nearAt = Math.asin(near.x / breadth) - FACE.aside
  const farAt = Math.asin(far.x / breadth) - FACE.aside
  const nearWide = near.rx / Math.cos(nearAt + FACE.aside)
  const farWide = far.rx / Math.cos(farAt + FACE.aside)
  return Array.from({ length: FACE.steps + 1 }, (_, step) => {
    const u = step / FACE.steps
    const aside = FACE.aside * (1 - u)
    const even = Math.min(1, u / FACE.even)
    const at = mix(farAt, -nearAt, even) + aside
    return [
      { x: Math.sin(nearAt + aside) * breadth, y: near.y, rx: nearWide * Math.cos(nearAt + aside), ry: near.ry },
      { x: Math.sin(at) * breadth, y: mix(far.y, near.y, even), rx: mix(farWide, nearWide, even) * Math.cos(at), ry: mix(far.ry, near.ry, even) }
    ]
  })
}
//
// The first and the last solid pixel of a row or a column of a picture: `count`
// px from byte `from` on, `step` bytes apart (null: none).
//
function solidIn(data, from, step, count) {
  let first = -1
  let last = -1
  for (let i = 0; i < count; i++) {
    if (data[from + i * step + 3] < SOLID) continue
    first < 0 && (first = i)
    last = i
  }
  return first < 0 ? null : [first, last]
}
//
// One column of a rolled strip: its silhouette and its outline as painted, the
// skin between them come round by `roll`.
//
function rollColumn(out, data, { x, w, h, line, roll, ink }, [top, bottom]) {
  const middle = (top + bottom) * HALF
  const inner = Math.max(HALF, (bottom - top + 1) * HALF - line)
  for (let y = 0; y < h; y++) {
    const i = (y * w + x) * 4
    if (!data[i + 3]) continue
    const v = (y - middle) / inner
    const skin = Math.max(0, Math.min(1, (1 - Math.abs(v)) * inner + HALF))
    const at = middle + Math.sin(Math.asin(Math.max(-1, Math.min(1, v))) + roll) * inner * ROLL.inside
    const a = Math.floor(at)
    const shade = 1 - ROLL.dark * Math.abs(v) ** 3 * Math.abs(Math.sin(roll))
    for (let c = 0; c < 3; c++) {
      const tone = mix(data[(a * w + x) * 4 + c], data[(Math.min(h - 1, a + 1) * w + x) * 4 + c], at - a)
      out[i + c] = mix(ink[c], tone * shade, skin)
    }
    out[i + 3] = data[i + 3]
  }
}
//
// One view of the head, `u` of the way to looking at the viewer: the silhouette
// goes over into its own mirror (even, once there), the face comes round on it.
//
function turnedHead(data, rows, { w, h, ball, line, outline }, u) {
  const shape = newCanvas(w, h)
  const face = newCanvas(w, h)
  const shapeCtx = shape.getContext('2d')
  const faceCtx = face.getContext('2d')
  const pixels = faceCtx.createImageData(w, h)
  shapeCtx.fillStyle = outline
  rows.forEach((row, y) => {
    if (!row) return
    const [from, to] = [row[0] - ball.x, row[1] + 1 - ball.x]
    const left = mix(from, -to, u * HALF)
    const right = mix(to, -from, u * HALF)
    shapeCtx.fillRect(ball.x + left, y, right - left, 1)
    turnRow(pixels.data, data, { y, w, u }, [ball.x + (from + to) * HALF, (to - from) * HALF], [ball.x + (left + right) * HALF, (right - left) * HALF])
  })
  faceCtx.putImageData(pixels, 0, 0)
  faceCtx.globalCompositeOperation = 'destination-in'
  for (let i = 0; i < OUTLINE_WAYS; i++) {
    const a = i / OUTLINE_WAYS * Math.PI * 2
    faceCtx.drawImage(shape, Math.cos(a) * line, Math.sin(a) * line)
  }
  shapeCtx.drawImage(face, 0, 0)
  face.width = 0
  return shape
}
//
// One row of it: `painted` and `shown` are its middle and half its breadth
// there, on the painted head and on this view.
//
function turnRow(out, data, { y, w, u }, painted, shown) {
  const aside = FACE.aside * (1 - u)
  const even = Math.min(1, u / FACE.even)
  for (let x = 0; x < w; x++) {
    const v = (x + HALF - shown[0]) / shown[1]
    if (Math.abs(v) > 1) continue
    const off = Math.asin(v) - aside
    const direct = readRow(painted, FACE.aside + off, w)
    const mirrored = off > 0 ? readRow(painted, FACE.aside - off, w) : direct
    const i = (y * w + x) * 4
    for (let c = 0; c < 3; c++) out[i + c] = mix(data[(y * w + direct) * 4 + c], data[(y * w + mirrored) * 4 + c], even)
    out[i + 3] = 255
  }
}
function readRow([middle, half], at, w) {
  const x = middle + Math.sin(Math.max(-QUARTER, Math.min(QUARTER, at))) * half * FACE.inside
  return Math.max(0, Math.min(w - 1, Math.floor(x)))
}
function newCanvas(w, h) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas
}
