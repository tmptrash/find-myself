import * as HeroPicture from './hero-picture.js'
//
// The hero from his hips down, standing or running, as one shape: the bottom of his body and
// both his legs, with a single contour round all of it. The body is a painted
// picture and the legs are drawn live (hero-legs.js); laid one over the other
// their two contours met at the hips in breaks, dots and steps of another
// colour. So the picture is cut off at its row CUT_ROW (the rest of it is not
// drawn), and from there on every point is shaded by how deep it lies inside
// the one outline of the body's bottom and the legs: nothing is left that a
// line could break at. Over FADE_ROWS rows above the cut the shading comes in
// over the picture, inside its outline only.
//
// The body's edge is the picture's own: how far a point lies from it is read
// off a field of its last rows (fieldOf, from the opacities kept when the frame
// was baked: noteEdge), leaning with it round LEAN_PIVOT_Y. A leg joins it by a
// round fillet up to FILLET px big: the full one where they meet square (the
// crotch), none where they run along one line, and no bigger than
// FILLET_BY_SHELF times what the body stands out beyond the leg on that side (its shelf): a fillet at his sides,
// where the two are flush, swelled out and broke the line.
//
// Turned side on, the leg he turns away from is the near one (it comes round to
// the viewer with his front, as his eyes do): it and the body are one shape,
// whose line runs unbroken from the leg on into the body over the far leg, and
// the far one comes out from behind it, grey. On the way there that line comes
// in as he turns (facing the player each leg has its own round it, RING_ROWS px
// under the body's bottom whole, and the grey starts at the hip over
// GREY_ROWS px).
//
// The line, as measured across the bodies' sides in their bakes: by how deep a
// point lies inside the outline (px) clear LINE_OUT px outside it, solid
// LINE_IN px inside, its colour LINE_W px deep (a little less round the side-on
// body), and from there on turning to the leg's own, all but 1/e of the rest
// every LINE_FADE px.
//
export const LEAN_PIVOT_Y = 24
export const LINE_OUT = 1
const LINE_W = { front: 1.4, side: 1.2 }
const LINE_IN = 1
const LINE_FADE = 1
const BOTTOM_ROW = Math.round(HeroPicture.IDLE_HIP_POINTS[0].y)
export const CUT_ROW = BOTTOM_ROW - 7
const FADE_ROWS = 5
const TOP_ROW = CUT_ROW - FADE_ROWS
const INSIDE_SOFT = 1.5
const FILLET = 6
const FILLET_MOST = FILLET / 4
const FILLET_BY_SHELF = 2.5
const THIGH = 8
const RING_ROWS = 4
const GREY_ROWS = 8
const GREY_FROM = 3
//
// The field: rows FIELD_TOP … FIELD_BOTTOM of the frame, distances up to
// FIELD_REACH px either side of the edge.
//
const FIELD_TOP = TOP_ROW - 4
const FIELD_BOTTOM = BOTTOM_ROW + 8
const FIELD_ROWS = FIELD_BOTTOM - FIELD_TOP + 1
const FIELD_REACH = 7
const SLOPE_STEP = 0.5
const SIZE = HeroPicture.FRAME_SIZE
const HALF = SIZE / 2
const PIXEL_CENTER = 0.5
const EDGE_ALPHA = 128
const RGBA = 4
const EPS = 1e-6
const RAD = Math.PI / 180
const MESH_PAD = 2
//
// The most any of the distances grows a px (the field's, smooth between its pixels, a little
// more than 1): so far on from a clear point the next ones are clear too.
//
const GROWTH_MOST = 1.45
//
// The point being shaded, in one numeric buffer: where it lies in the body's frame, how far
// outside the body, and what gapAt read last. Fractions handed to a function or given back by it
// are boxed by V8, and this runs for thousands of points a frame.
//
const AT_X = 0
const AT_Y = 1
const BODY_GAP = 2
const READ = 3
const POINT = new Float64Array(4)
const near = { gap: 0.5, x: 0.5, y: 0.5, joined: 0.5 }
const far = { gap: 0.5, x: 0.5, y: 0.5, joined: 0.5 }
const slope = { known: false, x: 0.5, y: 0.5, long: 0.5 }

