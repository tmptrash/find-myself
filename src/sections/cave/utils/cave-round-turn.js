//
// An animal painted from its side, turning round towards the viewer as a thing
// with a body does, never as a flat picture narrowed and flipped.
//
// It is drawn in the frame of the way it turns to (x to its head, y down, z out
// to the viewer), its yaw going from half a turn (still the way it faced) to
// none: its head swings round past the viewer. Its body is round (drawRound):
// rings along its picture, as high as the picture is solid there, the picture
// laid on both its flanks, its two ends closed. What it has on its two sides — legs,
// feelers, wings — stands out to them (`z`): a leg's bones drawn between its
// joints where they come to lie (project), a feeler along its own bent line, as
// thick as ever (drawRope), a wing as the thin plate it is (drawPlate); a side is told by 1 (the near one once it has turned)
// or -1. A pose painted for the near side and one for the far side go
// over into each other as that side comes round (nearness), so nothing swaps at
// once. Its feet do not slide round with it: they follow by STEPS small steps, one
// half of them half a step after the other (footOf).
//
const RINGS = 22
const ROWS = 11
const FLANKS = 2
const COLS = 96
const SOLID = 150
const FULL = 240
const RGBA = 4
const BYTE_MAX = 255
const HALF = 0.5
const SOFTEN = 2
//
// The rings that close its ends (at its first and its last solid column); a feeler's
// line is read at ROPE points, each on a circle round its root, no farther than SEEK of
// its picture's size from the point before.
//
const CAPS = 2
const ROPE = 9
const SEEK = 0.45
const LAST_RING = RINGS + CAPS * 2
const STEPS = 3
//
// A flank turned from the viewer is up to EDGE_DARK darker; it is laid
// INSET of the way out to the picture's edge, clear of its soft rim.
//
const EDGE_DARK = 0.22
const INSET = 0.96
const LEG_ALONG = 0.25
const CORNERS = 6
const meshFor = new WeakMap()
const shapeFor = new WeakMap()

/**
 * How a turning animal lies, none yet (setTurn).
 * @returns {{share: number, c: number, s: number, foot: {c: number, s: number, up: number}}}
 */
export function create() {
  return { share: 1, c: 1, s: 0, foot: { c: 1, s: 0, up: 0 } }
}

/**
 * Sets how far it has turned.
 * @param {Object} turn - From create
 * @param {number} share - 0 (the way it faced) … 1 (round)
 */
export function setTurn(turn, share) {
  turn.share = share
  const yaw = (1 - smooth(share)) * Math.PI
  turn.c = Math.cos(yaw)
  turn.s = Math.sin(yaw)
}

/**
 * Where a point of it lies across the screen, off its middle.
 * @param {{c: number, s: number}} turn - Its yaw, or a foot's own (footOf)
 * @param {number} x - Toward its head
 * @param {number} z - Out to the viewer once it has turned
 * @returns {number}
 */
export function project(turn, x, z) {
  return x * turn.c - z * turn.s
}

/**
 * How near the viewer a point of it is (over 0: before its middle).
 * @param {Object} turn - From create
 * @param {number} x - Toward its head
 * @param {number} z - Out to the viewer once it has turned
 * @returns {number}
 */
export function depth(turn, x, z) {
  return x * turn.s + z * turn.c
}

/**
 * Whether a leg is drawn before its body: a long body hides a leg of its far side till
 * it is nearly end on, its front one too.
 * @param {Object} turn - From create
 * @param {number} x - Its hip, toward its head
 * @param {number} z - … and out to the viewer once it has turned
 * @returns {boolean}
 */
export function isLegBefore(turn, x, z) {
  return depth(turn, x * LEG_ALONG, z) > 0
}

/**
 * How far a side of it is the near one now, 0 … 1.
 * @param {Object} turn - From create
 * @param {number} side - 1 or -1
 * @returns {number}
 */
export function nearness(turn, side) {
  return (1 + side * turn.c) * HALF
}

/**
 * A foot's own yaw and how far it is lifted (0 … 1): it follows the body by
 * small steps.
 * @param {Object} turn - From create
 * @param {number} group - 0 or 1: which half of the feet it steps with
 * @returns {{c: number, s: number, up: number}} Read at once: one record for all
 */
