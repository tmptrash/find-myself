import * as Swim from '../utils/cave-swim.js'
import * as BentPlant from '../../../utils/bent-plant.js'
//
// A small fish of the upper lake (cave-upper-lake.js), swimming as the big
// lake's fish do (cave-swim.js): a spine of SEGS bones in 3D — x and y as
// on the screen, z into it — its head steered toward the spot it roams to
// (turning at TURN_RATE rad/s at most, on a circle no tighter than TURN_R
// of its length; through the depth when the spot lies behind it; climbing
// or diving no steeper than MAX_PITCH rad: PITCH_SLOPE px per px along),
// speeding toward its pace (CRUISE_SPEED..+RANGE px/s) by ACCEL px/s², its
// head beating side to side (BEAT_AMP rad, BEAT_HZ times a second and
// BEAT_HZ_PER_SPEED more per px/s; HOVER_BEAT of it hanging still) and a
// little up and down (BEAT_VERT), every joint
// behind pulled after it (bending MAX_BEND rad at the most). It roams to a
// new spot within ROAM_REACH px (anywhere within Z_MAX px in z) when it
// gets within ROAM_ARRIVE px of the last or after ROAM_TIME..+RANGE s,
// and now and then (HOVER_CHANCE of the times) hangs still there first for
// HOVER_TIME..+RANGE s, finning at HOVER_SPEED px/s. The water holds it in
// (its `bounds`): a head pushed out of it is put back, and it turns for
// another spot.
// It is drawn in STRIPS upright slices of its picture (facing right),
// each laid along its spine as seen from the side (a spine turned toward
// the eye shows shorter; it faces the other way once its head is more than
// FACING_EDGE of its length past its tail): from FAN_FROM of its length
// back its tail fan swings toward the eye and away with its beat — seen
// from the side shorter by up to FAN_SQUEEZE of it twice a beat — and from
// WAG_FROM back its body bends a little up and down in a wave running back
// along it (WAG_LAG rad behind by its tail's end), WAG px off its line
// there at the most; each slice STRIP_OVERLAP px wider than its share.
//
const SEGS = 5
const CRUISE_SPEED = 16
const CRUISE_SPEED_RANGE = 14
const HOVER_SPEED = 2
const ACCEL = 60
const TURN_RATE = 2.2
const TURN_R = 0.5
const MAX_PITCH = 0.45
const PITCH_SLOPE = Math.tan(MAX_PITCH)
const MAX_BEND = 0.5
const BEAT_AMP = 0.38
const BEAT_HZ = 1.6
const BEAT_HZ_PER_SPEED = 0.05
const BEAT_VERT = 0.05
const HOVER_BEAT = 0.25
const Z_MAX = 20
const ROAM_REACH = 160
const ROAM_ARRIVE = 14
const ROAM_TIME = 3
const ROAM_TIME_RANGE = 5
const HOVER_CHANCE = 0.3
const HOVER_TIME = 1.5
const HOVER_TIME_RANGE = 2.5
const FACING_EDGE = 0.2
const STRIPS = 10
const STRIP_OVERLAP = 0.8
const FAN_FROM = 0.72
const FAN_SQUEEZE = 0.22
const WAG_FROM = 0.35
const WAG = 1.1
const WAG_LAG = 2.4
//
// It pushes the algae it swims through: BODY_TALL of its length up and down
// its middle, hardest at PUSH_SPEED px/s (by BentPlant.FISH_FORCE).
//
const BODY_TALL = 0.2
const PUSH_SPEED = 45
const LEAST_DX = 0.01
const MAX_TILT = 0.9
const DEG = 180 / Math.PI
const TAU = Math.PI * 2
const HALF = 0.5

/**
 * Creates a small fish swimming in the upper lake.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {() => number} cfg.rng - Its random numbers
 * @param {number} cfg.x - World X of its head
 * @param {number} cfg.y - World Y of its head
 * @param {number} cfg.len - Its length (px)
 * @param {{sprite: string, h: number}} cfg.look - Its picture (facing right) and drawn height
 * @param {{x1: number, x2: number, top: number, floorAt: (x: number) => number}} cfg.bounds - The water it swims in: its head's span, its top, the lowest it goes at a world X
 * @returns {Object} Fish instance
 */
