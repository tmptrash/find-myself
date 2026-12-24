import * as Habitat from './cave-habitat.js'
import * as Rays from './cave-eco-ray.js'
//
// The legs of the burrows' small animals (cave-eco.js): each leg a thigh
// and a shin of fixed length, its foot put down on the ground and kept
// there while the body moves on over it, its knee solved from hip and
// foot (two bones, no joints' limits) — so the body is carried by its
// feet's holds, at any speed, and nothing is worked out for an animal
// that stands still.
// A leg's hip is fixed to the body (`hips`: px along the body ahead of
// its middle, px toward the ground). A foot rests right under its hip,
// DROP of the leg's length away; once the body has gone on so far that
// the foot lies `stride` × BEHIND behind that rest spot — behind it the
// way the body heads, never ahead of it — and neither leg next to it is
// in the air, it steps: over stepTime s to a spot `stride` × AHEAD ahead
// of the rest spot, lifted `lift` px at the top of its arc — one left
// behind so far it is about to go out of reach (URGENT of the leg's
// reach) steps even while a neighbour is in the air (a fast walker's feet
// waited for their neighbours, fell out of reach and jumped back under
// their hips). A body that
// stands still (slower than STILL px/s) steps only a foot left badly out
// of place — more than `stride` × SETTLE from its rest spot, farther than
// any step leaves one — and onto that spot itself: it does not shuffle
// its feet into a neat stance; its feet, once put, stay put. A foot farther than the leg can reach
// from its hip is put under it at once (the body was moved, not walked),
// and never drawn farther from it than that. A walker on
// the ground (pose.rays) finds where each foot comes down by a ray onto
// whatever lies under that spot (cave-eco-ray.js) — cast once, when the
// foot sets out for it; off the ground (an aphid on a leaf) a foot's
// spot is the spot itself. A body in a place lower than its legs are
// long (a burrow) says how far under its hips its feet rest there
// (pose.drop, of the leg's length, in place of DROP): it goes crouched;
// there its feet may rest a little ahead of or behind their hips (pose
// .reach, of the leg's length: its legs splayed along its body, as a
// lizard's in a tunnel). A walker on a bare floor of its own (pose.floor: a
// Habitat floor with no cave round it) casts no rays: that floor's line is
// the ground under every foot.
// Every foot that comes down from a step is counted (`landed`: what a
// footfall's sound is told by).
// A leg may be drawn out a little to reach its foot (cfg.stretch: up to
// that many times its length; 1: never) — both its bones grow alike —
// before the foot is given up and put under its hip again.
// A body turning round towards the viewer (pose.round) shows its breadth:
// its hips stand apart to either side of its middle and its feet wider yet,
// its legs' bones are seen shorter the more they point at the viewer, their
// knees out to their own side. Its feet step after its hips whichever way
// those are carried (ROUND_DUE of a stride behind), and none is put under
// its hip at once.
//
const DROP = 0.8
const BEHIND = 0.45
const AHEAD = 0.5
const STILL = 2
const SETTLE = 1.1
const STEP_SHARE = 0.4
const STEP_MIN = 0.05
const STEP_MAX = 0.22
const SLACK = 0.02
const PLANTED = 1
const URGENT = 0.92
const ROUND_DUE = 0.35
const ROUND_LEAD = 0.4
//
// A foot with no hand (its shin's rounded end: cfg.sole 0) stands TIP_PAD
// px past its joint: such a foot is set that much higher over the ground,
// so none of it shows under the soil's edge, nor under a stone or a plant
// standing in front of it (a hand lies flat on the ground: its sole is
// all the height it takes).
//
const TIP_PAD = 2

/**
 * Creates a set of legs (all feet under their hips once placed).
 * @param {Object} cfg
 * @param {Array<Array<number>>} cfg.hips - Each leg's hip: [px ahead of the body's middle, px toward the ground]
 * @param {number} cfg.thigh - Thigh length (px)
 * @param {number} cfg.shin - Shin length (px)
 * @param {number} cfg.stride - How far a step carries a foot (px)
 * @param {number} cfg.lift - How high a stepping foot is lifted (px)
 * @param {number} cfg.bend - Which way the knees bend: 1 ahead and away from the ground, -1 back
 * @param {number} [cfg.stretch=1] - How many times its length a leg may be drawn out to reach its foot
 * @param {number} [cfg.sole=0] - How far over the ground its rays find a foot (its joint) stands: what lies flat under it (a hand) between them
 * @returns {Object} Legs
 */
