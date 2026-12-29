import * as Swim from './cave-swim.js'
import { FISH_ART, bodySpan } from './cave-fish-paint.js'
//
// A fish of the lakes (painted from its side, cave-fish-paint.js) as a body with
// flanks: its picture laid on both of them, round its spine, which runs in 3D (x
// and y as on the screen, z away from the eye). So as it turns about through the
// depth it is seen head on, round as it is, never as a picture narrowed to a
// line. What of the picture lies outside its body — the fins of its back and belly,
// its tail — is flat, in the middle between the flanks.
//
// The body is cut at COLUMNS (shares of its length from the tail's root: 0 … 1; below 0 its tail
// fan, as shares of that), each cut a ring of ROWS corners a flank: the picture's top, down the
// body in BODY_ROWS equal turns, the picture's bottom; BREADTH as broad as high. A
// flank turned from the eye is up to EDGE_DARK darker. Its painted contour runs along its
// middle, seen from its side; seen from before or from above that would be a dark seam, so there
// the flanks are taken from CONTOUR_IN px (of the picture) inside of it.
//
// Its back is kept up (`up`, a way in 3D across its spine): a fish that has
// turned over — a leap's fall — rolls back up at ROLL_RATE rad/s at the most, unless
// it goes straight up or down (over STEEP of its way).
//
// Its tail fan swings with its beat, TAIL_SWING rad either way, the bones before it a share
// of that (TAIL_SHARES: from the last bone but one on).
//
const COLUMNS = [-1, -0.75, -0.5, -0.25, 0, 0.09, 0.18, 0.28, 0.38, 0.48, 0.58, 0.67, 0.75, 0.82, 0.88, 0.93, 0.965, 0.985, 1]
const TAIL_SHARES = [0.3, 0.6, 1, 1, 1, 1]
const TAIL_SWING = 0.5
const BODY_ROWS = 7
const ROWS = BODY_ROWS + 2
//
// Round the body: how far out and how far up each of its rows lies (shares of its half height; the picture's
// top and bottom, the first row and the last, lie on its middle line).
//
const ROUND_OUT = Array.from({ length: ROWS }, (_, row) => isBodyRow(row) ? Math.sin(Math.PI * (row - 1) / (BODY_ROWS - 1)) : 0)
const ROUND_UP = Array.from({ length: ROWS }, (_, row) => isBodyRow(row) ? Math.cos(Math.PI * (row - 1) / (BODY_ROWS - 1)) : 0)
const FLANKS = 2
const BREADTH = 0.62
const EDGE_DARK = 0.3
const CONTOUR_IN = 5
const ROLL_RATE = 8
const STEEP = 0.96
const STILL = 1e-4
//
// Its side fins lean out from the flank by FIN_LEAN px a px of their length; one seen nearly
// from its edge (under FIN_SEEN of its face) fades, never a bare sliver.
//
const FIN_LEAN = 0.45
const FIN_SEEN = 0.45
const HALF = 0.5
const DEG = 180 / Math.PI
const BYTE_MAX = 255
const spansFor = new Map()

/**
 * Creates a fish's body.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {string} cfg.type - One of FISH_TYPES
 * @param {number} cfg.scale - World px a px of its picture
 * @param {number} cfg.bones - How many bones its spine has, from its snout to its tail's root
 * @returns {Object} Body instance
 */
export function create({ k, type, scale, bones }) {
  const corners = Array.from({ length: COLUMNS.length * FLANKS * ROWS })
  return {
    k,
    scale,
    bones,
    seg: FISH_ART.texL * scale / bones,
    cuts: cutsOf(type),
    up: { x: 0, y: -1, z: 0 },
    chain: Array.from({ length: bones - 1 + TAIL_SHARES.length }, point),
    rings: COLUMNS.map(() => ({ at: point(), way: point(), up: point(), side: point() })),
    ring: { at: point(), way: point(), up: point(), side: point() },
    headNear: true,
    pts: corners.map(() => k.vec2(0, 0)),
    uv: corners.map(() => k.vec2(0, 0)),
    colors: corners.map(() => k.rgb(BYTE_MAX, BYTE_MAX, BYTE_MAX)),
    idx: [],
    fin: { pts: [0, 1, 2, 3].map(() => k.vec2(0, 0)), uv: [0, 1, 2, 3].map(() => k.vec2(0, 0)), idx: [0, 1, 2, 1, 3, 2], color: k.rgb(BYTE_MAX, BYTE_MAX, BYTE_MAX) }
  }
}