export function create(cfg) {
  const { k, rng, len } = cfg
  const dir = rng() < HALF ? -1 : 1
  const head = { x: cfg.x, y: cfg.y, z: (rng() * 2 - 1) * Z_MAX }
  const inst = {
    k,
    rng,
    len,
    look: cfg.look,
    bounds: cfg.bounds,
    joints: Swim.createSpine(SEGS, head, dir, len / SEGS),
    h: { x: dir, y: 0, z: 0 },
    want: { x: 0, y: 0, z: 0 },
    target: { x: cfg.x, y: cfg.y, z: head.z },
    speed: 0,
    pace: CRUISE_SPEED + rng() * CRUISE_SPEED_RANGE,
    stroke: { speed: 0, phase: 0, amp: BEAT_AMP, vert: BEAT_VERT },
    beat: rng() * TAU,
    turnSide: rng() < HALF ? -1 : 1,
    facing: dir,
    roamIn: 0,
    hoverIn: 0,
    quads: Array.from({ length: STRIPS }, (_, i) => k.quad(1 - (i + 1) / STRIPS, 0, 1 / STRIPS, 1)),
    edges: Array.from({ length: STRIPS + 1 }, () => ({ x: 0, y: 0 })),
    raw: { x: 0, y: 0 },
    body: { x1: 0, x2: 0, y1: 0, y2: 0, vx: 0, vy: 0, full: PUSH_SPEED, force: BentPlant.FISH_FORCE },
    pos: k.vec2(0, 0)
  }
  pickRoam(inst)
  return inst
}

/**
 * Swims it on: roaming or hanging still, its head steered and beating,
 * its body after it.
 * @param {Object} inst - Fish instance
 * @param {number} dt - Seconds since the last frame
 */
export function onUpdate(inst, dt) {
  roam(inst, dt)
  steer(inst, dt)
  keepInWater(inst)
  Swim.followSpine(inst.joints, inst.h, inst.len / SEGS, MAX_BEND)
  inst.facing = Swim.facingOf(inst.joints, inst.facing, inst.len * FACING_EDGE)
}

/**
 * Its body as the algae feel it.
 * @param {Object} inst - Fish instance
 * @returns {{x1: number, x2: number, y1: number, y2: number, vx: number, vy: number, full: number}} World box, pace, the pace that pushes hardest
 */
export function bodyOf(inst) {
  const { body, joints, h, speed } = inst
  const mid = joints[Math.floor(joints.length * HALF)]
  body.x1 = mid.x - inst.len * HALF
  body.x2 = mid.x + inst.len * HALF
  body.y1 = mid.y - inst.len * BODY_TALL
  body.y2 = mid.y + inst.len * BODY_TALL
  body.vx = h.x * speed
  body.vy = h.y * speed
  return body
}

/**
 * Draws it along its spine (see STRIPS).
 * @param {Object} inst - Fish instance
 */
