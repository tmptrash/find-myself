import { isTwigPausingPredatorMove, turnRideAround, turnBackFromIsland } from '../utils/forest-horiz-fall-twig.js'
import * as EyeFlower from './eye-flower.js'

//
// Its walk with a rider, and its swim back from the island.
//
const PATROL_DRIFT_SPEED = 58
//
// What it runs on land at the very most, taken over a whole way.
//
export const RUSH_PACE = 480
//
// The pace it is reckoned to walk or run at while nothing has it on the run.
//
const EASY_PACE = 142
//
// Shaking the stick off (body.writhe over this) it stands where it is.
//
const WRITHE_STANDS = 0.2
const WRITHE_STOP = 9

//
// The crawler drifts about its home (homeX), not a
// straight patrol: speed and facing keep changing on the way.
//
const ROAM_SPEEDS = [0, 18, 34, 52, 74]
const ROAM_HOME_WANDER_PX = 72
//
// With a roam strip (roamLeftX..homeX, under the right big tree) it is there with a stick on its back: it goes from one end of
// the strip to the other BEAR_PASSES times, a little faster (none once it has borne the hero or been after him), then away with the stick to where it sheds it (shedX, before its burrow).
//
const ROAM_STRIP_SPEEDS = [0, 34, 52, 74, 110]
const BEAR_HOME_SPEEDS = [0, 74, 92, 110, 110]
export const BEAR_PASSES = 2
//
// With the stick on its back it still throws itself at the hero near it (`quarry`): at HUNT.pace px/s, its jaws at him from HUNT.lunge px off,
// turning round only for one HUNT.turn px behind it.
//
const HUNT = { pace: 300, lunge: 105, turn: 40, ease: 9 }
const ROAM_GOAL_ARRIVE_PX = 24
//
// Near home a heading flip waits at least this long after the previous one —
// back-to-back flips read as twitching in place.
//
//
// Dashes: it picks up and drops speed quickly, like a lizard darting between
// stops.
//
const ROAM_SPEED_EASE = 16
const ROAM_TURN_CHANCE = 0.5
const ROAM_TURN_MIN_INTERVAL_SEC = 0.9
const ROAM_TURN_INTERVAL_RANGE_SEC = 1.2
//
// Flight from a tomato burst: a sharp jerk away, a sprint along the patrol
// strip, and (to the left) a swim across the lake and back to the shore.
//
export const FLEE_RUN_SPEED = 330
const FLEE_SWIM_SPEED = 150
const FLEE_JERK_SPEED = FLEE_RUN_SPEED * 1.35
const FLEE_SPEED_EASE = 6
const FLEE_ARRIVE_PX = 6
const FLEE_SHORE_INLAND_PX = 60
const FLEE_HEAD_LIFT = 9
const FLEE_STRETCH = 1.28
const FLEE_POSE_EASE = 3
const FLEE_END_VX_KEEP = 0.3
const FLEE_END_SEARCH_DELAY = 0.3
const ISLAND_RETREAT_SHORE_PAD = 36
const ISLAND_RETREAT_SWIM_SPEED = PATROL_DRIFT_SPEED
const ISLAND_RETREAT_SPEED_EASE = 2.5
//
// At the eye-flower island: brake to a stop in the water, rest, turn the way it
// turns on land (head creeps, spine folds over slowly), then swim to shore.
//
const ISLAND_ARRIVE_DECEL_PER_SEC = 1.6
const ISLAND_STOP_SPEED_EASE = 6
const ISLAND_STOP_PAUSE_SEC = 0.7
const ISLAND_TURN_SEC = 1.3
const ISLAND_TURN_CREEP_SPEED = 12
const ISLAND_TURN_SPINE_FOLLOW_RATE = 3.5
const RETREAT_PHASE_STOP = 'stop'
const RETREAT_PHASE_TURN = 'turn'
const RETREAT_PHASE_SWIM = 'swim'
//
// Waiting at the island with the hero still on its stick: after
// ISLAND_RIDER_WAIT s without him jumping onto the island it turns round
// and swims him back to the shore.
//
const ISLAND_RIDER_WAIT = 5
//
// With the hero standing on the stick the crawler keeps one steady walk.
//
export const RIDE_WALK_SPEED = PATROL_DRIFT_SPEED
//
// It begins to turn round with him this far (px) before the end of its ground: it
// walks round in a bend, not up to the end and back.
//
const RIDE_TURN_ROOM = 14
const RIDE_SPEED_EASE = 4

