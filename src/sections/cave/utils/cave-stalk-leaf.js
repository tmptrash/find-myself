import { parseHex } from '../../../utils/helper.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
import * as MeshSink from '../../../utils/mesh-sink.js'
import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { CAVE_CFG } from '../cfg.js'
//
// The leaves of the cave's stalked creatures (the stalk-eye's and the thorn shooter's: the ring at
// the foot, the small ones up the stalk and on the bulb), painted by code after the broad cut-leaved
// plant that grows on the cave's rocks (upC1 in cave-atlas.js): a ragged lobed edge gone yellow, a
// bluish green blade, side veins with the blade bulging between them, a few holes eaten in it, no black
// contour. One sheet a palette (cfg stalkLeaf), baked once per live k, its leaves lying straight, root
// to the left; a leaf is a mesh of it bent along its own line, so it sways and arches as it did.
//
// KINDS: each on a row of its own. `lobes` a side, cut in as deep as `cut` of the width there; `holes`
// as [share along, share out to a side, radius px].
//
const KINDS = [
  { lobes: 5, cut: 0.34, holes: [[0.36, 0.5, 6], [0.58, -0.45, 5], [0.72, 0.35, 3.5]], seed: 11 },
  { lobes: 6, cut: 0.28, holes: [[0.3, -0.5, 5], [0.5, 0.52, 6.5]], seed: 29 },
  { lobes: 3, cut: 0.22, holes: [], seed: 47 }
]
const BROAD_KINDS = 2
const SMALL_KIND = 2
const CELL = { w: 256, h: 112 }
const PAD = 5
const STEPS = 72
const WIDEST = 0.4
const ROOT_W = 0.16
const TIP_POW = 0.8
const STREAKS = 210
const VEIN_BACK = 0.13
const GRAIN_SEED = 6817
const HALF = 0.5
const TAU = Math.PI * 2
const BYTE_MAX = 255
const bakedFor = new WeakMap()
const shade = { r: 0, g: 0, b: 0 }
//
// A leaf's cut on its way to the mesh: its middle, from there to its lit edge, how far along the leaf it is.
//
const cut = { x: 0.1, y: 0.1, nx: 0.1, ny: 0.1, along: 0.1 }

/**
 * Creates a plant's leaves: what they are gathered in before each draw.
 * @param {Object} k - Kaplay instance
 * @param {string} palette - Key of cfg stalkLeaf
 * @param {string} [dryPalette] - The one they wither into (none: they are seen through the dry tone)
 * @returns {Object} Leaves inst
 */
export function create(k, palette, dryPalette) {
  return { k, sprite: sheetOf(k, palette), drySprite: dryPalette ? sheetOf(k, dryPalette) : null, dry: 0, mesh: MeshSink.create(k), tint: { r: BYTE_MAX, g: BYTE_MAX, b: BYTE_MAX } }
}

/**
 * Gathers a leaf bent along a line.
 * @param {Object} inst - Leaves inst
 * @param {Array<{x: number, y: number}>} mid - Its middle line, root first
 * @param {number} wide - How wide it is at its widest (px)
 * @param {number} side - Which side of the line its lit edge is on (1 or -1)
 * @param {number} n - Which leaf of its plant it is: picks its kind
 * @param {number} light - How light it is (0 … 1)
 */
export function addAlong(inst, mid, wide, side, n, light) {
  const last = mid.length - 1
  const row = n % BROAD_KINDS
  dim(inst, light)
  for (let i = 0; i <= last; i++) {
    const a = mid[Math.max(0, i - 1)]
    const b = mid[Math.min(last, i + 1)]
    const long = Math.hypot(b.x - a.x, b.y - a.y) || 1
    cut.x = mid[i].x
    cut.y = mid[i].y
    cut.nx = (b.y - a.y) / long * wide * HALF * side
    cut.ny = -(b.x - a.x) / long * wide * HALF * side
    cut.along = i / last
    addCut(inst, row)
    i > 0 && MeshSink.joinRows(inst.mesh, 2)
  }
}

/**
 * Gathers a small straight leaf.
 * @param {Object} inst - Leaves inst
 * @param {number} x - Its root X
 * @param {number} y - Its root Y
 * @param {number} a - Its way (rad)
 * @param {number} len - Its length
 * @param {number} wide - Its width
 * @param {number} light - How light it is (0 … 1)
 */
export function addStraight(inst, x, y, a, len, wide, light) {
  if (len <= 0) return
  const cos = Math.cos(a)
  const sin = Math.sin(a)
  const side = cos < 0 ? -HALF : HALF
  dim(inst, light)
  cut.nx = sin * wide * side
  cut.ny = -cos * wide * side
  for (let end = 0; end <= 1; end++) {
    cut.x = x + cos * len * end
    cut.y = y + sin * len * end
    cut.along = end
    addCut(inst, SMALL_KIND)
  }
  MeshSink.joinRows(inst.mesh, 2)
}

