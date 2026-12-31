import { STALK_EYE_KIT } from '../../../stalk-eye-kit.js'
import * as MeshSink from '../../../utils/mesh-sink.js'
import { FOREST_LAYER_GRADE, applyForestLayerGradeToCanvas } from './forest-parallax-grain.js'
import { cutPicture, lazyPicture, pictureOf } from './forest-picture.js'
import * as Leaves from './forest-stalk-leaves.js'
import * as StalkMesh from './forest-stalk-mesh.js'
//
// How the stalk-eyes (forest-chain-buoy.js) are painted: flatline's four (assets/forest/eyes.png), taken apart by
// scripts/pack-stalk-eyes.js (npm run stalk-eyes) into STALK_EYE_KIT. Each is laid anew along its swaying line from its own
// parts: the leaves behind it (another painting's, eye_leafs.png), the stalk stretched to its length, the thorns where they were painted, the leaves before it, the
// sepals, the white of the eye. The pupil and the lid are forest-chain-buoy.js's.
//
const URL = 'forest/compact/stalk_eyes.webp'
const SPRITE = 'forest0-stalk-eyes-v2'
const SEED = 7283
//
// The world px a px of the painting is: a tall stalk is as thick for its length as painted, one shorter than its painting no
// thinner than `least`. The eye goes by its own radius instead.
//
const SCALE = { most: 0.256, least: 0.21 }
//
// Of two paintings as good for a stalk's length the one fewer have yet: each that has it counts for as much as APART px of length.
//
const APART = 60
//
// The line is rounded between the joints: STEPS cuts a segment. The way it runs at a thorn is read NEAR joints to either side.
//
const STEPS = 4
const NEAR = 0.2
//
// Angry the stalk raises its thorns by `thorn` rad and spreads its sepals by `sepal`; they come out by `grown` of their size.
//
const ANGRY = { thorn: 0.42, sepal: 0.16, grown: 0.16 }
const LIT = 255
const { eyes, leaves: LEAVES } = STALK_EYE_KIT
const picture = lazyPicture(URL, graded, true)
const baked = new WeakSet()
const at = { x: 0, y: 0 }
const uv = { x: 0, y: 0 }
let sheet = null

/**
 * What the stalk-eyes are drawn with.
 * @param {Object} k - Kaplay inst
 * @returns {Object|null} Look inst, null while the picture is not there
 */
export function create(k) {
  if (!sheet) return null
  if (!baked.has(k)) {
    k.loadSprite(SPRITE, sheet, { singular: true, filter: 'linear' })
    baked.add(k)
  }
  return { k, mesh: MeshSink.create(k) }
}

/**
 * Waits for the parts' sheet (once per page: it is small, and kept).
 * @returns {Promise<void>}
 */
export async function load() {
  sheet = await pictureOf(picture)
}

/**
 * Which painting a stalk is, and how large its parts are.
 * @param {number} tall - How tall the stalk is (world px)
 * @param {Array<{eye: number}>} others - What the stalks before it were given
 * @returns {{eye: number, scale: number}}
 */
export function lookFor(tall, others) {
  const costOf = ({ stalk }, i) => Math.abs(stalk.long * SCALE.most - tall) + APART * others.filter(({ eye }) => eye === i).length
  const costs = eyes.map(costOf)
  const eye = costs.indexOf(Math.min(...costs))
  return { eye, scale: Math.max(SCALE.least, Math.min(SCALE.most, tall / eyes[eye].stalk.long)) }
}

/**
 * The leaves at a stalk's foot (forest-stalk-leaves.js), dealt out once.
 * @param {number} kin - Which of its kind it is (any number)
 * @param {number} tall - How tall the stalk is (world px)
 * @returns {Array<Object>}
 */
export function leavesOf(kin, tall) {
  return Leaves.leavesOf(kin, LEAVES, tall)
}

/**
 * Empties the mesh for a new frame.
 * @param {Object} inst - Look inst
 */
export function clear(inst) {
  MeshSink.clear(inst.mesh)
}

/**
 * Lays one stalk-eye, all but its pupil and lid.
 * @param {Object} inst - Look inst
 * @param {{eye: number, scale: number}} look - From lookFor()
 * @param {Array<{x: number, y: number}>} pts - Its joints, the ground's first, the middle of its eye last
 * @param {Array<Object>} leaves - Its leaves (leavesOf)
 * @param {number} eyeR - The radius of the white of its eye (world px)
 * @param {number} time - Seconds
 * @param {number} anger - 0 (calm) … 1
 */
