import { FOREST_PAL, forestRgb } from './forest-palette.js'
//
// The thorns of the forest's stalk-eyes (forest-stalk-bark.js), as a bramble's or a rose's: a foot long along the stalk that grows
// out of the bark with no seam, narrowing fast in hollow flanks to a sharp tip bent to the ground. A thorn is a body in space, seen
// from where it stands round the stalk: in profile at its side, foreshortened on its front, behind it only its tip.
// It is laid of flat round slices (SLICES of them, from the foot out) and lit px by px, once, into the stalks' sheet.
//
// Lengths are in world px on a stalk of STALK_R px radius; x is to the right, y down, z to the viewer.
//
export const STALK_R = 4.4
//
// A kind of thorn: how long it is, half its foot along the stalk and across it, how far its tip droops (of its length). The last is
// the kind that stands round the eye.
//
export const KINDS = [
  { long: 9.5, tall: 5, wide: 2.1, droop: 0.34 },
  { long: 7, tall: 4, wide: 1.8, droop: 0.2 },
  { long: 3.8, tall: 2.4, wide: 1.3, droop: 0.24 },
  { long: 13, tall: 3.1, wide: 2.4, droop: 0.3 }
]
export const EYE_KIND = 3
const SLICES = 44
const TIP = 0.28
const NARROWS = { tall: 2.1, wide: 1.35 }
const DROOPS = 1.8
const FOOT_IN = 1.2
//
// Its foot melts into the bark: it shows from MELT.from px off the stalk's round on, whole at MELT.to.
//
const MELT = { from: -0.1, to: 0.9 }
//
// The light comes from the upper left, a little from the front. LIGHT_LEAST: how light the side in the dark is; BEHIND: how
// light one behind the stalk. The tip goes over into horn from HORN of its length on; GLEAM: how much its lit edge shines.
//
const LIGHT = unit(-0.5, -0.68, 0.54)
const LIGHT_LEAST = 0.36
const BEHIND = 0.66
const HORN = 0.42
const GLEAM = { by: 0.5, sharp: 7 }
//
// Its dark contour runs CONTOUR px wide off the stalk; on it a soft shade lies SHADE.x, SHADE.y px off, SHADE.by strong.
//
const CONTOUR = 0.62
const CONTOUR_WAYS = Array.from({ length: 8 }, (_, i) => ({ x: Math.cos(i * Math.PI / 4), y: Math.sin(i * Math.PI / 4) }))
const SHADE = { x: 0.7, y: 1.3, by: 0.5 }
const PAD = 2.4
const RGBA = 4
const SEEN = 0.004

/**
 * How big a picture a thorn needs, and where in it the stalk's axis (for one round the eye: its foot) is.
 * @param {number} kind - Which of KINDS
 * @param {number} round - Where round the stalk it stands (rad): 0 to the viewer, a quarter of a turn to the right side
 * @returns {{w: number, h: number, footX: number, footY: number}} World px
 */
export function boxOf(kind, round) {
  const { long, tall, wide, droop } = KINDS[kind]
  const out = Math.sin(round) * (rootOf(kind) + long)
  const x1 = Math.min(out, -STALK_R, -wide) - PAD
  const x2 = Math.max(out, STALK_R, wide) + PAD
  const up = tall + PAD
  return { w: x2 - x1, h: up + Math.max(tall, long * droop) + PAD, footX: -x1, footY: up }
}

/**
 * Paints a thorn.
 * @param {Object} thorn - What to paint
 * @param {number} thorn.kind - Which of KINDS
 * @param {number} thorn.round - Where round the stalk it stands (boxOf)
 * @param {number} thorn.turn - How far the finished picture is turned as it is drawn (rad): the light is turned back by that
 * @param {number} thorn.side - -1 when it is drawn upside down, else 1
 * @param {number} dense - Picture px a world px
 * @returns {HTMLCanvasElement} The picture, boxOf's size
 */
