//
// Predator breaks off to eat a fruit knocked from the big tree, from any distance.
//

import { HEAD_RIDE } from './predator-body.js'
import { getForestFruitReach, keepForestFruitRestingOnFloor, biteForestFruit, forgetForestFruitBites } from '../utils/forest-tree-fruit.js'

const FEAST_APPROACH_BURST_MULT = 0.72
const FEAST_APPROACH_SPEED = 280
//
// Where the mandible tips close, measured from the head's centre: this far
// forward and this far down (the head hangs them to the fruit's height).
//
const FEAST_LIFT_MIN = 2
const FEAST_LIFT_MAX = 18
const FEAST_BITE_FORWARD_PX = 8
//
// At each bite the head comes this much nearer the fruit than the approach
// stops, so the mouth is right at the fruit when the jaws shut.
//
const FEAST_BITE_CLOSER_PX = 7
const FEAST_BITE_DROP_PX = 12
const FEAST_APPROACH_SNAP_GAP = 36
const FEAST_APPROACH_SNAP_DIST = 58
const FEAST_APPROACH_MAX_SEC = 14
//
// It eats standing on the fruit's left, its body stretched out away from the
// right big tree: coming from the right it runs on over the fruit till its
// head is FEAST_PASS px past it (as long as its body: it is straight again by
// the time it is back), slowing down over the last FEAST_BRAKE px, walks round
// a bend there at FEAST_BEND_SPEED px/s — its head goes where it faces, its
// body after it along the same bend — and runs back to it. Its pace changes
// softly (FEAST_PACE_EASE per second); round the bend it is once its head is
// turned within FEAST_ROUND_YAW radians. With less room before the lake it goes
// as far as FEAST_BEND_ROOM px off its edge; with under FEAST_PASS_LEAST px, and
// after a fruit being carried off, it goes for it the shortest way.
//
const FEAST_PASS = 170
const FEAST_PASS_LEAST = 75
const FEAST_BRAKE = 90
const FEAST_BEND_ROOM = 30
const FEAST_BEND_SPEED = 120
const FEAST_PACE_EASE = 7
const FEAST_ROUND_YAW = 0.06
const FEAST_PASS_LIFT = 9
const FEAST_ROUND = { PASS: 'pass', TURN: 'turn', DONE: 'done' }
const FEAST_BITE_COUNT = 10
const FEAST_BITE_FORWARD_SEC = 0.28
const FEAST_BITE_BACK_SEC = 0.34
const FEAST_BITE_PAUSE_SEC = 0.38
const FEAST_BITE_PULLBACK_X = 18
const FEAST_BITE_AIM_MAX = 0.9
//
// The jaws are open going for the fruit and at each bite's start; they close
// over the last (1 - FEAST_MOUTH_CLOSE_FROM) of the forward lunge, so they are
// shut the moment they reach the fruit (the bite), and open again over the
// first FEAST_MOUTH_REOPEN of the pull back.
//
const FEAST_MOUTH_CLOSE_FROM = 0.55
const FEAST_MOUTH_REOPEN = 0.8
const FEAST_BITE_PULLBACK_LIFT = 6.5
const FEAST_CLUSTER_RADIUS = 52
const FEAST_MAX_FRUIT_EQUIV = 2
//
// The snout bites this share of the way into what is left of the fruit on
// its side (so it touches it bite after bite as it gets smaller).
//
const FEAST_BITE_INTO = 0.92

/**
 * @param {Object} pred - Predator inst
 * @returns {boolean}
 */
export function isPredatorFeasting(pred) {
  return pred?.state === 'feast'
}

/**
 * True while the crawler is biting into a fruit (not only on its way to it).
 * @param {Object} pred - Predator inst
 * @param {Object} fruit - Tree fruit spot
 * @returns {boolean}
 */
export function isPredatorEatingFruit(pred, fruit) {
  return pred?.state === 'feast' && pred.feastPhase === 'eat' && Boolean(pred.feastCluster?.includes(fruit))
}