export function create(cfg) {
  const n = cfg.hips.length
  const inst = {
    n,
    hips: cfg.hips,
    thigh: cfg.thigh,
    shin: cfg.shin,
    stride: cfg.stride,
    lift: cfg.lift,
    bend: cfg.bend,
    stretch: cfg.stretch ?? 1,
    sole: cfg.sole ?? 0,
    hx: new Float32Array(n),
    hy: new Float32Array(n),
    kx: new Float32Array(n),
    ky: new Float32Array(n),
    fx: new Float32Array(n),
    fy: new Float32Array(n),
    fromX: new Float32Array(n),
    fromY: new Float32Array(n),
    toX: new Float32Array(n),
    toY: new Float32Array(n),
    t: new Float32Array(n).fill(PLANTED),
    landed: 0,
    stepTime: STEP_MAX
  }
  return inst
}

/**
 * Puts every foot down under its hip (a body that has just been set
 * somewhere).
 * @param {Object} inst - Legs
 * @param {Object} pose - The body (see onUpdate)
 */
export function place(inst, pose) {
  for (let i = 0; i < inst.n; i++) {
    setHip(inst, pose, i)
    inst.fx[i] = restX(inst, pose, i, 0)
    inst.fy[i] = groundY(inst, pose, i, inst.fx[i], restY(inst, pose, i, 0))
    inst.t[i] = PLANTED
    solve(inst, pose, i)
  }
}

/**
 * Carries the body on over its feet: hips follow it, feet left behind
 * step on, knees are solved.
 * @param {Object} inst - Legs
 * @param {Object} pose - The body: its middle (x, y), the way it heads (fx, fy: a unit vector), `side` (1: the ground is to the right of that way, as for an animal headed right on a floor; -1: to its left), its speed (px/s), whether it feels the ground with rays (`rays`; false: its feet hold where they are put), and — in a low place — how far under its hips its feet rest (`drop`: of the leg's length; left out: DROP) and how far ahead of them (`reach`: of the leg's length, left out: 0); how much higher than its rays land its ground is drawn (`up`, px; left out: 0); for a body turning round, `round`: how much of its length is seen (`c`, 0 … 1), how much of its breadth the way it heads on the screen (`out`, signed), px of its hips and its feet off its middle to either side (`wide`, `splay`), which leg was the near one as the turn began (`near`) and how fast its hips are carried the way it heads (`v`, px/s)
 * @param {number} dt - Frame time (s)
 */
export function onUpdate(inst, pose, dt) {
  inst.stepTime = Math.max(STEP_MIN, Math.min(STEP_MAX, inst.stride * STEP_SHARE / Math.max(1, pose.speed)))
  const reach = (inst.thigh + inst.shin) * inst.stretch
  for (let i = 0; i < inst.n; i++) {
    setHip(inst, pose, i)
    inst.t[i] < PLANTED ? swing(inst, pose, i, dt) : plant(inst, pose, i, reach)
    solve(inst, pose, i)
  }
}

/**
 * Lays foot `i` for this frame on something out of its step (what it holds
 * down), its leg drawn out as far as `stretch` to reach it. The foot's own
 * place is the caller's to keep: it steps on from it the next frame.
 * @param {Object} inst - Legs
 * @param {Object} pose - The body (see onUpdate)
 * @param {number} i - Which leg
 * @param {number} x - World X of the foot
 * @param {number} y - World Y of it
 * @param {number} stretch - How much longer than itself it may be drawn
 */