/**
 * Withers them: from now on they are seen through the dry tone, or go over
 * into their dry sheet (red ones stay red through any tone).
 * @param {Object} inst - Leaves inst
 * @param {{r: number, g: number, b: number}} to - The dry colour
 * @param {number} mix - How far toward it (0 … 1)
 * @param {number} share - How far withered (0 … 1)
 */
export function setDry(inst, to, mix, share) {
  inst.dry = share
  if (inst.drySprite) return
  const { tint } = inst
  const most = Math.max(to.r, to.g, to.b)
  tint.r = BYTE_MAX * (1 + (to.r / most - 1) * mix)
  tint.g = BYTE_MAX * (1 + (to.g / most - 1) * mix)
  tint.b = BYTE_MAX * (1 + (to.b / most - 1) * mix)
}

/**
 * Draws what has been gathered and starts anew.
 * @param {Object} inst - Leaves inst
 */
export function onDraw({ k, sprite, drySprite, dry, mesh }) {
  const withered = drySprite ? dry : 0
  withered < 1 && drawSheet(k, sprite, mesh)
  if (withered > 0) {
    mesh.opacities.fill(withered)
    drawSheet(k, drySprite, mesh)
  }
  MeshSink.clear(mesh)
}
function drawSheet(k, sprite, mesh) {
  const frame = k.getSprite(sprite)?.data?.frames?.[0]
  frame && MeshSink.onDraw(mesh, frame.tex)
}
//
// A palette's sheet, baked once per live k.
//
function sheetOf(k, palette) {
  const sprite = `cave-stalk-leaf-${palette}`
  const baked = bakedFor.get(k) ?? new Set()
  bakedFor.set(k, baked)
  baked.has(palette) || bake(k, sprite, CAVE_CFG.stalkLeaf[palette])
  baked.add(palette)
  return sprite
}
function dim({ tint }, light) {
  shade.r = tint.r * light
  shade.g = tint.g * light
  shade.b = tint.b * light
}
//
// The two edges of the leaf at `cut`.
//
function addCut({ mesh }, row) {
  for (let edge = 0; edge < 2; edge++) {
    const n = MeshSink.addBlank(mesh, shade, 1)
    const out = edge ? -1 : 1
    mesh.pts[n].x = cut.x + cut.nx * out
    mesh.pts[n].y = cut.y + cut.ny * out
    mesh.uv[n].x = (PAD * HALF + cut.along * (CELL.w - PAD)) / CELL.w
    mesh.uv[n].y = ((row + edge) * CELL.h + out) / (CELL.h * KINDS.length)
  }
}
function rgba(hex, alpha) {
  const [r, g, b] = parseHex(hex)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}