/**
 * True while the crawler runs for a fruit, lying or carried off by someone.
 * @param {Object} pred - Predator inst
 * @param {Object} fruit - Tree fruit spot
 * @returns {boolean}
 */
export function isPredatorAfterFruit(pred, fruit) {
  return pred?.state === 'feast' && pred.feastPhase === 'approach' && Boolean(pred.feastCluster?.includes(fruit))
}

/**
 * Where the crawler is biting into a fruit, while it eats (not on its way).
 * @param {Object} pred - Predator inst
 * @returns {number|null} World X of the fruit it eats (null while it does not)
 */
export function predatorMealX(pred) {
  if (pred?.state !== 'feast' || pred.feastPhase !== 'eat' || !pred.feastFruit) return null
  return pred.feastFruit.x
}

/**
 * How open the jaws are while it feasts (0 shut .. 1 wide open): open on the
 * way to the fruit and between bites, snapping shut as the lunge reaches the
 * fruit.
 * @param {Object} pred - Predator inst
 * @returns {number}
 */
export function feastMouthOpen(pred) {
  if (pred.feastPhase !== 'eat') return 1
  const phase = pred.feastBitePhase ?? 'pause'
  const t = Math.min(1, (pred.feastBitePhaseT ?? 0) / feastBitePhaseDuration(phase))
  if (phase === 'forward') return 1 - smoothstep((t - FEAST_MOUTH_CLOSE_FROM) / (1 - FEAST_MOUTH_CLOSE_FROM))
  if (phase === 'back') return smoothstep(t / FEAST_MOUTH_REOPEN)
  return 1
}

/**
 * Drops the current meal (e.g. when a burst scares the crawler away).
 * @param {Object} pred - Predator inst
 */
export function cancelPredatorFeast(pred) {
  pred && endFeast(pred)
}

/**
 * Claims nearby settled fruit and drives approach / eat phases.
 * @param {Object} pred - Predator inst
 * @param {Object} levelInst - Forest level inst
 * @param {number} dt - Frame delta
 */
export function tickPredatorFruitFeast(pred, levelInst, dt) {
  //
  // The menu's centipede has no level round it, and no apples.
  //
  if (!pred || !levelInst) return
  releaseOrphanedFeastFruit(pred, levelInst)
  if (pred.obj?.hidden || pred.state === 'coast' || pred.state === 'flee' || pred.state === 'fright') return
  //
  // The swim back from the island owns the crawler until it is ashore —
  // a feast approach clamps x to the patrol strip and teleported it there.
  //
  if (pred.islandRetreatX != null || pred.swimming) {
    pred.state === 'feast' && endFeast(pred)
    return
  }
  //
  // A rider on the back pins the walking direction — turning to a fruit would flip it.
  //
  if (levelInst.shoreFallTwigs?.riderLocked) {
    pred.state === 'feast' && endFeast(pred)
    return
  }
  if (pred.state === 'feast') {
    tickActiveFeast(pred, levelInst, dt)
    return
  }
  const fruit = findNearestFeastFruit(levelInst, pred)
  fruit && beginFeast(pred, fruit, levelInst)
}

function tickActiveFeast(pred, levelInst, dt) {
  const fruit = pred.feastFruit
  if (!fruit || fruit.removed || (fruit.carried && pred.feastPhase !== 'approach')) {
    endFeast(pred)
    return
  }
  if (pred.feastPhase === 'approach') {
    tickFeastApproach(pred, fruit, dt)
    return
  }
  tickFeastEating(pred, fruit, levelInst, dt)
}

