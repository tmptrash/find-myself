import * as MeasuredWay from '../../../utils/measured-way.js'

//
// The water flower put together of its parts (forest-water-flower-picture.js)
// and bent. The stem is a strip along its vein: it stands fast at its foot and
// gives way more and more up to its end (STIFF: how much of its lower part
// hardly moves), so it goes on into its root with no kink; the bell goes with that end as one
// piece. Each of the leaves bends by itself round its own foot, its tip the
// most (LEAF_STIFF). All of it turns about the foot by an angle times a share:
// the end of the stem and the bell by all of it. The stem's strip is STRIP_MORE of
// its breadth, its soft edge in it.
//
// A part is a mesh: its points as they stand at rest, from the stem's foot
// (`home`), each with its share.
//
const STEM_STEPS = 26
const STIFF = 1.3
const LEAF_GRID = { across: 6, down: 4 }
const LEAF_STIFF = 0.7
const TANGENT = 3
const STRIP_MORE = 1.25
const WHOLE = [{ x: 0, y: 0, share: 1 }, { x: 1, y: 0, share: 1 }, { x: 0, y: 1, share: 1 }, { x: 1, y: 1, share: 1 }]

/**
 * Creates the flower's meshes, standing at rest.
 * @param {Object} k - Kaplay instance
 * @param {Object} picture - The baked parts (forest-water-flower-picture.js load)
 * @returns {Object} Shape inst (`leaves` in the picture's order, each with the span it takes from the foot, `x1`..`x2`; `vein`: the stem's middle line, measured)
 */
export function create(k, picture) {
  const vein = MeasuredWay.measured(picture.vein)
  return {
    k,
    vein,
    stem: createStem(k, picture, vein),
    bell: createMesh(k, picture.bell, WHOLE.map(({ x, y, share }) => ({ u: x, v: y, share })), 1, { x: 0, y: 0 }),
    leaves: picture.leaves.map(leaf => createLeaf(k, leaf))
  }
}

/**
 * Bends all of it.
 * @param {Object} inst - Shape inst
 * @param {number} x - World X of the stem's foot
 * @param {number} y - World Y of the ground line
 * @param {number} angle - How far the stem's end has turned round its foot (rad)
 * @param {number[]} leafAngles - The same of every leaf's tip
 */
export function pose(inst, x, y, angle, leafAngles) {
  poseMesh(inst.stem, x, y, angle)
  poseMesh(inst.bell, x, y, angle)
  inst.leaves.forEach((leaf, i) => poseMesh(leaf, x, y, leafAngles[i]))
}

/**
 * Where a point of the stem's vein is now.
 * @param {Object} inst - Shape inst
 * @param {number} s - Px along the vein from the stem's foot
 * @param {number} angle - How far the stem's end has turned (rad)
 * @param {{x: number, y: number}} out - Written: from the stem's foot (px)
 */
export function veinPoint(inst, s, angle, out) {
  const { x, y } = MeasuredWay.pointAt(inst.vein, s)
  turn(x, y, angle * stemShare(inst.vein, s), out)
}

/**
 * Draws the stem and the bell on it.
 * @param {Object} inst - Shape inst
 * @param {Object|null} paint - What it is drawn with: opacity, colour, shader, blend
 */
export function drawStem(inst, paint) {
  drawMesh(inst.stem, paint)
  drawMesh(inst.bell, paint)
}

/**
 * Draws the leaves behind the stem, or those in front of it.
 * @param {Object} inst - Shape inst
 * @param {boolean} isFront - Those in front
 * @param {Object|null} paint - What they are drawn with
 */
export function drawLeaves(inst, isFront, paint) {
  inst.leaves.forEach(leaf => leaf.isFront === isFront && drawMesh(leaf, paint))
}

