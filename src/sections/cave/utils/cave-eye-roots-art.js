import { parseHex } from '../../../utils/helper.js'
import { loadPictureImage } from '../../forest/utils/forest-picture.js'
import { CAVE_CFG } from '../cfg.js'
import { dryTone, DRY_MIX } from './cave-creature-paint.js'
//
// eye_roots.png: the depths' stalk-eye as painted — its stalk with its
// leaves and buds, its head (a fleshy bulb round one big eye looking
// left) — and, beside it, the roots it grows from (their trunk cut flat
// at its top). Its compact copy comes as a canvas of the original's size
// (loadPictureImage), so everything here is in the original's px.
//
// STALK: the part cut for the stalk's skinned mesh (box: x1, y1, x2, y2)
// — the stalk from just under the head's neck down to its foot — less
// what is not the stalk's in that box (erase: the head's lowest tufts
// beside its neck, the roots' leftmost rootlets); its spine (joints: foot
// first, the last on the eye's middle — so the stalk's length is the
// spine's, LENGTH).
// HEAD: the part cut for the head (box), faded out over its lowest rows
// (from fadeFrom down: into the stalk's mesh, which has its neck too);
// the eye's opening (eye: its middle x, y, half width rx and height ry,
// tilt rad), the iris as painted (iris: x, y, r) and its pupil's radius
// (pupil). The head turns about the eye's middle, with the spine's last
// bone (way: that bone's way as painted).
// ROOTS: the part cut for the roots (box), less the stalk's leaf tips
// reaching into it (erase); the middle of the trunk's flat top (trunk),
// faded out over its top `fade` px into the soil.
//
export const URL = 'cave0/compact/eye_roots.webp'
export const STALK = {
  box: [41, 248, 366, 1044],
  erase: [[41, 248, 150, 263], [240, 248, 366, 263], [354, 619, 366, 662], [336, 700, 366, 906]],
  joints: [[201.5, 1043], [204, 939], [225, 837], [257, 738], [274.5, 636], [280, 533], [254, 433], [215, 339], [183.5, 241], [143, 145]]
}
export const HEAD = {
  box: [41, 11, 337, 268],
  fadeFrom: 250,
  eye: { x: 143, y: 145, rx: 76, ry: 47, tilt: 0.06 },
  iris: { x: 124, y: 133, r: 34 },
  pupil: 10.6
}
export const ROOTS = {
  box: [336, 80, 1437, 1076],
  erase: [[336, 80, 366, 619], [336, 619, 354, 700], [354, 662, 366, 700]],
  trunk: { x: 921, y: 80 },
  fade: 24
}
export const LENGTH = spineLength()
export const NECK_WAY = boneWay(STALK.joints.length - 2)
const RGBA = 4
let loading = null
let picture = null

/**
 * Loads the picture (once per page).
 * @returns {Promise<void>}
 */
export function load() {
  loading ??= loadPictureImage(URL).then(img => {
    picture = img
  })
  return loading
}

/**
 * The loaded picture (a canvas of the original's size); throws if it
 * failed to load — the level shows the error, never a stalk-eye missing.
 * @returns {HTMLCanvasElement}
 */
export function pictureOf() {
  if (!picture) throw new Error(`Picture not loaded: ${URL}`)
  return picture
}

/**
 * A part of the picture cut onto a canvas of its own at `scale` (its box
 * scaled; its erase boxes cleared first): the canvas and its 2D context.
 * @param {{box: number[], erase?: number[][]}} part - STALK, HEAD or ROOTS
 * @param {number} scale - Canvas px per picture px
 * @returns {{canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D}}
 */
export function cut(part, scale) {
  const [x1, y1, x2, y2] = part.box
  const src = document.createElement('canvas')
  src.width = x2 - x1
  src.height = y2 - y1
  const sctx = src.getContext('2d')
  sctx.drawImage(pictureOf(), x1, y1, src.width, src.height, 0, 0, src.width, src.height)
  part.erase?.forEach(([ex1, ey1, ex2, ey2]) => sctx.clearRect(ex1 - x1, ey1 - y1, ex2 - ex1, ey2 - ey1))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(src.width * scale))
  canvas.height = Math.max(1, Math.round(src.height * scale))
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(src, 0, 0, canvas.width, canvas.height)
  src.width = 0
  src.height = 0
  return { canvas, ctx }
}

/**
 * Every pixel of a canvas pulled `amount` of the way toward a colour (its
 * alpha kept).
 * @param {CanvasRenderingContext2D} ctx - The canvas's context
 * @param {string} hex - The colour
 * @param {number} amount - 0 … 1
 */
export function toneToward(ctx, hex, amount) {
  ctx.save()
  ctx.globalCompositeOperation = 'source-atop'
  ctx.globalAlpha = amount
  ctx.fillStyle = hex
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  ctx.restore()
}

/**
 * A rect of a canvas gone dry as the stalk-eyes wither: every pixel
 * DRY_MIX of the way to the dry colour at its own lightness (dryTone).
 * @param {CanvasRenderingContext2D} ctx - The canvas's context (reads back fast)
 * @param {number} x - Rect's left (px)
 * @param {number} y - Its top
 * @param {number} w - Its width
 * @param {number} h - Its height
 */
export function dryOut(ctx, x, y, w, h) {
  const image = ctx.getImageData(x, y, w, h)
  const data = image.data
  const [r, g, b] = parseHex(CAVE_CFG.creature.dry)
  const to = { r, g, b }
  const from = { r: 0, g: 0, b: 0 }
  const out = { r: 0, g: 0, b: 0 }
  for (let i = 0; i < data.length; i += RGBA) {
    if (!data[i + 3]) continue
    from.r = data[i]
    from.g = data[i + 1]
    from.b = data[i + 2]
    dryTone(from, to, DRY_MIX, out)
    data[i] = out.r
    data[i + 1] = out.g
    data[i + 2] = out.b
  }
  ctx.putImageData(image, x, y)
}

/**
 * Where the spine runs `s` picture px up from the foot (clamped), and its
 * way there (unit), written to out.
 * @param {number} s - Along the spine from the foot (px)
 * @param {{x: number, y: number, tx: number, ty: number}} out - Written
 * @returns {Object} out
 */
export function spineAt(s, out) {
  const joints = STALK.joints
  let left = Math.max(0, Math.min(LENGTH, s))
  for (let i = 0; i < joints.length - 1; i++) {
    const [ax, ay] = joints[i]
    const [bx, by] = joints[i + 1]
    const len = Math.hypot(bx - ax, by - ay)
    if (left > len && i < joints.length - 2) {
      left -= len
      continue
    }
    const u = Math.min(1, left / len)
    out.x = ax + (bx - ax) * u
    out.y = ay + (by - ay) * u
    out.tx = (bx - ax) / len
    out.ty = (by - ay) / len
    return out
  }
  return out
}
//
// The spine's length, foot to eye (picture px).
//
function spineLength() {
  const joints = STALK.joints
  let sum = 0
  for (let i = 1; i < joints.length; i++) sum += Math.hypot(joints[i][0] - joints[i - 1][0], joints[i][1] - joints[i - 1][1])
  return sum
}
//
// The way (rad) of the spine's i-th bone as painted.
//
function boneWay(i) {
  const [ax, ay] = STALK.joints[i]
  const [bx, by] = STALK.joints[i + 1]
  return Math.atan2(by - ay, bx - ax)
}
