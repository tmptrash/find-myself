import { CFG } from '../../../cfg.js'
import * as Branch from '../../../utils/loader-branch.js'
import * as Ink from '../../../utils/loader-ink.js'
import * as Growth from '../../../utils/root-growth.js'
import * as HangingRoot from '../../../utils/hanging-root.js'
import * as Path from '../../../utils/root-path.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
import { CAVE_CFG } from '../../cave/cfg.js'
import { loadPictureCopy } from './forest-picture.js'
import { PLAN } from './forest-loader-branch.js'
//
// The forest look of the Yes / No dialog (components/confirm-dialog.js), put
// together of the level's own painting: planks (assets/forest/dialog.png) in a
// frame of living branches with their bark, moss, leaves and blossom (the
// pieces of the loader's branch: forest-loader-branch.js), hung on two roots,
// the very ones the level's stalk-eyes have in the soil; its answers are bits
// of plank, its cross two twigs. All sizes are the dialog's design px: the
// caller scales the context.
//
const PLANKS_URL = 'forest/compact/dialog.webp'
const KIT_URL = 'forest/compact/loader_kit.webp'
//
// The planks on their picture (px).
//
const PLANKS = { x: 32, y: 251, w: 1472, h: 558 }
const COLORS = CFG.visual.colors.palette.confirmDialog
const TAU = Math.PI * 2
const HALF = 0.5
//
// A branch: its bark laid BARK_TALL px of the sheet high, a dark contour
// CONTOUR px wide round it; it wanders WANDER px off its line in long waves,
// one every WAVE px, with smaller ones RIPPLE times as often on them.
//
const BARK_TALL = PLAN.bark.tall
const CONTOUR = 2
const WANDER = 2.6
const WAVE = 190
const RIPPLE = 2.3
//
// The frame: branches FRAME_W px thick lying on the planks' edges, the two
// upright ones under the two lying ones, all running FRAME_OUT px past the
// corners, each sawn off: its end shows its rings (END_SQUASH: seen aslant),
// and nothing of the branch is past that cut (END_TRIM points of its line).
// They cast a soft shade on the planks, SHADE_STEPS layers each SHADE_GROW
// px wider.
//
const FRAME_W = 19
const FRAME_OUT = 17
const FRAME_IN = 3
const END_SQUASH = 0.55
const END_TRIM = Math.round(FRAME_W * (1 - END_SQUASH) / 2 / Ink.STEP)
const END_RINGS = [0.62, 0.28]
const RING_LINE = 1.1
const SHADE_STEPS = 6
const SHADE_GROW = 5
const SHADE_ALPHA = 0.1
const WOOD_SHADE = 0.5
//
// What grows on the frame: on its side (0 the top, 1 the bottom, 2 the left, 3
// the right), at a share of its length, the piece (`off` px of the sheet out
// of its middle, turned by `spin`), GROWN times the sheet's size.
//
const GROWN = 0.4
const TOP = 0
const BOTTOM = 1
const LEFT = 2
const RIGHT = 3
const GROWTH = [
  { side: LEFT, at: 0.3, piece: 'leaf9', off: -14 },
  { side: RIGHT, at: 0.62, piece: 'leaf3', off: 14 },
  { side: TOP, at: 0.055, piece: 'leaf6', off: 12, spin: -0.35 },
  { side: TOP, at: 0.075, piece: 'moss6', off: 6 },
  { side: TOP, at: 0.045, piece: 'flower1', off: -6 },
  { side: TOP, at: 0.42, piece: 'leaf10', off: 13 },
  { side: TOP, at: 0.7, piece: 'bud3', off: 14 },
  { side: TOP, at: 0.96, piece: 'moss3', off: 4 },
  { side: BOTTOM, at: 0.035, piece: 'moss0', off: 2 },
  { side: BOTTOM, at: 0.3, piece: 'leaf1', off: -12 },
  { side: BOTTOM, at: 0.62, piece: 'bud0', off: -13 },
  { side: BOTTOM, at: 0.9, piece: 'moss6', off: -2 },
  { side: BOTTOM, at: 0.965, piece: 'leaf5', off: 10, spin: 0.4 },
  { side: BOTTOM, at: 0.945, piece: 'flower3', off: 0 }
]
//
// A root it hangs on (paintRoot): a line (utils/hanging-root.js) ROOT_W px
// thick at its top and at its end, with side roots (ROOT_LIMBS), none nearer
// its picture's sides than ROOT_EDGE px nor in its last ROOT_BARE px, behind
// the frame.
//
const ROOT_INKS = CAVE_CFG.soilRoot
const ROOT_W = [16, 11]
const ROOT_LIMBS = { from: 24, gap: 34, odds: [0.05, 0.5], reach: 0.62, droop: 0.3 }
const ROOT_EDGE = 6
const ROOT_BARE = 26
//
// Its end winds on round the frame's top branch as a climbing root does
// (paintHold), away from the board's corner: HOLD.turns times over it, from
// HOLD.w[0] px thick down to HOLD.w[1], the turns HOLD.apart[0] px from each
// other at first and HOLD.apart[1] at the end, each leaning HOLD.lean of that on its way,
// HOLD.out px past the branch either side, bulging HOLD.bow px, none like another
// (HOLD.vary px). From under the last one its tip hangs HOLD.tip px over the
// planks, thinning into a hair, a rootlet or two on it.
//
const HOLD = { turns: 5, w: [10, 4.8], apart: [10, 19], lean: 0.5, out: 1.6, bow: 1.6, vary: 1.1, tip: 34 }
const HOLD_LIMBS = { from: 7, gap: 5, odds: [0, 0.3], reach: 0.55, droop: 0.4 }
//
// An answer: a bit of plank cut from PLANK_BITS of the picture, its corners
// round (TAG_R), its edge uneven by TAG_UNEVEN px, a point every TAG_STEP px;
// lit along its top, shaded along its bottom (BEVEL px).
//
const PLANK_BITS = [{ x: 330, y: 470 }, { x: 760, y: 655 }]
const PLANK_BIT = { w: 390, h: 140 }
const TAG_R = 15
const TAG_UNEVEN = 1.3
const TAG_STEP = 11
const TAG_CONTOUR = 3
const BEVEL = 5
const BEVEL_ALPHA = 0.4
const TAG_TINT = 0.55
const TAG_SELECTED_TINT = 0.72
const TAG_GROWTH = [
  { x: 4, y: 3, piece: 'leaf11', size: 0.36, spin: -2.2 },
  { x: 7, y: 0, piece: 'leaf10', size: 0.34, spin: -0.5 },
  { x: 2, y: 4, piece: 'flower0', size: 0.28, spin: 0 }
]
//
// The cross: two twigs TWIG_W px thick, each reaching TWIG_ARM px from its
// middle, a leaf on the end of one.
//
const TWIG_W = 7
const TWIG_ARM = 12
const TWIG_LEAF = { piece: 'leaf11', size: 0.2, spin: 0.5 }
const TWIG_HOVER_TINT = 0.45
const BARK_FROM = [120, 760, 1500, 2100]
let loading = null
let planks = null
let kit = null

