import { createCanvasAtlasBuilder } from '../../../utils/helper.js'
import { fbm2 } from '../../../utils/gradient-noise.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
import { FOREST_PAL, forestRgb } from './forest-palette.js'
import { forgetPicture, lazyPicture, pictureOf } from './forest-picture.js'
import { FOREST_LAYER_GRADE, applyForestLayerGradeToCanvas } from './forest-parallax-grain.js'

//
// The look of the island's flower of many eyes (components/eye-flower.js), painted by
// code once a live k in the manner of the level's paintings: soft tones laid in
// strokes along what grows, a thin warm rim, light from the upper left, the
// level's grain. Straight tiles, bent along the plant's lines as it moves:
// its stalk's and vines' bark (BARK) and its toothed leaves, painted ones laid straight (MIDRIBS);
// and round ones: an eye's ball (BALLS of them), the cup it sits in with the red of its stem
// running up over it, its pupil, and its lid coming down (LIDS places of it, the last one shut). DENSE px of a tile to a world px.
//
const DENSE = 4
const ATLAS = { filter: 'linear', singular: true }
const HALF = 0.5
const GRAIN_SEED = 7411
const SOFT_PX = 1.1
//
// Bark, px of the tile: the round stem lit from its upper edge (LIT of its half
// thickness off the middle), fibres along it, darker joints every JOINT px, each
// a little swollen.
//
const BARK = { stalk: { w: 420, h: 34, seed: 11 }, vine: { w: 420, h: 26, seed: 29 } }
const LIT = -0.35
const FIBRE = { along: 0.03, across: 0.42, strong: 0.3 }
const PATCH = { along: 0.012, across: 0.07, strong: 0.26 }
const JOINT = { every: 58, wide: 7, dark: 0.32, swell: 0.12, uneven: 0.35 }
const RIM_PX = 3
//
// A leaf, px of the tile, and how broad it is for its length, its thorns with it. The painted ones (the stalk-eyes' too, forest-stalk-leaves.js): each one's midrib
// on the sheet from its foot to its tip (px); laid over themselves once more as light, LEAF_LIGHT strongly, as those are.
//
const LEAF = { w: 400, h: 136 }
export const LEAF_BROAD = LEAF.h / LEAF.w
const LEAF_URL = 'forest/compact/eye_leafs.webp'
const LEAF_LIGHT = 0.4
const MIDRIBS = [
  [[413, 573], [365, 533], [300, 500], [235, 480], [170, 473], [105, 482], [37, 512]],
  [[715, 573], [670, 512], [610, 452], [550, 405], [485, 365], [420, 337], [341, 323]],
  [[1747, 573], [1795, 533], [1860, 500], [1925, 482], [1990, 475], [2060, 485], [2131, 512]],
  [[972, 573], [950, 505], [905, 410], [850, 322], [790, 238], [722, 170], [607, 107]],
  [[1187, 573], [1212, 505], [1262, 405], [1325, 310], [1398, 225], [1475, 155], [1562, 99]],
  [[1455, 573], [1500, 512], [1562, 452], [1625, 400], [1690, 362], [1745, 338], [1813, 324]]
]
const RIB_STEPS = 40
const CORNERS = 4
//
// An eye's ball, px of the tile across, and what is laid over it. The cup and the
// red run off its left edge, where its stem comes: BLUSH how far they go over it.
//
const BALLS = 3
const BALL = 104
const BALL_RIM = 0.075
const LIGHT = { x: -0.42, y: -0.55, z: 0.72 }
const BLUSH = { from: -0.98, to: -0.15, strong: 0.62 }
const CUP = { edge: -0.7, teeth: 5, tooth: 0.2 }
const THREADS = { count: 9, reach: 1.15, spread: 1.9, wide: 1.7, wander: 0.5, steps: 14 }
//
// A lid goes round the ball as a skin does, its edge `edge` of the ball's half wide.
//
export const LIDS = 7
const LID = { edge: 0.11, seed: 131 }
const PUPIL = { size: 56, dark: 0.7, glint: { x: -0.3, y: -0.34, r: 0.17 } }
const lookByK = new WeakMap()
const leafPicture = lazyPicture(LEAF_URL)