/**
 * Keeps the opacities of a body frame's last rows, for its edge (fieldOf).
 * @param {Uint8ClampedArray} px - The finished frame's pixels (FRAME_SIZE square)
 * @returns {{alpha: Uint8Array, field: Float32Array|null}} The edge
 */
export function noteEdge(px) {
  const alpha = new Uint8Array(SIZE * FIELD_ROWS)
  for (let i = 0; i < alpha.length; i++) alpha[i] = px[(FIELD_TOP * SIZE + i) * RGBA + 3]
  return { alpha, field: null }
}

/**
 * Creates the state of one hero's skin.
 * @returns {Object} Skin inst
 */
export function create() {
  return { field: null, cos: 1, sin: 0, x: 0, y: 0, facing: 1, near: 1, grey: 0, farR: 0, shelves: [{ left: 0, right: 0 }, { left: 0, right: 0 }], x1: 0, y1: 0, x2: 0, y2: 0 }
}

/**
 * Lays the skin on the body and the legs as they are posed now, and measures
 * the room it takes (x1 … y2, world px).
 * @param {Object} inst - Skin inst
 * @param {Object} cfg
 * @param {{edge: Object, silhouette: Array<{left: number, right: number}|null>}} cfg.body - The body picture's sampleBodyTones()
 * @param {Array<Object>} cfg.legs - The legs' poses
 * @param {number} cfg.bodyX - The body's middle (world X)
 * @param {number} cfg.bodyTop - Its frame's top (world Y)
 * @param {number} cfg.facing - -1: the body is drawn mirrored
 * @param {number} cfg.lean - Deg it leans
 * @param {number} cfg.near - Which leg lies over the other
 * @param {number} cfg.grey - How grey the other one is (0 … 1)
 * @param {number} cfg.legR - Half a leg's width, its line in it
 * @param {number} cfg.farR - The same of the leg behind the other
 */
export function lay(inst, cfg) {
  const { body, legs, legR } = cfg
  inst.field = fieldOf(body.edge)
  inst.cos = Math.cos(cfg.lean * RAD)
  inst.sin = Math.sin(cfg.lean * RAD)
  inst.x = cfg.bodyX
  inst.y = cfg.bodyTop + HALF + LEAN_PIVOT_Y
  inst.facing = cfg.facing
  inst.near = cfg.near
  inst.grey = cfg.grey
  inst.farR = cfg.farR
  inst.x1 = inst.y1 = Infinity
  inst.x2 = inst.y2 = -Infinity
  for (let row = TOP_ROW; row <= BOTTOM_ROW; row++) {
    const span = body.silhouette[row]
    span && takeIn(inst, span.left, row)
    span && takeIn(inst, span.right + 1, row)
  }
  const side = body.silhouette[CUT_ROW]
  legs.forEach((leg, i) => {
    const hip = (inst.cos * (leg.hx - inst.x) + inst.sin * (leg.hy - inst.y)) * inst.facing + HALF
    const half = i === cfg.near ? legR : cfg.farR
    inst.shelves[i].left = side ? hip - half - side.left : FILLET
    inst.shelves[i].right = side ? side.right + 1 - hip - half : FILLET
    inst.x1 = Math.min(inst.x1, leg.hx - legR, leg.kx - legR, leg.fx - legR)
    inst.x2 = Math.max(inst.x2, leg.hx + legR, leg.kx + legR, leg.fx + legR)
    inst.y2 = Math.max(inst.y2, leg.ky + legR, leg.fy + legR)
  })
  inst.x1 -= MESH_PAD
  inst.y1 -= MESH_PAD
  inst.x2 += MESH_PAD
  inst.y2 += MESH_PAD
}

