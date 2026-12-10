import { createSeededRandom } from '../../../utils/seeded-random.js'
import { CAVE_CFG } from '../cfg.js'
//
// A cave root for the menu's restart plate to hang on (confirm-dialog.js
// lays its picture along its way as a strip): a picture `w` px wide, `h`
// long, its top (v 0) its gathered top in the ceiling, its bottom (v 1)
// its hairy tip. Down to `entry` (a share of its length) it hangs over the
// plate and goes into it; from `exit` on it comes out of it and hangs
// under it — in between it is inside the plate: not painted.
// Its main root: a tube MAIN of `w` wide at its top, where it goes into
// the plate and at its tip, lumpy (LUMP of its width either way, on two
// slow waves of LUMP_LEN of `w`) — lit on its left, shaded on its right
// (LIT_AT, DARK_AT across it), its sides' contour CONTOUR of `w` — made of
// STRANDS strands twisted round each other, a turn every TWIST_LEN of `w`
// down its length: the grooves between them (GROOVE of its width wide)
// where they run across its front, each strand's crest lit (CREST, as
// much as it is on the lit side), FIBRES fibres along them (FIBRE_ALPHA,
// FIBRE_W of its width).
// Side roots grow off it behind it, BRANCHES of them over the part shown
// (none in its top TOP_BARE or past its tip's start): each off its edge,
// left or right, BRANCH_DOWN..+RANGE rad down from straight out,
// BRANCH_LEN..+RANGE of `w` long, BRANCH_W of the main root's width
// there; on its way it wanders (WANDER rad a step) and droops (DROOP of
// the way to straight down a step), tapers to TAPER of its width, keeps
// EDGE_IN of `w` off the picture's sides, and now and then (SUB_CHANCE a
// step) a smaller one grows off it — SUB_LEN as long, SUB_W as wide,
// SUB_TURN rad off its way — DEPTH levels down, the last ones hairs
// (thinner than HAIR px: a stroke). Its tip — past TIP_FROM of the part
// under the plate — splits into TIP_FAN roots spreading down (TIP_SPREAD
// rad either way), hairy too. Picture px throughout.
//
const STRANDS = 3
const TWIST_LEN = 1.1
const MAIN = { top: 0.3, plate: 0.17, tip: 0.03 }
const LUMP = 0.12
const LUMP_LEN = [0.9, 0.37]
const LIT_AT = 0.35
const DARK_AT = 0.92
const CONTOUR = 0.014
const GROOVE = 0.09
const CREST = 0.07
const CREST_ALPHA = 0.8
const FIBRES = 5
const FIBRE_ALPHA = 0.25
const FIBRE_W = 0.025
const SPREAD = 0.5
const STEP = 2
const BRANCHES = 26
const TOP_BARE = 0.12
const BRANCH_DOWN = 0.25
const BRANCH_DOWN_RANGE = 0.9
const BRANCH_LEN = 0.3
const BRANCH_LEN_RANGE = 0.35
const BRANCH_W = 0.42
const BRANCH_STEP = 0.035
const WANDER = 0.45
const DROOP = 0.1
const TAPER = 0.15
const EDGE_IN = 0.04
const SUB_CHANCE = 0.4
const SUB_LEN = 0.55
const SUB_W = 0.55
const SUB_TURN = 0.75
const DEPTH = 3
const HAIR = 1.2
const TIP_FROM = 0.55
const TIP_FAN = 8
const TIP_SPREAD = 0.55
const SIDE_LIT = 0.22
const SIDE_LIT_W = 0.32
const SIDE_DARK = 0.3
const SIDE_DARK_W = 0.25
const C = CAVE_CFG.colors.dialogRoot
const HALF = 0.5
const TAU = Math.PI * 2
const DOWN = Math.PI * HALF

/**
 * Paints a root (see the header) on a canvas of its own.
 * @param {number} w - Its picture's width (px)
 * @param {number} h - Its picture's length (px)
 * @param {number} seed - Its own draw
 * @param {number} entry - Where it goes into the plate (share of its length)
 * @param {number} exit - Where it comes out under it
 * @returns {HTMLCanvasElement}
 */