/**
 * Swims back from the eye-flower island to dry land east of the lake. A crawler
 * still facing the island first stops (optional), then turns like on land, and
 * only then swims; one already turned (after the stick turn) swims at once.
 * @param {Object} pred - Predator inst
 * @param {boolean} [stopFirst=false] - Rest in the water before turning
 */
export function beginIslandShoreRetreat(pred, stopFirst = false) {
  const level = pred?.levelInst
  if (!pred || !level) return
  const shoreX = level.lakeX2 != null
    ? level.lakeX2 + ISLAND_RETREAT_SHORE_PAD
    : pred.minX
  pred.islandRetreatX = shoreX
  pred.islandRetreatPhase = stopFirst
    ? RETREAT_PHASE_STOP
    : pred.dir > 0 ? RETREAT_PHASE_SWIM : RETREAT_PHASE_TURN
  pred.islandRetreatT = 0
  pred.fleePath = null
  pred.swimming = true
  pred.holdFacing = false
  pred.speedTarget = 0
  pred.state = 'search'
  pred.stateTime = 0
  const tw = level.shoreFallTwigs
  if (tw) {
    tw.rideTurnPending = false
    tw.rideTurnDisembark = false
    tw.islandRetreatAfterTurn = false
    tw.rideTurnElapsed = 0
    pred.rideTurnFromSegs = null
    pred.rideTurnBlend = null
    pred.rideTurnPivot = null
    pred.rideTurnPoseDir = null
  }
}

/**
 * Moves its head on by a frame: a flight, the walk with a rider, or its own strolling about.
 * @param {Object} inst - Predator inst
 * @param {number} dt - Seconds
 */
export function tickMove(inst, dt) {
  if (tickIslandShoreRetreat(inst, dt)) return
  if (isTwigPausingPredatorMove(inst)) {
    inst.vx *= Math.exp(-dt * 14)
    softenHeadPose(inst, dt)
    return
  }
  //
  // The stick's turn moves the body itself (forest-horiz-fall-twig.js).
  //
  if (inst.levelInst?.shoreFallTwigs?.rideTurnPending) return
  applyRideFacingLock(inst)
  if (rideFacingLocked(inst)) {
    //
    // A rider on the stick must not cancel a lake flee — that used to swap in
    // slow patrol search, drop swimming, and let keepInside bounce off shore.
    // The stick's own heading is left as it was: a flight that begins the
    // other way is seen there by the stick (forest-horiz-fall-twig.js) and
    // goes through its eased turn. Made the flight's heading here, the stick
    // snapped across the head at once and threw the rider 90 px.
    //
    if (inst.state === 'flee') {
      tickFlee(inst, dt)
      return
    }
    tickRideLockedMove(inst, dt)
    inst.x += inst.vx * dt
    keepInside(inst)
    applyRideFacingLock(inst)
    return
  }
  inst.stateTime -= dt
  inst.idleTime += dt
  if (inst.state === 'flee') {
    tickFlee(inst, dt)
    return
  }
  if (inst.state === 'coast') {
    inst.vx *= Math.exp(-dt * 3.2)
    inst.x += inst.vx * dt
    inst.stretch += (1 - inst.stretch) * Math.min(1, dt * 4)
    keepInside(inst)
    if (inst.stateTime <= 0) enter(inst, 'search', 0.2)
    return
  }
  if (inst.writhe > WRITHE_STANDS) {
    inst.vx *= Math.exp(-dt * WRITHE_STOP)
    softenHeadPose(inst, dt)
  } else if (inst.quarry) tickHunt(inst, dt)
  else tickRoamHome(inst, dt)
  inst.x += inst.vx * dt
  keepInside(inst)
}

/**
 * It bears a stick from now on: it walks to and fro under the tree from the start, or straight home.
 * @param {Object} inst - Predator inst
 * @param {number} [passes=BEAR_PASSES] - How many times it goes from one end to the other first
 */
export function startBearing(inst, passes = BEAR_PASSES) {
  inst.roamGoalX = null
  inst.passesLeft = passes
}

