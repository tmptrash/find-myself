//
// Two-bone leg solver and stepping. Each leg owns a hip anchor, a planted
// foot and a swing timer. Nothing here is a canned walk cycle: a step starts
// only when the hip has left the foot behind, or when the body asks for a
// corrective plant.
//
import * as Sound from '../../../utils/sound.js'
import { solveTwoBone } from '../../../utils/two-bone-ik.js'
import * as Toss from './predator-toss.js'

const STEP_LIFT = 4
//
// Its feet's taps are heard no closer together than FOOT_GAP_CREEP s as
// it creeps (its many legs plant far oftener: a slow patter) down to
// FOOT_GAP_RUN s as it runs (a quick rattle) — creeping up to
// FOOT_RUN_FROM px/s, running flat out from FOOT_RUN_FULL on; the tap
// itself is harder the faster it goes (Sound.playForestPredatorFootstep).
// No even beat: each gap FOOT_GAP_JITTER of itself longer or shorter, as
// it falls, and each tap a little harder or softer than its pace has it
// (FOOT_HARD_JITTER) — many legs, none in step.
//
const FOOT_GAP_CREEP = 0.13
const FOOT_GAP_RUN = 0.042
const FOOT_GAP_JITTER = 0.55
const FOOT_HARD_JITTER = 0.25
const FOOT_RUN_FROM = 80
const FOOT_RUN_FULL = 300
const REACH = 11
//
// A foot stays this far (px) short of a leg's full stretch and of its
// tightest fold.
//
const LIMIT_MARGIN = 0.4
//
// A step gets quicker with the body's speed (SWING_SPEED_GAIN per px/s), so a
// running leg is back on the ground in time; above RUN_NO_WAIT_SPEED legs
// step the moment they are behind, without the idle stagger.
//
const SWING_SPEED_GAIN = 0.05
const RUN_NO_WAIT_SPEED = 60
const PLANT_BEHIND = 5
//
// A hip sits on its segment's flank, shares of the segment's radius from its
// centre (side: forward, down: below the centre). The near row starts on the
// body's visible side and is drawn over it; the far row starts lower and
// further back, behind the body. As the segment turns round (its `yaw`,
// predator-body.js) the two rows change over: seen from the front they stand
// out to either side, the hips by HIP_ASIDE of the radius and the feet
// FOOT_ASIDE px further.
//
const NEAR_HIP = { side: 0.1, down: 0.12 }
const FAR_HIP = { side: -0.35, down: 0.5 }
const HIP_ASIDE = 0.7
const FOOT_ASIDE = 7
const HALF = 0.5
//
// Like the hero's feet, a foot finds its surface with a ray cast down from
// FOOT_RAY_UP above the plain ground to FOOT_RAY_DEPTH under it (the level's
// ground line: stones and mushrooms lift it); over the lake, the line it swims
// along.
//
const FOOT_RAY_UP = 26
const FOOT_RAY_DEPTH = 44
//
// Its body goes over the same uneven ground: under a segment the rays'
// surface is taken at BODY_SPREAD px round it and evened out, so it lies
// over a stone in a bow and does not jolt over every crumb. A column's ray
// is kept for GROUND_KEEP s (a stone may show or go).
//
const BODY_SPREAD = [-14, -7, 0, 7, 14]
const GROUND_KEEP = 1
//
// A leg never starts a step while the other one of its pair or a neighbour
// on its own side is mid-step (unless it is already dragging a foot further
// than DRAG_PX behind), so the legs go one after another.
//
const DRAG_PX = 5

/**
 * Solves a 2-segment leg. bendSign picks which side the knee folds to.
 * @param {number} hipX
 * @param {number} hipY
 * @param {number} footX
 * @param {number} footY
 * @param {number} len1
 * @param {number} len2
 * @param {number} bendSign
 * @returns {{ kneeX: number, kneeY: number }}
 */
export function solveLeg(hipX, hipY, footX, footY, len1, len2, bendSign) {
  const knee = solveTwoBone(hipX, hipY, footX, footY, len1, len2, bendSign, LIMIT_MARGIN, { x: 0, y: 0 })
  return { kneeX: knee.x, kneeY: knee.y }
}

/**
 * Advances every leg: plants, swings, and the odd idle fidget.
 * @param {Object} inst - Predator inst
 * @param {number} dt
 * @param {boolean} hurry - Charge / orient retarget
 */