export function paintRoot(w, h, seed, entry, exit) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(w)
  canvas.height = Math.ceil(h)
  const ctx = canvas.getContext('2d')
  const rng = createSeededRandom(seed)
  const root = { ctx, rng, w, h, entry, exit, tip: exit + (1 - exit) * TIP_FROM, lump: rng() * TAU }
  const spans = [[h * TOP_BARE, h * entry], [h * exit, h * root.tip]]
  for (let i = 0; i < BRANCHES; i++) sideRoot(root, spans[i % spans.length], spans)
  tipFan(root)
  paintMain(root, 0, h * entry)
  paintMain(root, h * exit, h)
  return canvas
}
//
// How wide the main root is at a picture Y: from its top to where it goes
// into the plate, then on to its tip.
//
function mainW(root, y) {
  const v = y / root.h
  if (v <= root.entry) return root.w * (MAIN.top + (MAIN.plate - MAIN.top) * v / root.entry)
  const t = Math.max(0, (v - root.exit) / (1 - root.exit))
  return root.w * (MAIN.plate + (MAIN.tip - MAIN.plate) * t)
}
//
// The main root from y1 to y2 (see STRANDS): its body, its strands'
// grooves, crests and fibres over it, its sides' contour.
//
function paintMain(root, y1, y2) {
  const { ctx, w } = root
  const mid = w * HALF
  const pts = []
  for (let y = y1; y < y2 + STEP; y += STEP) {
    const at = Math.min(y, y2)
    pts.push({ y: at, half: mainW(root, at) * HALF * lumpOf(root, at), phase: TAU * at / (w * TWIST_LEN) })
  }
  const widest = pts.reduce((most, p) => Math.max(most, p.half), 0)
  const path = new Path2D()
  pts.forEach((p, i) => (i ? path.lineTo(mid - p.half, p.y) : path.moveTo(mid - p.half, p.y)))
  for (let i = pts.length - 1; i >= 0; i--) path.lineTo(mid + pts[i].half, pts[i].y)
  path.closePath()
  const shade = ctx.createLinearGradient(mid - widest, 0, mid + widest, 0)
  shade.addColorStop(0, C.light)
  shade.addColorStop(LIT_AT, C.base)
  shade.addColorStop(DARK_AT, C.dark)
  ctx.fillStyle = shade
  ctx.fill(path)
  ctx.save()
  ctx.clip(path)
  ctx.lineCap = 'round'
  for (let k = 0; k < STRANDS; k++) {
    helix(ctx, pts, mid, k * TAU / STRANDS, GROOVE, C.line, 1)
    helix(ctx, pts, mid, (k + HALF) * TAU / STRANDS, CREST, C.light, CREST_ALPHA)
  }
  for (let f = 0; f < FIBRES; f++) helix(ctx, pts, mid, f * TAU / FIBRES + HALF, FIBRE_W, C.line, FIBRE_ALPHA, SPREAD)
  ctx.restore()
  ctx.strokeStyle = C.line
  ctx.lineWidth = Math.max(1, w * CONTOUR)
  ctx.lineJoin = 'round'
  for (const side of [-1, 1]) {
    ctx.beginPath()
    pts.forEach((p, i) => (i ? ctx.lineTo(mid + side * p.half, p.y) : ctx.moveTo(mid + side * p.half, p.y)))
    ctx.stroke()
  }
}
//
// A line twisting round the main root `turn` rad on (a groove, a crest, a
// fibre: `wide` of its width, `alpha`): drawn only where it runs across
// its front, the crests the brighter the more on the lit left; `pitch`
// of the twist (fibres turn slower than the strands).
//
function helix(ctx, pts, mid, turn, wide, color, alpha, pitch = 1) {
  ctx.strokeStyle = color
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]
    const b = pts[i]
    const pa = a.phase * pitch + turn
    const pb = b.phase * pitch + turn
    if (Math.cos(pa) <= 0 || Math.cos(pb) <= 0) continue
    const xa = mid + a.half * Math.sin(pa)
    const xb = mid + b.half * Math.sin(pb)
    ctx.globalAlpha = alpha * (color === C.light ? HALF - HALF * Math.sin(pa) : 1)
    ctx.lineWidth = Math.max(0.6, (a.half + b.half) * wide)
    ctx.beginPath()
    ctx.moveTo(xa, a.y)
    ctx.lineTo(xb, b.y)
    ctx.stroke()
  }
  ctx.globalAlpha = 1
}
//
// How lumpy the main root is at a picture Y (see LUMP).
//
function lumpOf(root, y) {
  return 1 + LUMP * (Math.sin(y / (root.w * LUMP_LEN[0]) + root.lump) * HALF + Math.sin(y / (root.w * LUMP_LEN[1]) + root.lump * 2) * HALF)
}
//
// A side root off the main root somewhere in a span (see BRANCHES).
//
function sideRoot(root, span, spans) {
  const { rng, w } = root
  const y = span[0] + rng() * (span[1] - span[0])
  const way = rng() < HALF ? 1 : -1
  const x = w * HALF + way * mainW(root, y) * HALF * SPREAD
  const out = BRANCH_DOWN + rng() * BRANCH_DOWN_RANGE
  const dir = way > 0 ? out : Math.PI - out
  growRoot(root, x, y, dir, w * (BRANCH_LEN + rng() * BRANCH_LEN_RANGE), mainW(root, y) * BRANCH_W, DEPTH, spanOf(spans, y))
}
function spanOf(spans, y) {
  return spans.find(s => y >= s[0] && y <= s[1]) ?? spans[0]
}
//
// The tip splitting into roots spreading down (see TIP_FAN).
//
function tipFan(root) {
  const { rng, w, h } = root
  const span = [h * root.tip, h]
  for (let i = 0; i < TIP_FAN; i++) {
    const y = h * root.tip + rng() * (h - h * root.tip) * HALF
    const dir = DOWN + (i / Math.max(1, TIP_FAN - 1) - HALF) * 2 * TIP_SPREAD
    growRoot(root, w * HALF, y, dir, (h - y) * (HALF + rng() * HALF), mainW(root, y) * BRANCH_W, DEPTH - 1, span)
  }
}
//
// One root and the smaller ones off it (see WANDER, SUB_CHANCE), within
// its span of the picture; the smaller ones painted first, behind it.
//
function growRoot(root, x, y, dir, len, width, depth, span) {
  const { rng, w } = root
  const step = Math.max(2, w * BRANCH_STEP)
  const steps = Math.max(3, Math.round(len / step))
  const pts = []
  let px = x
  let py = y
  let way = dir
  for (let i = 0; i <= steps && py <= span[1]; i++) {
    pts.push({ x: px, y: py, way, half: width * HALF * (1 - (1 - TAPER) * i / steps) })
    way += (rng() - HALF) * WANDER + (DOWN - way) * DROOP
    px += Math.cos(way) * step
    py += Math.sin(way) * step
    const edge = w * EDGE_IN
    if (px < edge || px > w - edge) {
      way = Math.PI - way
      px = Math.max(edge, Math.min(w - edge, px))
    }
  }
  for (let i = 1; i < pts.length - 1 && depth > 0; i++) {
    if (rng() >= SUB_CHANCE) continue
    const turn = (rng() < HALF ? -1 : 1) * SUB_TURN
    growRoot(root, pts[i].x, pts[i].y, pts[i].way + turn, len * SUB_LEN * (1 - i / pts.length), pts[i].half * 2 * SUB_W, depth - 1, span)
  }
  pts.length > 1 && paintTube(root, pts)
}
//
// A root's body along its points: a hair (thinner than HAIR) a stroke,
// else a tube — its body, its lit side and its shaded side, its contour.
//
function paintTube(root, pts) {
  const { ctx } = root
  if (pts[0].half * 2 < HAIR) {
    ctx.strokeStyle = C.dark
    ctx.lineWidth = Math.max(0.6, pts[0].half * 2)
    ctx.lineCap = 'round'
    ctx.beginPath()
    pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)))
    ctx.stroke()
    return
  }
  const sides = pts.map((p, i) => sideOf(pts, i))
  const path = new Path2D()
  pts.forEach((p, i) => (i ? path.lineTo(p.x + sides[i].x * p.half, p.y + sides[i].y * p.half) : path.moveTo(p.x + sides[i].x * p.half, p.y + sides[i].y * p.half)))
  for (let i = pts.length - 1; i >= 0; i--) path.lineTo(pts[i].x - sides[i].x * pts[i].half, pts[i].y - sides[i].y * pts[i].half)
  path.closePath()
  ctx.fillStyle = C.base
  ctx.fill(path)
  ctx.save()
  ctx.clip(path)
  ctx.lineCap = 'round'
  sideStroke(ctx, pts, sides, -SIDE_LIT, SIDE_LIT_W, C.light)
  sideStroke(ctx, pts, sides, SIDE_DARK, SIDE_DARK_W, C.dark)
  ctx.restore()
  ctx.strokeStyle = C.line
  ctx.lineWidth = Math.max(1, root.w * CONTOUR)
  ctx.lineJoin = 'round'
  ctx.stroke(path)
}
//
// A stroke along a tube, `off` of its width to one side (the lit side to
// the left: off under 0), `wide` of its width wide.
//
function sideStroke(ctx, pts, sides, off, wide, color) {
  ctx.strokeStyle = color
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]
    const b = pts[i]
    ctx.lineWidth = Math.max(0.5, (a.half + b.half) * wide)
    ctx.beginPath()
    ctx.moveTo(a.x + sides[i - 1].x * a.half * 2 * off, a.y + sides[i - 1].y * a.half * 2 * off)
    ctx.lineTo(b.x + sides[i].x * b.half * 2 * off, b.y + sides[i].y * b.half * 2 * off)
    ctx.stroke()
  }
}
//
// A point's sideways unit (square to its way, toward the right of a root
// going down).
//
function sideOf(pts, i) {
  const a = pts[Math.max(0, i - 1)]
  const b = pts[Math.min(pts.length - 1, i + 1)]
  const long = Math.hypot(b.x - a.x, b.y - a.y) || 1
  return { x: -(b.y - a.y) / long, y: (b.x - a.x) / long }
}