/**
 * Sets its back up at once.
 * @param {Object} inst - Body instance
 * @param {number} [x=0] - The way its back points, X
 * @param {number} [y=-1] - … and Y (a unit vector on the screen)
 */
export function setUp(inst, x = 0, y = -1) {
  inst.up.x = x
  inst.up.y = y
  inst.up.z = 0
}

/**
 * Rolls it back up by one step.
 * @param {Object} inst - Body instance
 * @param {{x: number, y: number, z: number}} way - The way it heads (unit)
 * @param {number} dt - Seconds since the last frame
 */
export function keepUp(inst, way, dt) {
  const { up } = inst
  square(up, up, way)
  if (Math.abs(way.y) > STEEP) return
  const { up: want, side } = inst.ring
  want.x = 0
  want.y = -1
  want.z = 0
  square(want, want, way)
  cross(side, way, up)
  const angle = Math.atan2(want.x * side.x + want.y * side.y + want.z * side.z, want.x * up.x + want.y * up.y + want.z * up.z)
  turnAbout(up, side, Math.max(-ROLL_RATE * dt, Math.min(ROLL_RATE * dt, angle)))
}

/**
 * Lays it along its spine.
 * @param {Object} inst - Body instance
 * @param {Array<{x: number, y: number, z: number}>} joints - Its spine, head first
 * @param {number} beat - Where its beat is (rad)
 */
export function pose(inst, joints, beat) {
  const { chain, rings, bones } = inst
  const still = bones - 2
  const swing = TAIL_SWING * Math.sin(beat)
  for (let i = 0; i <= still; i++) copy(chain[i], joints[i])
  const { way, up, side } = inst.ring
  for (let i = still + 1; i < chain.length; i++) {
    const from = Math.min(i, bones) - 1
    towards(way, joints[from + 1], joints[from])
    square(up, inst.up, way)
    cross(side, way, up)
    turnAbout(way, side, swing * TAIL_SHARES[i - still - 1])
    chain[i].x = chain[i - 1].x - way.x * inst.seg
    chain[i].y = chain[i - 1].y - way.y * inst.seg
    chain[i].z = chain[i - 1].z - way.z * inst.seg
  }
  rings.forEach((ring, i) => ringAt(inst, inst.cuts[i].along * bones, ring))
  inst.headNear = joints[0].z < joints[bones].z
}

/**
 * Draws its body.
 * @param {Object} inst - Body instance
 * @param {Object} tex - Kaplay texture its picture is on
 * @param {{x: number, y: number, w: number, h: number}} quad - The whole picture's place on it (0..1)
 * @param {Object} color - The colour it is multiplied by
 * @param {number} [opacity=1]
 */
export function onDraw(inst, tex, quad, color, opacity = 1) {
  const { rings, cuts, pts, uv, colors, idx, scale } = inst
  for (let i = 0; i < rings.length; i++) layRing(inst, i, rings[i], cuts[i], quad, color, scale)
  idx.length = 0
  const last = rings.length - 2
  for (let n = 0; n <= last; n++) {
    const i = inst.headNear ? n : last - n
    for (let row = 0; row < ROWS - 1; row++) {
      addFacing(pts, idx, cornerAt(i, 0, row), 1)
      addFacing(pts, idx, cornerAt(i, 1, row), -1)
    }
  }
  idx.length && inst.k.drawPolygon({ pts, uv, colors, indices: idx, tex, opacity })
}