function tickFeastApproach(pred, fruit, dt) {
  pred.feastApproachT = (pred.feastApproachT ?? 0) + dt
  if (goRoundFruit(pred, fruit, dt)) return
  facePredatorTowardFruit(pred, fruit)
  const gap = snoutToFruitSurfaceGap(pred, fruit)
  const notice = fruitFeastNoticeDist(pred, fruit)
  //
  // The apple bug has it in its mouth: it goes on after the thief, right up to
  // it — the bug, caught up with, throws it down (apple-bug.js checkCaught).
  //
  if (fruit.carried && pred.feastApproachT >= FEAST_APPROACH_MAX_SEC) {
    endFeast(pred)
    return
  }
  if (!fruit.carried && (gap <= FEAST_APPROACH_SNAP_GAP || notice < FEAST_APPROACH_SNAP_DIST || pred.feastApproachT >= FEAST_APPROACH_MAX_SEC)) {
    pred.vx = 0
    beginFeastEatingCycle(pred, fruit)
    return
  }
  const targetX = feastApproachHeadX(pred, fruit)
  const dx = targetX - pred.x
  pred.feastPace != null && easeFeastPace(pred, FEAST_APPROACH_SPEED, dt)
  const move = Math.sign(dx) * Math.min(Math.abs(dx), (pred.feastPace ?? FEAST_APPROACH_SPEED) * dt)
  pred.x += move
  pred.vx = move / Math.max(dt, 0.001)
  pred.turnPace != null && (pred.turnPace = Math.abs(pred.vx))
  keepPredatorInside(pred)
  alignFeastApproachHeadLift(pred, fruit)
  pred.stretch += (1.08 - pred.stretch) * Math.min(1, dt * 5)
}

//
// Round to the fruit's left side (see FEAST_PASS); false: it is there, or goes
// straight for the fruit.
//
function goRoundFruit(pred, fruit, dt) {
  if (fruit.carried) {
    dropFeastRound(pred)
    return false
  }
  pred.feastRound ?? planFeastRound(pred, fruit)
  if (pred.feastRound === FEAST_ROUND.DONE) return false
  const ahead = pred.x - pred.feastPassX
  if (pred.feastRound === FEAST_ROUND.PASS && ahead <= 0) {
    pred.feastRound = FEAST_ROUND.TURN
    pred.orientKick = true
  }
  const isPassing = pred.feastRound === FEAST_ROUND.PASS
  const brake = isPassing ? Math.min(1, ahead / FEAST_BRAKE) : 0
  easeFeastPace(pred, FEAST_BEND_SPEED + (FEAST_APPROACH_SPEED - FEAST_BEND_SPEED) * brake, dt)
  const { yaw } = pred.segments[0]
  pred.dir = isPassing ? -1 : 1
  pred.turnPace = pred.feastPace
  pred.vx = Math.cos(yaw) * pred.feastPace
  pred.x += pred.vx * dt
  pred.headLift += (FEAST_PASS_LIFT - pred.headLift) * Math.min(1, dt * 5)
  pred.stretch += (1 - pred.stretch) * Math.min(1, dt * 5)
  if (!isPassing && yaw < FEAST_ROUND_YAW) pred.feastRound = FEAST_ROUND.DONE
  return true
}
//
// Which way it comes to its place: on over the fruit first, round on the spot
// where it is left of it already but lies with its tail to the fruit, or
// straight (it stands right, or there is no room for it on the left).
//
function planFeastRound(pred, fruit) {
  const { segments } = pred
  pred.feastPassX = Math.max(fruit.x - FEAST_PASS, pred.minX + FEAST_BEND_ROOM)
  pred.feastPace = Math.abs(pred.vx)
  const isTailRight = segments[segments.length - 1].x > pred.x
  if (fruit.x - pred.feastPassX < FEAST_PASS_LEAST || (pred.x < fruit.x && !isTailRight)) {
    pred.feastRound = FEAST_ROUND.DONE
    return
  }
  pred.feastRound = pred.x > pred.feastPassX ? FEAST_ROUND.PASS : FEAST_ROUND.TURN
}
function easeFeastPace(pred, to, dt) {
  pred.feastPace += (to - pred.feastPace) * Math.min(1, dt * FEAST_PACE_EASE)
}
//
// No way round any more: it goes and turns as it always does.
//
function dropFeastRound(pred) {
  pred.feastRound = null
  pred.feastPace = null
  pred.turnPace = null
}

