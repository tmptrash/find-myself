import { getRGB } from '../../../utils/helper.js'
import { CAVE_CFG } from '../cfg.js'
import * as Ground from './cave-ground.js'
import * as Layout from './cave-layout.js'
//
// How the burrows' walkers feel the ground (cave-eco.js): a newt, a
// woodlouse, an aphid on the floor finds what is under its body and
// under each foot by a ray straight down onto whatever lies there — the
// soil, a stone hanging in the air, a curled woodlouse (the cave's own
// Ground.raycast, as the hero's legs use it) — from UP px over the spot
// to DEPTH px under it.
// The surface those rays land on can be shown (CAVE_CFG.eco.showGround):
// the top of everything under the lake hall that can be stood on — the
// corridors' floors and every stone hanging in them — as a red line,
// read off the ground once (a point every STEP px, in stretches of CHUNK
// points: only the stretches in sight are drawn).
//
const UP = 16
const DEPTH = 60
const STEP = 4
const CHUNK = 48
const WIDTH = 1.5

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
  Layout.PLATFORMS.filter(p => p.y >= Layout.PASSAGE_TOP_Y).forEach(p => lineOf(inst, p))
  return inst
}

/**
 * Casts a ray down onto the ground round a spot.
 * @param {number} x - World X
 * @param {number} y - World Y of the spot
 * @returns {number|null} World Y of the ground there, null for none within reach
 */
export function down(x, y) {
  return Ground.raycast(x, y - UP, UP + DEPTH)
}

/**
 * Draws the surface the rays land on, where it is in sight, as red lines.
 * @param {Object} inst - The surface's lines
 * @param {{left: number, top: number, right: number, bottom: number}} view - World rect in sight
 */
export function onDraw(inst, view) {
  for (let i = 0; i < inst.chunks.length; i++) {
    const chunk = inst.chunks[i]
    if (chunk.x2 < view.left || chunk.x1 > view.right || chunk.y2 < view.top || chunk.y1 > view.bottom) continue
    inst.k.drawLines({ pts: chunk.pts, width: WIDTH, color: inst.color })
  }
}
//
// One platform's top as stretches of a line: a point every STEP px along
// it, CHUNK points to a stretch (each begins on the last point of the one
// before, so the line has no gaps).
//
function lineOf(inst, p) {
  const x1 = Math.max(0, p.x1)
  const x2 = Math.min(Layout.WORLD_W, p.x2)
  let chunk = null
  for (let x = x1; x <= x2; x += STEP) {
    const y = Ground.topAt(p, x)
    if (!chunk || chunk.pts.length >= CHUNK) {
      chunk = { x1: x, x2: x, y1: y, y2: y, pts: chunk ? [chunk.pts[chunk.pts.length - 1]] : [] }
      inst.chunks.push(chunk)
    }
    chunk.pts.push(inst.k.vec2(x, y))
    chunk.x2 = x
    chunk.y1 = Math.min(chunk.y1, y)
    chunk.y2 = Math.max(chunk.y2, y)
  }
}
