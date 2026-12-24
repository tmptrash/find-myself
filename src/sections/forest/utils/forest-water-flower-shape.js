import * as Stem from './forest-water-flower-stem.js'
import * as MeasuredWay from '../../../utils/measured-way.js'

//
// The water flower put together of its parts (forest-water-flower-picture.js)
// and bent. The stem is a strip along its middle line, turned at every step of it as far as the
// stem is there now (forest-water-flower-stem.js), so it bends anywhere, roundly,
// and stands fast at its foot, going on into its root with no kink; the bell
// goes with its end and turns round it. Each of the leaves bends by itself round its own foot,
// its tip the most (LEAF_STIFF). The stem's strip is STRIP_MORE of its breadth,
// its soft edge in it.
//
// A part is a mesh: its points as they stand at rest (`home`), a leaf's each with
// its share of the leaf's turn.
//
const STEM_STEPS = 42
const LEAF_GRID = { across: 6, down: 4 }
const LEAF_STIFF = 0.7
const HALF = 0.5
const TANGENT = 3
const STRIP_MORE = 1.25
const WHOLE = [{ x: 0, y: 0, share: 1 }, { x: 1, y: 0, share: 1 }, { x: 0, y: 1, share: 1 }, { x: 1, y: 1, share: 1 }]

/**
 * Creates the flower's meshes, standing at rest.
 * @param {Object} k - Kaplay instance
 * @param {Object} picture - The baked parts (forest-water-flower-picture.js load)
 * @returns {Object} Shape inst: `leaves` in the picture's order, each with the span it takes from the foot, `x1`..`x2`; `line` the stem's middle now, from its foot ({ x, y, turn }); `heart` the bell's mouth now
 */
export function create(k, picture) {
  const middle = MeasuredWay.measured(picture.middle)
  const rest = Array.from({ length: STEM_STEPS + 1 }, (_, i) => MeasuredWay.pointAt(middle, middle.at(-1).s * i / STEM_STEPS))
  const neck = rest.at(-1)
  return {
    k,
    rest,
    line: rest.map(({ x, y }) => ({ x, y, turn: 0 })),
    stem: createStem(k, picture, middle, rest),
    bell: createMesh(k, picture.bell, WHOLE.map(({ x, y, share }) => ({ u: x, v: y, share })), 1, { x: neck.x, y: neck.y }),
    mouth: { x: picture.heart.x - neck.x, y: picture.heart.y - neck.y },
    heart: { ...picture.heart },
    leaves: picture.leaves.map(leaf => createLeaf(k, leaf))
  }
}

/**
 * Bends all of it.
 * @param {Object} inst - Shape inst
 * @param {number} x - World X of the stem's foot
 * @param {number} y - World Y of the ground line
 * @param {Object} stem - How the stem and the bell are turned (forest-water-flower-stem.js)
 * @param {number[]} leafAngles - How far every leaf's tip has turned round its foot (rad)
 */
export function pose(inst, x, y, stem, leafAngles) {
  poseStem(inst, x, y, stem)
  const neck = inst.line.at(-1)
  poseMesh(inst.bell, x + neck.x, y + neck.y, stem.bell)
  turn(inst.mouth.x, inst.mouth.y, stem.bell, inst.heart)
  inst.heart.x += neck.x
  inst.heart.y += neck.y
  inst.leaves.forEach((leaf, i) => poseMesh(leaf, x + leaf.hub.x, y + leaf.hub.y, leafAngles[i]))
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

//
// The stem as a strip along its middle, a pair of points either side of it at
// every step.
//
function createStem(k, picture, middle, rest) {
  const { stem, half } = picture
  const long = middle.at(-1).s
  const grid = rest.flatMap((at, i) => {
    const s = long * i / STEM_STEPS
    const [a, b] = [MeasuredWay.pointAt(middle, Math.max(0, s - TANGENT)), MeasuredWay.pointAt(middle, s + TANGENT)]
    const d = Math.hypot(b.x - a.x, b.y - a.y) || 1
    const nx = (a.y - b.y) / d * half * STRIP_MORE
    const ny = (b.x - a.x) / d * half * STRIP_MORE
    return [onPart(stem, at.x + nx, at.y + ny, 1), onPart(stem, at.x - nx, at.y - ny, 1)]
  })
  return createMesh(k, stem, grid, 1, { x: 0, y: 0 })
}
//
// The stem's line from its foot up, every step of it turned as the stem is there,
// and its strip's points either side of it with it.
//
function poseStem({ rest, line, stem: { home, pts } }, x, y, stem) {
  line.forEach((p, i) => {
    p.turn = Stem.turnAt(stem, i / STEM_STEPS)
    if (i > 0) {
      const last = line[i - 1]
      turn(rest[i].x - rest[i - 1].x, rest[i].y - rest[i - 1].y, (p.turn + last.turn) * HALF, p)
      p.x += last.x
      p.y += last.y
    }
    for (let n = i * 2; n < i * 2 + 2; n++) {
      turn(home[n].x - rest[i].x, home[n].y - rest[i].y, p.turn, pts[n])
      pts[n].x += x + p.x
      pts[n].y += y + p.y
    }
  })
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
  const { home, pts } = mesh
  for (let i = 0; i < home.length; i++) {
    turn(home[i].x, home[i].y, angle * home[i].share, pts[i])
    pts[i].x += x
    pts[i].y += y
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