/**
 * Whether it has borne the stick to where it sheds it.
 * @param {Object} inst - Predator inst
 * @returns {boolean}
 */
export function isAtShed(inst) {
  return inst.shedX != null && inst.passesLeft <= 0 && Math.abs(inst.shedX - inst.x) <= ROAM_GOAL_ARRIVE_PX
}

/**
 * True while the centipede lies at the island and waits for its rider to get
 * off.
 * @param {Object} inst - Predator inst
 * @returns {boolean}
 */
export function isWaitingAtIsland(inst) {
  return inst.state === 'flee' && inst.swimming && inst.islandRetreatX == null && inst.islandRiderWait > 0
}

/**
 * How long it needs till any part of it is over a stretch of ground.
 * @param {Object} inst - Predator inst
 * @param {number} x1 - The stretch's left end
 * @param {number} x2 - Its right end
 * @param {boolean} atWorst - At the most it can run (it may set off any moment); else at its pace now
 * @returns {number} Seconds, 0 once it is there
 */
export function secToSpan(inst, x1, x2, atWorst) {
  const pace = atWorst ? inst.rushPace : paceNow(inst)
  const shoreX = inst.levelInst?.lakeX2 ?? inst.minX
  let best = Infinity
  for (const seg of inst.segments) {
    if (seg.x >= x1 && seg.x <= x2) return 0
    if (seg.x > x2) {
      best = Math.min(best, (seg.x - x2) / pace)
      continue
    }
    const wet = Math.max(0, Math.min(shoreX, x1) - seg.x)
    best = Math.min(best, wet / FLEE_SWIM_SPEED + (x1 - seg.x - wet) / pace)
  }
  return best
}

/**
 * Starts the flight away from a burst. Left runs to the lake shore, swims to
 * the far left edge and back; right sprints to the cave mouth. Frightened in
 * the water it goes on (or back) swimming from where it is.
 * @param {Object} inst - Predator inst
 * @param {number} dir - Flight direction, -1 left, 1 right
 */
export function startFleeMove(inst, dir) {
  inst.fleePath = fleeWay(inst, dir < 0)
  inst.fleeDir = dir
  inst.dir = dir
  inst.islandRiderWait = 0
  inst.vx = dir * FLEE_JERK_SPEED
  inst.headLift = FLEE_HEAD_LIFT
  inst.stretch = FLEE_STRETCH
  enter(inst, 'flee', 0)
  inst.orientKick = true
}

//
// Its pace on land as things stand: what it does, or what it is speeding up to.
//
function paceNow(inst) {
  const meant = inst.isAfterPrey ? inst.rushPace : inst.state === 'flee' ? FLEE_RUN_SPEED : EASY_PACE
  return Math.max(Math.abs(inst.vx), meant)
}
//
// The points it goes by, one after another. Already afloat, it has no shore to
// run to first: a burst seen from the middle of the lake sent it running back
// over the water.
//
function fleeWay(inst, left) {
  const ashore = { x: inst.minX + FLEE_SHORE_INLAND_PX, swim: true }
  if (!left) return [...(inst.swimming ? [ashore] : []), { x: inst.maxX, swim: false }]
  if (!inst.water) return [{ x: inst.minX, swim: false }]
  return [...(inst.swimming ? [] : [{ x: inst.minX, swim: false }]), { x: inst.fleeLeftX, swim: true }, ashore]
}
function tickFlee(inst, dt) {
  const wp = inst.fleePath?.[0]
  if (!wp) {
    finishFlee(inst)
    return
  }
  inst.swimming = wp.swim
  const islandStopX = fleeIslandStopX(inst, wp)
  if (islandStopX != null) {
    tickFleeIslandArrival(inst, dt, islandStopX)
    return
  }
  const dx = wp.x - inst.x
  if (Math.abs(dx) <= FLEE_ARRIVE_PX) {
    inst.fleePath.shift()
    return
  }
  !inst.holdFacing && (inst.dir = dx > 0 ? 1 : -1)
  inst.speedTarget = wp.swim ? FLEE_SWIM_SPEED : FLEE_RUN_SPEED
  easeSpeed(inst, dt, FLEE_SPEED_EASE)
  inst.x += inst.vx * dt
  const passed = inst.dir > 0 ? inst.x > wp.x : inst.x < wp.x
  passed && (inst.x = wp.x)
  clampPredatorClearOfIsland(inst)
  const ease = Math.min(1, dt * FLEE_POSE_EASE)
  inst.headLift += ((wp.swim ? 0 : FLEE_HEAD_LIFT * 0.5) - inst.headLift) * ease
  inst.stretch += ((wp.swim ? 1 : FLEE_STRETCH) - inst.stretch) * ease
}