/**
 * Makes the flower's tiles, all of one atlas, once a live k. Each k cuts leaves of its own: the atlas empties
 * what it is made of, and a second engine waiting here (a phone turned while loading) was left with nothing.
 * @param {Object} k - Kaplay instance
 */
export async function load(k) {
  if (lookByK.has(k)) return
  const sheet = await pictureOf(leafPicture)
  if (!sheet || lookByK.has(k)) return
  lookByK.set(k, bakeLook(k, straighten(sheet)))
  forgetPicture(leafPicture)
}

/**
 * The flower's tiles.
 * @param {Object} k - Kaplay instance
 * @returns {{stalk: Object, vine: Object, leaves: Object[], balls: Object[], cup: Object, pupil: Object, lids: Object[]}} Its tiles
 *   (createCanvasAtlasBuilder's); undefined before load() is done
 */
export function lookOf(k) {
  return lookByK.get(k)
}

/**
 * How broad a leaf's or a bark's tile is drawn for what it shows to be so broad:
 * the soft edge round it is in it.
 * @param {number} w - World px
 * @returns {number} World px
 */
export function stripWide(w) {
  return w + SOFT_PX * 2 / DENSE
}

function bakeLook(k, leaves) {
  const tones = paintTones()
  const atlas = createCanvasAtlasBuilder(null, ATLAS)
  let seed = GRAIN_SEED
  const bake = canvas => {
    applyForestLayerGradeToCanvas(canvas, FOREST_LAYER_GRADE.material, seed++)
    return atlas.register(canvas)
  }
  const look = {
    stalk: bake(paintBark(BARK.stalk, tones)),
    vine: bake(paintBark(BARK.vine, tones)),
    leaves: leaves.map(bake),
    balls: Array.from({ length: BALLS }, (_, i) => bake(paintBall(i, tones))),
    cup: bake(paintCup(tones)),
    pupil: bake(paintPupil(tones)),
    lids: Array.from({ length: LIDS }, (_, i) => bake(paintLid((i + 1) / LIDS, tones)))
  }
  atlas.build(k)
  return look
}
function paintTones() {
  return Object.fromEntries(Object.entries(FOREST_PAL.forestEyeFlowerPaint).map(([name, hex]) => [name, forestRgb(hex)]))
}
//
// A canvas painted px by px: `tone(x, y, out)` fills in a px's colour and returns
// its opacity (0 … 1).
//
function painted(w, h, tone) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const picture = ctx.createImageData(w, h)
  const out = { r: 0, g: 0, b: 0 }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const alpha = Math.max(0, Math.min(1, tone(x + HALF, y + HALF, out)))
      const at = (y * w + x) * 4
      picture.data[at] = out.r
      picture.data[at + 1] = out.g
      picture.data[at + 2] = out.b
      picture.data[at + 3] = alpha * 255
    }
  }
  ctx.putImageData(picture, 0, 0)
  return canvas
}
//
// Bark: `v` -1 (its upper edge) … 1.
//
function paintBark({ w, h, seed }, tones) {
  const row = [tones.barkDark, tones.bark, tones.barkLight, tones.barkPale]
  return painted(w, h, (x, y, out) => {
    const at = x / JOINT.every + JOINT.uneven * fbm2(x * PATCH.along, 0, seed + 5, 2)
    const near = Math.abs(at - Math.round(at)) * JOINT.every / JOINT.wide
    const joint = Math.exp(-near * near)
    const half = (h * HALF - SOFT_PX) * (1 - JOINT.swell * (1 - joint))
    const off = y - h * HALF
    const v = off / half
    const round = Math.sqrt(Math.max(0, 1 - (v - LIT) * (v - LIT) * HALF))
    const lit = round * 1.15 - 0.42 - Math.max(0, v) * 0.42 +
      FIBRE.strong * fbm2(x * FIBRE.along, y * FIBRE.across, seed, 3) +
      PATCH.strong * fbm2(x * PATCH.along, y * PATCH.across, seed + 1, 2) - joint * JOINT.dark
    toneOf(row, lit, out)
    const inside = half - Math.abs(off)
    blend(out, tones.barkRim, soft((RIM_PX - inside) / RIM_PX))
    return inside / SOFT_PX + HALF
  })
}
//
// The painted leaves cut out of their sheet and laid straight along x, their tips to the right, their upper edges up. A leaf leaning left is turned over.
//
function straighten(sheet) {
  const { width, height } = sheet
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(sheet, 0, 0)
  ctx.globalCompositeOperation = 'screen'
  ctx.globalAlpha = LEAF_LIGHT
  ctx.drawImage(sheet, 0, 0)
  const source = ctx.getImageData(0, 0, width, height)
  canvas.width = 0
  return MIDRIBS.map(rib => straightLeaf(source, rib))
}
function straightLeaf(source, rib) {
  const { w, h } = LEAF
  const line = alongRib(rib, w)
  const side = Math.sign(rib.at(-1)[0] - rib[0][0])
  return painted(w, h, (x, y, out) => {
    const { x: px, y: py, dx, dy, scale } = line[Math.floor(x)]
    const off = (y - h * HALF) * scale * side
    return sampleInto(source, px - dy * off, py + dx * off, out)
  })
}
//
// `count` spots at even distances along a smooth line through the points, the way it goes at each and how many px of the sheet are one of the tile.
//
function alongRib(rib, count) {
  const fine = []
  for (let i = 0; i < rib.length - 1; i++) {
    const [p0, p1, p2, p3] = [rib[i - 1] ?? rib[i], rib[i], rib[i + 1], rib[i + 2] ?? rib[i + 1]]
    for (let s = 0; s < RIB_STEPS; s++) fine.push([0, 1].map(axis => smoothAt(p0[axis], p1[axis], p2[axis], p3[axis], s / RIB_STEPS)))
  }
  fine.push(rib.at(-1))
  const far = [0]
  for (let i = 1; i < fine.length; i++) far.push(far[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]))
  const scale = far.at(-1) / count
  let i = 1
  return Array.from({ length: count }, (_, n) => {
    const at = (n + HALF) * scale
    while (i < fine.length - 1 && far[i] < at) i++
    const [x1, y1] = fine[i - 1]
    const [x2, y2] = fine[i]
    const long = far[i] - far[i - 1]
    const u = (at - far[i - 1]) / long
    return { x: x1 + (x2 - x1) * u, y: y1 + (y2 - y1) * u, dx: (x2 - x1) / long, dy: (y2 - y1) / long, scale }
  })
}
function smoothAt(a, b, c, d, t) {
  return HALF * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)
}
//
// The sheet's colour between its px, weighed by their opacity; returns the opacity there.
//
function sampleInto({ data, width, height }, x, y, out) {
  const x0 = Math.floor(x - HALF)
  const y0 = Math.floor(y - HALF)
  const fx = x - HALF - x0
  const fy = y - HALF - y0
  let r = 0
  let g = 0
  let b = 0
  let alpha = 0
  for (let c = 0; c < CORNERS; c++) {
    const px = x0 + (c & 1)
    const py = y0 + (c >> 1)
    if (px < 0 || py < 0 || px >= width || py >= height) continue
    const i = (py * width + px) * CORNERS
    const share = (c & 1 ? fx : 1 - fx) * (c >> 1 ? fy : 1 - fy) * data[i + 3] / 255
    r += data[i] * share
    g += data[i + 1] * share
    b += data[i + 2] * share
    alpha += share
  }
  out.r = alpha ? r / alpha : 0
  out.g = alpha ? g / alpha : 0
  out.b = alpha ? b / alpha : 0
  return alpha
}
//
// An eye's ball: painted as a round thing, in slightly uneven strokes.
//
function paintBall(i, tones) {
  const row = [tones.whiteDeep, tones.whiteShade, tones.white, tones.whiteLit]
  const r = BALL * HALF - SOFT_PX
  return painted(BALL, BALL, (px, py, out) => {
    const x = (px - BALL * HALF) / r * (1 + BALL_RIM)
    const y = (py - BALL * HALF) / r * (1 + BALL_RIM)
    const d = Math.hypot(x, y)
    const z = Math.sqrt(Math.max(0, 1 - Math.min(1, d) ** 2))
    const facing = x * LIGHT.x + y * LIGHT.y + z * LIGHT.z
    const strokes = 0.12 * fbm2(px * 0.05 + py * 0.02, py * 0.16, 71 + i, 3)
    toneOf(row, 0.36 + facing * 0.62 + strokes, out)
    blend(out, tones.eyeRim, soft((d - 1 + BALL_RIM) / BALL_RIM))
    return (1 + BALL_RIM - d) * r / SOFT_PX / (1 + BALL_RIM) + HALF
  })
}
//
// The lid of the skin the stem is of, `shut` of the way down over the ball.
//
function paintLid(shut, tones) {
  const row = [tones.barkDark, tones.bark, tones.barkLight, tones.barkPale]
  const r = BALL * HALF - SOFT_PX
  return painted(BALL, BALL, (px, py, out) => {
    const x = (px - BALL * HALF) / r * (1 + BALL_RIM)
    const y = (py - BALL * HALF) / r * (1 + BALL_RIM)
    const d = Math.hypot(x, y)
    const wide = Math.sqrt(Math.max(0, (1 + BALL_RIM) ** 2 - x * x))
    const over = (shut * 2 - 1) * wide - y
    const z = Math.sqrt(Math.max(0, 1 - Math.min(1, d) ** 2))
    const strokes = 0.2 * fbm2(px * 0.05, py * 0.14, LID.seed, 3)
    toneOf(row, 0.2 + (x * LIGHT.x + y * LIGHT.y + z * LIGHT.z) * 0.6 + strokes, out)
    blend(out, tones.barkRim, Math.max(soft((d - 1 + BALL_RIM) / BALL_RIM), 1 - soft(over / LID.edge)))
    const inside = Math.min(over, 1 + BALL_RIM - d)
    return inside * r / SOFT_PX / (1 + BALL_RIM) + HALF
  })
}
//
// What the stem leaves on the ball, coming from the left: a blush, a few red threads
// and the toothed cup over it.
//
function paintCup(tones) {
  const r = BALL * HALF - SOFT_PX
  const canvas = painted(BALL, BALL, (px, py, out) => {
    const x = (px - BALL * HALF) / r * (1 + BALL_RIM)
    const y = (py - BALL * HALF) / r * (1 + BALL_RIM)
    const d = Math.hypot(x, y)
    Object.assign(out, tones.blush)
    return d > 1 ? 0 : soft((BLUSH.to - x) / (BLUSH.to - BLUSH.from)) * BLUSH.strong
  })
  const ctx = canvas.getContext('2d')
  ctx.save()
  ctx.translate(BALL * HALF, BALL * HALF)
  ctx.scale(r / (1 + BALL_RIM), r / (1 + BALL_RIM))
  paintThreads(ctx, tones)
  paintTeeth(ctx, tones, r)
  ctx.restore()
  return canvas
}
function paintThreads(ctx, tones) {
  const rng = createSeededRandom(LEAF.seed)
  ctx.lineCap = 'round'
  for (let i = 0; i < THREADS.count; i++) {
    let turn = ((i + rng()) / THREADS.count - HALF) * THREADS.spread
    let x = -0.95
    let y = 0
    const long = THREADS.reach * (HALF + rng() * HALF)
    for (let n = 0; n < THREADS.steps; n++) {
      const u = n / THREADS.steps
      const [fromX, fromY] = [x, y]
      x += Math.cos(turn) * long / THREADS.steps
      y += Math.sin(turn) * long / THREADS.steps
      turn += (rng() - HALF) * THREADS.wander
      if (Math.hypot(x, y) > 0.9 && n > 2) break
      ctx.strokeStyle = cssOf(tones.thread, 0.6 * (1 - u))
      ctx.lineWidth = THREADS.wide * (1 - u * HALF) / (BALL * HALF)
      ctx.beginPath()
      ctx.moveTo(fromX, fromY)
      ctx.lineTo(x, y)
      ctx.stroke()
    }
  }
}
function paintTeeth(ctx, tones, r) {
  const top = Math.sqrt(1 - CUP.edge * CUP.edge)
  ctx.beginPath()
  ctx.moveTo(CUP.edge, -top)
  for (let i = 0; i < CUP.teeth; i++) {
    const [a, b] = [i, i + 1].map(n => -top + 2 * top * n / CUP.teeth)
    const middle = 1 - Math.abs(i - (CUP.teeth - 1) * HALF) / CUP.teeth
    ctx.quadraticCurveTo(CUP.edge + CUP.tooth * middle * HALF, a, CUP.edge + CUP.tooth * middle, (a + b) * HALF)
    ctx.quadraticCurveTo(CUP.edge + CUP.tooth * middle * HALF, b, CUP.edge, b)
  }
  ctx.arc(0, 0, 1 + BALL_RIM * HALF, Math.PI - Math.acos(-CUP.edge), Math.PI + Math.acos(-CUP.edge))
  ctx.closePath()
  const light = ctx.createLinearGradient(0, -top, 0, top)
  light.addColorStop(0, cssOf(tones.barkLight, 1))
  light.addColorStop(HALF, cssOf(tones.bark, 1))
  light.addColorStop(1, cssOf(tones.barkDark, 1))
  ctx.fillStyle = light
  ctx.fill()
  ctx.strokeStyle = cssOf(tones.barkRim, 1)
  ctx.lineWidth = RIM_PX / r
  ctx.lineJoin = 'round'
  ctx.stroke()
}
//
// The pupil: a dark middle in a narrow warm ring, a glint on it.
//
function paintPupil(tones) {
  const { size, dark, glint } = PUPIL
  const r = size * HALF - SOFT_PX
  return painted(size, size, (px, py, out) => {
    const x = (px - size * HALF) / r
    const y = (py - size * HALF) / r
    const d = Math.hypot(x, y)
    const ray = 0.25 * fbm2(Math.cos(Math.atan2(y, x)) * 3, Math.sin(Math.atan2(y, x)) * 3 + d, 91, 2)
    toneOf([tones.irisDark, tones.iris, tones.irisLight], 0.45 - y * 0.25 + x * 0.12 + ray, out)
    blend(out, tones.pupil, 1 - soft((d - dark) / 0.12))
    blend(out, tones.irisDark, soft((d - 0.86) / 0.1))
    blend(out, tones.whiteLit, 1 - soft((Math.hypot(x - glint.x, y - glint.y) - glint.r) / 0.08))
    return (1 - d) * r / SOFT_PX + HALF
  })
}
//
// A tone of a row from dark to light, 0 … 1.
//
function toneOf(row, lit, out) {
  const at = Math.max(0, Math.min(1, lit)) * (row.length - 1)
  const i = Math.min(row.length - 2, Math.floor(at))
  Object.assign(out, row[i])
  blend(out, row[i + 1], at - i)
}
function blend(out, to, share) {
  out.r += (to.r - out.r) * share
  out.g += (to.g - out.g) * share
  out.b += (to.b - out.b) * share
}
function soft(u) {
  const v = Math.max(0, Math.min(1, u))
  return v * v * (3 - 2 * v)
}
function cssOf({ r, g, b }, alpha) {
  return `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${alpha})`
}
