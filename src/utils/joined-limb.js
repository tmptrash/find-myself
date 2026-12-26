//
// A limb painted as two stiff pieces (a thigh and a shin) drawn as one: laid piece on
// piece its joint shows, as a step in its outline and a line across it, however
// the pieces' ends are softened. So each piece is drawn cut by cut along the line between
// its joints, as thick as it is painted, but toward the joint they share going over into
// one thickness, and ends there in a half circle of it: whichever way the joint is bent
// the two make one outline. The upper piece's picture melts into the
// lower one's over that half circle, and neither picture is drawn to its painted
// end (it goes on only SKIN of a cut a cut over the last ROUND cuts, the lower one's
// TIP_SKIN over the TIP at the limb's end). Its own two ends
// melt into what it grows out of and into what sits on its end (a hand), drawn before it.
//
// A piece is cut at every STEP of its length, from OVER steps before the limb's end, and
// CAP times round its half circle.
//
const STEPS = 8
const OVER = 2
const ROUND = 3
const SKIN = 0.35
const CAP = 4
const TIP = 5
const TIP_SKIN = 0.45
const CUTS = OVER + STEPS + 1 + CAP
const JOINT = OVER + STEPS
//
// How solid it is at its first cuts and its last, and the upper piece at the cuts of
// its half circle.
//
const ROOT_FADE = [0, 0, 0.35, 0.8]
const TIP_FADE = [0, 0.25, 0.6, 0.9]
const JOINT_FADE = [1, 0.8, 0.5, 0.2, 0]
const SOLID = 128
const RGBA = 4
const HALF = 0.5
const PAD = 1.5
const BYTE_MAX = 255
const meshFor = new WeakMap()

/**
 * Reads how a limb's piece lies about the line between its joints (at bake time: a
 * pixel read).
 * @param {HTMLCanvasElement} src - Its picture
 * @param {{x: number, y: number}} from - Its first joint (px of the picture)
 * @param {{x: number, y: number}} to - Its last one
 * @returns {Array<{u: number, v: number, du: number, dv: number, half: number}>} At every cut from OVER steps before the first joint to as many past the last: its middle on the picture (shares of it) and from there to its edge, and half its thickness (px of the picture)
 */
export function bandOf(src, from, to) {
  const { width: w, height: h } = src
  const { data } = src.getContext('2d').getImageData(0, 0, w, h)
  const long = Math.hypot(to.x - from.x, to.y - from.y)
  const dx = (to.x - from.x) / long
  const dy = (to.y - from.y) / long
  const reach = Math.hypot(w, h)
  let off = 0
  return Array.from({ length: STEPS + OVER * 2 + 1 }, (_, i) => {
    const on = (i - OVER) / STEPS * long
    const x = from.x + dx * on
    const y = from.y + dy * on
    let first = null
    let last = 0
    for (let d = -reach; d <= reach; d++) {
      const px = Math.round(x - dy * d)
      const py = Math.round(y + dx * d)
      if (px < 0 || py < 0 || px >= w || py >= h || data[(py * w + px) * RGBA + 3] < SOLID) continue
      first ??= d
      last = d
    }
    const half = first === null ? 0 : (last - first) * HALF + PAD
    first === null || (off = (first + last) * HALF)
    return { u: (x - dy * off) / w, v: (y + dx * off) / h, du: -dy * half / w, dv: dx * half / h, half }
  })
}

/**
 * Draws the limb.
 * @param {Object} k - Kaplay instance
 * @param {{tex: Object, q: Object}} frame - Its atlas as Kaplay holds it
 * @param {Object} upper - Its first piece: its quad on the atlas, its `band` (bandOf)
 * @param {Object} lower - Its second one
 * @param {Object} at - Where it is
 * @param {number} at.x1 - Its first joint, X
 * @param {number} at.y1 - Y of it
 * @param {number} at.x2 - The joint between them, X
 * @param {number} at.y2 - Y of it
 * @param {number} at.x3 - Its last joint, X
 * @param {number} at.y3 - Y of it
 * @param {number} at.size - Px a px of its pictures
 * @param {boolean} at.mirrored - Its pictures mirrored
 * @param {Object} [at.color] - The colour it is multiplied by
 * @param {number} [at.opacity=1]
 */
