//
// The apple bug's body in one line: from its tail's tip along the tail, the
// trunk and the neck to the joint its head turns on. Given by knots on the
// owner's drawing of it (px there, its feet's ground GROUND_Y down): a place
// and half the body's thickness. It has two ends to its neck — raised, and
// low as it crawls — and two to its tail — curled up behind it, and
// trailing behind it —, a pose lies anywhere between them (`raise`, `curl`
// 0 … 1). The neck is as thick as the trunk right up to the head.
//
// Local px: x forward, y down, from its origin low in the trunk's middle,
// `lift` px over the ground at rest.
//
const LENGTH = 715
const ORIGIN_X = 380
const GROUND_Y = 712
const TAIL = [
  { curled: [-62, 470], trailing: [-116, 540], half: 3 },
  { curled: [-34, 526], trailing: [-66, 566], half: 16 },
  { curled: [6, 572], trailing: [-12, 588], half: 24 },
  { curled: [60, 603], trailing: [48, 604], half: 32 },
  { curled: [125, 616], trailing: [122, 612], half: 42 }
]
const TRUNK = [
  { at: [202, 608], half: 52 },
  { at: [290, 588], half: 69 },
  { at: [380, 571], half: 80 }
]
const NECK = [
  { raised: [468, 552], low: [470, 578], half: 80 },
  { raised: [542, 512], low: [550, 578], half: 79 },
  { raised: [600, 468], low: [622, 572], half: 78 },
  { raised: [652, 446], low: [690, 574], half: 78 }
]
//
// How high over the ground the trunk's middle runs (drawing px).
//
const MIDDLE = GROUND_Y - 580
const KNOTS = TAIL.length + TRUNK.length + NECK.length
//
// The last knot only gives the neck its way at the joint. Between every two
// of the others the line is laid in PIECES (a Catmull-Rom curve).
//
const PIECES = 3
const LAST = KNOTS - 2
const HALF = 0.5
const HEAD_RAISED = -0.2
const HEAD_LOW = 0.06
//
// How much of the tail's sway each of its knots takes (its tip all of it).
//
const SWAY = [1, 0.72, 0.42, 0.16, 0]
//
// A lizard's wave runs down it from its neck to its tail as it goes: how
// much of it each knot takes (from the tail's tip), each WAVE_LAG rad of it
// after the one before it.
//
const WAVE = [1, 0.88, 0.76, 0.66, 0.58, 0.52, 0.5, 0.48, 0.42, 0.32, 0.2, 0.1]
const WAVE_LAG = 0.62
//
// How much of the trunk's sag each knot takes: it hangs soft between its
// two pairs of legs, the neck and the tail's root lifting a little against
// it.
//
const SAG = [-0.1, -0.12, -0.16, -0.1, 0.18, 0.62, 1, 0.92, 0.4, -0.02, -0.16, -0.2]
//
// Stretched it is this much thinner a share it is longer.
//
const THINNER = 0.85
export const STATIONS = LAST * PIECES + 1
export const TAIL_STATIONS = (TAIL.length - 1) * PIECES + 1

/**
 * World px per px of the drawing for a bug of a length.
 * @param {number} length - World px from its tail's bend to its snout
 * @returns {number}
 */
export function unitFor(length) {
  return length / LENGTH
}

/**
 * How high over the ground the middle of its body runs.
 * @param {number} unit - World px per px of the drawing
 * @returns {number} World px
 */
export function middleHigh(unit) {
  return MIDDLE * unit
}

/**
 * Creates a pose.
 * @param {number} unit - World px per px of the drawing
 * @param {number} lift - How high its origin is over the ground at rest (world px)
 * @returns {Object} Pose inst: `line` [{x, y, nx, ny, half}] (nx, ny: towards its back), `joint` {x, y, a} (a: how far the head's base is tilted)
 */
export function create(unit, lift) {
  return {
    unit,
    lift,
    long: 1,
    thick: 1,
    knots: Array.from({ length: KNOTS }, () => ({ x: 0, y: 0, half: 0, moved: 0 })),
    line: Array.from({ length: STATIONS }, () => ({ x: 0, y: 0, nx: 0, ny: -1, half: 0 })),
    joint: { x: 0, y: 0, a: 0 }
  }
}

/**
 * A point of the drawing in local px.
 * @param {Object} inst - Pose inst
 * @param {number} x - Drawing px
 * @param {number} y - Drawing px
 * @returns {{x: number, y: number}}
 */
export function fromDrawing(inst, x, y) {
  return { x: (x - ORIGIN_X) * inst.unit, y: (y - GROUND_Y) * inst.unit + inst.lift }
}

/**
 * Lays the body's line for a pose.
 * @param {Object} inst - Pose inst
 * @param {Object} how
 * @param {number} how.raise - Its neck: 0 low … 1 raised
 * @param {number} how.curl - Its tail: 0 trailing … 1 curled up
 * @param {number} [how.sway=0] - How far its tail's tip swings back (local px)
 * @param {number} [how.breath=0] - Share its trunk swells by
 * @param {number} [how.pitch=0] - Turn of it all round its origin (nose down positive)
 * @param {number} [how.wave=0] - How far the wave down its body swings its tail's tip (local px)
 * @param {number} [how.phase=0] - Where that wave is (rad)
 * @param {number} [how.sag=0] - How far its trunk hangs down between its legs (local px; negative: arched up)
 * @param {number} [how.stretch=0] - Share it is stretched by along its way (negative: drawn together)
 * @param {number} [how.crane=0] - How far its neck is bent to turn the head (rad, up negative)
 */