export function onDraw(inst) {
  const { edges, raw } = inst
  spineAt(inst, 0, edges[0])
  let px = edges[0].x
  let py = edges[0].y
  for (let i = 1; i <= STRIPS; i++) {
    spineAt(inst, i / STRIPS, raw)
    const squeeze = squeezeAt(inst, (i - HALF) / STRIPS)
    edges[i].x = edges[i - 1].x + (raw.x - px) * squeeze
    edges[i].y = edges[i - 1].y + (raw.y - py) * squeeze
    px = raw.x
    py = raw.y
  }
  edges.forEach((edge, i) => (edge.y += wagAt(inst, i / STRIPS)))
  inst.quads.forEach((quad, i) => drawStrip(inst, quad, edges[i], edges[i + 1]))
}
//
// On to its spot, or hanging still there; a new spot when it is there or
// has been on its way too long.
//
function roam(inst, dt) {
  inst.roamIn -= dt
  if (inst.hoverIn > 0) {
    inst.hoverIn -= dt
    inst.hoverIn <= 0 && pickRoam(inst)
    return
  }
  const there = Swim.dist3(inst.joints[0], inst.target) < ROAM_ARRIVE
  if (!there && inst.roamIn > 0) return
  if (there && inst.rng() < HOVER_CHANCE) {
    inst.hoverIn = HOVER_TIME + inst.rng() * HOVER_TIME_RANGE
    return
  }
  pickRoam(inst)
}
//
// A new spot within ROAM_REACH px of its head, in the water.
//
function pickRoam(inst) {
  const b = inst.bounds
  const head = inst.joints[0]
  const x = Swim.clamp(head.x + (inst.rng() * 2 - 1) * ROAM_REACH, b.x1, b.x2)
  const low = Math.max(b.top, b.floorAt(x))
  inst.target.x = x
  inst.target.y = b.top + (low - b.top) * inst.rng()
  inst.target.z = (inst.rng() * 2 - 1) * Z_MAX
  inst.roamIn = ROAM_TIME + inst.rng() * ROAM_TIME_RANGE
  inst.hoverIn = 0
}
//
// The head turned toward its spot (not while it hangs still) and swum on
// at its pace, beating.
//
function steer(inst, dt) {
  const head = inst.joints[0]
  const t = inst.target
  const want = inst.want
  const rate = Math.min(TURN_RATE, inst.speed / (TURN_R * inst.len))
  if (inst.hoverIn <= 0 && Swim.dist3(head, t) > 1 && rate > 0) {
    const flat = Math.hypot(t.x - head.x, t.z - head.z) >= 1
    const x = flat ? t.x - head.x : inst.h.x
    const z = flat ? t.z - head.z : inst.h.z
    const run = Math.hypot(x, z) || 1
    Swim.setDir(want, x, Swim.clamp(t.y - head.y, -run * PITCH_SLOPE, run * PITCH_SLOPE), z)
    Swim.turnToward(inst.h, want, rate * dt, inst.turnSide)
  }
  const pace = inst.hoverIn > 0 ? HOVER_SPEED : inst.pace
  inst.speed += Swim.clamp(pace - inst.speed, -ACCEL * dt, ACCEL * dt)
  inst.beat += (BEAT_HZ + BEAT_HZ_PER_SPEED * inst.speed) * TAU * dt
  inst.stroke.speed = inst.speed
  inst.stroke.phase = inst.beat
  inst.stroke.amp = BEAT_AMP * Math.min(1, HOVER_BEAT + inst.speed / CRUISE_SPEED)
  Swim.swimHead(head, inst.h, inst.stroke, dt)
}
//
// A head out of the water put back in it — and the fish off to another
// spot.
//
function keepInWater(inst) {
  const b = inst.bounds
  const head = inst.joints[0]
  const x = Swim.clamp(head.x, b.x1, b.x2)
  const y = Swim.clamp(head.y, b.top, Math.max(b.top, b.floorAt(x)))
  const z = Swim.clamp(head.z, -Z_MAX, Z_MAX)
  if (x === head.x && y === head.y && z === head.z) return
  head.x = x
  head.y = y
  head.z = z
  inst.hoverIn <= 0 && pickRoam(inst)
}
//
// The point `u` of its length back from its head along its spine, as seen
// from the side (into `out`).
//
function spineAt(inst, u, out) {
  const at = u * SEGS
  const i = Math.min(SEGS - 1, Math.floor(at))
  const a = inst.joints[i]
  const b = inst.joints[i + 1]
  out.x = a.x + (b.x - a.x) * (at - i)
  out.y = a.y + (b.y - a.y) * (at - i)
  return out
}
//
// One slice of its picture laid from `a` (its head's side) to `b`: as
// long as that stretch, turned along it the way the fish faces (a stretch
// of a body bent round in a turn pointing the other way is tilted no more
// than MAX_TILT, never turned over).
//
function drawStrip(inst, quad, a, b) {
  const dx = (a.x - b.x) * inst.facing
  const dy = (a.y - b.y) * inst.facing
  const tilt = Math.atan2(dy, Math.max(Math.abs(dx), LEAST_DX))
  inst.pos.x = (a.x + b.x) * HALF
  inst.pos.y = (a.y + b.y) * HALF
  inst.k.drawSprite({
    sprite: inst.look.sprite,
    quad,
    pos: inst.pos,
    anchor: 'center',
    width: Math.hypot(dx, dy) + STRIP_OVERLAP,
    height: inst.look.h,
    angle: Swim.clamp(tilt, -MAX_TILT, MAX_TILT) * DEG,
    flipX: inst.facing < 0
  })
}
//
// How far off its line its body is `u` of its length back (see WAG_FROM).
//
function wagAt(inst, u) {
  if (u <= WAG_FROM) return 0
  const s = (u - WAG_FROM) / (1 - WAG_FROM)
  return WAG * s * s * Math.sin(inst.beat - s * WAG_LAG)
}
//
// How much of its length a slice `u` of it back shows, its tail fan swung
// toward the eye or away (see FAN_FROM).
//
function squeezeAt(inst, u) {
  if (u <= FAN_FROM) return 1
  const s = (u - FAN_FROM) / (1 - FAN_FROM)
  const swing = Math.sin(inst.beat - WAG_LAG)
  return 1 - FAN_SQUEEZE * s * swing * swing
}
