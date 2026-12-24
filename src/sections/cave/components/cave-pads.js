import { getRGB } from '../../../utils/helper.js'
import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { CAVE_CFG } from '../cfg.js'
import * as Atlas from '../utils/cave-atlas.js'
import * as Layout from '../utils/cave-layout.js'
import * as CaveLake from '../utils/cave-lake.js'
//
// The pad plant (plant_mid.png): it grows up out of the lake's bed a jump
// right of where the lurker chews (cave-lurker.js), its stems reaching the
// surface, where its crown of round leaves lies flat on the water — ground
// the hero can walk on: a line along the leaves' own top edge (Ground's
// moving lines, crownLine), his feet rayed onto it. Its crown lies still
// on the water (drawn over the surface, with the things on it) — but for
// the hero landing on it: it gives a little under him and springs back
// (sag), and waves run off both its ends; and for the waves coming in from
// either side: it floats on them as a mat (see CROWN_COLS); under the
// water its stems and broad leaves sway a little — SLICES rows down them,
// each shifted across by a slow wave, none at the crown nor at the foot.
// The stems reach down to the bed wherever it lies: only they are drawn
// longer or shorter (the crown keeps its size).
//
const SPRITE = 'cave0-pads'
const PIECE = 'padPlant'
const GRAIN_SEED = 9660
const C = CAVE_CFG.pads
//
// Size: world px per sheet px; the picture is baked BAKE_OVER times finer.
// Its crown lies PAD_DX px right of the left bank's tip (its stems sweep
// down to the right from it, to their foot on the bed).
//
const SCALE = 0.22
const BAKE_OVER = 2.5
const PAD_DX = 400
//
// The picture (padPlant piece px): the crown's rows (0..CROWN_H), the row
// lying on the surface (AFLOAT), the crown's middle (MID_X); the leaves'
// top edge the hero walks on (the first opaque row down every
// WALK_STEP'th column from WALK_X1 to WALK_X2 — the outer leaves' very
// tips —, holding up feet HOLD_SLACK px into it); the stems' foot, off to
// the right of the crown (FOOT_X,
// FOOT_Y), sunk FOOT_SINK px into the bed (the bed's soil, drawn over it,
// hides where its stems were cut off).
//
const CROWN_H = 130
const AFLOAT = 66
const MID_X = 467
const WALK_X1 = 10
const WALK_X2 = 926
const WALK_STEP = 4
const SOLID_ALPHA = 128
const RGBA = 4
const ALPHA_OFFSET = 3
const FOOT_X = 927
const FOOT_Y = 910
const FOOT_SINK = 22
const HOLD_SLACK = 12
//
// The hero walks LINE_DROP px under the leaves' top edge (in among them).
// Landing on them he presses them down: a kick of SAG_KICK px/s, a spring
// (SAG_K, damped SAG_DAMP) back toward SAG_HOLD px down while he stands on
// them (else none); the stems give with them, less the deeper.
//
const LINE_DROP = 5
//
// How deep it goes as it stirs, winking at the hero (halo.js), px of a whole size.
//
const STIR_DEPTH = 30
const SAG_KICK = 70
const SAG_K = 140
const SAG_DAMP = 11
const SAG_HOLD = 1.5
//
// The crown floats on the waves as a mat: CROWN_COLS columns across it,
// each lying on the surface under its own edge (its row AFLOAT on it), so
// the leaves ride every wave and the water's surface line never shows
// under them; the plant under the water bends with it — each column's
// stems go on down from under its own leaves, rising and falling with
// them less and less toward the foot. Crown and plant are drawn as a mesh
// each over the baked picture (one polygon apiece). The hero landing on
// it sends waves off both its ends (LAND_WAVE of a splash).
//
const CROWN_COLS = 16
const LAND_WAVE = 0.7
//
// The sway under the water: SLICES rows down the plant, shifted up to
// SWAY px across by a wave running down at SWAY_HZ (WAVE_TURNS of it
// along the stems).
//
const SLICES = 30
const SWAY = 2.5
const SWAY_HZ = 0.3
const WAVE_TURNS = 1.2
const FULL_TURN = Math.PI * 2
const bakedFor = new WeakSet()
let picture = null

/**
 * Creates the pad plant in the lake.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {Object} cfg.lake - Lake instance (cave-lake.js)
 * @returns {Object} Pads instance
 */