function bake(k, sprite, colors) {
  const canvas = document.createElement('canvas')
  canvas.width = CELL.w
  canvas.height = CELL.h * KINDS.length
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  KINDS.forEach((kind, row) => {
    ctx.save()
    ctx.translate(0, CELL.h * (row + HALF))
    paintLeaf(ctx, kind, colors)
    ctx.restore()
  })
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED)
  k.loadSprite(sprite, canvas, { singular: true, filter: 'linear' })
}
//
// One leaf: its blade, what lies on it, its edge, its holes.
//
function paintLeaf(ctx, kind, colors) {
  const rng = createSeededRandom(kind.seed)
  const upper = edgeOf(kind, -1, rng)
  const lower = edgeOf(kind, 1, rng)
  const outline = new Path2D()
  upper.forEach(([x, y], i) => (i ? outline.lineTo(x, y) : outline.moveTo(x, y)))
  lower.toReversed().forEach(([x, y]) => outline.lineTo(x, y))
  outline.closePath()
  ctx.save()
  ctx.clip(outline)
  paintBlade(ctx, colors)
  paintVeins(ctx, kind, colors, rng)
  paintEdge(ctx, outline, colors)
  ctx.restore()
  kind.holes.forEach(hole => paintHole(ctx, hole, colors))
}
//
// A side of its outline, root to tip: a broad belly narrowing to a point, cut in by lobes that
// swell slowly and break off toward the tip.
//
function edgeOf({ lobes, cut }, side, rng) {
  const points = []
  const shift = rng() * HALF
  for (let i = 0; i <= STEPS; i++) {
    const t = i / STEPS
    const at = Math.max(0, t * lobes - shift)
    const swell = 1 - (at % 1) ** 6
    const deep = cut * Math.min(1, t * 4) * (1 - swell * (HALF + HALF * Math.sin((at % 1) * Math.PI)))
    const rough = 1 + (rng() - HALF) * 0.05
    points.push([alongX(t), side * halfAt(t) * (1 - deep) * rough])
  }
  return points
}
function alongX(t) {
  return PAD + t * (CELL.w - PAD * 2)
}
function halfAt(t) {
  const most = CELL.h * HALF - 2
  if (t < WIDEST) return most * (ROOT_W + (1 - ROOT_W) * Math.sin(t / WIDEST * Math.PI * HALF))
  return most * Math.cos((t - WIDEST) / (1 - WIDEST) * Math.PI * HALF) ** TIP_POW
}
//
// Its upper half lit, its lower one in the shade, yellow toward the edge and the tip.
//
function paintBlade(ctx, colors) {
  const most = CELL.h * HALF
  const across = ctx.createLinearGradient(0, -most, 0, most)
  across.addColorStop(0, colors.edge)
  across.addColorStop(0.24, colors.blade)
  across.addColorStop(0.48, colors.deep)
  across.addColorStop(0.52, colors.shade)
  across.addColorStop(0.8, colors.deep)
  across.addColorStop(1, colors.blade)
  ctx.fillStyle = across
  ctx.fillRect(0, -most, CELL.w, most * 2)
  const along = ctx.createLinearGradient(0, 0, CELL.w, 0)
  along.addColorStop(0, rgba(colors.shade, 0.75))
  along.addColorStop(0.3, rgba(colors.shade, 0))
  along.addColorStop(0.65, rgba(colors.edge, 0))
  along.addColorStop(1, rgba(colors.edge, 0.6))
  ctx.fillStyle = along
  ctx.fillRect(0, -most, CELL.w, most * 2)
}
//
// Its side veins, each to the end of a lobe: a soft shadow beside it, the blade's swelling past it, fine
// streaks of the brush the same way; then the midrib.
//
function paintVeins(ctx, { lobes }, colors, rng) {
  ctx.lineCap = 'round'
  for (let i = 0; i < STREAKS; i++) {
    const side = rng() < HALF ? -1 : 1
    const t = rng()
    const from = rng() * HALF
    ctx.strokeStyle = rgba(rng() < HALF ? colors.shade : colors.edge, 0.07 + rng() * 0.13)
    ctx.lineWidth = 0.8 + rng() * 2
    veinLine(ctx, t, side, from, from + 0.2 + rng() * 0.4)
  }
  for (let n = 0; n < lobes * 2; n++) {
    const side = n % 2 ? 1 : -1
    const t = (Math.floor(n / 2) + 0.55 + rng() * 0.25) / lobes
    ctx.strokeStyle = rgba(colors.shade, 0.35)
    ctx.lineWidth = 5
    veinLine(ctx, t + 0.018, side, 0, 0.9)
    ctx.strokeStyle = rgba(colors.edge, 0.3)
    ctx.lineWidth = 6
    veinLine(ctx, t - 0.035, side, 0.15, 0.85)
    ctx.strokeStyle = rgba(colors.vein, 0.75)
    ctx.lineWidth = 1.5
    veinLine(ctx, t, side, 0, 0.92)
  }
  ctx.strokeStyle = rgba(colors.shade, 0.6)
  ctx.lineWidth = 6
  ribLine(ctx, 2.5)
  ctx.strokeStyle = colors.vein
  ctx.lineWidth = 3
  ribLine(ctx, 0)
}
//
// A line from the midrib (`from` 0) out to the edge (`to` 1) that ends `t` along the leaf, bowed toward its tip.
//
function veinLine(ctx, t, side, from, to) {
  const reach = halfAt(Math.max(0, Math.min(1, t)))
  ctx.beginPath()
  for (let i = 0; i <= 8; i++) {
    const out = from + (to - from) * i / 8
    const x = alongX(t - VEIN_BACK * (1 - out ** 1.5))
    const y = side * out * reach
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)
  }
  ctx.stroke()
}
function ribLine(ctx, y) {
  ctx.beginPath()
  ctx.moveTo(0, y)
  ctx.lineTo(alongX(0.94), y * HALF)
  ctx.stroke()
}
//
// Its edge: a wide soft yellowing, then a thin dark line that sets it off from what is behind.
//
function paintEdge(ctx, outline, colors) {
  ;[[13, 0.16], [8, 0.22], [4.5, 0.35]].forEach(([width, alpha]) => {
    ctx.strokeStyle = rgba(colors.edge, alpha)
    ctx.lineWidth = width
    ctx.stroke(outline)
  })
  ctx.strokeStyle = rgba(colors.rim, 0.75)
  ctx.lineWidth = 2.6
  ctx.stroke(outline)
}
function paintHole(ctx, [t, out, r], colors) {
  const x = alongX(t)
  const y = out * halfAt(t)
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(Math.sign(out) * 0.7)
  ctx.beginPath()
  ctx.ellipse(0, 0, r * 1.5, r, 0, 0, TAU)
  ctx.fillStyle = rgba(colors.edge, 0.7)
  ctx.fill()
  ctx.globalCompositeOperation = 'destination-out'
  ctx.beginPath()
  ctx.ellipse(0, 0, r * 1.3, r * 0.8, 0, 0, TAU)
  ctx.fill()
  ctx.restore()
}