export function layFoot(inst, pose, i, x, y, stretch) {
  const own = inst.stretch
  inst.stretch = stretch
  inst.fx[i] = x
  inst.fy[i] = y
  solve(inst, pose, i)
  inst.stretch = own
}
//
// A leg's hip in the world.
//
function setHip(inst, pose, i) {
  const [long, down] = inst.hips[i]
  const { round } = pose
  const ahead = round ? long * round.c + round.wide * outOf(round, i) : long
  inst.hx[i] = pose.x + pose.fx * ahead - pose.fy * pose.side * down
  inst.hy[i] = pose.y + pose.fy * ahead + pose.fx * pose.side * down
}
//
// How much of the breadth of a body turning round is seen to a leg's own
// side, the way the body heads on the screen (signed).
//
function outOf(round, i) {
  return i === round.near ? round.out : -round.out
}
//
// How far ahead of its hip a foot rests: splayed along the body in a low
// place, off to its own side on a body turning round.
//
function reachOf(inst, pose, i) {
  const along = (inst.thigh + inst.shin) * (pose.reach ?? 0)
  return pose.round ? along * pose.round.c + pose.round.splay * outOf(pose.round, i) : along
}
//
// A foot's rest spot `lead` px ahead of right under its hip (before it
// is brought down onto the ground).
//
function restX(inst, pose, i, lead) {
  const long = inst.thigh + inst.shin
  return inst.hx[i] + pose.fx * (lead + reachOf(inst, pose, i)) - pose.fy * pose.side * long * (pose.drop ?? DROP)
}
function restY(inst, pose, i, lead) {
  const long = inst.thigh + inst.shin
  return inst.hy[i] + pose.fy * (lead + reachOf(inst, pose, i)) + pose.fx * pose.side * long * (pose.drop ?? DROP)
}
//
// Where a foot set at (x, y) comes down: `sole` px (with none, TIP_PAD)
// over the ground its ray finds under that spot (a bare floor's own top: where a
// foot is put), else right there.
//
function groundY(inst, pose, i, x, y) {
  if (!pose.rays) return y
  const ground = pose.floor ? Habitat.topY(pose.floor, x) : Rays.down(x, inst.hy[i])
  return ground === null || ground === undefined ? y : ground - (inst.sole || TIP_PAD)
}
//
// A planted foot: left too far behind (and its neighbours down) it starts
// a step — or, the body standing still, too far from its rest spot, it
// steps onto that; out of reach it is put under its hip at once.
//
function plant(inst, pose, i, reach) {
  const rx = restX(inst, pose, i, 0)
  const ry = restY(inst, pose, i, 0)
  const behind = (rx - inst.fx[i]) * pose.fx + (ry - inst.fy[i]) * pose.fy
  if (pose.round) return Math.abs(behind) >= inst.stride * ROUND_DUE && setOut(inst, pose, i, roundLead(inst, pose))
  if (Math.hypot(inst.fx[i] - inst.hx[i], inst.fy[i] - inst.hy[i]) > reach) {
    inst.fx[i] = rx
    inst.fy[i] = groundY(inst, pose, i, rx, ry)
    return
  }
  const urgent = Math.hypot(inst.fx[i] - inst.hx[i], inst.fy[i] - inst.hy[i]) > reach * URGENT
  const free = urgent || ((i === 0 || inst.t[i - 1] >= PLANTED) && (i === inst.n - 1 || inst.t[i + 1] >= PLANTED))
  const still = pose.speed < STILL
  const due = still ? Math.hypot(rx - inst.fx[i], ry - inst.fy[i]) >= inst.stride * SETTLE : behind >= inst.stride * BEHIND
  due && free && setOut(inst, pose, i, still ? 0 : inst.stride * AHEAD)
}
//
// How far past its rest spot a foot of a body turning round is put: where
// that spot will be as the foot comes down.
//
function roundLead(inst, pose) {
  const most = inst.stride * ROUND_LEAD
  return Math.max(-most, Math.min(most, pose.round.v * inst.stepTime))
}
//
// A foot sets out for the ground `lead` px ahead of its rest spot.
//
function setOut(inst, pose, i, lead) {
  inst.fromX[i] = inst.fx[i]
  inst.fromY[i] = inst.fy[i]
  inst.toX[i] = restX(inst, pose, i, lead)
  inst.toY[i] = groundY(inst, pose, i, inst.toX[i], restY(inst, pose, i, lead))
  inst.t[i] = 0
}
//
// A foot in the air: on along its arc to where it comes down.
//
function swing(inst, pose, i, dt) {
  const t = Math.min(PLANTED, inst.t[i] + dt / inst.stepTime)
  const up = Math.sin(t * Math.PI) * inst.lift
  inst.t[i] = t
  t >= PLANTED && inst.landed++
  inst.fx[i] = inst.fromX[i] + (inst.toX[i] - inst.fromX[i]) * t + pose.fy * pose.side * up
  inst.fy[i] = inst.fromY[i] + (inst.toY[i] - inst.fromY[i]) * t - pose.fx * pose.side * up
}
//
// A leg's knee from its hip and its foot: the two bones' triangle, bent
// to the leg's side — both bones drawn out alike (up to the leg's
// stretch) when the foot lies farther off than they reach; a foot
// farther still (in the air, mid step) is drawn in along the leg's line.
//
function solve(inst, pose, i) {
  const most = (inst.thigh + inst.shin) * inst.stretch - SLACK
  const out = Math.hypot(inst.fx[i] - inst.hx[i], inst.fy[i] - inst.hy[i])
  if (out > most) {
    inst.fx[i] = inst.hx[i] + (inst.fx[i] - inst.hx[i]) * most / out
    inst.fy[i] = inst.hy[i] + (inst.fy[i] - inst.hy[i]) * most / out
  }
  const dx = inst.fx[i] - inst.hx[i]
  const dy = inst.fy[i] - inst.hy[i]
  const far = Math.hypot(dx, dy)
  const grow = Math.max(1, Math.min(inst.stretch, far / (inst.thigh + inst.shin - SLACK)))
  const a = inst.thigh * grow
  const b = inst.shin * grow
  const d = Math.max(Math.abs(a - b) + SLACK, Math.min(a + b - SLACK, far))
  const turn = Math.acos(Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d))))
  const way = Math.atan2(dy, dx)
  const along = Math.cos(turn) * a
  const off = -Math.sin(turn) * a * inst.bend * pose.side * (pose.round ? Math.min(1, pose.round.c - outOf(pose.round, i)) : 1)
  inst.kx[i] = inst.hx[i] + Math.cos(way) * along - Math.sin(way) * off
  inst.ky[i] = inst.hy[i] + Math.sin(way) * along + Math.cos(way) * off
}