/**
 * Loads the pictures the dialog is put together of (once a page).
 * @returns {Promise<void>} Resolves once they are in (or have failed: plain wood is painted then)
 */
export function load() {
  loading ??= Promise.all([loadPictureCopy(PLANKS_URL), loadPictureCopy(KIT_URL)]).then(keepPictures)
  return loading
}

/**
 * Paints the board: planks in their frame of branches.
 * @param {CanvasRenderingContext2D} ctx - Context, the board's top left corner at its origin
 * @param {number} w - Board width
 * @param {number} h - Board height
 * @param {Array<number>} hangsAt - X where each root it hangs on comes to its top
 * @param {number} seed - Seed of its unevenness
 */
export function paintBoard(ctx, w, h, hangsAt, seed) {
  const rng = createSeededRandom(seed)
  paintPlanks(ctx, PLANKS, 0, 0, w, h, COLORS.wood, WOOD_SHADE)
  const near = FRAME_IN
  const sides = [
    lineOf(-FRAME_OUT, near, w + FRAME_OUT, near, WANDER, rng),
    lineOf(-FRAME_OUT, h - near, w + FRAME_OUT, h - near, WANDER, rng),
    lineOf(near, -FRAME_OUT, near, h + FRAME_OUT, WANDER, rng),
    lineOf(w - near, -FRAME_OUT, w - near, h + FRAME_OUT, WANDER, rng)
  ]
  paintShade(ctx, sides, w, h)
  for (const side of [LEFT, RIGHT, TOP, BOTTOM]) paintBranch(ctx, sides[side], FRAME_W, BARK_FROM[side], true)
  hangsAt.forEach(x => paintHold(ctx, sides[TOP], x, Math.sign(w * HALF - x), rng))
  GROWTH.forEach(({ side, at, piece, off, spin }) => grow(ctx, sides[side][Math.round((sides[side].length - 1) * at)], piece, GROWN, off, spin))
}