export function create(cfg) {
  const { k, lake } = cfg
  bake(k)
  const x = Layout.BANK_TIP_X + PAD_DX
  const surface = Layout.LAKE_SURFACE_Y
  const top = surface - AFLOAT * SCALE
  const crownBottom = top + CROWN_H * SCALE
  const foot = CaveLake.bedTopAt(lake, x + (FOOT_X - MID_X) * SCALE) + FOOT_SINK
  const left = x - MID_X * SCALE
  const edge = crownEdge().map(p => ({ x: left + p.x * SCALE, y: top + p.y * SCALE }))
  const span = { x1: edge[0].x, x2: edge[edge.length - 1].x }
  const width = picture ? picture.width / BAKE_OVER : 0
  const inst = {
    k,
    lake,
    x,
    span,
    edge,
    line: null,
    left,
    top,
    crownBottom,
    stemScale: (foot - crownBottom) / ((FOOT_Y - CROWN_H) * SCALE),
    width,
    colW: width / CROWN_COLS,
    color: getRGB(k, C.tint),
    sag: 0,
    stir: null,
    sagV: 0,
    bobs: new Float32Array(CROWN_COLS + 1),
    crownMesh: newMesh(k, 1, 0, CROWN_H),
    plantMesh: newMesh(k, SLICES, CROWN_H, FOOT_Y),
    ridden: false
  }
  inst.line = { moving: true, id: 'padCrown', span: () => span, at: px => walkAt(inst, px) }
  return inst
}

/**
 * Whether the hero stands on its leaves now (he presses them down as he
 * lands, and waves run off both their ends).
 * @param {Object} inst - Pads instance
 * @param {boolean} riding - He stands on them
 */
export function bear(inst, riding) {
  riding && !inst.ridden && land(inst)
  inst.ridden = riding
}

/**
 * Runs its leaves' give under the hero on, and lays its crown's columns on
 * the surface under them.
 * @param {Object} inst - Pads instance
 * @param {number} [dt] - Seconds to run it on by (the frame's own when left out)
 */
export function onUpdate(inst, dt = inst.k.dt()) {
  const to = inst.ridden ? SAG_HOLD : 0
  inst.sagV += (SAG_K * (to - inst.sag) - SAG_DAMP * inst.sagV) * dt
  inst.sag += inst.sagV * dt
  for (let c = 0; c <= CROWN_COLS; c++) inst.bobs[c] = CaveLake.surfaceAt(inst.lake, inst.left + c * inst.colW) - Layout.LAKE_SURFACE_Y
}

/**
 * The stretch of the surface its crown of leaves lies over.
 * @param {Object} inst - Pads instance
 * @returns {{x1: number, x2: number}}
 */
export function crownSpan(inst) {
  return { x1: inst.span.x1, x2: inst.span.x2 }
}

/**
 * Whether its leaves hold up feet at (x, feetY): over them, at most their
 * body's thickness and HOLD_SLACK px into them (a hero landing on them is
 * not in the water).
 * @param {Object} inst - Pads instance
 * @param {number} x - World X
 * @param {number} feetY - World Y of the feet
 * @returns {boolean}
 */
export function holds(inst, x, feetY) {
  const y = walkAt(inst, x)
  return y !== null && feetY <= y + HOLD_SLACK
}

/**
 * The top edge of its crown of leaves as a line to walk on (Ground's
 * moving lines).
 * @param {Object} inst - Pads instance
 * @returns {Object} Ground moving line
 */
export function crownLine(inst) {
  return inst.line
}

/**
 * Its crown of leaves at rest as a layer (world px, its top-left at x / y):
 * a solid thing on the water for what climbs (cave-haggy-solid.js). Made
 * when called.
 * @returns {{canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, x: number, y: number}|null}
 */
export function crownLayer() {
  const src = Atlas.piece(PIECE)
  if (!src) return null
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(src.width * SCALE)
  canvas.height = Math.ceil(CROWN_H * SCALE)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(src, 0, 0, src.width, CROWN_H, 0, 0, canvas.width, canvas.height)
  const x = Layout.BANK_TIP_X + PAD_DX
  return { canvas, ctx, x: x - MID_X * SCALE, y: Layout.LAKE_SURFACE_Y - AFLOAT * SCALE }
}

/**
 * Draws its stems and leaves under the water, swaying (before the water's
 * see-through paint).
 * @param {Object} inst - Pads instance
 * @param {{left: number, right: number}} view - World rect in view
 */
export function onDraw(inst, view) {
  if (!visible(inst, view)) return
  const mesh = inst.plantMesh
  const rowH = (FOOT_Y - CROWN_H) / SLICES * SCALE * inst.stemScale
  const phase = inst.k.time() * SWAY_HZ * FULL_TURN
  for (let r = 0; r <= SLICES; r++) {
    const u = r / SLICES
    const shift = SWAY * Math.sin(Math.PI * u) * Math.sin(phase - u * WAVE_TURNS * FULL_TURN)
    layRow(inst, mesh, r, inst.left + shift, inst.crownBottom + r * rowH, 1 - u)
  }
  drawMesh(inst, mesh)
}

/**
 * Draws its crown of leaves lying on the water (over the surface), pressed
 * down and rocking about its middle on the surface.
 * @param {Object} inst - Pads instance
 * @param {{left: number, right: number}} view - World rect in view
 */
export function onDrawCrown(inst, view) {
  if (!visible(inst, view)) return
  const mesh = inst.crownMesh
  layRow(inst, mesh, 0, inst.left, inst.top, 1)
  layRow(inst, mesh, 1, inst.left, inst.crownBottom, 1)
  drawMesh(inst, mesh)
}

/**
 * The crown stirs as it winks (halo.js): it goes down and springs up.
 * @param {Object} inst - Pads instance
 * @param {{turn: number, wide: number, tall: number}} move - How, from now on: shares of its size
 */