export function onDraw(k, frame, upper, lower, { x1, y1, x2, y2, x3, y3, size, mirrored, color, opacity = 1 }) {
  if (!frame) return
  const mesh = meshOf(k)
  const upperEnd = upper.band[JOINT - ROUND].half
  const lowerEnd = lower.band[OVER + ROUND].half
  const joint = (upperEnd + lowerEnd) * HALF * size
  mesh.color = color ?? mesh.white
  mesh.opacity = opacity
  layPiece(mesh, 0, frame.q, lower, true, x3, y3, x2, y2, size, mirrored ? 1 : -1, joint)
  layPiece(mesh, CUTS, frame.q, upper, false, x1, y1, x2, y2, size, mirrored ? -1 : 1, joint)
  k.drawPolygon({ pts: mesh.pts, uv: mesh.uv, colors: mesh.colors, opacities: mesh.opacities, indices: mesh.idx, tex: frame.tex })
}
//
// One piece's corners, cut by cut from the limb's end (ax, ay) to the joint (bx, by)
// and round it; the lower piece's picture is read from its far end (`lower`), its
// edges the other way round (`hand`).
//
function layPiece(mesh, start, q, { quad, band }, lower, ax, ay, bx, by, size, hand, joint) {
  const long = Math.hypot(bx - ax, by - ay) || 1
  const tx = (bx - ax) / long
  const ty = (by - ay) / long
  const last = band.length - 1
  for (let i = 0; i < CUTS; i++) {
    const turn = Math.max(0, i - JOINT) / CAP * Math.PI * HALF
    const on = (Math.min(i, JOINT) - OVER) / STEPS * long + Math.sin(turn) * joint
    const near = Math.max(0, Math.min(1, (i - JOINT + ROUND) / ROUND))
    const from = lower ? Math.max(i, TIP - (TIP - i) * TIP_SKIN) : i
    const at = Math.min(from, JOINT - ROUND + Math.max(0, i - JOINT + ROUND) * SKIN)
    const n = Math.floor(at)
    const a = band[lower ? last - n : n]
    const b = band[lower ? last - n - 1 : n + 1]
    const f = at - n
    const own = between(a.half, b.half, f) * size
    const half = (own + (joint - own) * near * near * (3 - 2 * near)) * Math.cos(turn) * hand
    for (let edge = -1; edge <= 1; edge += 2) {
      const c = (start + i) * 2 + (edge + 1) * HALF
      const u = between(a.u + a.du * edge, b.u + b.du * edge, f)
      const v = between(a.v + a.dv * edge, b.v + b.dv * edge, f)
      mesh.pts[c].set(ax + tx * on - ty * half * edge, ay + ty * on + tx * half * edge)
      mesh.uv[c].set(q.x + (quad.x + quad.w * u) * q.w, q.y + (quad.y + quad.h * v) * q.h)
      mesh.colors[c] = mesh.color
      mesh.opacities[c] = mesh.opacity * (lower ? TIP_FADE[i] ?? 1 : ROOT_FADE[i] ?? JOINT_FADE[i - JOINT] ?? 1)
    }
  }
}
function between(a, b, f) {
  return a + (b - a) * f
}
function meshOf(k) {
  let mesh = meshFor.get(k)
  mesh || meshFor.set(k, (mesh = newMesh(k)))
  return mesh
}
function newMesh(k) {
  const corners = Array.from({ length: CUTS * 2 * 2 })
  const white = k.rgb(BYTE_MAX, BYTE_MAX, BYTE_MAX)
  return {
    pts: corners.map(() => k.vec2(0, 0)),
    uv: corners.map(() => k.vec2(0, 0)),
    colors: corners.map(() => white),
    opacities: corners.map(() => 1),
    idx: corners.flatMap((_, c) => (c % 2 || c % (CUTS * 2) === CUTS * 2 - 2 ? [] : [c, c + 1, c + 2, c + 1, c + 3, c + 2])),
    white,
    color: white,
    opacity: 1
  }
}
