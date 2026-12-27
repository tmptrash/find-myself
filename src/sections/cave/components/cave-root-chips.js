import { createSeededRandom } from '../../../utils/seeded-random.js'
import * as MeshSink from '../../../utils/mesh-sink.js'
import * as Layout from '../utils/cave-layout.js'
import * as Platform from '../utils/cave-platform.js'
//
// What is left of the small root that held the last hall's big one up (cave-den-root.js) once the
// woodlice have gnawed it through: it breaks into COUNT sticks where it stood. Each falls as a stiff
// rod, knocks on the ramp with its ends, rolls over and comes to lie; one that goes over the lip falls
// into the lake and sinks there, fading out.
//
// Moved on by steps of STEP s out of a seed of its own, so the sticks come to lie at the same places
// every time: a level entered later lays them there at once (settled).
//
const COUNT = 6
const SEED = 9749
const STEP = 1 / 120
const STEPS_MOST = 8
const SETTLE_STEPS = 1200
const GRAVITY = 1500
const PUSH = [-70, 90]
const LIFT = [-60, 10]
const SPIN = 5
const BOUNCE = 0.22
const GRIP = 0.8
const RADIUS = 2
const ROD_TURN = 1 / 3
const LEAN_OUT = 0.6
const UNEVEN = 0.44
//
// A knock faster than LOUD px/s is told of; a stick on the ground slower than CALM (px/s, and rad/s
// times CALM_TURN) for CALM_TIME s lies still. The ground holds what is no deeper than CATCH px in it.
//
const LOUD = 130
const CALM = 26
const CALM_TURN = 12
const CALM_TIME = 0.2
const CATCH = 16
//
// In the water: it slows to SINK px/s and is gone in FADE s.
//
const SINK = 42
const SLOWED = 5
const FADE = 2.4
const HALF = 0.5
const LIT = 255
const VIEW_PAD = 40
const RAMP = Layout.PLATFORMS.find(p => p.id === Layout.RAMP.id)

/**
 * Breaks a strip of root into sticks.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {Array<{x: number, y: number}>} cfg.rows - The strip's line as it stands
 * @param {number} cfg.from - Which row the lowest stick begins at
 * @param {(row: number) => number} cfg.halfAt - Half the strip's width at a row
 * @param {{x: number, y: number, w: number, h: number}} cfg.quad - The strip on its sheet
 * @param {((x: number, y: number, isWater: boolean) => void)|null} cfg.onHit - A stick knocks on the ground or falls into the lake
 * @returns {Object} Chips inst
 */
export function create(cfg) {
  const rng = createSeededRandom(SEED)
  const last = cfg.rows.length - 1
  const step = (last - LEAN_OUT - cfg.from) / COUNT
  const cuts = Array.from({ length: COUNT + 1 }, (_, i) => {
    const isEnd = i === 0 || i === COUNT
    return { row: cfg.from + step * i + (isEnd ? 0 : (rng() - HALF) * step * UNEVEN), out: i === 0 ? 0 : (rng() < HALF ? -1 : 1) * LEAN_OUT }
  })
  const sticks = Array.from({ length: COUNT }, (_, i) => stickOf(cfg, rng, cuts[i], cuts[i + 1]))
  return { k: cfg.k, mesh: MeshSink.create(cfg.k), uv: { x: 0, y: 0 }, sticks, onHit: cfg.onHit, late: 0 }
}

/**
 * Lets them fall and come to lie at once (a level entered later).
 * @param {Object} inst - Chips inst
 */
export function settle(inst) {
  for (let i = 0; i < SETTLE_STEPS; i++) stepAll(inst)
}

/**
 * Runs them on by a frame.
 * @param {Object} inst - Chips inst
 * @param {number} dt - Frame time (s)
 */
export function onUpdate(inst, dt) {
  inst.late = Math.min(inst.late + dt, STEP * STEPS_MOST)
  for (; inst.late >= STEP; inst.late -= STEP) stepAll(inst)
}

/**
 * Draws them.
 * @param {Object} inst - Chips inst
 * @param {{left: number, right: number, top: number, bottom: number}} view - Visible world rect
 * @param {Object} tex - The strips' sheet
 */