export function stir(inst, move) {
  inst.stir = move
}

/**
 * Draws the crown once more as it winks (halo.js), as
 * onDrawCrown laid it.
 * @param {Object} inst - Pads instance
 * @param {Object} paint - What it is drawn with: opacity, colour, shader, blend
 */
export function onDrawCrownLight(inst, paint) {
  drawMesh(inst, inst.crownMesh, paint)
}
//
// Where the hero walks on the leaves at a world X (null off them): a little
// in under their top edge, pressed down and riding the waves with them.
//
function walkAt(inst, x) {
  const y = edgeAt(inst.edge, x)
  return y === null ? null : y + LINE_DROP + inst.sag + bobAt(inst, x)
}
//
// How far the surface has lifted or dropped the crown at a world X (its
// columns' between them).
//
function bobAt(inst, x) {
  const at = Math.max(0, Math.min(CROWN_COLS, (x - inst.left) / inst.colW))
  const c = Math.min(CROWN_COLS - 1, Math.floor(at))
  return inst.bobs[c] + (inst.bobs[c + 1] - inst.bobs[c]) * (at - c)
}
//
// A mesh over the picture's rows `from` … `to` (piece px): `rows` rows of
// CROWN_COLS columns, its vertices (laid each frame: layRow), their
// picture coordinates and its triangles made once.
//
function newMesh(k, rows, from, to) {
  const h = picture ? picture.height / BAKE_OVER : 1
  const pts = []
  const uv = []
  const indices = []
  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c <= CROWN_COLS; c++) {
      pts.push(k.vec2(0, 0))
      uv.push(k.vec2(c / CROWN_COLS, (from + (to - from) * r / rows) * SCALE / h))
      const a = r * (CROWN_COLS + 1) + c
      r < rows && c < CROWN_COLS && indices.push(a, a + 1, a + CROWN_COLS + 2, a, a + CROWN_COLS + 2, a + CROWN_COLS + 1)
    }
  }
  return { pts, uv, indices }
}
//
// A mesh's row r laid from world (x, y) across: each column lifted or
// dropped by the leaves over it (pressed down, riding the surface),
// `follow` of that.
//
function layRow(inst, mesh, r, x, y, follow) {
  const at = r * (CROWN_COLS + 1)
  for (let c = 0; c <= CROWN_COLS; c++) {
    const p = mesh.pts[at + c]
    p.x = x + c * inst.colW
    p.y = y + (inst.sag + inst.bobs[c] + (1 - (inst.stir?.tall ?? 1)) * STIR_DEPTH) * follow
  }
}
function drawMesh(inst, mesh, paint = null) {
  const tex = inst.k.getSprite(SPRITE)?.data?.frames?.[0]?.tex
  tex && inst.k.drawPolygon({ pts: mesh.pts, uv: mesh.uv, indices: mesh.indices, tex, color: inst.color, ...paint })
}
//
// The hero landed on the leaves: they give under him, and waves run off
// both their ends.
//
function land(inst) {
  inst.sagV += SAG_KICK
  CaveLake.disturb(inst.lake, inst.span.x1, LAND_WAVE)
  CaveLake.disturb(inst.lake, inst.span.x2, LAND_WAVE)
}
//
// The crown's top edge at a world X (null off it).
//
function edgeAt(edge, x) {
  if (x < edge[0].x || x > edge[edge.length - 1].x) return null
  let i = 1
  while (i < edge.length - 1 && edge[i].x < x) i++
  const a = edge[i - 1]
  const b = edge[i]
  return a.y + (b.y - a.y) * (b.x > a.x ? (x - a.x) / (b.x - a.x) : 0)
}
//
// The crown's top edge on the picture (piece px): the first opaque row
// down every WALK_STEP'th column of the crown.
//
function crownEdge() {
  const src = Atlas.piece(PIECE)
  const w = src.width
  const data = src.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, CROWN_H).data
  const out = []
  for (let x = WALK_X1; x <= WALK_X2; x += WALK_STEP) {
    for (let y = 0; y < CROWN_H; y++) {
      if (data[(y * w + x) * RGBA + ALPHA_OFFSET] < SOLID_ALPHA) continue
      out.push({ x, y })
      break
    }
  }
  return out
}
function visible(inst, view) {
  return inst.width > 0 && inst.left + inst.width >= view.left && inst.left <= view.right
}
//
// The picture baked once per page at BAKE_OVER times its drawn size,
// grained, loaded once per live k.
//
function bake(k) {
  if (bakedFor.has(k)) return
  picture ??= paint()
  if (!picture) return
  k.loadSprite(SPRITE, picture, { singular: true, filter: 'linear' })
  bakedFor.add(k)
}
function paint() {
  const src = Atlas.piece(PIECE)
  if (!src) return null
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(src.width * SCALE * BAKE_OVER)
  canvas.height = Math.ceil(src.height * SCALE * BAKE_OVER)
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(src, 0, 0, canvas.width, canvas.height)
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED)
  return canvas
}
