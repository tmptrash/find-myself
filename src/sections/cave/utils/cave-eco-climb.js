import * as Habitat from './cave-habitat.js'
import * as Surface from './cave-surface.js'
//
// The walls a woodlouse may climb (cave-woodlouse.js): where a floor of
// the burrows runs into a wall — the soil standing within WALL_REACH px
// past the floor's end (or even short of it: the wall's face, found
// stepping FACE_STEP px back toward the room, up to FACE_BACK), WALL_UP
// px over its top —, from the foot of that face the soil's outline
// (cave-surface.js crawl runs) up the wall's face; where a floor ends
// over a drop instead, from its end over the edge and down the slab's
// side. Every STEP px, as far as the face stands upright or leans
// back: past a corner of TURN_IN px, the climb ends where the outline's
// outward normal tips down more than CEILING_NY (a ceiling, an overhang:
// never climbed) or, once it has stood upright (normal across more than
// UPRIGHT_NX), turns up more than TOP_NY again (the top of something:
// not climbed onto) — and never past MOST px. A climb shorter than LEAST
// px is none. A climb: its floor, the end it is at (-1 left, 1 right),
// the floor's X it is left from (inside the floor's span), the run and
// where on it it starts (s0, the outline's point nearest the face's foot
// within FIND_NEAR px) and which
// way along it it goes up (sdir), and how long it is. Found once per
// page.
//
const WALL_REACH = 40
const WALL_UP = 10
const FIND_NEAR = 20
const FACE_STEP = 2
const FACE_BACK = 90
const STEP = 2
const TURN_IN = 24
const CEILING_NY = 0.3
const UPRIGHT_NX = 0.7
const TOP_NY = 0.7
const MOST = 320
const LEAST = 30
const PROBE = 6
let climbs = null

/**
 * The climbs (found once per page).
 * @returns {Array<{floor: number, end: number, x: number, run: Object, s0: number, sdir: number, len: number}>}
 */
export function get() {
  climbs ??= find()
  return climbs
}

/**
 * The soil outline's point nearest (x, y), within `within` px (crawl
 * runs: cave-surface.js).
 * @param {number} x - World X
 * @param {number} y - World Y
 * @param {number} within - Px
 * @returns {{run: Object, r: number, s: number}|null} Its run, that run's index and how far along it
 */
export function nearest(x, y, within) {
  return nearestOn(Surface.crawlRuns(), x, y, within)
}

/**
 * A point of a climb `s` px up it from the floor's end: where it is, its
 * outward normal, and the way up it (ux, uy: a unit vector).
 * @param {Object} climb - A climb
 * @param {number} s - Px up it (held at its ends)
 * @param {Object} out - Filled with x, y, nx, ny, tx, ty, ux, uy
 * @returns {Object} out
 */
export function at(climb, s, out) {
  Surface.sample(climb.run, climb.s0 + climb.sdir * Math.max(0, Math.min(climb.len, s)), out)
  out.ux = out.tx * climb.sdir
  out.uy = out.ty * climb.sdir
  return out
}
//
// Every floor end with a wall past it, and the climb up that wall.
//
function find() {
  const out = []
  const runs = Surface.crawlRuns()
  Habitat.get().forEach(floor => [-1, 1].forEach(end => {
    const climb = climbAt(runs, floor, end)
    climb && out.push(climb)
  }))
  return out
}
function climbAt(runs, floor, end) {
  const x = end < 0 ? floor.x1 : floor.x2
  const top = Habitat.topY(floor, x)
  const face = faceOf(x, top - WALL_UP, end) ?? x
  const near = nearestOn(runs, face, Habitat.topY(floor, Math.max(floor.x1, Math.min(floor.x2, face))), FIND_NEAR)
  if (!near) return null
  const p = {}
  const ahead = Surface.sample(near.run, near.s + PROBE, p).x * end
  const behind = Surface.sample(near.run, near.s - PROBE, p).x * end
  const foot = Surface.sample(near.run, near.s, p).x
  const climb = { floor: floor.i, end, x: Math.max(floor.x1, Math.min(floor.x2, foot)), run: near.run, s0: near.s, sdir: ahead > behind ? 1 : -1, len: MOST }
  climb.len = reach(climb, p)
  return climb.len >= LEAST ? climb : null
}
//
// The X of a wall's face at height y near a floor's end x (the wall
// toward `end`): back toward the room from inside the soil, or on past
// the end to the soil; null when there is no wall within reach.
//
function faceOf(x, y, end) {
  if (Surface.isSoil(x, y)) {
    for (let d = 0; d <= FACE_BACK; d += FACE_STEP) if (!Surface.isSoil(x - end * d, y)) return x - end * d
    return null
  }
  const hit = Surface.raycast(x, y, end, 0, WALL_REACH)
  return hit ? hit.x : null
}
//
// The point of a run nearest (x, y), within `within` px.
//
function nearestOn(runs, x, y, within) {
  let best = null
  let bestD = within
  for (let r = 0; r < runs.length; r++) {
    const run = runs[r]
    for (let i = 0; i < run.pts.length; i++) {
      const d = Math.hypot(run.pts[i].x - x, run.pts[i].y - y)
      if (d >= bestD) continue
      bestD = d
      best = { run, r, s: run.s[i] }
    }
  }
  return best
}
//
// How far a climb goes up before its face turns into a ceiling or a top.
//
function reach(climb, p) {
  let upright = false
  for (let s = 0; s <= MOST; s += STEP) {
    at(climb, s, p)
    upright ||= Math.abs(p.nx) > UPRIGHT_NX
    if (s > TURN_IN && (p.ny > CEILING_NY || (upright && p.ny < -TOP_NY))) return upright ? s - STEP : 0
  }
  return upright ? MOST : 0
}
