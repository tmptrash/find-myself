import * as MeshSink from '../../../utils/mesh-sink.js'
//
// What the forest's stalks are laid with into one mesh (forest-stalk-look.js: the stalk-eyes; forest-stalk-bark.js: the island's
// flower of many eyes): the rounded line through a stalk's joints, a picture of their sheet turned about a point.
//
const LIT = 255
const CORNERS = 4
const uv = { x: 0, y: 0 }

/**
 * A point of the rounded line through the joints (Catmull-Rom).
 * @param {Array<{x: number, y: number}>} pts - The joints, the ground's first
 * @param {number} s - How many joints up it
 * @param {{x: number, y: number}} out - Written
 */
export function curveAt(pts, s, out) {
  const last = pts.length - 1
  const i = Math.min(last - 1, Math.floor(s))
  const t = s - i
  const a = pts[Math.max(0, i - 1)]
  const b = pts[i]
  const c = pts[i + 1]
  const d = pts[Math.min(last, i + 2)]
  out.x = curved(a.x, b.x, c.x, d.x, t)
  out.y = curved(a.y, b.y, c.y, d.y, t)
}

/**
 * Lays one picture of the sheet, the point `root` right of the one it stands on at (x, y).
 * @param {Object} mesh - Mesh inst (mesh-sink.js)
 * @param {{w: number, h: number}} sheet - The sheet's size, in the cell's own measure
 * @param {{x: number, y: number, w: number, h: number, footX: number, footY: number}} cell - Its place on the sheet, the point in it that it stands on
 * @param {number} x - World X
 * @param {number} y - World Y
 * @param {number} angle - Where its right is turned to (rad)
 * @param {number} size - World px to one of the cell's measure
 * @param {number} [side=1] - Its down is to that side of its right (1: clockwise on the screen)
 * @param {number} [root=0]
 */
export function layPiece(mesh, sheet, cell, x, y, angle, size, side = 1, root = 0) {
  const cos = Math.cos(angle) * size
  const sin = Math.sin(angle) * size
  for (let n = 0; n < CORNERS; n++) {
    const cx = n < CORNERS / 2 ? 0 : cell.w
    const cy = n % 2 ? cell.h : 0
    const out = cx - cell.footX - root
    const over = (cy - cell.footY) * side
    uv.x = (cell.x + cx) / sheet.w
    uv.y = (cell.y + cy) / sheet.h
    MeshSink.addPoint(mesh, x + cos * out - sin * over, y + sin * out + cos * over, uv, LIT, 1)
  }
  addQuad(mesh)
}

/**
 * Joins the last four vertices, two by two.
 * @param {Object} mesh - Mesh inst
 */
export function addQuad(mesh) {
  const a = mesh.count - CORNERS
  MeshSink.addTriangle(mesh, a, a + 1, a + 2)
  MeshSink.addTriangle(mesh, a + 1, a + 3, a + 2)
}
function curved(a, b, c, d, t) {
  return b + t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))) / 2
}