function stemShare(vein, s) {
  return Math.pow(Math.max(0, Math.min(1, s / vein.at(-1).s)), STIFF)
}
//
// The stem as a strip along its vein, a pair of points either side of it at
// every station.
//
function createStem(k, picture, vein) {
  const { stem, half } = picture
  const long = vein.at(-1).s
  const grid = []
  for (let i = 0; i <= STEM_STEPS; i++) {
    const s = long * i / STEM_STEPS
    const at = MeasuredWay.pointAt(vein, s)
    const [a, b] = [MeasuredWay.pointAt(vein, Math.max(0, s - TANGENT)), MeasuredWay.pointAt(vein, s + TANGENT)]
    const d = Math.hypot(b.x - a.x, b.y - a.y) || 1
    const nx = (a.y - b.y) / d * half * STRIP_MORE
    const ny = (b.x - a.x) / d * half * STRIP_MORE
    const share = stemShare(vein, s)
    grid.push(onPart(stem, at.x + nx, at.y + ny, share), onPart(stem, at.x - nx, at.y - ny, share))
  }
  return createMesh(k, stem, grid, 1, { x: 0, y: 0 })
}
function onPart(part, x, y, share) {
  return { u: (x - part.x) / part.w, v: (y - part.y) / part.h, share }
}
//
// A leaf as a net over its picture, every point giving way by how far it is
// from the leaf's foot.
//
function createLeaf(k, leaf) {
  const { across, down } = LEAF_GRID
  const grid = []
  for (let row = 0; row <= down; row++) for (let col = 0; col <= across; col++) grid.push({ u: col / across, v: row / down, share: 0 })
  const far = grid.map(({ u, v }) => Math.hypot(leaf.x + u * leaf.w - leaf.base.x, leaf.y + v * leaf.h - leaf.base.y))
  const most = Math.max(leaf.w, leaf.h)
  grid.forEach((point, i) => (point.share = Math.pow(Math.min(1, far[i] / most), LEAF_STIFF)))
  const mesh = createMesh(k, leaf, grid, across, leaf.base)
  mesh.home.forEach(point => turn(point.x, point.y, leaf.tilt, point))
  const xs = mesh.home.map(point => point.x + leaf.base.x)
  return { ...mesh, isFront: leaf.isFront, x1: Math.min(...xs), x2: Math.max(...xs) }
}
//
// A mesh of rows of `across` cells over a part's picture, turning round `hub`.
//
function createMesh(k, part, grid, across, hub) {
  const indices = []
  const row = across + 1
  for (let i = 0; i + row < grid.length; i++) {
    if (i % row === across) continue
    indices.push(i, i + 1, i + row, i + 1, i + row + 1, i + row)
  }
  return {
    k,
    sprite: part.sprite,
    hub,
    home: grid.map(({ u, v, share }) => ({ u, v, share, x: part.x + u * part.w - hub.x, y: part.y + v * part.h - hub.y })),
    pts: grid.map(() => k.vec2(0, 0)),
    uv: grid.map(() => k.vec2(0, 0)),
    indices,
    frame: null
  }
}
function poseMesh(mesh, x, y, angle) {
  const { home, pts, hub } = mesh
  for (let i = 0; i < home.length; i++) {
    turn(home[i].x, home[i].y, angle * home[i].share, pts[i])
    pts[i].x += x + hub.x
    pts[i].y += y + hub.y
  }
}
function turn(x, y, angle, out) {
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  out.x = x * cos - y * sin
  out.y = x * sin + y * cos
}
function drawMesh(mesh, paint) {
  const frame = mesh.k.getSprite(mesh.sprite)?.data?.frames?.[0]
  if (!frame) return
  frame !== mesh.frame && layPicture(mesh, frame)
  mesh.k.drawPolygon({ pts: mesh.pts, uv: mesh.uv, indices: mesh.indices, tex: frame.tex, ...paint })
}
//
// Where on the texture every point's picture lies.
//
function layPicture(mesh, frame) {
  const { q } = frame
  mesh.frame = frame
  mesh.home.forEach(({ u, v }, i) => mesh.uv[i].set(q.x + u * q.w, q.y + v * q.h))
}