/**
 * Shades one point of the skin.
 * @param {Object} inst - Skin inst, laid
 * @param {{x: number, y: number}} at - The point (world)
 * @param {Object} cfg
 * @param {Array<Object>} cfg.legs - The legs' poses
 * @param {number} cfg.legR - Half a leg's width, its line in it
 * @param {number} cfg.seam - How far over the cut the contour itself begins (px): on a coarse mesh a gap would show there
 * @param {function(number): {r: number, g: number, b: number}} cfg.toneAt - The body's tone in a column of its frame
 * @param {{r: number, g: number, b: number}} cfg.line - The contour's colour
 * @param {{r: number, g: number, b: number}} cfg.farCore - The far leg's grey
 * @param {number} cfg.cell - How far apart the points shaded are (px)
 * @param {{r: number, g: number, b: number, a: number}} px - Written: its colour times its opacity, and that
 * @returns {number} How many points on in the row are clear like this one, whatever way they lie: nothing to shade there
 */
export function shadePoint(inst, at, cfg, px) {
  const dx = at.x - inst.x
  const dy = at.y - inst.y
  const bx = (inst.cos * dx + inst.sin * dy) * inst.facing + HALF
  const by = inst.cos * dy - inst.sin * dx + LEAN_PIVOT_Y + HALF
  if (by < TOP_ROW - 1) return 0
  POINT[AT_X] = bx
  POINT[AT_Y] = by
  gapAt(inst.field, 0, 0)
  const body = POINT[BODY_GAP] = POINT[READ]
  legGap(inst, near, at, cfg.legs[inst.near], cfg.legR)
  legGap(inst, far, at, cfg.legs[1 - inst.near], inst.farR)
  //
  // Out of reach of all three, whatever a fillet adds (a quarter of its size at
  // the most): most of the mesh's points.
  //
  const clear = Math.min(body, near.gap, far.gap) - FILLET_MOST - LINE_OUT
  if (clear > 0) return Math.floor(clear / GROWTH_MOST / cfg.cell)
  slope.known = false
  joined(inst, near, inst.shelves[inst.near])
  joined(inst, far, inst.shelves[1 - inst.near])
  const front = near.joined
  const behind = mixed(far.joined, far.gap, inst.grey)
  const gap = Math.min(front, behind)
  if (gap > LINE_OUT) return 0
  const tone = cfg.toneAt(Math.floor(bx))
  const come = Math.max(0, Math.min(1, (by - TOP_ROW) / (FADE_ROWS - cfg.seam)))
  const share = come < 1 ? come * clamp01((-gap - LINE_W.side) / INSIDE_SOFT) : lineShare(-gap)
  const lineW = mixed(LINE_W.front, LINE_W.side, inst.grey)
  const core = ownShare(-gap, lineW)
  if (share <= 0) {
    leave(px, cfg.line, tone, core)
    return 0
  }
  //
  // Facing the player: each leg with its own line. Side on: the body and the
  // near leg as one shape laid over the far leg. In between, that much of each.
  //
  const ring = lineAt(near.gap, lineW) * clamp01(PIXEL_CENTER - far.gap) * smooth(body / RING_ROWS)
  const dim = clamp01(PIXEL_CENTER + near.gap) * smooth((body + GREY_FROM) / GREY_ROWS)
  const over = lineShare(-front)
  const lit = mixed(core * (1 - ring) * (1 - dim), over * ownShare(-front, lineW), inst.grey)
  const grey = mixed(core * (1 - ring) * dim, (1 - over) * ownShare(-far.gap, lineW), inst.grey)
  px.r = shaded(cfg.line.r, tone.r, mixed(tone.r, cfg.farCore.r, inst.grey), lit, grey) * share
  px.g = shaded(cfg.line.g, tone.g, mixed(tone.g, cfg.farCore.g, inst.grey), lit, grey) * share
  px.b = shaded(cfg.line.b, tone.b, mixed(tone.b, cfg.farCore.b, inst.grey), lit, grey) * share
  px.a = share
  return 0
}

/**
 * How solid the contour is `depth` px inside the outline.
 * @param {number} depth - Px (under 0: outside)
 * @returns {number} 0 … 1
 */
export function lineShare(depth) {
  return clamp01((depth + LINE_OUT) / (LINE_OUT + LINE_IN))
}

/**
 * How far the colour has turned from the contour's to the leg's own `depth`
 * px inside the outline.
 * @param {number} depth - Px
 * @param {number} [lineW] - How deep the contour's colour goes (px)
 * @returns {number} 0 … 1
 */