//
// The island blocks a westward swim waypoint; the crawler stops in the
// water just east of it instead.
//
function fleeIslandStopX(inst, wp) {
  if (!wp.swim) return null
  const stopX = EyeFlower.predatorMinX(inst.levelInst?.eyeFlower)
  if (stopX == null || wp.x >= stopX || inst.x < stopX) return null
  return stopX
}
//
// Speed falls with the distance left, so the swim brakes to a halt before the
// island. A rider keeps it waiting there (his jump onto the island starts the
// turn) — for ISLAND_RIDER_WAIT s, then it turns and swims him back; alone it
// rests, turns and swims back to the shore.
//
function tickFleeIslandArrival(inst, dt, stopX) {
  const dist = inst.x - stopX
  if (dist > FLEE_ARRIVE_PX) {
    !inst.holdFacing && (inst.dir = -1)
    inst.speedTarget = Math.min(FLEE_SWIM_SPEED, dist * ISLAND_ARRIVE_DECEL_PER_SEC)
    easeSpeed(inst, dt, FLEE_SPEED_EASE)
    inst.x += inst.vx * dt
    inst.x < stopX && (inst.x = stopX)
  } else {
    inst.speedTarget = 0
    easeSpeed(inst, dt, ISLAND_STOP_SPEED_EASE)
    inst.x = Math.max(stopX, inst.x + inst.vx * dt)
    !rideFacingLocked(inst) && beginIslandShoreRetreat(inst, true)
    rideFacingLocked(inst) && waitForRiderAtIsland(inst, dt)
  }
  const ease = Math.min(1, dt * FLEE_POSE_EASE)
  inst.headLift += (0 - inst.headLift) * ease
  inst.stretch += (1 - inst.stretch) * ease
}

//
// The rider stays on the stick at the island: once he has kept to it
// ISLAND_RIDER_WAIT s, it turns and swims him back to the shore.
//
function waitForRiderAtIsland(inst, dt) {
  inst.islandRiderWait = (inst.islandRiderWait ?? 0) + dt
  inst.islandRiderWait >= ISLAND_RIDER_WAIT && turnBackFromIsland(inst.levelInst.shoreFallTwigs)
}
function finishFlee(inst) {
  inst.swimming = false
  inst.fleePath = null
  inst.vx *= FLEE_END_VX_KEEP
  enter(inst, 'search', FLEE_END_SEARCH_DELAY)
}

//
// At the hero, from the shore to where it sheds the stick.
//
function tickHunt(inst, dt) {
  const dx = clamp(inst.quarry.x, inst.minX, inst.shedX ?? inst.maxX) - inst.x
  const far = Math.abs(dx)
  inst.state = Math.abs(inst.quarry.x - inst.x) < HUNT.lunge ? 'lunge' : 'hunt'
  far > HUNT.turn && (inst.dir = Math.sign(dx))
  inst.speedTarget = dx * inst.dir > 0 ? Math.min(HUNT.pace, far * HUNT.ease) : 0
  easeSpeed(inst, dt, HUNT.ease)
  softenHeadPose(inst, dt)
}

