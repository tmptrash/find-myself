import { CFG } from '../../../cfg.js'
import * as Branch from '../../../utils/loader-branch.js'
import * as Ink from '../../../utils/loader-ink.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
import { loadPictureCopy } from './forest-picture.js'
import { PLAN } from './forest-loader-branch.js'
//
// The forest look of the Yes / No dialog (components/confirm-dialog.js), put
// together of the level's own painting: planks (assets/forest/dialog.png) in a
// frame of living branches with their bark, moss, leaves and blossom (the
// pieces of the loader's branch: forest-loader-branch.js), hung on two more of
// them; its answers are bits of plank, its cross two twigs. All sizes are the
// dialog's design px: the caller scales the context.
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
// corners, each sawn off: its end shows its rings (END_SQUASH: seen aslant).
// They cast a soft shade on the planks, SHADE_STEPS layers each SHADE_GROW
// px wider.
//
const FRAME_W = 19
const FRAME_OUT = 17
const FRAME_IN = 3
const END_SQUASH = 0.55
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
// A hanging branch is tied round the frame's top one: TIES.turns turns of a
// thin shoot, `apart` px from each other, each aslant by `lean` px.
//
const TIES = { turns: 4, apart: 5, w: 4.6, lean: 3.5, out: 2 }
//
// A hanging branch (paintVine): VINE_W px thick; a leaf every LEAF_GAP px or
// so, to either side in turn, each piece VINE_GROWN times the sheet's size, a
// tuft of moss or a flower instead of every ODD_ONE-th.
//
const VINE_W = 11
const LEAF_GAP = 46
const LEAF_GAP_VARY = 14
const VINE_GROWN = 0.34
const VINE_WANDER = 4
const VINE_OFF = 11
const LEAVES_LEFT = ['leaf0', 'leaf3', 'leaf5', 'leaf10', 'leaf2']
const LEAVES_RIGHT = ['leaf9', 'leaf1', 'leaf4']
const ODD_ONE = 4
const ODD_ONES = ['moss3', 'flower2', 'moss0', 'flower0']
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
 * @param {Array<number>} hangsAt - X of each hanging branch's tie on its top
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
  hangsAt.forEach(x => paintTies(ctx, pointAtX(sides[TOP], x)))
  GROWTH.forEach(({ side, at, piece, off, spin }) => grow(ctx, sides[side][Math.round((sides[side].length - 1) * at)], piece, GROWN, off, spin))
}

/**
 * Paints a branch the board hangs on, down the middle of its picture.
 * @param {CanvasRenderingContext2D} ctx - Context
 * @param {number} w - The picture's width
 * @param {number} h - Its height: the branch's length
 * @param {number} seed - Seed of its way and leaves
 */
export function paintVine(ctx, w, h, seed) {
  const rng = createSeededRandom(seed)
  const line = lineOf(w * HALF, 0, w * HALF, h, VINE_WANDER, rng)
  paintBranch(ctx, line, VINE_W, rng() * PLAN.bark.long, false)
  let n = Math.floor(rng() * ODD_ONES.length)
  for (let y = LEAF_GAP * HALF; y < h - LEAF_GAP; y += LEAF_GAP + (rng() - HALF) * LEAF_GAP_VARY) {
    const left = n % 2 === 0
    const odd = n % ODD_ONE === ODD_ONE - 1
    const leaves = left ? LEAVES_LEFT : LEAVES_RIGHT
    const piece = odd ? ODD_ONES[Math.floor(n / ODD_ONE) % ODD_ONES.length] : leaves[Math.floor(rng() * leaves.length)]
    grow(ctx, Ink.pointOn(line, y), piece, VINE_GROWN, odd ? 0 : (left ? VINE_OFF : -VINE_OFF))
    n++
  }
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
  Ink.band(ctx, line, w + CONTOUR * 2, w + CONTOUR * 2, COLORS.contour)
  Ink.band(ctx, line, w, w, COLORS.bark)
  kit && Branch.layBark(PLAN, kit, ctx, line, w / BARK_TALL, from)
  if (!sawn) return
  paintEnd(ctx, line[0], w)
  paintEnd(ctx, line[line.length - 1], w)
}
function paintEnd(ctx, { x, y, tx, ty }, w) {
  const r = w * HALF
  ctx.save()
  ctx.transform(tx, ty, -ty, tx, x, y)
  ctx.scale(END_SQUASH, 1)
  Ink.disc(ctx, 0, 0, r + CONTOUR, COLORS.contour)
  Ink.disc(ctx, 0, 0, r, COLORS.woodLight)
  ctx.strokeStyle = COLORS.bark
  ctx.lineWidth = RING_LINE
  END_RINGS.forEach(share => {
    ctx.beginPath()
    ctx.arc(0, 0, r * share, 0, TAU)
    ctx.stroke()
  })
  ctx.restore()
}
//
// The turns of a hanging branch round the frame's top one (see TIES).
//
function paintTies(ctx, { x, y }) {
  const reach = FRAME_W * HALF + TIES.out
  for (let i = 0; i < TIES.turns; i++) {
    const at = x + (i - (TIES.turns - 1) * HALF) * TIES.apart
    const turn = lineOf(at - TIES.lean, y - reach, at + TIES.lean, y + reach, 0)
    paintBranch(ctx, turn, TIES.w, BARK_FROM[i % BARK_FROM.length], false)
  }
}
function grow(ctx, at, piece, size, off = 0, spin = 0) {
  kit && Branch.setPiece(PLAN, kit, ctx, at, piece, size, off, spin)
}
//
// A line between two points for a branch (loader-ink.js), wandering up to
// `wander` px off the straight way.
//
function lineOf(x1, y1, x2, y2, wander, rng) {
  const long = Math.hypot(x2 - x1, y2 - y1)
  const count = Math.max(1, Math.round(long / Ink.STEP))
  const tx = (x2 - x1) / long
  const ty = (y2 - y1) / long
  const phase = rng ? rng() * TAU : 0
  const pts = []
  for (let i = 0; i <= count; i++) {
    const s = i / count * long
    const off = wander * (Math.sin(s / WAVE * TAU + phase) + Math.sin(s / WAVE * TAU * RIPPLE + phase * 2) * HALF)
    pts.push({ x: x1 + tx * s - ty * off, y: y1 + ty * s + tx * off })
  }
  return pts.map((p, i) => withWay(p, pts[Math.max(0, i - 1)], pts[Math.min(count, i + 1)]))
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