function beginFeastEatingCycle(pred, fruit) {
  pred.feastPhase = 'eat'
  pred.feastBitePhase = 'pause'
  pred.feastBitePhaseT = 0
  pred.feastBitesDone = 0
  pred.feastTotalBites = pred.feastTotalBites ?? FEAST_BITE_COUNT
  dropFeastRound(pred)
  pred.vx = 0
  pred.speedTarget = 0
  fruit.eatProgress = 0
  keepForestFruitRestingOnFloor(fruit)
  refreshFeastBitePose(pred, fruit)
  //
  // The lunge runs along the line from the head to the fruit — the bisector of
  // the jaws' sector (see predator.js) — so the pulled-back pose lies back
  // along it: further up when the fruit is lower than the head.
  //
  const head = pred.segments[0]
  const slope = Math.max(-FEAST_BITE_AIM_MAX, Math.min(FEAST_BITE_AIM_MAX, Math.atan2(fruit.y - head.y, Math.abs(fruit.x - head.x) || 1)))
  const pull = Math.hypot(FEAST_BITE_PULLBACK_X, FEAST_BITE_PULLBACK_LIFT)
  pred.feastRestPose = {
    x: pred.feastBitePose.x - pred.dir * pull * Math.cos(slope),
    headLift: pred.feastBitePose.headLift + pull * Math.sin(slope)
  }
  applyFeastBitePose(pred, 'pause', 0)
  pred.feastApproachT = 0
}

function tickFeastEating(pred, fruit, levelInst, dt) {
  pred.vx = 0
  pred.speedTarget = 0
  const phase = pred.feastBitePhase ?? 'pause'
  const phaseDur = feastBitePhaseDuration(phase)
  pred.feastBitePhaseT = (pred.feastBitePhaseT ?? 0) + dt
  let t = Math.min(1, pred.feastBitePhaseT / phaseDur)
  applyFeastBitePose(pred, phase, smoothstep(t))
  pred.stretch = 1.02 + (phase === 'forward' ? 0.08 * (1 - t) : 0)
  if (pred.feastBitePhaseT < phaseDur) return
  pred.feastBitePhaseT = 0
  //
  // Each bite reaches anew to what is left of the fruit on the near side
  // (the bites so far took it closer to the core).
  //
  if (phase === 'pause') {
    pred.feastBitePhase = 'forward'
    refreshFeastBitePose(pred, fruit)
    return
  }
  if (phase === 'forward') {
    applyFeastBiteChunk(pred, fruit)
    pred.feastBitePhase = 'back'
    if (fruit.eatProgress >= 1) {
      finishFeastCluster(pred, levelInst)
      return
    }
    return
  }
  phase === 'back' && (pred.feastBitePhase = 'pause')
}

function applyFeastBiteChunk(pred, fruit) {
  pred.feastBitesDone = (pred.feastBitesDone ?? 0) + 1
  const total = pred.feastTotalBites ?? FEAST_BITE_COUNT
  fruit.eatProgress = Math.min(1, pred.feastBitesDone / total)
  pushFruitBiteMark(fruit, facingAngle(pred), total - pred.feastBitesDone + 1)
  keepForestFruitRestingOnFloor(fruit)
}
//
// Direction from the fruit toward the centipede (radians: PI = left).
//
function facingAngle(pred) {
  return pred.dir > 0 ? Math.PI : 0
}

function feastBitePhaseDuration(phase) {
  if (phase === 'forward') return FEAST_BITE_FORWARD_SEC
  if (phase === 'back') return FEAST_BITE_BACK_SEC
  return FEAST_BITE_PAUSE_SEC
}