export function ownShare(depth, lineW = LINE_W.side) {
  return depth <= lineW ? 0 : 1 - Math.exp((lineW - depth) / LINE_FADE)
}
//
// How dark a leg's own line is `gap` px off its edge, on either side of it.
//
function lineAt(gap, lineW) {
  return gap > 0 ? lineShare(-gap) : Math.min(lineShare(-gap), 1 - ownShare(-gap, lineW))
}
//
// A clear point keeps the colour it would have, the body's tone or its line's,
// so nothing darkens on the way to it, and no light hair crosses the line where
// the picture ends.
//
function leave(px, line, tone, core) {
  px.r = mixed(line.r, tone.r, core)
  px.g = mixed(line.g, tone.g, core)
  px.b = mixed(line.b, tone.b, core)
}
//
// The line's colour, with so much of the body's tone and of the far leg's.
//
function shaded(line, tone, farTone, lit, grey) {
  return line + (tone - line) * lit + (farTone - line) * grey
}
//
// A point of the body's frame taken into the room.
//
function takeIn(inst, bx, by) {
  const qx = (bx - HALF) * inst.facing
  const qy = by - HALF - LEAN_PIVOT_Y
  const x = inst.x + inst.cos * qx - inst.sin * qy
  const y = inst.y + inst.sin * qx + inst.cos * qy
  inst.x1 = Math.min(inst.x1, x)
  inst.x2 = Math.max(inst.x2, x)
  inst.y1 = Math.min(inst.y1, y)
  inst.y2 = Math.max(inst.y2, y)
}
//
// How far the point is outside the body and a leg grown together (leg.joined): the nearer of
// the two, the fillet between them taken off (the smaller the more the two
// edges face the same way, and the narrower the body's shelf on that side of the leg).
// The body's own slope is worked out only where a fillet may be, once a point.
//
function joined(inst, leg, shelf) {
  const body = POINT[BODY_GAP]
  const least = Math.min(body, leg.gap)
  const apart = Math.abs(body - leg.gap)
  leg.joined = least
  if (apart >= FILLET) return
  const toRight = (1 + (inst.cos * leg.x + inst.sin * leg.y) * inst.facing) / 2
  const most = Math.min(FILLET, Math.max(0, mixed(shelf.left, shelf.right, toRight) * FILLET_BY_SHELF))
  if (apart >= most) return
  slope.known || findSlope(inst)
  const same = ((inst.cos * slope.x - inst.sin * slope.y) * leg.x + (inst.sin * slope.x + inst.cos * slope.y) * leg.y) / slope.long
  const size = most * (1 - clamp01(same) ** 2)
  if (apart < size) leg.joined = least - (size - apart) ** 2 / (4 * size)
}
//
// Which way the body's distance grows at the point.
//
function findSlope(inst) {
  gapAt(inst.field, SLOPE_STEP, 0)
  const right = POINT[READ]
  gapAt(inst.field, -SLOPE_STEP, 0)
  slope.x = (right - POINT[READ]) * inst.facing
  gapAt(inst.field, 0, SLOPE_STEP)
  const down = POINT[READ]
  gapAt(inst.field, 0, -SLOPE_STEP)
  slope.y = down - POINT[READ]
  slope.long = Math.max(EPS, Math.sqrt(slope.x * slope.x + slope.y * slope.y))
  slope.known = true
}
//
// How far a point is outside a leg (its bones, and THIGH px of it on up into the
// body: its round top would bulge out of his side), and which way from it.
//
function legGap(inst, out, at, leg, legR) {
  out.gap = Infinity
  boneGap(out, at, leg.hx, leg.hy, leg.hx + inst.sin * THIGH, leg.hy - inst.cos * THIGH)
  boneGap(out, at, leg.hx, leg.hy, leg.kx, leg.ky)
  boneGap(out, at, leg.kx, leg.ky, leg.fx, leg.fy)
  const long = Math.max(EPS, out.gap)
  out.x /= long
  out.y /= long
  out.gap -= legR
}
function boneGap(out, at, ax, ay, bx, by) {
  const dx = bx - ax
  const dy = by - ay
  const long2 = dx * dx + dy * dy
  const u = long2 > EPS ? clamp01(((at.x - ax) * dx + (at.y - ay) * dy) / long2) : 0
  const x = at.x - ax - dx * u
  const y = at.y - ay - dy * u
  const gap = Math.sqrt(x * x + y * y)
  if (gap >= out.gap) return
  out.gap = gap
  out.x = x
  out.y = y
}
//
// The body's distances, worked out at the first need: the line between its
// solid and clear pixels, cell by cell of their middles, each piece of it
// measured from the pixels round it.
//
function fieldOf(edge) {
  if (edge.field) return edge.field
  const { alpha } = edge
  const field = new Float32Array(alpha.length).fill(FIELD_REACH)
  for (let y = 0; y < FIELD_ROWS - 1; y++) {
    for (let x = 0; x < SIZE - 1; x++) noteCell(field, alpha, x, y)
  }
  for (let i = 0; i < field.length; i++) alpha[i] >= EDGE_ALPHA && (field[i] = -field[i])
  edge.field = field
  return field
}
function noteCell(field, alpha, x, y) {
  const at = y * SIZE + x
  const a = alpha[at] - EDGE_ALPHA
  const b = alpha[at + 1] - EDGE_ALPHA
  const c = alpha[at + SIZE + 1] - EDGE_ALPHA
  const d = alpha[at + SIZE] - EDGE_ALPHA
  if (a >= 0 === b >= 0 && b >= 0 === c >= 0 && c >= 0 === d >= 0) return
  const cuts = []
  a >= 0 !== b >= 0 && cuts.push(x + a / (a - b), y)
  b >= 0 !== c >= 0 && cuts.push(x + 1, y + b / (b - c))
  d >= 0 !== c >= 0 && cuts.push(x + d / (d - c), y + 1)
  a >= 0 !== d >= 0 && cuts.push(x, y + a / (a - d))
  for (let i = 0; i + 3 < cuts.length; i += 4) notePiece(field, cuts[i], cuts[i + 1], cuts[i + 2], cuts[i + 3], x, y)
}
function notePiece(field, ax, ay, bx, by, x, y) {
  const long2 = Math.max(EPS, (bx - ax) ** 2 + (by - ay) ** 2)
  for (let row = Math.max(0, y - FIELD_REACH); row <= Math.min(FIELD_ROWS - 1, y + FIELD_REACH + 1); row++) {
    for (let col = Math.max(0, x - FIELD_REACH); col <= Math.min(SIZE - 1, x + FIELD_REACH + 1); col++) {
      const u = clamp01(((col - ax) * (bx - ax) + (row - ay) * (by - ay)) / long2)
      const gapX = col - ax - (bx - ax) * u
      const gapY = row - ay - (by - ay) * u
      const gap = Math.sqrt(gapX * gapX + gapY * gapY)
      gap < field[row * SIZE + col] && (field[row * SIZE + col] = gap)
    }
  }
}
//
// The field (dx, dy) px off the point, smooth between its pixels, into POINT[READ].
//
function gapAt(field, dx, dy) {
  const x = Math.max(0, Math.min(SIZE - 1 - EPS, POINT[AT_X] + dx - PIXEL_CENTER))
  const y = Math.max(0, Math.min(FIELD_ROWS - 1 - EPS, POINT[AT_Y] + dy - PIXEL_CENTER - FIELD_TOP))
  const col = Math.floor(x)
  const row = Math.floor(y)
  const at = row * SIZE + col
  const right = Math.min(SIZE - 1, col + 1) - col
  const down = row + 1 < FIELD_ROWS ? SIZE : 0
  const u = x - col
  const v = y - row
  POINT[READ] = mixed(mixed(field[at], field[at + right], u), mixed(field[at + down], field[at + down + right], u), v)
}
function mixed(a, b, share) {
  return a + (b - a) * share
}
function clamp01(v) {
  return Math.max(0, Math.min(1, v))
}
function smooth(v) {
  const u = clamp01(v)
  return u * u * (3 - 2 * u)
}