export function lay({ mesh }, { eye, scale }, pts, leaves, eyeR, time, anger) {
  const { white, stalk, ball, thorns, sepals } = eyes[eye]
  const top = pts[pts.length - 1]
  const eyeScale = eyeR / white
  layLeaves(mesh, leaves, pts[0], time, anger, false)
  layStalk(mesh, stalk, pts, scale)
  for (let i = 0; i < thorns.length; i++) layThorn(mesh, thorns[i], pts, scale, anger)
  layLeaves(mesh, leaves, pts[0], time, anger, true)
  const up = leanAt(pts, pts.length - 1)
  const grown = eyeScale * (1 + ANGRY.grown * anger)
  for (let i = 0; i < sepals.length; i++) StalkMesh.layPiece(mesh, STALK_EYE_KIT, sepals[i], top.x, top.y, up - sepals[i].side * ANGRY.sepal * anger, grown)
  StalkMesh.layPiece(mesh, STALK_EYE_KIT, ball, top.x, top.y, 0, eyeScale)
}

/**
 * Draws all the stalk-eyes laid since clear().
 * @param {Object} inst - Look inst
 */
export function onDraw({ k, mesh }) {
  const frame = k.getSprite(SPRITE)?.data?.frames?.[0]
  frame && MeshSink.onDraw(mesh, frame.tex)
}
//
// The way the line runs up at a joint or between two (rad).
//
function leanAt(pts, s) {
  StalkMesh.curveAt(pts, Math.max(0, s - NEAR), at)
  const { x, y } = at
  StalkMesh.curveAt(pts, Math.min(pts.length - 1, s + NEAR), at)
  return Math.atan2(at.y - y, at.x - x)
}
//
// The stalk's picture along the line, stretched to its length.
//
function layStalk(mesh, stalk, pts, scale) {
  const last = (pts.length - 1) * STEPS
  const half = stalk.h / 2 * scale
  for (let n = 0; n <= last; n++) {
    const angle = leanAt(pts, n / STEPS)
    StalkMesh.curveAt(pts, n / STEPS, at)
    layRow(mesh, stalk, n / last, at.x, at.y, -Math.sin(angle) * half, Math.cos(angle) * half)
    n && StalkMesh.addQuad(mesh)
  }
}
//
// The stalk's two sides at (x, y), `share` of its picture's length up it: its right side is (`overX`, `overY`) off, its left as far the other way.
//
function layRow(mesh, stalk, share, x, y, overX, overY) {
  uv.x = (stalk.x + stalk.w * share) / STALK_EYE_KIT.w
  uv.y = stalk.y / STALK_EYE_KIT.h
  MeshSink.addPoint(mesh, x - overX, y - overY, uv, LIT, 1)
  uv.y = (stalk.y + stalk.h) / STALK_EYE_KIT.h
  MeshSink.addPoint(mesh, x + overX, y + overY, uv, LIT, 1)
}
function layThorn(mesh, thorn, pts, scale, anger) {
  const s = thorn.up * (pts.length - 1)
  const angle = leanAt(pts, s)
  StalkMesh.curveAt(pts, s, at)
  const off = thorn.off * scale
  StalkMesh.layPiece(mesh, STALK_EYE_KIT, thorn, at.x - Math.sin(angle) * off, at.y + Math.cos(angle) * off, angle - thorn.side * ANGRY.thorn * anger, scale * (1 + ANGRY.grown * anger))
}
function layLeaves(mesh, leaves, foot, time, anger, isFront) {
  for (let i = 0; i < leaves.length; i++) {
    const { cell, x, size } = leaves[i]
    cell.isFront === isFront && StalkMesh.layPiece(mesh, STALK_EYE_KIT, cell, foot.x + x, foot.y, Leaves.turnOf(leaves[i], time, anger), size)
  }
}
//
// The sheet as the forest's other things are graded, with a little grain.
//
function graded(img) {
  const canvas = cutPicture(img, { x: 0, y: 0, w: img.width, h: img.height }, 1)
  applyForestLayerGradeToCanvas(canvas, FOREST_LAYER_GRADE.decor, SEED)
  return canvas
}
