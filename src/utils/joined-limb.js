//
// A limb painted as stiff pieces (a thigh, a shin, a foot) drawn as one. Laid piece on
// piece its joints show, however the pieces' ends are softened: the end of the upper one
// is an outline of its own across the lower. So the whole limb is one ribbon, as thick as
// the pieces are painted, that goes round each joint in a bend: the upper
// piece's picture melts into the lower one's on that same ribbon, and no piece has an end
// there. On the inner side of a bend the ribbon reaches no farther than the line that halves
// it: its two arms never lie on each other. No picture is drawn to its painted end at
// a joint (it goes on only SKIN of a cut a cut over the last ROUND cuts there). The limb's first
// end melts into what it grows out of; its last one into what sits on it (a hand), drawn before
// it, its picture drawn on short of its end too (TIP_SKIN over the TIP) — or it ends as it is
// painted (a claw).
//
// A piece is cut at every STEP of its length, from OVER steps before its first joint to as many past
// its last. The pictures go over into each other BLEND cuts either side of a
// joint: the lower one comes in under the upper before the joint, the upper one goes past it, so the
// limb is solid all along and its outline has no step where either starts.
//
const STEPS = 8
const OVER = 2
const ROUND = 3
const SKIN = 0.35
const TIP = 5
const TIP_SKIN = 0.45
const BLEND = 3
const LAST = STEPS + OVER
const BAND_CUTS = STEPS + OVER * 2 + 1
//
// The bend: its radius (of the limb's half thickness there), and how much of a piece it takes at the
// most (of one with a joint at either end: less).
//
const BEND = 1.02
const BEND_MOST = 0.6
const BEND_MOST_BETWEEN = 0.45
const STRAIGHT = 0.01
//
// How solid it is at the cuts of its first end and of its last, and over how many
// cuts the last one is rounded: square, its corners stood out as a haze behind a hand. A limb that
// ends in a claw is a small animal's, its hip on the body's very edge: melting slowly it hung there as
// a ghost, so its root comes in soon, rounded from ROOT_FROM of a cut on, and shows no painted end.
//
const ROOT_FADE = [0, 0, 0.12, 0.35, 0.65, 0.88]
const ROOT_FADE_OPEN = [0, 0, 0.7, 0.95]
const ROOT_ROUND = 2.5
const ROOT_FROM = 0.5
const TIP_FADE = [0, 0.35, 0.75, 0.95]
const TIP_ROUND = 3.5
const SOLID = 128
const RGBA = 4
const HALF = 0.5
const PAD = 1.5
const FINE_MOST = 16
//
// A limb that lies as it did is not laid again (how.kept): its joints within STILL world px of where they
// were laid last (a breath moves them less from frame to frame), its size within STILL_SIZE of its own.
// The engine is told to take it as it is (`hold`: the Kaplay patch): its own test is finer, and the mesh
// it would work it out from again is shared by all limbs.
//
const STILL = 0.06
const STILL_SIZE = 0.005
const BYTE_MAX = 255
//
// Where a cut of the ribbon is: its middle, the way it runs, how far it may reach to either side,
// its own middle off the line between the joints and its half thickness (numbers handed over in one
// array: no garbage a frame).
//
const AT = { X: 0, Y: 1, TX: 2, TY: 3, LEFT: 4, RIGHT: 5, OFF: 6, HALF: 7 }
const PLACES = Object.keys(AT).length
const cut = new Float64Array(PLACES)
const meshesFor = new WeakMap()

/**
 * Reads how a limb's piece lies about the line between its joints (at bake time: a
 * pixel read, off a copy: a canvas read back is kept differently and its picture drawn a shade off).
 * @param {HTMLCanvasElement} src - Its picture
 * @param {{x: number, y: number}} from - Its first joint (px of the picture)
 * @param {{x: number, y: number}} to - Its last one
 * @param {number} [pad=PAD] - How far past its solid px it is drawn (px of the picture: its soft edge)
 * @returns {Array<{u: number, v: number, du: number, dv: number, half: number, off: number}>} At every cut from OVER steps before the first joint to as many past the last: its middle on the picture (shares of it) and from there to its edge, half its thickness and how far its middle lies off the line (px of the picture)
 */
