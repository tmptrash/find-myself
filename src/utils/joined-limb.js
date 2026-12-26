//
// A limb painted as two stiff pieces (a thigh and a shin) drawn as one. Laid piece on
// piece its joint shows, however the pieces' ends are softened: the end of the upper one
// is an outline of its own across the lower. So the whole limb is one ribbon, as thick as
// the pieces are painted, that goes round the joint in a bend: the upper
// piece's picture melts into the lower one's on that same ribbon, and no piece has an end
// there. On the inner side of the bend the ribbon reaches no farther than the line that halves
// it: its two arms never lie on each other. Neither picture is drawn to its painted end at
// the joint (it goes on only SKIN of a cut a cut over the last ROUND cuts), the lower one's
// not at the limb's end either (TIP_SKIN over the TIP). The limb's own two ends melt into what
// it grows out of and into what sits on its end (a hand), drawn before it.
//
// A piece is cut at every STEP of its length, from OVER steps before the limb's end; the
// ribbon FINE times as often. The pictures go over into each other BLEND cuts either side of the
// joint: the lower one comes in under the upper before the joint, the upper one goes past it, so the
// limb is solid all along and its outline has no step where either starts.
//
const STEPS = 8
const OVER = 2
const ROUND = 3
const SKIN = 0.35
const TIP = 5
const TIP_SKIN = 0.45
const FINE = 2
const BLEND = 3
const JOINT = OVER + STEPS
const CUTS = JOINT * 2 * FINE + 1
const PIECE_CUTS = (JOINT + BLEND) * FINE + 1
const LOWER_FROM = CUTS - PIECE_CUTS
//
// The bend: its radius (of the limb's half thickness there), and how much of the shorter
// piece it takes at the most.
//
const BEND = 1.02
const BEND_MOST = 0.6
const STRAIGHT = 0.01
//
// How solid it is at the cuts of its first end and of its last, and over how many
// cuts the last one is rounded: square, its corners stood out as a haze behind a hand.
//
const ROOT_FADE = [0, 0, 0.12, 0.35, 0.65, 0.88]
const TIP_FADE = [0, 0.35, 0.75, 0.95]
const TIP_ROUND = 3.5
const SOLID = 128
const RGBA = 4
const HALF = 0.5
const PAD = 1.5
const BYTE_MAX = 255
//
// Where a cut of the ribbon is: its middle, the way it runs, how far it may reach to the inner side
// of the bend (numbers handed over in one array: no garbage a frame).
//
const AT = { X: 0, Y: 1, TX: 2, TY: 3, INNER: 4 }
const cut = new Float64Array(Object.keys(AT).length)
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
  const joint = (upper.band[JOINT - ROUND].half + lower.band[OVER + ROUND].half) * HALF * size
  const { path } = mesh
  mesh.color = color ?? mesh.white
  mesh.opacity = opacity
  layPath(path, x1, y1, x2, y2, x3, y3, joint)
  for (let i = 0; i < CUTS; i++) {
    const on = i / FINE
    placeCut(path, on)
    const upperAt = skinAt(on)
    const lowerAt = STEPS + OVER * 2 - lowerSkinAt(JOINT * 2 - on)
    const half = on <= JOINT ? halfAt(upper.band, upperAt, JOINT - on, joint, size) : halfAt(lower.band, lowerAt, on - JOINT, joint, size) * roundAt(JOINT * 2 - on)
    i < PIECE_CUTS && layCut(mesh, PIECE_CUTS + i, frame.q, upper, upperAt, half, mirrored ? -1 : 1, fadeAt(ROOT_FADE, on) * eased((JOINT + BLEND - on) / BLEND))
    i >= LOWER_FROM && layCut(mesh, i - LOWER_FROM, frame.q, lower, lowerAt, half, mirrored ? -1 : 1, fadeAt(TIP_FADE, JOINT * 2 - on) * eased((on - JOINT + BLEND) / BLEND))
  }
  k.drawPolygon({ pts: mesh.pts, uv: mesh.uv, colors: mesh.colors, opacities: mesh.opacities, indices: mesh.idx, tex: frame.tex })
}
//
// The limb's middle line: straight, round the joint in an arc about (cx, cy), straight.
//
function layPath(path, x1, y1, x2, y2, x3, y3, joint) {
  const long1 = Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2) || 1
  const long2 = Math.sqrt((x3 - x2) ** 2 + (y3 - y2) ** 2) || 1
  path.x1 = x1
  path.y1 = y1
  path.x3 = x3
  path.y3 = y3
  path.tx1 = (x2 - x1) / long1
  path.ty1 = (y2 - y1) / long1
  path.tx2 = (x3 - x2) / long2
  path.ty2 = (y3 - y2) / long2
  const turn = Math.atan2(path.tx1 * path.ty2 - path.ty1 * path.tx2, path.tx1 * path.tx2 + path.ty1 * path.ty2)
  const slope = Math.tan(Math.min(Math.PI - STRAIGHT, Math.max(STRAIGHT, Math.abs(turn))) * HALF)
  const cutOff = Math.min(joint * BEND * slope, Math.min(long1, long2) * BEND_MOST)
  path.side = turn < 0 ? -1 : 1
  path.slope = slope
  path.r = cutOff / slope
  path.near = long1 - cutOff
  path.far = long2 - cutOff
  path.arc = Math.abs(turn) * path.r
  path.cx = x1 + path.tx1 * path.near - path.ty1 * path.side * path.r
  path.cy = y1 + path.ty1 * path.near + path.tx1 * path.side * path.r
}
//
// Where the ribbon is at a cut (JOINT: the middle of its bend), into `cut`.
//
function placeCut(path, on) {
  const isUpper = on <= JOINT
  const arm = isUpper ? path.near : path.far
  const s = (isUpper ? on - OVER : JOINT * 2 - OVER - on) / STEPS * (arm + path.arc * HALF)
  const tx = isUpper ? path.tx1 : path.tx2
  const ty = isUpper ? path.ty1 : path.ty2
  if (s <= arm) {
    const way = isUpper ? 1 : -1
    cut[AT.X] = (isUpper ? path.x1 : path.x3) + tx * s * way
    cut[AT.Y] = (isUpper ? path.y1 : path.y3) + ty * s * way
    cut[AT.TX] = tx
    cut[AT.TY] = ty
    cut[AT.INNER] = path.r + (arm - s) / path.slope
    return
  }
  const turned = (s - arm) / path.r * path.side * (isUpper ? 1 : -1)
  const cos = Math.cos(turned)
  const sin = Math.sin(turned)
  cut[AT.TX] = tx * cos - ty * sin
  cut[AT.TY] = tx * sin + ty * cos
  cut[AT.X] = path.cx + cut[AT.TY] * path.side * path.r
  cut[AT.Y] = path.cy - cut[AT.TX] * path.side * path.r
  cut[AT.INNER] = path.r
}
//
// Half the limb's thickness at a cut of a piece, going over into `joint` toward the joint.
//
function halfAt(band, at, away, joint, size) {
  const n = Math.min(band.length - 2, Math.floor(at))
  const own = between(band[n].half, band[n + 1].half, at - n) * size
  return own + (joint - own) * eased(1 - away / ROUND)
}
//
// Which cut of a piece's picture is drawn so far along the piece from its far end (see
// SKIN, TIP_SKIN).
//
function skinAt(on) {
  return Math.min(on, JOINT - ROUND + Math.max(0, on - JOINT + ROUND) * SKIN)
}
function lowerSkinAt(on) {
  return skinAt(Math.max(on, TIP - (TIP - on) * TIP_SKIN))
}
function fadeAt(fade, on) {
  const n = Math.floor(on)
  return n >= fade.length ? 1 : between(fade[n], fade[n + 1] ?? 1, on - n)
}
//
// The two corners of one piece's picture at the cut last placed: cut `at` of the
// picture, cut short where the bend's inner side is.
//
function layCut(mesh, row, q, { quad, band }, at, half, hand, fade) {
  const n = Math.min(band.length - 2, Math.floor(at))
  const a = band[n]
  const b = band[n + 1]
  const f = at - n
  for (let edge = -1; edge <= 1; edge += 2) {
    const c = row * 2 + (edge + 1) * HALF
    const reach = edge * hand === mesh.path.side ? Math.min(half, cut[AT.INNER]) : half
    const share = half > 0 ? reach / half * edge : 0
    const u = between(a.u + a.du * share, b.u + b.du * share, f)
    const v = between(a.v + a.dv * share, b.v + b.dv * share, f)
    mesh.pts[c].set(cut[AT.X] - cut[AT.TY] * reach * hand * edge, cut[AT.Y] + cut[AT.TX] * reach * hand * edge)
    mesh.uv[c].set(q.x + (quad.x + quad.w * u) * q.w, q.y + (quad.y + quad.h * v) * q.h)
    mesh.colors[c] = mesh.color
    mesh.opacities[c] = mesh.opacity * fade
  }
}
//
// How much of its thickness is left at a cut near the limb's rounded end.
//
function roundAt(on) {
  const u = Math.max(0, 1 - on / TIP_ROUND)
  return Math.sqrt(1 - u * u)
}
function eased(share) {
  const u = Math.max(0, Math.min(1, share))
  return u * u * (3 - 2 * u)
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
  const corners = Array.from({ length: PIECE_CUTS * 2 * 2 })
  const white = k.rgb(BYTE_MAX, BYTE_MAX, BYTE_MAX)
  return {
    pts: corners.map(() => k.vec2(0, 0)),
    uv: corners.map(() => k.vec2(0, 0)),
    colors: corners.map(() => white),
    opacities: corners.map(() => 1),
    idx: corners.flatMap((_, c) => (c % 2 || c % (PIECE_CUTS * 2) === PIECE_CUTS * 2 - 2 ? [] : [c, c + 1, c + 2, c + 1, c + 3, c + 2])),
    path: { x1: 0, y1: 0, x3: 0, y3: 0, tx1: 0, ty1: 0, tx2: 0, ty2: 0, side: 1, slope: 1, r: 0, near: 0, far: 0, arc: 0, cx: 0, cy: 0 },
    white,
    color: white,
    opacity: 1
  }
}
