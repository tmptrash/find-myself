import { mix } from '../../../utils/measured-way.js'

//
// Valera's tail coming off a branch (forest-valera-coil.js winds it on), as a snake
// leaves one. First, sitting yet, it lets its hold go (`slack` 0 … 1): the coils widen
// (RING.wide) and, resting on the wood's top, sag under it (RING.sag of that), part along
// it (RING.apart), and the thin end winds off, back to END_TURNS round the wood, its
// curl opening as it goes, the tip coming after (LAG s behind), till it hangs down the
// wood's face. Then the body flies up and draws the tail after it, all of it going on along the way it
// lay by: up the face, over the top, down behind it, under it and off to the
// hips, coil after coil, the tip the last. It is free once the way from the hips to the
// wood is as long as the whole tail.
//
// That way is a row of points (px from the spot, z toward the viewer): from the
// hips down to the wood's face (REACH of them; as it lay while it stands, in flight a round
// bend out of the body's own line), round the wood, then the loose end, END_STEP px
// apart, whose curl is TIP_CURL more at the tip and sways SWAY of that, SWAY_HZ times a
// second. Off the wood the tail is no longer drawn out: it is as long as in the air
// again within SHRINK_SEC.
//
const TAU = Math.PI * 2
const RING = { wide: 0.75, sag: 0.85, apart: 0.3 }
const END_TURNS = 1
const LAG = 0.0035
const LAG_RATE = 14
const REACH = 24
const END_STEP = 1
const TIP_CURL = 0.035
const SWAY = 0.6
const SWAY_HZ = 0.9
const SHRINK_SEC = 0.45
const TRACK_MOST = 800
const GRIP = 9

/**
 * Creates the way off a branch.
 * @returns {Object} Unwind inst: `points` of the way, the first `count` of them in use
 */
export function create() {
  return { points: Array.from({ length: TRACK_MOST }, () => ({ x: 0, y: 0, z: 0, turn: 0, slant: 0, out: 0, held: 0, s: 0 })), count: 0, woodAt: 0, endTurn: null, lag: 0, airSec: 0 }
}

/**
 * It begins to let go of the branch.
 * @param {Object} inst - Unwind inst
 */
export function start(inst) {
  inst.endTurn = null
  inst.lag = 0
  inst.airSec = 0
}

/**
 * How much of its length on the branch the tail has given back: 0 … 1.
 * @param {Object} inst - Unwind inst
 * @returns {number}
 */
export function shrunk({ airSec }) {
  return smooth(airSec / SHRINK_SEC)
}

/**
 * Lays its way for this frame.
 * @param {Object} inst - Unwind inst
 * @param {Object} cfg
 * @param {Object[]} cfg.way - The way it lay wound by, from the wood's face on (forest-valera-coil.js)
 * @param {{x: number, y: number}} cfg.hips - Px from the spot
 * @param {{x: number, y: number}} cfg.back - Which way the body goes on from the hips, away from the head (of length 1)
 * @param {number} cfg.air - How far it has gone over from standing to flying: 0 … 1
 * @param {number} cfg.slack - How far it has let go: 0 … 1
 * @param {number} cfg.long - The tail's length now, px
 * @param {number} cfg.bend - The loose end's bend as it held on (rad a px)
 * @param {number} cfg.drift - Px along the branch a px of the loose end, away from the feet (signed)
 * @param {number} cfg.time - s
 * @param {number} cfg.dt - Frame delta (s)
 * @returns {boolean} False once the tail is off the wood
 */
export function lay(inst, cfg) {
  const { way, slack, dt, long } = cfg
  const isFlying = slack >= 1
  isFlying && (inst.airSec += dt)
  const loose = smooth(slack)
  const full = way.at(-1).turn
  const endTurn = mix(full, END_TURNS * TAU, loose)
  const rate = dt > 0 && inst.endTurn !== null ? (inst.endTurn - endTurn) / dt : 0
  inst.lag += (rate - inst.lag) * Math.min(1, dt * LAG_RATE)
  inst.endTurn = endTurn
  inst.count = 0
  layReach(inst, cfg, ringPoint(way[0], way[0], loose))
  inst.woodAt = inst.points[inst.count - 1].s
  if (inst.woodAt >= long) return false
  layRings(inst, way, loose, endTurn)
  layEnd(inst, cfg, loose)
  return true
}