function applyFeastBitePose(pred, phase, t) {
  const rest = pred.feastRestPose
  const bite = pred.feastBitePose
  if (!rest || !bite) return
  if (phase === 'forward') {
    pred.x = rest.x + (bite.x - rest.x) * t
    pred.headLift = rest.headLift + (bite.headLift - rest.headLift) * t
    return
  }
  if (phase === 'back') {
    pred.x = bite.x + (rest.x - bite.x) * t
    pred.headLift = bite.headLift + (rest.headLift - bite.headLift) * t
    return
  }
  pred.x = rest.x
  pred.headLift = rest.headLift
}

function refreshFeastBitePose(pred, fruit) {
  facePredatorTowardFruit(pred, fruit)
  const reach = getForestFruitReach(fruit, facingAngle(pred))
  const biteX = fruit.x - pred.dir * (reach * FEAST_BITE_INTO + FEAST_BITE_FORWARD_PX - FEAST_BITE_CLOSER_PX)
  const groundY = pred.groundAt(biteX)
  const biteLift = feastHeadLift(pred, groundY, fruit)
  pred.feastBitePose = { x: biteX, headLift: biteLift }
}

function alignFeastApproachHeadLift(pred, fruit) {
  const groundY = pred.groundAt(pred.x)
  pred.headLift = feastHeadLift(pred, groundY, fruit)
}
//
// How high the head is lifted so the closing mandible tips meet the fruit's
// centre height.
//
function feastHeadLift(pred, groundY, fruit) {
  const headRide = HEAD_RIDE + pred.bodyClear
  return Math.max(FEAST_LIFT_MIN, Math.min(FEAST_LIFT_MAX, groundY - headRide - (fruit.y - FEAST_BITE_DROP_PX)))
}

function smoothstep(t) {
  const x = Math.max(0, Math.min(1, t))
  return x * x * (3 - 2 * x)
}

function beginFeast(pred, fruit, levelInst) {
  const cluster = collectFeastCluster(levelInst, fruit)
  const equiv = Math.min(FEAST_MAX_FRUIT_EQUIV, cluster.length)
  pred.state = 'feast'
  pred.feastPhase = 'approach'
  pred.feastCluster = cluster
  pred.feastFruit = fruit
  pred.feastBitePhase = null
  pred.feastBitePhaseT = 0
  pred.feastBitesDone = 0
  pred.feastTotalBites = FEAST_BITE_COUNT * equiv
  pred.feastRestPose = null
  pred.feastBitePose = null
  pred.feastApproachT = 0
  dropFeastRound(pred)
  facePredatorTowardFruit(pred, fruit)
  pred.orientKick = true
  pred.speedTarget = FEAST_APPROACH_SPEED
  pred.vx = pred.dir * FEAST_APPROACH_SPEED * FEAST_APPROACH_BURST_MULT
  pred.stretch = 1.1
  pred.headLift = 6
  cluster.forEach((f, i) => {
    f.beingEaten = true
    f.feastDrawHidden = i > 0
    f.fadeOutStarted = false
    f.eatProgress = 0
    f.biteSeed == null && (f.biteSeed = (Math.round(f.x * 5.3) ^ Math.round(f.y * 3.7)) >>> 0)
  })
}

function finishFeastCluster(pred, levelInst) {
  const cluster = pred.feastCluster ?? (pred.feastFruit ? [pred.feastFruit] : [])
  cluster.forEach(f => {
    f.removed = true
    f.feastDrawHidden = false
    forgetForestFruitBites(pred.k, f)
  })
  levelInst.treeFruitSpots = levelInst.treeFruitSpots?.filter(f => !f.removed)
  endFeast(pred)
}

function endFeast(pred) {
  dropFeastRound(pred)
  pred.feastCluster?.forEach(f => {
    f.beingEaten = false
    f.feastDrawHidden = false
  })
  pred.state = 'search'
  pred.stateTime = 0.28
  pred.feastCluster = null
  pred.feastFruit = null
  pred.feastPhase = null
  pred.feastBitePhase = null
  pred.feastBitePhaseT = 0
  pred.feastBitesDone = 0
  pred.feastTotalBites = FEAST_BITE_COUNT
  pred.feastRestPose = null
  pred.feastBitePose = null
  pred.vx *= 0.35
  pred.headLift *= 0.4
}