export function tickLegs(inst, dt, hurry) {
  forgetGround(inst, dt)
  inst.legs.forEach((leg, index) => {
    const seg = inst.segments[leg.seg]
    const hip = hipOf(seg, leg)
    const dir = Math.cos(seg.yaw)
    const speed = Math.abs(seg.vx)
    leg.hipX = hip.x
    leg.hipY = hip.y
    if (Toss.isAloft(inst, leg)) return hang(inst, leg, hip)
    leg.isHanging && comeDown(inst, leg)
    if (leg.swing > 0) {
      const rate = swingRate(leg, hurry, speed)
      leg.swing += dt * rate
      leg.plantX = landingX(inst, leg, hip.x, (1 - leg.swing) / rate)
      if (leg.swing >= 1) {
        leg.swing = 0
        leg.footX = leg.plantX
        leg.footY = footGround(inst, leg.plantX)
        onFootPlant(inst, leg.footX)
      }
      return
    }
    const along = dir * (hip.x - leg.footX)
    const reach = REACH * leg.reach * inst.stretch
    const behind = along > PLANT_BEHIND * leg.reach * inst.stretch || Math.hypot(hip.x - leg.footX, hip.y - seg.lane - leg.footY) > reach + 2
    const fidget = speed < 3 && inst.idleTime > leg.fidgetAt
    const retarget = hurry && leg.front && inst.orientKick
    if (behind || fidget || retarget) {
      const dragging = along > PLANT_BEHIND * leg.reach * inst.stretch + DRAG_PX
      if (!dragging && neighbourStepping(inst, index)) return
      if (leg.stepWait > 0 && !retarget && speed < RUN_NO_WAIT_SPEED) {
        leg.stepWait -= dt
        return
      }
      leg.lead = ((hurry ? 9 : 5) + leg.jitter * 0.5) * inst.stretch + leg.side * 0.8 + (Math.random() - 0.5) * 2
      leg.plantX = landingX(inst, leg, hip.x, 1 / swingRate(leg, hurry, speed))
      leg.swingFromX = leg.footX
      leg.swingFromY = leg.footY
      leg.swing = 0.01
      leg.stepWait = 0.04 + (index % 3) * 0.03 + Math.random() * 0.05
      fidget && (leg.fidgetAt = inst.idleTime + 0.35 + Math.random() * 0.8)
    } else {
      leg.footY = footGround(inst, leg.footX)
    }
  })
  inst.orientKick = false
}

//
// Thrown up, its foot hangs under the hip, no step begun; come down, it stands there and taps.
//
function hang(inst, leg, hip) {
  leg.isHanging = true
  leg.swing = 0
  leg.footX = hip.x + Toss.paddle(inst, leg).x
  leg.plantX = leg.footX
}
function comeDown(inst, leg) {
  leg.isHanging = false
  leg.footY = footGround(inst, leg.footX)
  onFootPlant(inst, leg.footX)
}

// How fast a swing advances (1 = a whole step per second)
function swingRate(leg, hurry, speed) {
  return (hurry ? 11 : 7 + leg.haste * 0.6) + speed * SWING_SPEED_GAIN
}

// Where the foot should land: ahead of the hip by the leg's lead, plus the way the body travels before the foot arrives
function landingX(inst, leg, hipX, secondsLeft) {
  const seg = inst.segments[leg.seg]
  return hipX + Math.cos(seg.yaw) * leg.lead - Math.sin(seg.yaw) * leg.side * FOOT_ASIDE + seg.vx * secondsLeft
}

/**
 * How much a leg is on the viewer's side of the body now: 1 right on it … -1
 * on the far side.
 * @param {Object} inst - Predator inst
 * @param {Object} leg
 * @returns {number}
 */
export function nearness(inst, leg) {
  return leg.side * Math.cos(inst.segments[leg.seg].yaw)
}
//
// World position of a leg hip on the flank of its segment. The offsets come from
// the segment's own centre, so a hip keeps its place on it however the
// body stretches or heaves.
//
function hipOf(seg, leg) {
  const cos = Math.cos(seg.yaw)
  const near = (1 + leg.side * cos) * HALF
  return {
    x: seg.x + seg.radius * (cos * (FAR_HIP.side + (NEAR_HIP.side - FAR_HIP.side) * near) - Math.sin(seg.yaw) * leg.side * HIP_ASIDE),
    y: seg.y + seg.radius * (FAR_HIP.down + (NEAR_HIP.down - FAR_HIP.down) * near)
  }
}

/**
 * Foot position this frame, lifted in an arc while swinging and never below
 * the surface under that x; hanging, it is as high as its segment.
 * @param {Object} inst
 * @param {Object} leg
 * @returns {{ x: number, y: number }}
 */