function tickRoamHome(inst, dt) {
  inst.state = 'search'
  inst.burst -= dt
  const strip = inst.roamLeftX != null && inst.homeX != null
  strip && pickRoamGoal(inst)
  const home = strip ? inst.roamGoalX : inst.homeX
  const dx = home == null ? 0 : home - inst.x
  const away = home != null && (strip || Math.abs(dx) > ROAM_HOME_WANDER_PX)
  inst.roamTurnCooldown = Math.max(0, (inst.roamTurnCooldown ?? 0) - dt)
  if (inst.burst <= 0) {
    const speeds = !strip ? ROAM_SPEEDS : inst.passesLeft > 0 ? ROAM_STRIP_SPEEDS : BEAR_HOME_SPEEDS
    inst.speedTarget = speeds[Math.floor(Math.random() * speeds.length)]
    inst.burst = 0.2 + Math.random() * 0.7
    if (!inst.holdFacing) {
      if (away) inst.dir = Math.sign(dx) || inst.dir
      else if (inst.roamTurnCooldown <= 0 && Math.random() < ROAM_TURN_CHANCE) {
        inst.dir *= -1
        inst.roamTurnCooldown = ROAM_TURN_MIN_INTERVAL_SEC + Math.random() * ROAM_TURN_INTERVAL_RANGE_SEC
      }
    }
    inst.headLift = Math.random() < 0.2 ? 3 + Math.random() * 3 : 0
  } else if (away && !inst.holdFacing && Math.sign(dx) !== 0 && Math.sign(dx) !== inst.dir &&
    Math.random() < dt * 1.6) {
    inst.dir = Math.sign(dx)
  }
  easeSpeed(inst, dt, ROAM_SPEED_EASE)
  softenHeadPose(inst, dt)
}

//
// The end of the roam strip it goes to: the farther one first, the other once it is there; after the last of them, home.
//
function pickRoamGoal(inst) {
  const left = clamp(inst.roamLeftX, inst.minX, inst.maxX)
  const right = clamp(inst.homeX, left, inst.maxX)
  const isThere = inst.roamGoalX != null && Math.abs(inst.roamGoalX - inst.x) <= ROAM_GOAL_ARRIVE_PX
  isThere && inst.passesLeft > 0 && inst.passesLeft--
  if (inst.passesLeft <= 0 && inst.shedX != null) inst.roamGoalX = inst.shedX
  else if (inst.roamGoalX == null || isThere) inst.roamGoalX = inst.x > (left + right) / 2 ? left : right
}

function softenHeadPose(inst, dt) {
  const liftTarget = inst.state === 'search' && inst.headLift > 0 ? inst.headLift : 0
  inst.headLift += (liftTarget - inst.headLift) * Math.min(1, dt * 6)
  inst.stretch += (1 - inst.stretch) * Math.min(1, dt * 5)
}

function easeSpeed(inst, dt, rate) {
  const prev = inst.vx
  const target = inst.dir * Math.max(0, inst.speedTarget)
  inst.vx += (target - inst.vx) * Math.min(1, dt * rate)
  inst.ax = (inst.vx - prev) / Math.max(dt, 0.001)
}

function tickIslandShoreRetreat(inst, dt) {
  const shoreX = inst.islandRetreatX
  if (shoreX == null) return false
  inst.swimming = true
  inst.islandRetreatT = (inst.islandRetreatT ?? 0) + dt
  if (inst.islandRetreatPhase === RETREAT_PHASE_STOP) {
    tickIslandRetreatStop(inst, dt)
    return true
  }
  if (inst.islandRetreatPhase === RETREAT_PHASE_TURN) {
    tickIslandRetreatTurn(inst, dt)
    return true
  }
  const dx = shoreX - inst.x
  if (Math.abs(dx) <= FLEE_ARRIVE_PX) {
    inst.islandRetreatX = null
    inst.islandRetreatPhase = null
    inst.swimming = false
    inst.vx *= FLEE_END_VX_KEEP
    inst.dir = 1
    inst.stretch += (1 - inst.stretch) * Math.min(1, dt * 5)
    return true
  }
  inst.dir = dx > 0 ? 1 : -1
  inst.speedTarget = ISLAND_RETREAT_SWIM_SPEED
  inst.stretch += (1 - inst.stretch) * Math.min(1, dt * 4)
  softenHeadPose(inst, dt)
  easeSpeed(inst, dt, ISLAND_RETREAT_SPEED_EASE)
  inst.x += inst.vx * dt
  inst.dir > 0 && inst.x > shoreX && (inst.x = shoreX)
  inst.dir < 0 && inst.x < shoreX && (inst.x = shoreX)
  clampPredatorClearOfIsland(inst)
  return true
}