export function bandOf(src, from, to, pad = PAD) {
  const { width: w, height: h } = src
  const data = pixelsOf(src)
  const long = Math.hypot(to.x - from.x, to.y - from.y)
  const dx = (to.x - from.x) / long
  const dy = (to.y - from.y) / long
  const reach = Math.hypot(w, h)
  let off = 0
  return Array.from({ length: BAND_CUTS }, (_, i) => {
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
    const half = first === null ? 0 : (last - first) * HALF + pad
    first === null || (off = (first + last) * HALF)
    return { u: (x - dy * off) / w, v: (y + dx * off) / h, du: -dy * half / w, dv: dx * half / h, half, off }
  })
}

/**
 * Draws the limb.
 * @param {Object} k - Kaplay instance
 * @param {{tex: Object, q: Object}} frame - Its atlas as Kaplay holds it
 * @param {Array<{quad: Object, band: Array<Object>}>} pieces - Its pieces from the body out: the quad on the atlas, the band (bandOf)
 * @param {Array<{x: number, y: number}>} joints - Where its joints are, one more than its pieces
 * @param {Object} how
 * @param {number} how.size - Px a px of its pictures, across
 * @param {boolean} how.mirrored - Its pictures mirrored
 * @param {boolean} how.isOpen - It ends as it is painted (false: it melts into what sits on its end)
 * @param {number} how.fine - Cuts of the ribbon a cut of a piece (1: a small one)
 * @param {Object} [how.color] - The colour it is multiplied by
 * @param {number} [how.opacity=1]
 * @param {Object|null} [how.kept] - What is kept of this very limb while it lies still (createKept)
 */
export function onDraw(k, frame, pieces, joints, how) {
  const { isOpen, fine, color, opacity = 1, kept } = how
  if (!frame || opacity <= 0) return
  const mesh = meshOf(k, pieces.length, fine, isOpen)
  if (!kept || !isStill(k, kept, pieces, joints, how)) {
    lay(mesh, frame, pieces, joints, how, opacity)
    kept && noteLaid(k, kept, pieces, joints, how)
  }
  k.drawPolygon({ pts: mesh.pts, uv: mesh.uv, color: color ?? mesh.white, opacities: mesh.opacities, indices: mesh.idx, tex: frame.tex, kept: kept?.drawn })
}

/**
 * What is kept of one limb from frame to frame, for how.kept.
 * @returns {Object}
 */