export function footNow(inst, leg) {
  const { lane, up } = inst.segments[leg.seg]
  if (leg.isHanging) return { x: leg.footX, y: footGround(inst, leg.footX) + lane - Math.max(0, up - Toss.HANG) + Toss.paddle(inst, leg).y }
  if (leg.swing <= 0) {
    const y = footGround(inst, leg.footX) + lane
    return { x: leg.footX, y }
  }
  const t = Math.min(1, leg.swing)
  const x = leg.swingFromX + (leg.plantX - leg.swingFromX) * t * t * (3 - 2 * t)
  const ground = footGround(inst, x)
  const start = Math.min(leg.swingFromY, footGround(inst, leg.swingFromX))
  const end = ground
  const y = start + (end - start) * t - Math.sin(t * Math.PI) * STEP_LIFT * leg.reach
  return { x, y: Math.min(y, ground) + lane }
}

/**
 * The surface under a foot at x: the level's ground-line ray (like the
 * hero's feet), else the plain ground.
 * @param {Object} inst - Predator inst
 * @param {number} x - World X
 * @returns {number} Surface Y
 */
export function footGround(inst, x) {
  return !inst.surfaceRay || inst.swimming || isOverLake(inst, x) ? inst.groundAt(x) : rayGround(inst, x)
}

/**
 * Whether a point of it is over the lake.
 * @param {Object} inst - Predator inst
 * @param {number} x - World X
 * @returns {boolean}
 */
export function isOverLake({ water }, x) {
  return Boolean(water) && x > water.x1 && x < water.x2
}

/**
 * The ground its body goes over at x: the rays' surface evened out over the
 * segment's width (see BODY_SPREAD), lifted by what it carries.
 * @param {Object} inst - Predator inst
 * @param {number} x - World X
 * @returns {number} Surface Y
 */
export function bodyGround(inst, x) {
  const lift = inst.carryLift?.() ?? 0
  if (!inst.surfaceRay) return inst.landAt(x) - lift
  let sum = 0
  for (let i = 0; i < BODY_SPREAD.length; i++) sum += rayGround(inst, x + BODY_SPREAD[i])
  return sum / BODY_SPREAD.length - lift
}

//
// The rays' surface at x. A ray samples whole pixel columns and the ground
// hardly ever changes, so a column's is kept (GROUND_KEEP): the legs and the
// body ask for the same few columns many times over (stepping, swinging,
// drawing, the knee check).
//
function rayGround(inst, x) {
  const col = Math.round(x)
  const cache = inst.footGroundCache ??= new Map()
  const hit = cache.get(col)
  if (hit !== undefined) return hit
  const base = inst.landAt(col)
  const y = inst.surfaceRay(col, base - FOOT_RAY_UP, FOOT_RAY_DEPTH + FOOT_RAY_UP) ?? base
  cache.set(col, y)
  return y
}
function forgetGround(inst, dt) {
  inst.groundAge = (inst.groundAge ?? 0) + dt
  if (inst.groundAge < GROUND_KEEP) return
  inst.groundAge = 0
  inst.footGroundCache?.clear()
}

// True while a neighbour (same side, next segment) or the opposite leg is mid-step
function neighbourStepping(inst, index) {
  const legs = inst.legs
  return (legs[index - 2]?.swing ?? 0) > 0 || (legs[index + 2]?.swing ?? 0) > 0 || (legs[index ^ 1]?.swing ?? 0) > 0
}
//
// A foot set down at x taps — not in the lake (swimming, or a foot within
// its span as it wades in): the water takes the sound —, the taps apart
// and hard by its pace (see FOOT_GAP_CREEP).
//
function onFootPlant(inst, x) {
  const sfx = inst.sfx
  if (!sfx || !inst.k || !inst.footHearable || inst.swimming || isOverLake(inst, x)) return
  const now = inst.k.time()
  if (now < (inst.footSoundUntil ?? 0)) return
  const run = Math.max(0, Math.min(1, (Math.abs(inst.vx) - FOOT_RUN_FROM) / (FOOT_RUN_FULL - FOOT_RUN_FROM)))
  const gap = FOOT_GAP_CREEP + (FOOT_GAP_RUN - FOOT_GAP_CREEP) * run
  inst.footSoundUntil = now + gap * (1 + (Math.random() * 2 - 1) * FOOT_GAP_JITTER)
  Sound.playForestPredatorFootstep(sfx, Math.max(0, Math.min(1, run + (Math.random() * 2 - 1) * FOOT_HARD_JITTER)))
}