/**
 * Paints a root the board hangs on, down the middle of its picture.
 * @param {CanvasRenderingContext2D} ctx - Context
 * @param {number} w - The picture's width
 * @param {number} h - Its height: the root's length
 * @param {number} seed - Seed of its way and its side roots
 */
export function paintRoot(ctx, w, h, seed) {
  const rng = createSeededRandom(seed)
  const inPicture = (x, y) => x > ROOT_EDGE && x < w - ROOT_EDGE && y < h
  const line = HangingRoot.line(rng, { mid: w * HALF, y1: 0, y2: h, soil: inPicture, from: ROOT_W[0], to: ROOT_W[1] })
  const taken = Path.crowd()
  Path.take(taken, line)
  const limbs = Growth.sprout(rng, line, (x, y) => inPicture(x, y) && y < h - ROOT_BARE, ROOT_LIMBS, taken)
  Growth.paint(ctx, { lines: [line], limbs, necks: [] }, ROOT_INKS, 0, 0)
}

/**
 * Paints an answer without its label: a bit of plank, the chosen one golden
 * with leaves and a flower on its corner.
 * @param {CanvasRenderingContext2D} ctx - Context, the tag's top left corner at its origin
 * @param {number} w - Tag width
 * @param {number} h - Tag height
 * @param {boolean} selected - It is the chosen one
 * @param {number} seed - Seed of its edge and its bit of plank
 */
export function paintTag(ctx, w, h, selected, seed) {
  const outline = tagPath(w, h, createSeededRandom(seed))
  ctx.save()
  ctx.clip(outline)
  const bit = { ...PLANK_BITS[seed % PLANK_BITS.length], ...PLANK_BIT }
  paintPlanks(ctx, bit, 0, 0, w, h, selected ? COLORS.tagSelected : COLORS.tag, selected ? TAG_SELECTED_TINT : TAG_TINT)
  paintBevel(ctx, outline, BEVEL, COLORS.woodLight)
  paintBevel(ctx, outline, -BEVEL, COLORS.contour)
  ctx.restore()
  ctx.strokeStyle = COLORS.contour
  ctx.lineWidth = TAG_CONTOUR
  ctx.lineJoin = 'round'
  ctx.stroke(outline)
  selected && TAG_GROWTH.forEach(({ x, y, piece, size, spin }) => grow(ctx, { x, y, tx: 1, ty: 0 }, piece, size, 0, spin))
}

/**
 * Paints the cross that closes the board: two twigs, golden under the cursor.
 * @param {CanvasRenderingContext2D} ctx - Context, the cross's middle at its origin
 * @param {boolean} hovered - The cursor is on it
 * @param {number} seed - Seed of its twigs' way
 */