export function footOf(turn, group) {
  const at = Math.max(0, turn.share * STEPS - group * HALF)
  const step = Math.min(STEPS - 1, Math.floor(at))
  const gone = Math.min(1, (at - step) / HALF)
  const yaw = (1 - (step + smooth(gone)) / STEPS) * Math.PI
  turn.foot.c = Math.cos(yaw)
  turn.foot.s = Math.sin(yaw)
  turn.foot.up = Math.sin(gone * Math.PI)
  return turn.foot
}

/**
 * Lays a leg out as its side comes round: every joint between where the near
 * side's and the far side's painted pose have it, standing `zs` out to its side,
 * its foot (the last joint) by its own steps, a knee half way with it.
 * @param {Object} turn - From create
 * @param {number} side - 1 or -1
 * @param {number} group - 0 or 1: which half of the feet it steps with
 * @param {Array<{x: number, y: number}>} near - The near leg's joints in the frame, hip first
 * @param {Array<{x: number, y: number}>} far - The far leg's
 * @param {Array<number>} zs - How far out each joint stands
 * @param {number} lift - How high a step lifts its foot
 * @param {Array<{x: number, y: number}>} out - Where they lie on the screen, written
 * @returns {Array<{x: number, y: number}>} out
 */
export function layLeg(turn, side, group, near, far, zs, lift, out) {
  const foot = footOf(turn, group)
  const share = nearness(turn, side)
  const last = near.length - 1
  for (let i = 0; i <= last; i++) {
    const on = i / last
    const x = far[i].x + (near[i].x - far[i].x) * share
    out[i].x = project(turn, x, side * zs[i]) * (1 - on) + project(foot, x, side * zs[i]) * on
    out[i].y = far[i].y + (near[i].y - far[i].y) * share - lift * foot.up * on * on
  }
  return out
}

/**
 * Reads how high a part's picture is solid along it (at bake time: a pixel read).
 * @param {CanvasRenderingContext2D} ctx - The canvas it lies on
 * @param {number} x - Its left (px)
 * @param {number} y - Its top
 * @param {number} w - Its width
 * @param {number} h - Its height
 * @returns {{mids: Float32Array, halves: Float32Array}} Down COLS columns, shares of its height
 */
export function profileOf(ctx, x, y, w, h) {
  const { data } = ctx.getImageData(x, y, w, h)
  const mids = new Float32Array(COLS)
  const halves = new Float32Array(COLS)
  let mid = HALF
  for (let i = 0; i < COLS; i++) {
    const col = Math.min(w - 1, Math.floor((i + HALF) / COLS * w))
    let top = -1
    let end = -1
    for (let row = 0; row < h; row++) {
      if (data[(row * w + col) * RGBA + 3] < FULL) continue
      top < 0 && (top = row)
      end = row + 1
    }
    top >= 0 && (mid = (top + end) * HALF / h)
    mids[i] = mid
    halves[i] = top < 0 ? 0 : (end - top) * HALF / h * INSET
  }
  const first = halves.findIndex(half => half > 0)
  const last = halves.findLastIndex(half => half > 0)
  return { mids, halves: softened(halves), from: (first + HALF + 1) / COLS, to: (last + HALF - 1) / COLS }
}

/**
 * Reads the bent line of a thin part (a feeler) from its root to its farthest
 * point, and how thick it is along it (at bake time: a pixel read).
 * @param {CanvasRenderingContext2D} ctx - The canvas it lies on
 * @param {number} x - Its left (px)
 * @param {number} y - Its top
 * @param {number} w - Its width
 * @param {number} h - Its height
 * @param {number} ux - Its root, share of its width
 * @param {number} uy - … and of its height
 * @returns {Array<{u: number, v: number, half: number}>} Points of it: shares of its width and its height, half its thickness (share of its width)
 */