export function onDraw(inst, view, tex) {
  const { mesh, sticks } = inst
  MeshSink.clear(mesh)
  for (let i = 0; i < sticks.length; i++) {
    const { x, y, faint } = sticks[i]
    faint > 0 && x > view.left - VIEW_PAD && x < view.right + VIEW_PAD && y > view.top - VIEW_PAD && y < view.bottom + VIEW_PAD && addStick(inst, sticks[i])
  }
  mesh.count > 0 && MeshSink.onDraw(mesh, tex)
}
//
// The stick between two cuts, as a stiff rod about its middle: its rows' two edges in its own frame
// (along it, across it), each with its place on the sheet. A cut runs aslant (`out` rows to either side
// of its middle), so that two neighbours fit each other splinter to splinter till they part.
//
function stickOf({ rows, halfAt, quad }, rng, a, b) {
  const from = pointOn(rows, a.row)
  const to = pointOn(rows, b.row)
  const long = Math.hypot(to.x - from.x, to.y - from.y)
  const turn = Math.atan2(to.y - from.y, to.x - from.x)
  const x = (from.x + to.x) * HALF
  const y = (from.y + to.y) * HALF
  const pairs = [[a.row + a.out, a.row - a.out]]
  for (let i = Math.ceil(a.row + LEAN_OUT); i <= b.row - LEAN_OUT; i++) pairs.push([i, i])
  pairs.push([b.row + b.out, b.row - b.out])
  const edges = pairs.flatMap(pair => pair.map((row, side) => {
    const at = edgeOn(rows, row, halfAt(row) * (side ? -1 : 1))
    const [dx, dy] = [at.x - x, at.y - y]
    return { along: dx * Math.cos(turn) + dy * Math.sin(turn), across: dy * Math.cos(turn) - dx * Math.sin(turn), u: quad.x + quad.w * row / (rows.length - 1), v: quad.y + quad.h * side }
  }))
  return { x, y, turn, edges, reach: long * HALF, vx: between(rng, PUSH), vy: between(rng, LIFT), spin: (rng() - HALF) * 2 * SPIN, calm: 0, lies: false, wet: false, faint: 1 }
}
function pointOn(rows, row) {
  const i = Math.min(rows.length - 2, Math.max(0, Math.floor(row)))
  const t = row - i
  return { x: rows[i].x + (rows[i + 1].x - rows[i].x) * t, y: rows[i].y + (rows[i + 1].y - rows[i].y) * t }
}
function edgeOn(rows, row, half) {
  const at = pointOn(rows, row)
  const a = pointOn(rows, Math.max(0, row - 1))
  const b = pointOn(rows, Math.min(rows.length - 1, row + 1))
  const long = Math.hypot(b.x - a.x, b.y - a.y) || 1
  return { x: at.x + (b.y - a.y) / long * half, y: at.y - (b.x - a.x) / long * half }
}
function stepAll(inst) {
  for (let i = 0; i < inst.sticks.length; i++) {
    const stick = inst.sticks[i]
    if (stick.lies || stick.faint <= 0) continue
    stick.wet ? sink(stick) : fall(inst, stick)
  }
}
function fall(inst, stick) {
  stick.vy += GRAVITY * STEP
  stick.x += stick.vx * STEP
  stick.y += stick.vy * STEP
  stick.turn += stick.spin * STEP
  const isHeld = knock(inst, stick, 1) + knock(inst, stick, -1) > 0
  const isCalm = isHeld && Math.hypot(stick.vx, stick.vy) < CALM && Math.abs(stick.spin) * CALM_TURN < CALM
  stick.calm = isCalm ? stick.calm + STEP : 0
  stick.lies = stick.calm > CALM_TIME
  const { x1, x2, level } = Layout.DEN_LAKE
  if (stick.y < level || stick.x < x1 || stick.x > x2) return
  stick.wet = true
  inst.onHit?.(stick.x, level, true)
}
function sink(stick) {
  const slow = Math.max(0, 1 - SLOWED * STEP)
  stick.vx *= slow
  stick.spin *= slow
  stick.vy = SINK + (stick.vy - SINK) * slow
  stick.x += stick.vx * STEP
  stick.y += stick.vy * STEP
  stick.turn += stick.spin * STEP
  stick.faint -= STEP / FADE
}
//
// One end (`side` 1 or -1) of a stick against the ramp: pushed out of it and thrown back, the blow
// turning the stick about its middle, the ground's grip slowing it along. Whether it touched.
//
function knock(inst, stick, side) {
  const rx = Math.cos(stick.turn) * stick.reach * side
  const ry = Math.sin(stick.turn) * stick.reach * side
  const x = stick.x + rx
  if (x > Layout.RAMP.x2) return 0
  const deep = stick.y + ry + RADIUS - Platform.surfaceAt(RAMP, x)
  if (deep <= 0 || deep > CATCH) return 0
  const slope = (Platform.surfaceAt(RAMP, x + 1) - Platform.surfaceAt(RAMP, x - 1)) * HALF
  const long = Math.hypot(slope, 1)
  const nx = slope / long
  const ny = -1 / long
  stick.x += nx * deep / long
  stick.y += ny * deep / long
  const speed = hit(stick, rx, ry, nx, ny, BOUNCE, Infinity)
  if (speed <= 0) return 1
  hit(stick, rx, ry, -ny, nx, 0, speed * GRIP)
  speed > LOUD && inst.onHit?.(x, stick.y + ry, false)
  return 1
}
//
// The blow that stops one of its points along a way (x, y) — thrown back by `back` of it, no harder
// than `most` —, how hard it was.
//
function hit(stick, rx, ry, x, y, back, most) {
  const speed = (stick.vx - stick.spin * ry) * x + (stick.vy + stick.spin * rx) * y
  if (most === Infinity && speed >= 0) return 0
  const inert = stick.reach * stick.reach * ROD_TURN
  const arm = rx * y - ry * x
  const need = -(1 + back) * speed / (1 + arm * arm / inert)
  const blow = Math.max(-most, Math.min(most, need))
  stick.vx += blow * x
  stick.vy += blow * y
  stick.spin += blow * arm / inert
  return Math.abs(blow)
}
function addStick({ mesh, uv }, { x, y, turn, edges, faint }) {
  const cos = Math.cos(turn)
  const sin = Math.sin(turn)
  for (let i = 0; i < edges.length; i++) {
    const { along, across, u, v } = edges[i]
    uv.x = u
    uv.y = v
    MeshSink.addPoint(mesh, x + along * cos - across * sin, y + along * sin + across * cos, uv, LIT, faint)
    i % 2 === 1 && i > 1 && MeshSink.joinRows(mesh, 2)
  }
}
function between(rng, [from, to]) {
  return from + (to - from) * rng()
}