export function paint({ kind, round, turn, side }, dense) {
  const box = boxOf(kind, round)
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(box.w * dense)
  canvas.height = Math.ceil(box.h * dense)
  const ctx = canvas.getContext('2d')
  const image = ctx.createImageData(canvas.width, canvas.height)
  const body = bodyOf(kind, round, dense, box, canvas.width, canvas.height)
  color(image.data, body, kind, Math.cos(round) < 0, lightAt(turn, side), dense, box, canvas.width, canvas.height)
  ctx.putImageData(image, 0, 0)
  return canvas
}
//
// Its body px by px: how much of the px it covers, how near it is, which way it faces, how far along the thorn that is.
//
function bodyOf(kind, round, dense, box, w, h) {
  const { long, tall, wide, droop } = KINDS[kind]
  const root = rootOf(kind)
  const count = w * h
  const body = { cover: new Float32Array(count), near: new Float32Array(count).fill(-Infinity), nx: new Float32Array(count), ny: new Float32Array(count), nz: new Float32Array(count), along: new Float32Array(count) }
  for (let n = 0; n <= SLICES; n++) {
    const u = n / SLICES
    const off = root + (long - TIP) * u
    const cx = Math.sin(round) * off
    const cy = droop * long * u ** DROOPS
    const cz = Math.cos(round) * off
    const halfY = TIP + tall * (1 - u) ** NARROWS.tall
    const halfX = TIP + wide * (1 - u) ** NARROWS.wide
    const x1 = Math.max(0, Math.floor((cx - halfX + box.footX) * dense) - 1)
    const x2 = Math.min(w - 1, Math.ceil((cx + halfX + box.footX) * dense) + 1)
    const y1 = Math.max(0, Math.floor((cy - halfY + box.footY) * dense) - 1)
    const y2 = Math.min(h - 1, Math.ceil((cy + halfY + box.footY) * dense) + 1)
    for (let py = y1; py <= y2; py++) {
      const dy = (py + 0.5) / dense - box.footY - cy
      for (let px = x1; px <= x2; px++) {
        const dx = (px + 0.5) / dense - box.footX - cx
        const out = Math.sqrt((dx / halfX) ** 2 + (dy / halfY) ** 2)
        const cover = Math.max(0, Math.min(1, (1 - out) * Math.min(halfX, halfY) * dense + 0.5))
        if (cover <= 0) continue
        const at = py * w + px
        const dz = halfX * Math.sqrt(Math.max(0, 1 - out * out))
        const near = cz + dz
        body.cover[at] = Math.max(body.cover[at], cover)
        if (near <= body.near[at]) continue
        const nx = dx / halfX ** 2
        const ny = dy / halfY ** 2
        const nz = dz / halfX ** 2
        const size = Math.hypot(nx, ny, nz) || 1
        body.near[at] = near
        body.nx[at] = nx / size
        body.ny[at] = ny / size
        body.nz[at] = nz / size
        body.along[at] = u
      }
    }
  }
  melt(body, kind, dense, box, w)
  return body
}
//
// What of the foot is in the stalk is not seen, and it comes out of it softly.
//
function melt({ cover, near }, kind, dense, box, w) {
  if (kind === EYE_KIND) return
  for (let i = 0; i < cover.length; i++) {
    if (!cover[i]) continue
    const x = (i % w + 0.5) / dense - box.footX
    cover[i] *= smooth((Math.hypot(x, near[i]) - STALK_R - MELT.from) / (MELT.to - MELT.from))
  }
}
function color(data, body, kind, isBehind, toLight, dense, box, w, h) {
  const { thornRoot, thornTip, thornLight, stalkContour } = FOREST_PAL.forestEyeFlower
  const [root, tip, lit, dark] = [thornRoot, thornTip, thornLight, stalkContour].map(forestRgb)
  for (let i = 0; i < body.cover.length; i++) {
    const x = i % w
    const y = (i - x) / w
    const cover = body.cover[i]
    const under = underOf(body.cover, x, y, w, h, dense, kind !== EYE_KIND && Math.abs((x + 0.5) / dense - box.footX) < STALK_R)
    const alpha = cover + under * (1 - cover)
    if (alpha < SEEN) continue
    const facing = Math.max(0, body.nx[i] * toLight.x + body.ny[i] * toLight.y + body.nz[i] * toLight.z)
    const light = (LIGHT_LEAST + (1 - LIGHT_LEAST) * facing) * (isBehind ? BEHIND : 1)
    const horn = smooth((body.along[i] - HORN) / (1 - HORN))
    const gleam = isBehind ? 0 : GLEAM.by * facing ** GLEAM.sharp
    const part = cover / alpha
    const at = i * RGBA
    data[at] = mix(dark.r, mix(mix(root.r, tip.r, horn) * light, lit.r, gleam), part)
    data[at + 1] = mix(dark.g, mix(mix(root.g, tip.g, horn) * light, lit.g, gleam), part)
    data[at + 2] = mix(dark.b, mix(mix(root.b, tip.b, horn) * light, lit.b, gleam), part)
    data[at + 3] = alpha * 255
  }
}
//
// The way to the light in a picture that is drawn turned, or upside down.
//
function lightAt(turn, side) {
  return {
    x: LIGHT.x * Math.cos(turn) + LIGHT.y * Math.sin(turn),
    y: (LIGHT.y * Math.cos(turn) - LIGHT.x * Math.sin(turn)) * side,
    z: LIGHT.z
  }
}
//
// What lies under the thorn at a px: its shade on the bark, its contour off it.
//
function underOf(cover, x, y, w, h, dense, isOnStalk) {
  const coverAt = (px, py) => (px < 0 || py < 0 || px >= w || py >= h ? 0 : cover[py * w + px])
  if (isOnStalk) return SHADE.by * coverAt(Math.round(x - SHADE.x * dense), Math.round(y - SHADE.y * dense))
  return CONTOUR_WAYS.reduce((most, way) => Math.max(most, coverAt(Math.round(x + way.x * CONTOUR * dense), Math.round(y + way.y * CONTOUR * dense))), 0)
}
//
// How far off the stalk's axis its foot begins (the ones round the eye have no stalk).
//
function rootOf(kind) {
  return kind === EYE_KIND ? 0 : STALK_R - FOOT_IN
}
function mix(a, b, share) {
  return a + (b - a) * share
}
function smooth(t) {
  const at = Math.max(0, Math.min(1, t))
  return at * at * (3 - 2 * at)
}
function unit(x, y, z) {
  const size = Math.hypot(x, y, z)
  return { x: x / size, y: y / size, z: z / size }
}