export function paintCross(ctx, hovered, seed) {
  const rng = createSeededRandom(seed)
  const twigs = [
    lineOf(TWIG_ARM, -TWIG_ARM, -TWIG_ARM, TWIG_ARM, 1, rng),
    lineOf(-TWIG_ARM, -TWIG_ARM, TWIG_ARM, TWIG_ARM, 1, rng)
  ]
  twigs.forEach((twig, i) => {
    paintBranch(ctx, twig, TWIG_W, BARK_FROM[i], false)
    if (!hovered) return
    ctx.globalAlpha = TWIG_HOVER_TINT
    Ink.band(ctx, twig, TWIG_W, TWIG_W, COLORS.tagSelected)
    ctx.globalAlpha = 1
  })
  grow(ctx, twigs[0][0], TWIG_LEAF.piece, TWIG_LEAF.size, 0, TWIG_LEAF.spin)
}
function keepPictures([boardCopy, kitCopy]) {
  planks = boardCopy && Branch.kitOf(boardCopy.img, boardCopy.compact)
  kit = kitCopy && Branch.kitOf(kitCopy.img, kitCopy.compact)
}
//
// A rect of the planks' picture, its tone pulled toward `color` by `share`;
// with no picture that colour alone.
//
function paintPlanks(ctx, from, x, y, w, h, color, share) {
  ctx.save()
  if (planks) {
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(planks.img, (from.x - planks.x) * planks.share, (from.y - planks.y) * planks.share, from.w * planks.share, from.h * planks.share, x, y, w, h)
    ctx.globalCompositeOperation = 'source-atop'
    ctx.globalAlpha = share
  }
  ctx.fillStyle = color
  ctx.fillRect(x, y, w, h)
  ctx.restore()
}
//
// The frame's soft shade on the planks: on them only, never past their edge.
//
function paintShade(ctx, sides, w, h) {
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, w, h)
  ctx.clip()
  ctx.globalAlpha = SHADE_ALPHA
  for (let i = 1; i <= SHADE_STEPS; i++) {
    sides.forEach(side => Ink.band(ctx, side, FRAME_W + SHADE_GROW * i, FRAME_W + SHADE_GROW * i, COLORS.contour))
  }
  ctx.restore()
}
//
// A branch along its line: its dark contour, plain wood, its bark over it;
// sawn: both its ends show their rings.
//
function paintBranch(ctx, line, w, from, sawn) {
  const wood = sawn ? line.slice(END_TRIM, -END_TRIM) : line
  Ink.band(ctx, wood, w + CONTOUR * 2, w + CONTOUR * 2, COLORS.contour)
  Ink.band(ctx, wood, w, w, COLORS.bark)
  kit && Branch.layBark(PLAN, kit, ctx, wood, w / BARK_TALL, from)
  if (!sawn) return
  paintEnd(ctx, line[0], w)
  paintEnd(ctx, line[line.length - 1], w)
}
//
// A branch's sawn end: its contour, the pale wood, its rings.
//
function paintEnd(ctx, { x, y, tx, ty }, w) {
  const r = w * HALF
  ctx.save()
  ctx.transform(tx, ty, -ty, tx, x, y)
  fillOval(ctx, r + CONTOUR, CONTOUR, COLORS.contour)
  fillOval(ctx, r, 0, COLORS.woodLight)
  ctx.strokeStyle = COLORS.bark
  ctx.lineWidth = RING_LINE
  END_RINGS.forEach(share => {
    traceOval(ctx, r * share, 0)
    ctx.stroke()
  })
  ctx.restore()
}
function fillOval(ctx, r, rim, color) {
  traceOval(ctx, r, rim)
  ctx.fillStyle = color
  ctx.fill()
}
//
// An end's oval, a rim round it as wide everywhere.
//
function traceOval(ctx, r, rim) {
  ctx.beginPath()
  ctx.ellipse(0, 0, (r - rim) * END_SQUASH + rim, r, 0, 0, TAU)
}
//
// A root's end wound round the frame's top branch from `x` on, `way` along it
// (see HOLD), each turn laid over the one before; its tip first, under them.
//
function paintHold(ctx, branch, x, way, rng) {
  const vary = () => (rng() * 2 - 1) * HOLD.vary
  const reach = FRAME_W * HALF + HOLD.out
  const turns = []
  for (let i = 0, at = x; i < HOLD.turns; i++) {
    const share = i / (HOLD.turns - 1)
    const apart = HOLD.apart[0] + (HOLD.apart[1] - HOLD.apart[0]) * share
    const lean = apart * HOLD.lean * HALF * way
    const { y } = pointAtX(branch, at)
    const points = [[at - lean + vary(), y - reach], [at + HOLD.bow * way, y + vary()], [at + lean + vary(), y + reach]]
    turns.push({ points, w: HOLD.w[0] + (HOLD.w[1] - HOLD.w[0]) * share })
    at += (apart + vary()) * way
  }
  const last = turns[HOLD.turns - 1]
  const [fromX, fromY] = last.points[2]
  const open = () => true
  const tip = HangingRoot.tail(rng, { mid: fromX, y1: fromY - HOLD.out, y2: fromY + HOLD.tip, soil: open, from: last.w })
  const taken = Path.crowd()
  Path.take(taken, tip)
  Growth.paint(ctx, { lines: [tip], limbs: Growth.sprout(rng, tip, open, HOLD_LIMBS, taken), necks: [] }, ROOT_INKS, 0, 0)
  turns.forEach(({ points, w }) => {
    const line = throughPoints(points)
    Path.measure(line)
    line.forEach(p => (p.w = w))
    Growth.paint(ctx, { lines: [line], limbs: [], necks: [] }, ROOT_INKS, 0, 0)
  })
}
function grow(ctx, at, piece, size, off = 0, spin = 0) {
  kit && Branch.setPiece(PLAN, kit, ctx, at, piece, size, off, spin)
}
//
// A line between two points for a branch (loader-ink.js), wandering up to
// `wander` px off the straight way, RIPPLE times as often again by half of it.
//
function lineOf(x1, y1, x2, y2, wander, rng) {
  const long = Math.hypot(x2 - x1, y2 - y1)
  const count = Math.max(1, Math.round(long / Ink.STEP))
  const tx = (x2 - x1) / long
  const ty = (y2 - y1) / long
  const phase = rng() * TAU
  const pts = []
  for (let i = 0; i <= count; i++) {
    const s = i / count * long
    const off = wander * (Math.sin(s / WAVE * TAU + phase) + Math.sin(s / WAVE * TAU * RIPPLE + phase * 2) * HALF)
    pts.push({ x: x1 + tx * s - ty * off, y: y1 + ty * s + tx * off })
  }
  return laid(pts)
}
//
// A smooth line through a few points ([x, y]) for a branch.
//
function throughPoints(points) {
  const pts = []
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b, c, d] = [points[Math.max(0, i - 1)], points[i], points[i + 1], points[Math.min(points.length - 1, i + 2)]]
    const count = Math.max(2, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / Ink.STEP))
    for (let n = i ? 1 : 0; n <= count; n++) pts.push({ x: bent(a[0], b[0], c[0], d[0], n / count), y: bent(a[1], b[1], c[1], d[1], n / count) })
  }
  return laid(pts)
}
//
// Between b and c on a smooth curve through a, b, c, d.
//
function bent(a, b, c, d, u) {
  return b + HALF * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)))
}
function laid(pts) {
  return pts.map((p, i) => withWay(p, pts[Math.max(0, i - 1)], pts[Math.min(pts.length - 1, i + 1)]))
}
function withWay({ x, y }, a, b) {
  const long = Math.hypot(b.x - a.x, b.y - a.y)
  const tx = (b.x - a.x) / long
  const ty = (b.y - a.y) / long
  return { x, y, tx, ty, nx: ty, ny: -tx }
}
function pointAtX(line, x) {
  return line.find(p => p.x >= x) ?? line[line.length - 1]
}
//
// The outline moved down (`by` px; up when negative) leaves a strip along
// its top (its bottom) uncovered: that strip, lit or shaded.
//
function paintBevel(ctx, outline, by, color) {
  const strip = new Path2D(outline)
  strip.addPath(outline, new DOMMatrix([1, 0, 0, 1, 0, by]))
  ctx.save()
  ctx.globalAlpha = BEVEL_ALPHA
  ctx.fillStyle = color
  ctx.fill(strip, 'evenodd')
  ctx.restore()
}
//
// A tag's outline: a rect with round corners, its points each a little off,
// joined smoothly.
//
function tagPath(w, h, rng) {
  const pts = []
  const corners = [[w - TAG_R, TAG_R, -1], [w - TAG_R, h - TAG_R, 0], [TAG_R, h - TAG_R, 1], [TAG_R, TAG_R, 2]]
  corners.forEach(([cx, cy, quarter], i) => {
    for (let n = 0; n <= 2; n++) {
      const a = (quarter + n * HALF) * Math.PI * HALF
      pts.push({ x: cx + Math.cos(a) * TAG_R, y: cy + Math.sin(a) * TAG_R })
    }
    const long = i % 2 === 0 ? h - TAG_R * 2 : w - TAG_R * 2
    const count = Math.floor(long / TAG_STEP)
    const from = pts[pts.length - 1]
    const [dx, dy] = [[0, 1], [-1, 0], [0, -1], [1, 0]][i]
    for (let n = 1; n < count; n++) pts.push({ x: from.x + dx * long * n / count, y: from.y + dy * long * n / count })
  })
  const uneven = pts.map(p => ({ x: p.x + (rng() - HALF) * 2 * TAG_UNEVEN, y: p.y + (rng() - HALF) * 2 * TAG_UNEVEN }))
  const path = new Path2D()
  uneven.forEach((p, i) => {
    const next = uneven[(i + 1) % uneven.length]
    const x = (p.x + next.x) * HALF
    const y = (p.y + next.y) * HALF
    i === 0 && path.moveTo((uneven[uneven.length - 1].x + p.x) * HALF, (uneven[uneven.length - 1].y + p.y) * HALF)
    path.quadraticCurveTo(p.x, p.y, x, y)
  })
  path.closePath()
  return path
}