export function ropeOf(ctx, x, y, w, h, ux, uy) {
  const { data } = ctx.getImageData(x, y, w, h)
  const rootX = ux * w
  const rootY = uy * h
  let long = 0
  let tipX = rootX
  let tipY = rootY
  for (let n = 0; n < w * h; n++) {
    const d = data[n * RGBA + 3] < SOLID ? 0 : Math.hypot(n % w - rootX, Math.floor(n / w) - rootY)
    if (d <= long) continue
    long = d
    tipX = n % w
    tipY = Math.floor(n / w)
  }
  const reach = Math.ceil(Math.max(w, h) * SEEK)
  let angle = Math.atan2(tipY - rootY, tipX - rootX)
  const line = Array.from({ length: ROPE }, (_, i) => {
    const r = Math.max(1, long * (ROPE - 1 - i) / (ROPE - 1))
    const run = solidRound(data, w, h, rootX, rootY, r, angle, reach)
    angle += run ? (run.from + run.to) * HALF / r : 0
    return { u: (rootX + Math.cos(angle) * r) / w, v: (rootY + Math.sin(angle) * r) / h, half: run ? (run.to - run.from + 1) * HALF / w : 0 }
  }).reverse()
  line.forEach((point, i) => point.half = i ? point.half * straightness(line, i, w, h, rootX, rootY) : 0)
  line[0].half = line[1].half
  return line
}

/**
 * Draws a part as a round body, in the frame it turns in.
 * @param {Object} k - Kaplay instance
 * @param {{tex: Object, q: Object}} frame - Its atlas as Kaplay holds it
 * @param {Object} part - The part: its quad on the atlas, its size (w, h), its `solid` (profileOf)
 * @param {Object} turn - From create
 * @param {Object} at - Where it is
 * @param {number} at.x - Its pivot in the frame, X
 * @param {number} at.y - Y of it
 * @param {{x: number, y: number}} at.pivot - Its pivot in its picture
 * @param {number} at.breadth - How broad it is, of its height
 * @param {Object} at.color - The colour it is multiplied by
 * @param {number} [at.angle=0] - Its turn in the frame's plane (rad)
 * @param {number} [at.size=1] - Its size
 * @param {number} [at.opacity=1]
 * @param {number} [at.arc=0] - How far it is bent along its whole length, its ends down (rad)
 * @param {number} [at.from=0] - Only what of it lies from here on (share of its length) …
 * @param {number} [at.to=1] - … to here is drawn
 */
export function drawRound(k, frame, part, turn, { x, y, pivot, breadth, color, angle = 0, size = 1, opacity = 1, arc = 0, from = 0, to = 1 }) {
  if (!frame) return
  const mesh = meshOf(k)
  const { pts, colors, idx } = mesh
  const { along, down, out, thick, uv } = shapeOf(k, part, frame.q)
  const cos = Math.cos(angle) * size
  const sin = Math.sin(angle) * size
  const dark = EDGE_DARK * turn.s * turn.s
  for (let ring = 0; ring <= LAST_RING; ring++) {
    const on = along[ring] - pivot.x
    const bent = arc * on / part.w
    const lx = arc ? Math.sin(bent) * part.w / arc : on
    const sag = arc ? (1 - Math.cos(bent)) * part.w / arc : 0
    const acrossX = -Math.sin(angle + bent) * size
    const acrossY = Math.cos(angle + bent) * size
    const midX = (x + lx * cos - sag * sin) * turn.c
    const midY = y + lx * sin + sag * cos
    for (let row = 0; row < ROWS; row++) {
      const i = ring * ROWS + row
      const ly = down[i] - pivot.y
      const px = midX + ly * acrossX * turn.c
      const py = midY + ly * acrossY
      const z = thick[i] * breadth * size * turn.s
      const lit = 1 - out[row] * dark
      const n = cornerAt(ring, 0, row)
      put(pts[n], px - z, py)
      put(pts[n + ROWS], px + z, py)
      tone(colors[n], color, lit)
      tone(colors[n + ROWS], color, lit)
    }
  }
  mesh.used = 0
  for (let ring = 0; ring < LAST_RING; ring++) {
    const u = along[ring] / part.w
    if (u < from || u >= to) continue
    for (let row = 0; row < ROWS - 1; row++) {
      addFacing(mesh, cornerAt(ring, 0, row), 1)
      addFacing(mesh, cornerAt(ring, 1, row), -1)
    }
  }
  idx.length === mesh.used || (idx.length = mesh.used)
  mesh.used && k.drawPolygon({ pts, uv, colors, indices: idx, tex: frame.tex, opacity })
}