/**
 * The place `s` px along it from the hips.
 * @param {Object} inst - Unwind inst
 * @param {number} s - Px, no less than the last time from `from` on
 * @param {number} from - Where to look from: what the last call gave back (0 at first)
 * @param {Object} out - Filled: x, y, z, turn, slant, out, held
 * @returns {number} Where it was found
 */
export function placeAt({ points, count }, s, from, out) {
  let i = Math.max(1, from)
  while (i < count - 1 && points[i].s < s) i++
  const a = points[i - 1]
  const b = points[i]
  const u = Math.max(0, Math.min(1, (s - a.s) / Math.max(Number.EPSILON, b.s - a.s)))
  out.x = mix(a.x, b.x, u)
  out.y = mix(a.y, b.y, u)
  out.z = mix(a.z, b.z, u)
  out.turn = mix(a.turn, b.turn, u)
  out.slant = mix(a.slant, b.slant, u)
  out.out = mix(a.out, b.out, u)
  out.held = mix(a.held, b.held, u)
  return i
}
//
// From the hips to the wood's face: a line with the body's own way at the one end and
// straight down at the other, as far as it flies; standing, the bend it lay in (forest-valera-coil.js wayAt).
//
function layReach(inst, { hips, back, air }, to) {
  const dx = to.x - hips.x
  const dy = to.y - hips.y
  const long = Math.hypot(dx, dy)
  const from = { x: mix(0, back.x * long, air), y: mix(dy, back.y * long, air) }
  const down = mix(dy, long, air)
  for (let i = 0; i <= REACH; i++) {
    const u = i / REACH
    const left = 1 - u
    add(inst, {
      x: hips.x + dx * u * u * (3 - 2 * u) + from.x * u * left * left,
      y: hips.y + dy * u * u * (3 - 2 * u) + from.y * u * left * left - down * u * u * left,
      z: to.z,
      turn: 0,
      slant: to.slant,
      out: to.out,
      held: smooth(1 - left * long / GRIP)
    })
  }
}
function layRings(inst, way, loose, endTurn) {
  for (let i = 1; i < way.length && way[i].turn <= endTurn; i++) add(inst, ringPoint(way[i], way[0], loose))
}
//
// A point of a coil as wide as it has come loose.
//
function ringPoint({ x, y, turn, slant, out, round }, first, loose) {
  const wider = round * RING.wide * loose
  return {
    x: first.x + (x - first.x) * (1 + RING.apart * loose),
    y: y + wider * (Math.sin(turn) + RING.sag),
    z: (round + wider) * Math.cos(turn),
    turn,
    slant,
    out,
    held: 1
  }
}
//
// The loose end past the coils, going on the way they end.
//
function layEnd(inst, { long, bend, drift, time }, loose) {
  const last = inst.points[inst.count - 1]
  const p = { ...last }
  const left = long - last.s
  const curl = bend * (1 - loose) + inst.lag * LAG
  const sway = 1 + Math.sin(time * TAU * SWAY_HZ) * SWAY
  for (let d = END_STEP; d <= left + END_STEP && inst.count < TRACK_MOST; d += END_STEP) {
    const share = Math.min(1, d / left)
    p.turn += (curl + TIP_CURL * sway * share * share * loose) * END_STEP
    p.x += drift * END_STEP
    p.y += Math.cos(p.turn) * END_STEP
    p.z -= Math.sin(p.turn) * END_STEP
    p.held = 1 - smooth(d / GRIP)
    add(inst, p)
  }
}
function add(inst, { x, y, z, turn, slant, out, held }) {
  const p = inst.points[inst.count]
  const last = inst.points[inst.count - 1]
  p.x = x
  p.y = y
  p.z = z
  p.turn = turn
  p.slant = slant
  p.out = out
  p.held = held
  p.s = last ? last.s + Math.hypot(x - last.x, y - last.y, z - last.z) : 0
  inst.count++
}
function smooth(u) {
  const v = Math.max(0, Math.min(1, u))
  return v * v * (3 - 2 * v)
}