export function solve(inst, { raise, curl, sway = 0, breath = 0, pitch = 0, wave = 0, phase = 0, sag = 0, stretch = 0, crane = 0 }) {
  const c = Math.cos(pitch)
  const s = Math.sin(pitch)
  inst.knots.forEach((knot, i) => { knot.moved = wave * WAVE[i] * Math.sin(phase + i * WAVE_LAG) + sag * SAG[i] })
  inst.long = 1 + stretch
  inst.thick = 1 - stretch * THINNER
  let n = 0
  TAIL.forEach((knot, i) => setKnot(inst, n++, knot.trailing, knot.curled, curl, knot.half, -sway * SWAY[i], c, s))
  TRUNK.forEach(knot => setKnot(inst, n++, knot.at, knot.at, 0, knot.half * (1 + breath), 0, c, s))
  NECK.forEach(knot => setKnot(inst, n++, knot.low, knot.raised, raise, knot.half, 0, c, s))
  craneNeck(inst, crane)
  for (let i = 0; i < STATIONS; i++) layStation(inst, i)
  const { line, joint } = inst
  joint.x = line[STATIONS - 1].x
  joint.y = line[STATIONS - 1].y
  joint.a = pitch + crane + HEAD_LOW + (HEAD_RAISED - HEAD_LOW) * raise
}

/**
 * How far the wave moves the body across at a place along it.
 * @param {Object} inst - Pose inst, solved
 * @param {number} x - Local px, forward
 * @returns {number} Local px, down
 */
export function movedAt(inst, x) {
  const { knots } = inst
  const n = knots.findIndex(knot => knot.x > x)
  if (n <= 0) return knots[n < 0 ? KNOTS - 1 : 0].moved
  const a = knots[n - 1]
  const b = knots[n]
  return a.moved + (b.moved - a.moved) * (x - a.x) / (b.x - a.x)
}

/**
 * Every station's place along the body's skin (0 the tail's tip, 1 the
 * neck's joint), the same whatever the pose: the skin never slides on it.
 * @param {Object} inst - Pose inst, laid once in the pose it is measured in
 * @returns {Array<number>}
 */
export function skinPlaces(inst) {
  const at = [0]
  for (let i = 1; i < STATIONS; i++) at.push(at[i - 1] + Math.hypot(inst.line[i].x - inst.line[i - 1].x, inst.line[i].y - inst.line[i - 1].y))
  return at.map(s => s / at[STATIONS - 1])
}
function setKnot(inst, i, from, to, share, half, aside, c, s) {
  const { unit, lift, long, thick } = inst
  const x = (from[0] + (to[0] - from[0]) * share - ORIGIN_X) * unit * long + aside
  const y = (from[1] + (to[1] - from[1]) * share - GROUND_Y) * unit + lift
  const knot = inst.knots[i]
  knot.x = x * c - y * s
  knot.y = x * s + y * c + knot.moved
  knot.half = half * unit * thick
}
//
// The neck bent bit by bit from the trunk on, all of `crane` at the head.
//
function craneNeck({ knots }, crane) {
  if (!crane) return
  const first = KNOTS - NECK.length
  let { x: oldX, y: oldY } = knots[first - 1]
  for (let i = first; i < KNOTS; i++) {
    const knot = knots[i]
    const before = knots[i - 1]
    const a = crane * Math.min(1, (i - first + 1) / (NECK.length - 1))
    const dx = knot.x - oldX
    const dy = knot.y - oldY
    oldX = knot.x
    oldY = knot.y
    knot.x = before.x + dx * Math.cos(a) - dy * Math.sin(a)
    knot.y = before.y + dx * Math.sin(a) + dy * Math.cos(a)
  }
}
//
// One station: where the curve through the knots lies there, the way across
// it and how thick the body is.
//
function layStation(inst, i) {
  const { knots } = inst
  const at = i / PIECES
  const n = Math.min(LAST - 1, Math.floor(at))
  const t = at - n
  const a = knots[Math.max(0, n - 1)]
  const b = knots[n]
  const c = knots[n + 1]
  const d = knots[Math.min(KNOTS - 1, n + 2)]
  const p = inst.line[i]
  p.x = curveAt(a.x, b.x, c.x, d.x, t)
  p.y = curveAt(a.y, b.y, c.y, d.y, t)
  p.half = curveAt(a.half, b.half, c.half, d.half, t)
  const dx = wayAt(a.x, b.x, c.x, d.x, t)
  const dy = wayAt(a.y, b.y, c.y, d.y, t)
  const long = Math.hypot(dx, dy) || 1
  p.nx = dy / long
  p.ny = -dx / long
}
function curveAt(a, b, c, d, t) {
  return HALF * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t)
}
function wayAt(a, b, c, d, t) {
  return HALF * ((c - a) + 2 * (2 * a - 5 * b + 4 * c - d) * t + 3 * (3 * b - a - 3 * c + d) * t * t)
}