function tickIslandRetreatStop(inst, dt) {
  inst.speedTarget = 0
  easeSpeed(inst, dt, ISLAND_STOP_SPEED_EASE)
  inst.x += inst.vx * dt
  clampPredatorClearOfIsland(inst)
  softenHeadPose(inst, dt)
  if (inst.islandRetreatT < ISLAND_STOP_PAUSE_SEC) return
  inst.islandRetreatPhase = RETREAT_PHASE_TURN
  inst.islandRetreatT = 0
}
//
// Land-style turn: the heading flips, the head only creeps forward and a slow
// spine follow lets the body fold over behind it instead of snapping across.
//
function tickIslandRetreatTurn(inst, dt) {
  inst.dir = 1
  inst.spineFollowRate = ISLAND_TURN_SPINE_FOLLOW_RATE
  inst.speedTarget = ISLAND_TURN_CREEP_SPEED
  easeSpeed(inst, dt, ISLAND_RETREAT_SPEED_EASE)
  inst.x += inst.vx * dt
  clampPredatorClearOfIsland(inst)
  softenHeadPose(inst, dt)
  if (inst.islandRetreatT < ISLAND_TURN_SEC) return
  inst.spineFollowRate = null
  inst.islandRetreatPhase = RETREAT_PHASE_SWIM
  inst.islandRetreatT = 0
}

function clampPredatorClearOfIsland(inst) {
  const level = inst.levelInst
  const minX = level && EyeFlower.predatorMinX(level.eyeFlower)
  const water = inst.water
  const islandX = level?.eyeFlower?.x
  if (minX == null || !water || islandX == null) return
  if (inst.x < water.x1 || inst.x > water.x2) return
  if (Math.abs(inst.x - islandX) > 160) return
  if (inst.x >= minX) return
  inst.x = minX
  //
  // Block sliding onto the island from the right; allow negative vx when leaving
  // back toward the east shore.
  //
  inst.vx > 0 && (inst.vx = 0)
}

//
// Keeps it within its ground. Facing held (the hero riding its stick), it
// stops at either end — the map's end on the right, the lake's shore on
// the left — and, walking up to it with him on its back, turns round there
// (turnRideAround) instead of standing pressed against it.
//
function keepInside(inst) {
  clampPredatorClearOfIsland(inst)
  if (inst.holdFacing) {
    const room = inst.dir > 0 ? inst.maxX - inst.x : inst.x - inst.minX
    room <= RIDE_TURN_ROOM && rideFacingLocked(inst) && turnRideAround(inst.levelInst.shoreFallTwigs)
    const isPast = inst.x < inst.minX || inst.x > inst.maxX
    inst.x = clamp(inst.x, inst.minX, inst.maxX)
    isPast && (inst.vx = 0)
    applyRideFacingLock(inst)
    return
  }
  if (inst.x < inst.minX) {
    inst.x = inst.minX
    inst.vx = Math.abs(inst.vx) * 0.2
    inst.dir = 1
  } else if (inst.x > inst.maxX) {
    inst.x = inst.maxX
    inst.vx = -Math.abs(inst.vx) * 0.2
    inst.dir = -1
  }
}

function rideFacingLocked(inst) {
  const twigs = inst.levelInst?.shoreFallTwigs
  return Boolean(twigs?.riderLocked && mountedTwigOnPredator(twigs))
}

function mountedTwigOnPredator(twigs) {
  return twigs?.twigs?.some(twig => twig.phase === 'predatorMount')
}

function applyRideFacingLock(inst) {
  const twigs = inst.levelInst?.shoreFallTwigs
  if (!twigs?.riderLocked || !mountedTwigOnPredator(twigs)) {
    if (twigs?.rideTurnDisembark && twigs.rideTurnPending) {
      inst.holdFacing = true
      return
    }
    inst.holdFacing = false
    return
  }
  if (inst.state === 'flee') {
    inst.holdFacing = false
    return
  }
  if (twigs.rideTurnPending) {
    inst.holdFacing = true
    return
  }
  twigs.rideDir == null && (twigs.rideDir = inst.dir)
  inst.holdFacing = true
  inst.dir = twigs.rideDir
}

function tickRideLockedMove(inst, dt) {
  inst.state = 'search'
  inst.headLift = 0
  inst.speedTarget = RIDE_WALK_SPEED
  easeSpeed(inst, dt, RIDE_SPEED_EASE)
  softenHeadPose(inst, dt)
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v))
}

function enter(inst, state, time) {
  inst.state = state
  inst.stateTime = time
}