//
// A kill, flee or ride overwrites pred.state without endFeast — the fruit kept
// beingEaten forever and the crawler never looked at it again.
//
function releaseOrphanedFeastFruit(pred, levelInst) {
  if (pred.state === 'feast') return
  levelInst?.treeFruitSpots?.forEach(f => {
    if (!f.beingEaten) return
    f.beingEaten = false
    f.feastDrawHidden = false
  })
  pred.feastCluster = null
  pred.feastFruit = null
}

function collectFeastCluster(levelInst, anchor) {
  const spots = levelInst?.treeFruitSpots
  if (!spots?.length) return [anchor]
  const cluster = []
  spots.forEach(fruit => {
    if (!isFruitFeastEligible(fruit)) return
    if (Math.hypot(fruit.x - anchor.x, fruit.y - anchor.y) > FEAST_CLUSTER_RADIUS) return
    cluster.push(fruit)
  })
  cluster.includes(anchor) || cluster.push(anchor)
  return cluster
}

function findNearestFeastFruit(levelInst, pred) {
  const spots = levelInst.treeFruitSpots
  if (!spots?.length) return null
  let best = null
  let bestDist = Infinity
  spots.forEach(fruit => {
    if (!isFruitFeastEligible(fruit)) return
    const d = fruitFeastNoticeDist(pred, fruit)
    d < bestDist && (bestDist = d, best = fruit)
  })
  return best
}

function isFruitFeastEligible(fruit) {
  if (fruit.removed || fruit.attached || fruit.beingEaten || fruit.carried) return false
  return true
}

function fruitFeastNoticeDist(pred, fruit) {
  const headY = pred.segments?.[0]?.y ?? pred.y
  return Math.hypot(fruit.x - pred.x, fruit.y - headY + 10)
}

function facePredatorTowardFruit(pred, fruit) {
  pred.dir = fruit.x >= pred.x ? 1 : -1
}


function predatorSnoutPoint(pred) {
  const head = pred.segments?.[0]
  if (!head) return null
  return {
    x: pred.x + pred.dir * FEAST_BITE_FORWARD_PX,
    y: head.y + FEAST_BITE_DROP_PX
  }
}

function snoutToFruitSurfaceGap(pred, fruit) {
  const snout = predatorSnoutPoint(pred)
  if (!snout) return Infinity
  return Math.hypot(fruit.x - snout.x, fruit.y - snout.y) - fruit.r
}

function feastApproachHeadX(pred, fruit) {
  const dir = fruit.x >= pred.x ? 1 : -1
  return fruit.x - dir * (fruit.r * 0.78 + FEAST_BITE_FORWARD_PX)
}

//
// One bite: the fruit loses a piece off the side facing the centipede
// (bitesLeft: this meal's bites still to come, this one included).
//
function pushFruitBiteMark(fruit, facing, bitesLeft) {
  const rng = mulberry32((fruit.biteSeed ?? 0) + (fruit.biteMarks?.length ?? 0) * 41)
  biteForestFruit(fruit, facing, bitesLeft, rng)
}

function keepPredatorInside(pred) {
  const fruit = pred.feastFruit
  const minX = fruit && !fruit.removed ? Math.min(pred.minX, fruit.x - 24) : pred.minX
  const maxX = fruit && !fruit.removed ? Math.max(pred.maxX, fruit.x + 24) : pred.maxX
  if (pred.x < minX) {
    pred.x = minX
    pred.vx = Math.abs(pred.vx) * 0.2
    pred.dir = 1
  } else if (pred.x > maxX) {
    pred.x = maxX
    pred.vx = -Math.abs(pred.vx) * 0.2
    pred.dir = -1
  }
}

function mulberry32(seed) {
  let t = seed >>> 0
  return () => {
    t += 0x6D2B79F5
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}