/**
 * Draws a thin round part (a feeler) along its own bent line, in the frame it
 * turns in: as thick as ever however it points.
 * @param {Object} k - Kaplay instance
 * @param {{tex: Object, q: Object}} frame - Its atlas as Kaplay holds it
 * @param {Object} part - The part: its quad on the atlas, its size (w, h), its `rope` (ropeOf)
 * @param {Object} turn - From create
 * @param {Object} at - Where it is
 * @param {number} at.x - Its root in the frame, X
 * @param {number} at.y - Y of it
 * @param {number} at.z - Z of it
 * @param {number} at.angle - Its turn in the frame's plane (rad)
 * @param {number} at.outward - How far it leans out of that plane (px a px of it)
 * @param {Object} at.color - The colour it is multiplied by
 * @param {number} [at.size=1] - Its size
 * @param {number} [at.opacity=1]
 */
export function drawRope(k, frame, part, turn, { x, y, z, angle, outward, color, size = 1, opacity = 1 }) {
  if (!frame) return
  const { rope } = meshOf(k)
  const line = part.rope
  const { q } = frame
  const cos = Math.cos(angle) * size
  const sin = Math.sin(angle) * size
  line.forEach(({ u, v }, i) => {
    const px = (u - line[0].u) * part.w
    const py = (v - line[0].v) * part.h
    rope.mid[i].set(project(turn, x + px * cos - py * sin, z + Math.hypot(px, py) * size * outward), y + px * sin + py * cos)
  })
  const hand = turn.c < 0 ? -1 : 1
  line.forEach(({ u, v, half }, i) => {
    const a = Math.max(0, i - 1)
    const b = Math.min(ROPE - 1, i + 1)
    layAcross(rope.pts, i, rope.mid[a], rope.mid[b], rope.mid[i], half * part.w * size * hand, 1, 1)
    layAcross(rope.uv, i, line[a], line[b], line[i], half * part.w, part.w, part.h)
    for (let n = i * 2; n < i * 2 + 2; n++) rope.uv[n].set(q.x + (part.quad.x + part.quad.w * rope.uv[n].x) * q.w, q.y + (part.quad.y + part.quad.h * rope.uv[n].y) * q.h)
  })
  k.drawPolygon({ pts: rope.pts, uv: rope.uv, indices: rope.idx, tex: frame.tex, color, opacity })
}

/**
 * Draws a flat part of it (a wing) standing in depth, in the frame it turns in: its
 * root where it grows, its line from root to tip along `along`, its breadth
 * along `across`.
 * @param {Object} k - Kaplay instance
 * @param {{tex: Object, q: Object}} frame - Its atlas as Kaplay holds it
 * @param {Object} part - The part: its quad on the atlas, its size (w, h)
 * @param {Object} turn - From create
 * @param {Object} at - Where it is
 * @param {{x: number, y: number}} at.root - Its root in its picture
 * @param {{x: number, y: number}} at.tip - Its tip in its picture
 * @param {number} at.x - Its root in the frame, X
 * @param {number} at.y - Y of it
 * @param {number} at.z - Z of it
 * @param {number} at.angle - Where its line points in the frame's plane (rad)
 * @param {number} at.long - Its size along that line
 * @param {number} at.across - … and across it
 * @param {number} at.outward - How far it leans out of that plane along its line (px a px of it)
 * @param {number} at.slant - … and across it
 * @param {Object} at.color - The colour it is multiplied by
 * @param {number} [at.opacity=1]
 */
export function drawPlate(k, frame, part, turn, { root, tip, x, y, z, angle, long, across, outward, slant, color, opacity = 1 }) {
  if (!frame) return
  const { plate } = meshOf(k)
  const { q } = frame
  const own = Math.atan2(tip.y - root.y, tip.x - root.x)
  const cos = Math.cos(own)
  const sin = Math.sin(own)
  for (let i = 0; i < plate.pts.length; i++) {
    const u = i & 1
    const v = i >> 1
    const px = u * part.w - root.x
    const py = v * part.h - root.y
    const a = (px * cos + py * sin) * long
    const b = (py * cos - px * sin) * across
    plate.pts[i].set(project(turn, x + a * Math.cos(angle) - b * Math.sin(angle), z + a * outward + b * slant), y + a * Math.sin(angle) + b * Math.cos(angle))
    plate.uv[i].set(q.x + (part.quad.x + part.quad.w * u) * q.w, q.y + (part.quad.y + part.quad.h * v) * q.h)
  }
  k.drawPolygon({ pts: plate.pts, uv: plate.uv, indices: plate.idx, tex: frame.tex, color, opacity })
}

