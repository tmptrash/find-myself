import * as BentPlant from '../../../utils/bent-plant.js'
import * as FishBody from '../utils/cave-fish-body.js'
import * as Swim from '../utils/cave-swim.js'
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
// It is drawn round its spine with both its flanks, its tail fan beating (cave-fish-body.js).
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
//
// It pushes the algae it swims through: BODY_TALL of its length up and down
// its middle, hardest at PUSH_SPEED px/s (by BentPlant.FISH_FORCE).
//
const BODY_TALL = 0.2
const PUSH_SPEED = 45
const TAU = Math.PI * 2
const HALF = 0.5
const WHITE = { r: 255, g: 255, b: 255 }

/**
 * Creates a small fish swimming in the upper lake.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {() => number} cfg.rng - Its random numbers
 * @param {number} cfg.x - World X of its head
 * @param {number} cfg.y - World Y of its head
 * @param {number} cfg.len - Its length (px)
 * @param {{sprite: string, type: string, scale: number}} cfg.look - Its picture (facing right), its kind, world px a px of the kind's painting
 * @param {{x1: number, x2: number, top: number, floorAt: (x: number) => number}} cfg.bounds - The water it swims in: its head's span, its top, the lowest it goes at a world X
 * @returns {Object} Fish instance
 */
export function create(cfg) {
  const { k, rng, len } = cfg
  const dir = rng() < HALF ? -1 : 1
  const head = { x: cfg.x, y: cfg.y, z: (rng() * 2 - 1) * Z_MAX }
  const body = FishBody.create({ k, type: cfg.look.type, scale: cfg.look.scale, bones: SEGS })
  const inst = {
    k,
    rng,
    len,
    look: cfg.look,
    bounds: cfg.bounds,
    flanks: body,
    joints: Swim.createSpine(SEGS, head, dir, body.seg),
    way: { x: dir, y: 0, z: 0 },
    h: { x: dir, y: 0, z: 0 },
    want: { x: 0, y: 0, z: 0 },
    target: { x: cfg.x, y: cfg.y, z: head.z },
    speed: 0,
    pace: CRUISE_SPEED + rng() * CRUISE_SPEED_RANGE,
    stroke: { speed: 0, phase: 0, amp: BEAT_AMP, vert: BEAT_VERT },
    beat: rng() * TAU,
    turnSide: rng() < HALF ? -1 : 1,
    roamIn: 0,
    hoverIn: 0,
    body: { x1: 0, x2: 0, y1: 0, y2: 0, vx: 0, vy: 0, full: PUSH_SPEED, force: BentPlant.FISH_FORCE }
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
  Swim.followSpine(inst.joints, inst.h, inst.flanks.seg, MAX_BEND)
  FishBody.keepUp(inst.flanks, Swim.wayOf(inst.joints, inst.way), dt)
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
 * Draws it.
 * @param {Object} inst - Fish instance
 */
export function onDraw(inst) {
  const frame = inst.k.getSprite(inst.look.sprite)?.data?.frames?.[0]
  if (!frame) return
  FishBody.pose(inst.flanks, inst.joints, inst.beat)
  FishBody.onDraw(inst.flanks, frame.tex, frame.q, WHITE)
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