export function createKept() {
  return { drawn: { isNew: true, hold: true }, joints: [], piece: null, size: 0, isTurnedOver: false, mirrored: false, opacity: 1, r: 0, g: 0, b: 0 }
}
//
// Every corner of the limb in its place on the mesh.
//
function lay(mesh, frame, pieces, joints, { size, mirrored }, opacity) {
  const hand = mirrored ? -1 : 1
  layPath(mesh.path, pieces, joints, size)
  layCuts(mesh, pieces, size)
  const { count, piece, station, picture, share, solid } = mesh.corners
  for (let i = 0; i < count; i++) {
    layCorner(mesh, i * 2, station[i] * PLACES, frame.q, pieces[piece[i]], picture[i], share[i], hand)
    const seen = opacity * solid[i]
    mesh.opacities[i * 2] = seen
    mesh.opacities[i * 2 + 1] = seen
  }
}
//
// Whether a limb lies, and is lit, as it did when it was last laid.
//
function isStill(k, kept, pieces, joints, { size, mirrored, color, opacity = 1 }) {
  if (kept.drawn.isNew || kept.piece !== pieces[0] || kept.mirrored !== mirrored || kept.opacity !== opacity) return false
  if (Math.abs(size - kept.size) > kept.size * STILL_SIZE) return false
  if (kept.r !== (color?.r ?? BYTE_MAX) || kept.g !== (color?.g ?? BYTE_MAX) || kept.b !== (color?.b ?? BYTE_MAX)) return false
  const { a, b, c, d, e, f } = k._k.gfx.transform
  if (kept.isTurnedOver !== a * d < b * c) return false
  for (let i = 0; i < joints.length; i++) {
    const { x, y } = joints[i]
    if (Math.abs(kept.joints[i * 2] - a * x - c * y - e) > STILL || Math.abs(kept.joints[i * 2 + 1] - b * x - d * y - f) > STILL) return false
  }
  return true
}
function noteLaid(k, kept, pieces, joints, { size, mirrored, color, opacity = 1 }) {
  const { a, b, c, d, e, f } = k._k.gfx.transform
  for (let i = 0; i < joints.length; i++) {
    const { x, y } = joints[i]
    kept.joints[i * 2] = a * x + c * y + e
    kept.joints[i * 2 + 1] = b * x + d * y + f
  }
  kept.drawn.isNew = true
  kept.isTurnedOver = a * d < b * c
  kept.piece = pieces[0]
  kept.size = size
  kept.mirrored = mirrored
  kept.opacity = opacity
  kept.r = color?.r ?? BYTE_MAX
  kept.g = color?.g ?? BYTE_MAX
  kept.b = color?.b ?? BYTE_MAX
}
function pixelsOf(src) {
  const canvas = document.createElement('canvas')
  canvas.width = src.width
  canvas.height = src.height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(src, 0, 0)
  const { data } = ctx.getImageData(0, 0, src.width, src.height)
  canvas.width = 0
  return data
}
//
// The limb's middle line, straight along each piece and in an arc round each joint: the pieces' ways,
// the arcs (their side, radius, how much of a piece they take).
//
function layPath(path, pieces, joints, size) {
  const { arms, bends } = path
  const count = pieces.length
  for (let p = 0; p < count; p++) {
    const arm = arms[p]
    const dx = joints[p + 1].x - joints[p].x
    const dy = joints[p + 1].y - joints[p].y
    arm.x = joints[p].x
    arm.y = joints[p].y
    arm.long = Math.sqrt(dx * dx + dy * dy) || 1
    arm.tx = dx / arm.long
    arm.ty = dy / arm.long
    arm.most = arm.long * (p > 0 && p < count - 1 ? BEND_MOST_BETWEEN : BEND_MOST)
  }
  for (let p = 1; p < count; p++) {
    const bend = bends[p]
    const a = arms[p - 1]
    const b = arms[p]
    const turn = Math.atan2(a.tx * b.ty - a.ty * b.tx, a.tx * b.tx + a.ty * b.ty)
    bend.half = (pieces[p - 1].band[LAST - ROUND].half + pieces[p].band[OVER + ROUND].half) * HALF * size
    bend.side = turn < 0 ? -1 : 1
    bend.slope = Math.tan(Math.min(Math.PI - STRAIGHT, Math.max(STRAIGHT, Math.abs(turn))) * HALF)
    bend.cut = Math.min(bend.half * BEND * bend.slope, a.most, b.most)
    bend.r = bend.cut / bend.slope
    bend.arc = Math.abs(turn) * bend.r * HALF
  }
}
//
// Where the ribbon is at a cut (STEPS a piece, its joints at the whole ones), into `cut`.
//
function placeCut({ arms, bends, count }, p, part) {
  const arm = arms[p]
  const a = bends[p]
  const b = bends[p + 1]
  const straight = arm.long - a.cut - b.cut
  const s = part * (a.arc + straight + b.arc) - a.arc
  const before = p > 0 ? s : 0
  const after = p < count - 1 ? straight - s : 0
  const along = a.cut + (before < 0 ? 0 : after < 0 ? straight : s)
  cut[AT.X] = arm.x + arm.tx * along
  cut[AT.Y] = arm.y + arm.ty * along
  cut[AT.TX] = arm.tx
  cut[AT.TY] = arm.ty
  cut[AT.LEFT] = Infinity
  cut[AT.RIGHT] = Infinity
  if (before < 0 && a.r > 0) turnCut(a, before / a.r)
  if (after < 0 && b.r > 0) turnCut(b, -after / b.r)
  p > 0 && holdIn(a, before)
  p < count - 1 && holdIn(b, after)
}
//
// The cut carried on round a bend from where that starts, `by` rad of it (below 0: back).
//
function turnCut({ side, r }, by) {
  const tx = cut[AT.TX]
  const ty = cut[AT.TY]
  const cx = cut[AT.X] - ty * side * r
  const cy = cut[AT.Y] + tx * side * r
  const cos = Math.cos(by * side)
  const sin = Math.sin(by * side)
  cut[AT.TX] = tx * cos - ty * sin
  cut[AT.TY] = tx * sin + ty * cos
  cut[AT.X] = cx + cut[AT.TY] * side * r
  cut[AT.Y] = cy - cut[AT.TX] * side * r
}
//
// How far it may reach to a bend's inner side, `off` px before that starts.
//
function holdIn({ side, r, slope }, off) {
  const most = r + Math.max(0, off) / slope
  const at = side > 0 ? AT.RIGHT : AT.LEFT
  cut[at] = Math.min(cut[at], most)
}
//
// Every cut of the ribbon in its place: how thick the limb is there, and how far its middle lies off
// its line: as its piece there is painted, but at a joint on the line and as thick as that.
//
function layCuts({ path, stations, places }, pieces, size) {
  const { count, piece, part, picture, share, first, last, round } = stations
  const { bends } = path
  for (let i = 0; i < count; i++) {
    const p = piece[i]
    placeCut(path, p, part[i])
    const { band } = pieces[p]
    const a = band[picture[i]]
    const b = band[picture[i] + 1]
    const own = between(a.half, b.half, share[i]) * size
    cut[AT.HALF] = (own + (bends[p].half - own) * first[i] + (bends[p + 1].half - own) * last[i]) * round[i]
    cut[AT.OFF] = between(a.off, b.off, share[i]) * size * (1 - first[i]) * (1 - last[i])
    places.set(cut, i * PLACES)
  }
}
//
// Which cut of a piece's picture is drawn at a cut of the ribbon (see SKIN, TIP_SKIN).
//
function pictureAt(on, p, count, isOpen) {
  let at = on - p * STEPS + OVER
  if (p < count - 1) at = Math.min(at, LAST - ROUND + Math.max(0, at - LAST + ROUND) * SKIN)
  else if (!isOpen) at = Math.min(at, BAND_CUTS - 1 - TIP + Math.max(0, at - BAND_CUTS + 1 + TIP) * TIP_SKIN)
  return p > 0 || isOpen ? Math.max(at, OVER + ROUND - Math.max(0, OVER + ROUND - at) * SKIN) : at
}
//
// How solid a piece is drawn at a cut: its root and its tip melting, and each joint (see BLEND).
//
function solidAt(on, p, count, isOpen) {
  const first = p > 0 ? eased((on - p * STEPS + BLEND) / BLEND) : fadeAt(isOpen ? ROOT_FADE_OPEN : ROOT_FADE, on + OVER)
  if (p < count - 1) return first * eased(((p + 1) * STEPS + BLEND - on) / BLEND)
  return isOpen ? first : first * fadeAt(TIP_FADE, count * STEPS + OVER - on)
}
function fadeAt(fade, on) {
  const n = Math.floor(on)
  return n >= fade.length ? 1 : between(fade[n], fade[n + 1] ?? 1, on - n)
}
//
// The two corners of one piece's picture at a cut of the ribbon (its numbers from `at` on in the
// places): `f` of the way from the picture's cut n to the next, cut short where a bend's inner side is.
//
function layCorner({ pts, uv, places }, c, at, q, { quad, band }, n, f, hand) {
  const a = band[n]
  const b = band[n + 1]
  const half = places[at + AT.HALF]
  const off = places[at + AT.OFF] * hand
  for (let edge = 0; edge < 2; edge++) {
    const side = (edge * 2 - 1) * hand
    const reach = Math.max(-places[at + AT.LEFT], Math.min(places[at + AT.RIGHT], off + half * side))
    const share = half > 0 ? (reach - off) / half * hand : 0
    const u = between(a.u + a.du * share, b.u + b.du * share, f)
    const v = between(a.v + a.dv * share, b.v + b.dv * share, f)
    const pt = pts[c + edge]
    const on = uv[c + edge]
    pt.x = places[at + AT.X] - places[at + AT.TY] * reach
    pt.y = places[at + AT.Y] + places[at + AT.TX] * reach
    on.x = q.x + (quad.x + quad.w * u) * q.w
    on.y = q.y + (quad.y + quad.h * v) * q.h
  }
}
//
// How much of its thickness is left at a cut near an end of the limb rounded `over` so many cuts.
//
function roundAt(on, over) {
  const u = Math.min(1, Math.max(0, 1 - on / over))
  return Math.sqrt(1 - u * u)
}
function eased(share) {
  const u = Math.max(0, Math.min(1, share))
  return u * u * (3 - 2 * u)
}
function between(a, b, f) {
  return a + (b - a) * f
}
//
// How many cuts of the ribbon a piece lies on, before its first joint and in all.
//
function leadOf(p) {
  return p > 0 ? BLEND : OVER
}
function cutsOf(p, count, fine) {
  return (leadOf(p) + STEPS + (p < count - 1 ? BLEND : OVER)) * fine + 1
}
//
// A mesh for limbs of so many pieces and one kind of end, made once: what depends on a cut's place in
// the limb alone is worked out with it, not once a frame.
//
function meshOf(k, count, fine, isOpen) {
  let meshes = meshesFor.get(k)
  meshes || meshesFor.set(k, (meshes = []))
  const key = (count * FINE_MOST + fine) * 2 + (isOpen ? 1 : 0)
  return meshes[key] ??= newMesh(k, count, fine, isOpen)
}
function newMesh(k, count, fine, isOpen) {
  const idx = []
  let corners = 0
  for (let p = count - 1; p >= 0; p--) {
    const cuts = cutsOf(p, count, fine)
    for (let c = corners; c < corners + (cuts - 1) * 2; c += 2) idx.push(c, c + 1, c + 2, c + 1, c + 3, c + 2)
    corners += cuts * 2
  }
  const all = Array.from({ length: corners })
  const stations = stationsOf(count, fine, isOpen)
  return {
    pts: all.map(() => k.vec2(0, 0)),
    uv: all.map(() => k.vec2(0, 0)),
    opacities: all.map(() => 1),
    idx,
    white: k.rgb(BYTE_MAX, BYTE_MAX, BYTE_MAX),
    stations,
    places: new Float64Array(stations.count * PLACES),
    corners: cornersOf(count, fine, isOpen),
    path: {
      count,
      arms: Array.from({ length: count }, () => ({ x: 0, y: 0, tx: 1, ty: 0, long: 1, most: 0 })),
      bends: Array.from({ length: count + 1 }, () => ({ half: 0, side: 1, slope: 1, cut: 0, r: 0, arc: 0 }))
    }
  }
}
//
// The cuts of the ribbon from its first to its last: the piece each lies on and how far along it
// (`part`), the cut of that one's picture it is as thick as, how near it is to the joint before and
// after, how far the limb's end is rounded there.
//
function stationsOf(count, fine, isOpen) {
  const total = (count * STEPS + OVER * 2) * fine + 1
  const piece = new Uint8Array(total)
  const [part, first, last, round] = Array.from({ length: 4 }, () => new Float64Array(total))
  const pictures = pictureRows(total)
  for (let i = 0; i < total; i++) {
    const on = i / fine - OVER
    const p = Math.max(0, Math.min(count - 1, Math.floor(on / STEPS)))
    piece[i] = p
    part[i] = on / STEPS - p
    first[i] = p > 0 ? eased(1 - (on - p * STEPS) / ROUND) : 0
    last[i] = p < count - 1 ? eased(1 - ((p + 1) * STEPS - on) / ROUND) : 0
    round[i] = isOpen ? roundAt(on + OVER - ROOT_FROM, ROOT_ROUND) : roundAt(count * STEPS + OVER - on, TIP_ROUND)
    setPicture(pictures, i, pictureAt(on, p, count, isOpen))
  }
  return { count: total, piece, part, first, last, round, ...pictures }
}
//
// The pairs of corners in the order they are drawn, the last piece's first: whose picture each is of,
// which cut of the ribbon it lies on, which of the picture's it shows, how solid it is.
//
function cornersOf(count, fine, isOpen) {
  let total = 0
  for (let p = 0; p < count; p++) total += cutsOf(p, count, fine)
  const piece = new Uint8Array(total)
  const station = new Uint16Array(total)
  const solid = new Float64Array(total)
  const pictures = pictureRows(total)
  let at = 0
  for (let p = count - 1; p >= 0; p--) {
    const from = (p * STEPS - leadOf(p) + OVER) * fine
    const cuts = cutsOf(p, count, fine)
    for (let i = 0; i < cuts; i++, at++) {
      const on = (from + i) / fine - OVER
      piece[at] = p
      station[at] = from + i
      solid[at] = solidAt(on, p, count, isOpen)
      setPicture(pictures, at, pictureAt(on, p, count, isOpen))
    }
  }
  return { count: total, piece, station, solid, ...pictures }
}
//
// Places on a piece's picture: the cut before each and how far on to the next.
//
function pictureRows(total) {
  return { picture: new Uint8Array(total), share: new Float64Array(total) }
}
function setPicture({ picture, share }, i, at) {
  picture[i] = Math.min(BAND_CUTS - 2, Math.floor(at))
  share[i] = at - picture[i]
}
