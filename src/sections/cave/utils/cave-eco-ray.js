import { getRGB } from '../../../utils/helper.js'
import { CAVE_CFG } from '../cfg.js'
import * as Burrow from './cave-burrow.js'
import * as Ground from './cave-ground.js'
import * as Layout from './cave-layout.js'
import * as Surface from './cave-surface.js'
//
// How the burrows' walkers feel the ground (cave-eco.js): a newt, a
// woodlouse, an aphid on the floor finds what is under its body and
// under each foot by a ray straight down onto whatever lies there — the
// soil, a stone hanging in the air, a curled woodlouse (the cave's own
// Ground.raycast, as the hero's legs use it, but right at the spot: no
// sole's width, so a paw stands on the line shown) — from UP px over the
// spot to DEPTH px under it. Over a burrow's open mouth the ground they find
// sags into it: MOUTH_SAG of the mouth's half width at its middle, easing
// to nothing at its lips (only on the mouth's own floor line, within
// MOUTH_NEAR px of it; a mouth a curled woodlouse plugs is level) — what
// walks over it dips a little in; the hero's own ground does not.
// The surface those rays land on can be shown (CAVE_CFG.eco.showGround,
// the layers panel's red line): the top of everything across the whole
// level that can be stood on — every floor, ledge and stone hanging in the
// air — and the walls and ceilings a newt climbs (the soil's outline,
// cave-surface.js crawl runs, where it faces sideways or down: its
// outward normal tipped more than FACE_NY from straight up) and the
// inner edges of a painted burrow's hollow its woodlice crawl along
// (Burrow.innerEdges), as a red
// line over everything, read off the ground once (a point
// every STEP px, in stretches of CHUNK points: only the stretches in sight
// are drawn).
//
const UP = 16
const DEPTH = 60
const STEP = 4
const CHUNK = 48
const WIDTH = 1.5
const FACE_NY = -0.6
const MOUTH_SAG = 0.6
const MOUTH_NEAR = 6
const HALF = 0.5

/**
 * Creates the picture of the surface the walkers' rays land on (read off
 * the ground once per level).
 * @param {Object} k - Kaplay instance
 * @returns {Object} The surface's lines
 */
export function create(k) {
  const inst = {
    k,
    color: getRGB(k, CAVE_CFG.eco.colors.ray),
    chunks: []
  }
  Layout.PLATFORMS.forEach(p => lineOf(inst, p))
  Surface.crawlRuns().forEach(run => facesOf(inst, run))
  Burrow.innerEdges().forEach(line => edgeOf(inst, line))
  return inst
}

/**
 * Casts a ray down onto the ground round a spot.
 * @param {number} x - World X
 * @param {number} y - World Y of the spot
 * @param {boolean} [still=false] - Onto the ground alone, past what moves (a curled woodlouse's top)
 * @returns {number|null} World Y of the ground there, null for none within reach
 */
export function down(x, y, still = false) {
  const at = Ground.raycast(x, y - UP, UP + DEPTH, still, 0)
  return at === null ? null : at + sag(x, at)
}

/**
 * Casts a long ray down from a point: the first top of anything that can
 * be stood on within `depth` px under it (where a falling body lands).
 * @param {number} x - World X
 * @param {number} y - World Y the ray starts at
 * @param {number} depth - Px down
 * @param {boolean} [still=false] - Onto the ground alone, past what moves (a curled woodlouse's top: Ground.raycast)
 * @returns {number|null} World Y of what it meets, null for nothing
 */
export function drop(x, y, depth, still = false) {
  return Ground.raycast(x, y, depth, still)
}

/**
 * Draws the surface the rays land on, where it is in sight, as red lines.
 * @param {Object} inst - The surface's lines
 * @param {{left: number, top: number, right: number, bottom: number}} view - World rect in sight
 */
export function onDraw(inst, view) {
  for (let i = 0; i < inst.chunks.length; i++) {
    const chunk = inst.chunks[i]
    if (chunk.pts.length < 2 || chunk.x2 < view.left || chunk.x1 > view.right || chunk.y2 < view.top || chunk.y1 > view.bottom) continue
    inst.k.drawLines({ pts: chunk.pts, width: WIDTH, color: inst.color })
  }
}
//
// One platform's top as stretches of a line: a point every STEP px along
// it, CHUNK points to a stretch (each begins on the last point of the one
// before, so the line has no gaps) — none past a wall's face (the
// platform's line runs on under the rock to the wall's collider).
//
function lineOf(inst, p) {
  const x1 = Math.max(0, p.x1)
  const x2 = Math.min(Layout.WORLD_W, p.x2)
  let chunk = null
  for (let x = x1; x <= x2; x += STEP) {
    const y = Ground.topAt(p, x)
    chunk = x > Layout.leftWallX(y) && x < Layout.rightWallX(y) ? addPoint(inst, chunk, x, y + sag(x, y)) : null
  }
}
//
// How far the ground at (x, y) sags into a burrow's mouth there (px; 0
// off every open mouth).
//
function sag(x, y) {
  const holes = Burrow.get().holes
  for (let i = 0; i < holes.length; i++) {
    const hole = holes[i]
    const d = Math.abs(x - hole.x)
    if (d >= hole.half || hole.plug || Math.abs(y - hole.y) > MOUTH_NEAR) continue
    return hole.half * MOUTH_SAG * (1 + Math.cos(Math.PI * d / hole.half)) * HALF
  }
  return 0
}
//
// The walls and ceilings along one run of the soil's outline: stretches
// of it, broken wherever it faces up (a floor's top, drawn already).
//
function facesOf(inst, run) {
  const p = {}
  let chunk = null
  for (let s = 0; s <= run.len; s += STEP) {
    Surface.sample(run, s, p)
    chunk = p.ny > FACE_NY ? addPoint(inst, chunk, p.x, p.y) : null
  }
}
//
// A line along a painted burrow's inner edge (Burrow.innerEdges).
//
function edgeOf(inst, line) {
  let chunk = null
  for (let i = 0; i < line.length; i++) chunk = addPoint(inst, chunk, line[i].x, line[i].y)
}
//
// A point added to a stretch of the line (a new stretch when there is
// none, or this one is full).
//
function addPoint(inst, chunk, x, y) {
  if (!chunk || chunk.pts.length >= CHUNK) {
    chunk = { x1: x, x2: x, y1: y, y2: y, pts: chunk ? [chunk.pts[chunk.pts.length - 1]] : [] }
    inst.chunks.push(chunk)
  }
  chunk.pts.push(inst.k.vec2(x, y))
  chunk.x1 = Math.min(chunk.x1, x)
  chunk.x2 = Math.max(chunk.x2, x)
  chunk.y1 = Math.min(chunk.y1, y)
  chunk.y2 = Math.max(chunk.y2, y)
  return chunk
}