/**
 * A side's colour as it comes round: its far one's and its near one's mixed.
 * @param {Object} out - A Kaplay colour, written
 * @param {Object} far - The far side's
 * @param {Object} near - The near side's
 * @param {number} share - nearness
 * @returns {Object} out
 */
export function sideColor(out, far, near, share) {
  out.r = far.r + (near.r - far.r) * share
  out.g = far.g + (near.g - far.g) * share
  out.b = far.b + (near.b - far.b) * share
  return out
}
function meshOf(k) {
  let mesh = meshFor.get(k)
  mesh || meshFor.set(k, (mesh = newMesh(k)))
  return mesh
}
function newMesh(k) {
  const corners = Array.from({ length: (LAST_RING + 1) * FLANKS * ROWS })
  const four = Array.from({ length: 4 })
  const line = Array.from({ length: ROPE })
  const edges = Array.from({ length: ROPE * 2 })
  return {
    pts: corners.map(() => k.vec2(0, 0)),
    colors: corners.map(() => k.rgb(BYTE_MAX, BYTE_MAX, BYTE_MAX)),
    idx: [],
    used: 0,
    rope: { mid: line.map(() => k.vec2(0, 0)), pts: edges.map(() => k.vec2(0, 0)), uv: edges.map(() => k.vec2(0, 0)), idx: line.slice(1).flatMap((_, i) => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2]) },
    plate: { pts: four.map(() => k.vec2(0, 0)), uv: four.map(() => k.vec2(0, 0)), idx: [0, 1, 2, 1, 3, 2] }
  }
}
//
// What of a round part is the same however it turns, worked out once: where its rings lie along it,
// how far down its picture and how far out of its plane (its breadth 1) each corner of one side is
// (`out`: of its half height, by its row), the corners' places on the atlas.
//
function shapeOf(k, part, q) {
  const kept = shapeFor.get(part)
  if (kept?.q === q) return kept
  const shape = kept ?? newShape(k, part)
  shape.q = q
  shapeFor.set(part, shape)
  const { quad } = part
  for (let ring = 0; ring <= LAST_RING; ring++) {
    const u = ringAt(part.solid, ring)
    for (let row = 0; row < ROWS; row++) {
      const v = shape.down[ring * ROWS + row] / part.h
      for (let flank = 0; flank < FLANKS; flank++) shape.uv[cornerAt(ring, flank, row)].set(q.x + (quad.x + quad.w * u) * q.w, q.y + (quad.y + quad.h * v) * q.h)
    }
  }
  return shape
}
function newShape(k, { solid, w, h }) {
  const along = new Float64Array(LAST_RING + 1)
  const down = new Float64Array((LAST_RING + 1) * ROWS)
  const thick = new Float64Array(down.length)
  const out = Float64Array.from({ length: ROWS }, (_, row) => (isInside(row) ? Math.sin(roundOf(row)) : 0))
  for (let ring = 0; ring <= LAST_RING; ring++) {
    const u = ringAt(solid, ring)
    const mid = bandAt(solid.mids, u)
    const half = ring < CAPS || ring > LAST_RING - CAPS ? 0 : bandAt(solid.halves, u)
    along[ring] = u * w
    for (let row = 0; row < ROWS; row++) {
      down[ring * ROWS + row] = (isInside(row) ? mid - half * Math.cos(roundOf(row)) : row / (ROWS - 1)) * h
      thick[ring * ROWS + row] = out[row] * half * h
    }
  }
  return { q: null, along, down, out, thick, uv: Array.from({ length: down.length * FLANKS }, () => k.vec2(0, 0)) }
}
//
// A row of its round face (the first and the last lie on the picture's rim), and how far round it.
//
function isInside(row) {
  return row > 0 && row < ROWS - 1
}
function roundOf(row) {
  return Math.PI * (row - 1) / (ROWS - 3)
}
//
// Where along its picture a ring lies: the soft rim, the solid part between its first and its
// last column, the soft rim again. CAPS rings at either end are drawn in to its middle.
//
function ringAt({ from, to }, ring) {
  if (ring === 0 || ring === LAST_RING) return ring / LAST_RING
  return from + (to - from) * Math.max(0, Math.min(1, (ring - CAPS) / RINGS))
}
//
// The two edges of a line at point `i` (`at`), `half` px to either side of it
// across the way it runs from `a` to `b`; the line's own points may be shares of a
// picture `w` by `h` px.
//
function layAcross(out, i, a, b, at, half, w, h) {
  const ax = xOf(a) * w
  const ay = yOf(a) * h
  const dx = xOf(b) * w - ax
  const dy = yOf(b) * h - ay
  const len = Math.hypot(dx, dy) || 1
  out[i * 2].set(xOf(at) - dy / len * half / w, yOf(at) + dx / len * half / h)
  out[i * 2 + 1].set(xOf(at) + dy / len * half / w, yOf(at) - dx / len * half / h)
}
function xOf(p) {
  return p.x ?? p.u
}
function yOf(p) {
  return p.y ?? p.v
}
//
// The solid run of a thin part on the circle `r` px round its root, the one nearest to
// `angle`: px along the circle off it; null for none.
//
function solidRound(data, w, h, x, y, r, angle, reach) {
  const most = Math.ceil(Math.min(reach, r * Math.PI * HALF))
  let best = null
  let from = null
  for (let d = -most; d <= most + 1; d++) {
    const px = Math.round(x + Math.cos(angle + d / r) * r)
    const py = Math.round(y + Math.sin(angle + d / r) * r)
    const solid = d <= most && px >= 0 && py >= 0 && px < w && py < h && data[(py * w + px) * RGBA + 3] >= SOLID
    solid && (from ??= d)
    if (solid || from === null) continue
    const off = Math.abs((from + d - 1) * HALF)
    if (!best || off < best.off) best = { from, to: d - 1, off }
    from = null
  }
  return best
}
//
// How straight away from its root a thin part runs at a point of its line (1: straight): a
// circle round the root cuts it that much too wide.
//
function straightness(line, i, w, h, rootX, rootY) {
  const a = line[i - 1]
  const b = line[Math.min(line.length - 1, i + 1)]
  const x = (b.u - a.u) * w
  const y = (b.v - a.v) * h
  const outX = line[i].u * w - rootX
  const outY = line[i].v * h - rootY
  return Math.abs(x * outX + y * outY) / (Math.hypot(x, y) * Math.hypot(outX, outY) || 1)
}
function cornerAt(ring, flank, row) {
  return (ring * FLANKS + flank) * ROWS + row
}
//
// The four-cornered piece from corner `a` to the next ring's and the next
// row's, if it is turned to the viewer: its corners run round that way
// (`seen`: 1 or -1).
//
function addFacing(mesh, a, seen) {
  const { pts, idx } = mesh
  const b = a + ROWS * FLANKS
  const p = pts[a]
  const area = (pts[b + 1].x - p.x) * (pts[a + 1].y - pts[b].y) - (pts[b + 1].y - p.y) * (pts[a + 1].x - pts[b].x)
  if (area * seen <= 0) return
  const n = mesh.used
  idx[n] = a
  idx[n + 1] = b
  idx[n + 2] = a + 1
  idx[n + 3] = b
  idx[n + 4] = b + 1
  idx[n + 5] = a + 1
  mesh.used += CORNERS
}
function put(point, x, y) {
  point.x = x
  point.y = y
}
function tone(out, color, lit) {
  out.r = color.r * lit
  out.g = color.g * lit
  out.b = color.b * lit
}
function bandAt(bands, u) {
  const at = Math.max(0, Math.min(COLS - 1, u * COLS - HALF))
  const i = Math.min(COLS - 2, Math.floor(at))
  return bands[i] + (bands[i + 1] - bands[i]) * (at - i)
}
function softened(bands) {
  return bands.map((_, i) => {
    let sum = 0
    let n = 0
    for (let j = Math.max(0, i - SOFTEN); j <= Math.min(COLS - 1, i + SOFTEN); j++) {
      sum += bands[j]
      n++
    }
    return Math.min(bands[i], sum / n)
  })
}
function smooth(u) {
  return u * u * (3 - 2 * u)
}