/**
 * Draws a side fin on one flank, if it is on that side of the body.
 * @param {Object} inst - Body instance
 * @param {Object} tex - Kaplay texture its picture is on
 * @param {Object} part - Its picture: `quad` on the texture, `w`, `h`, `root` (px, where it grows from)
 * @param {{u: number, dy: number}} at - Where on the body: along it, px off the spine
 * @param {Object} how
 * @param {number} how.flank - 0 or 1
 * @param {boolean} how.before - Drawn over the body: only a flank turned to the eye is
 * @param {number} how.turn - Its turn in the flank's plane (deg)
 * @param {Object} how.near - Its colour on the flank turned to the eye
 * @param {Object} how.far - … and on the other
 * @param {number} [how.opacity=1]
 */
export function drawFin(inst, tex, part, at, { flank, before, turn, near, far, opacity = 1 }) {
  const { ring, fin, scale } = inst
  ringAt(inst, (1 - at.u) * inst.bones, ring)
  const out = flank ? -1 : 1
  const facing = -ring.side.z * out
  if (facing > 0 !== before) return
  const cut = inst.cuts.find(({ u }) => u >= at.u)
  const half = (cut.bottom - cut.top) * HALF
  const off = (cut.top + cut.bottom) * HALF - FISH_ART.mid
  const round = Math.sqrt(Math.max(0, 1 - ((at.dy - off) / half) ** 2)) * half * BREADTH
  const cos = Math.cos(turn / DEG)
  const sin = Math.sin(turn / DEG)
  for (let i = 0; i < fin.pts.length; i++) {
    const u = i & 1
    const v = i >> 1
    const px = u * part.w - part.root.x
    const py = v * part.h - part.root.y
    const along = (px * cos - py * sin) * scale
    const down = (at.dy + px * sin + py * cos) * scale
    const aside = (round + Math.max(0, -px) * FIN_LEAN) * scale * out
    fin.pts[i].set(ring.at.x + ring.way.x * along - ring.up.x * down + ring.side.x * aside, ring.at.y + ring.way.y * along - ring.up.y * down + ring.side.y * aside)
    fin.uv[i].set(part.quad.x + part.quad.w * u, part.quad.y + part.quad.h * v)
  }
  const seen = Math.abs(crossOf(fin.pts[0], fin.pts[1], fin.pts[2])) / (part.w * part.h * scale * scale)
  const share = Math.max(0, Math.min(1, HALF + facing * HALF))
  fin.color.r = far.r + (near.r - far.r) * share
  fin.color.g = far.g + (near.g - far.g) * share
  fin.color.b = far.b + (near.b - far.b) * share
  inst.k.drawPolygon({ pts: fin.pts, uv: fin.uv, indices: fin.idx, tex, color: fin.color, opacity: opacity * Math.min(1, seen / FIN_SEEN) })
}
//
// Twice the area of the triangle a, b, c (signed).
//
function crossOf(a, b, c) {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)
}
function point() {
  return { x: 0, y: 0, z: 0 }
}
//
// A kind's cuts: how far each lies behind its snout (share of its length), where on the picture,
// its body's edges there.
//
function cutsOf(type) {
  spansFor.has(type) || spansFor.set(type, COLUMNS.map(column => cutOf(type, column)))
  return spansFor.get(type)
}
function cutOf(type, column) {
  const x = column < 0 ? FISH_ART.bodyX * (1 + column) : FISH_ART.bodyX + column * FISH_ART.texL
  const u = (x - FISH_ART.bodyX) / FISH_ART.texL
  const body = column < 0 ? { top: FISH_ART.mid, bottom: FISH_ART.mid } : bodySpan(type, Math.min(1, u))
  return { u, x, along: 1 - u, top: body.top, bottom: body.bottom }
}
//
// The ring `along` bones behind its snout: where its middle is and which way its
// head, its back and its flank point there.
//
function ringAt(inst, along, out) {
  const { chain } = inst
  const last = chain.length - 1
  const i = Math.max(0, Math.min(last - 1, Math.floor(along)))
  const f = along - i
  const a = chain[i]
  const b = chain[i + 1]
  out.at.x = a.x + (b.x - a.x) * f
  out.at.y = a.y + (b.y - a.y) * f
  out.at.z = a.z + (b.z - a.z) * f
  const g = Math.max(0, Math.min(1, f))
  const before = chain[Math.max(0, i - 1)]
  const after = chain[Math.min(last, i + 2)]
  out.way.x = (before.x - b.x) * (1 - g) + (a.x - after.x) * g
  out.way.y = (before.y - b.y) * (1 - g) + (a.y - after.y) * g
  out.way.z = (before.z - b.z) * (1 - g) + (a.z - after.z) * g
  Swim.setDir(out.way, out.way.x, out.way.y, out.way.z)
  square(out.up, inst.up, out.way)
  cross(out.side, out.way, out.up)
}
//
// One ring's corners: down its picture's column on either flank.
//
function layRing(inst, i, { at, way, up, side }, cut, quad, color, scale) {
  const { picture, mid } = FISH_ART
  const middle = (cut.top + cut.bottom) * HALF
  const half = (cut.bottom - cut.top) * HALF
  const away = way.z * way.z
  const u = quad.x + quad.w * cut.x / picture.w
  const inner = half && Math.max(0, half - CONTOUR_IN * (1 - side.z * side.z)) / half
  for (let row = 0; row < ROWS; row++) {
    const inside = isBodyRow(row)
    const y = inside ? middle - half * ROUND_UP[row] : row ? picture.h : 0
    const out = ROUND_OUT[row]
    const aside = out * half * BREADTH * scale
    const over = (mid - y) * scale
    const lit = 1 - EDGE_DARK * out * away
    const v = quad.y + quad.h * (inside ? middle + (y - middle) * inner : y) / picture.h
    for (let flank = 0; flank < FLANKS; flank++) {
      const n = cornerAt(i, flank, row)
      const z = flank ? -aside : aside
      const pt = inst.pts[n]
      const tone = inst.colors[n]
      pt.x = at.x + up.x * over + side.x * z
      pt.y = at.y + up.y * over + side.y * z
      inst.uv[n].x = u
      inst.uv[n].y = v
      tone.r = color.r * lit
      tone.g = color.g * lit
      tone.b = color.b * lit
    }
  }
}
function isBodyRow(row) {
  return row > 0 && row < ROWS - 1
}
function cornerAt(ring, flank, row) {
  return (ring * FLANKS + flank) * ROWS + row
}
//
// The four-cornered piece from corner `a` on, if it is turned to the eye.
//
function addFacing(pts, idx, a, seen) {
  const b = a + ROWS * FLANKS
  const area = (pts[b + 1].x - pts[a].x) * (pts[a + 1].y - pts[b].y) - (pts[b + 1].y - pts[a].y) * (pts[a + 1].x - pts[b].x)
  area * seen > 0 && idx.push(a, b, a + 1, b, b + 1, a + 1)
}
function copy(out, a) {
  out.x = a.x
  out.y = a.y
  out.z = a.z
}
function towards(out, a, b) {
  Swim.setDir(out, b.x - a.x, b.y - a.y, b.z - a.z)
}
//
// `v` made square to `way`, a unit long (a way straight along it: any square one).
//
function square(out, v, way) {
  const on = v.x * way.x + v.y * way.y + v.z * way.z
  const x = v.x - way.x * on
  const y = v.y - way.y * on
  const z = v.z - way.z * on
  Math.hypot(x, y, z) < STILL ? Swim.setDir(out, way.y, -way.x, 0) : Swim.setDir(out, x, y, z)
}
function cross(out, a, b) {
  const x = a.y * b.z - a.z * b.y
  const y = a.z * b.x - a.x * b.z
  out.z = a.x * b.y - a.y * b.x
  out.x = x
  out.y = y
}
//
// `v` turned toward `side` (both units, square to each other).
//
function turnAbout(v, side, angle) {
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  v.x = v.x * c + side.x * s
  v.y = v.y * c + side.y * s
  v.z = v.z * c + side.z * s
}
