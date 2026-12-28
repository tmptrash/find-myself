//
// Predator breaks off to eat a fruit knocked from the big tree, from any distance.
//

import { HEAD_RIDE } from './predator-body.js'
import { SNOUT_REACH, SNOUT_DROP } from './predator-draw.js'
import * as FruitBody from '../utils/forest-fruit-body.js'
import { keepForestFruitRestingOnFloor, forgetForestFruitBites } from '../utils/forest-tree-fruit.js'

const FEAST_APPROACH_BURST_MULT = 0.72
const FEAST_APPROACH_SPEED = 280
//
// Where its mouth is on its way to the fruit, measured from the head's centre:
// this far forward and this far down (the head hangs it to the fruit's height).
//
const FEAST_LIFT_MIN = 2
const FEAST_LIFT_MAX = 18
const FEAST_BITE_FORWARD_PX = 8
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
//
// Running over the fruit so, it drags it a little its own way: with its snout as it comes to it, and once more
// with its legs, its head FEAST_DRAG.at px past it (px/s it rolls off at).
//
const FEAST_DRAG = [{ at: -14, pace: 55 }, { at: 70, pace: 32 }]
const FEAST_ROUND = { PASS: 'pass', TURN: 'turn', DONE: 'done' }
//
// A bite: the head shoots forward with its jaws wide (LUNGE), pulls back with
// the piece (BACK), chews it (CHEW) and opens up for the next one (OPEN),
// FEAST_BITE_SEC s each. The jaws' tips meet on the line the fruit reaches to
// once bitten, the head bowed so that the way from it to there lies at
// FEAST_BITE_AIM rad down; it pulls back FEAST_BITE_PULL px along that same way,
// so the open jaws have the fruit between them all along.
//
const FEAST_BITE_COUNT = 5
const FEAST_BITE = { LUNGE: 'lunge', BACK: 'back', CHEW: 'chew', OPEN: 'open' }
const FEAST_BITE_SEC = { lunge: 0.3, back: 0.34, chew: 0.92, open: 0.46 }
const FEAST_BITE_NEXT = { lunge: FEAST_BITE.BACK, back: FEAST_BITE.CHEW, chew: FEAST_BITE.OPEN, open: FEAST_BITE.LUNGE }
const FEAST_BITE_AIM = 0.55
const FEAST_BITE_PULL = 19
const FEAST_BOW_MOST = 16
//
// Its head is there FEAST_LUNGE_THERE of the lunge in; the jaws begin to shut at
// FEAST_JAWS_CLOSE_FROM of it, as the fruit comes between them, and are shut at
// its end: that is when the piece is gone. Chewing, they part FEAST_CHEW_TIMES
// times by FEAST_CHEW_OPEN of their widest.
//
const FEAST_LUNGE_THERE = 0.8
const FEAST_JAWS_CLOSE_FROM = 0.6
const FEAST_CHEW_TIMES = 4
const FEAST_CHEW_OPEN = 0.2
//
// The apple is a body that rolls (forest-fruit-body.js). Running up to it, the crawler knocks it on
// ahead with its snout, once for every FEAST_NUDGES (px/s it rolls off at), from FEAST_NUDGE_GAP px off it
// (or from where it can come no nearer, within FEAST_CLOSEST px: on uneven ground its head stands too high for that gap),
// and goes after it; it starts to eat once the apple lies still. Each lunge shoves it
// (FEAST_SHOVE px/s) as the jaws close, and the piece torn off jerks it: it is sent rolling FEAST_JERK px/s,
// mostly away from the eater, back toward it once it has gone FEAST_DRIFT px on from where the meal began —
// so it turns over and shifts, and the next bite comes on another side of it.
//
const FEAST_NUDGES = [125, 70]
const FEAST_NUDGE_GAP = 6
const FEAST_CLOSEST = 1
const FEAST_SHOVE = 26
const FEAST_JERK = { least: 55, range: 50, away: 0.7 }
const FEAST_DRIFT = 22
const FEAST_CLUSTER_RADIUS = 52
const FEAST_MAX_FRUIT_EQUIV = 2

/**
 * @param {Object} pred - Predator inst
 * @returns {boolean}
 */
export function isPredatorFeasting(pred) {
  return pred?.state === 'feast'
}

/**
 * True while the crawler is eating a fruit (not only on its way to it).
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
 * way to the fruit, shut round it at the lunge's end, chewing the piece, and
 * open again for the next one.
 * @param {Object} pred - Predator inst
 * @returns {number}
 */
export function feastMouthOpen(pred) {
  if (pred.feastPhase !== 'eat') return 1
  const phase = pred.feastBitePhase
  const t = Math.min(1, pred.feastBitePhaseT / FEAST_BITE_SEC[phase])
  if (phase === FEAST_BITE.LUNGE) return 1 - smoothstep((t - FEAST_JAWS_CLOSE_FROM) / (1 - FEAST_JAWS_CLOSE_FROM))
  if (phase === FEAST_BITE.CHEW) return FEAST_CHEW_OPEN * Math.sin(Math.PI * FEAST_CHEW_TIMES * t) ** 2
  return phase === FEAST_BITE.OPEN || pred.feastBitesDone === 0 ? 1 : 0
}

/**
 * What the feasting head points at: the spot the jaws meet at while it eats,
 * the fruit on its way there.
 * @param {Object} pred - Predator inst
 * @returns {{x: number, y: number}|null}
 */
export function feastAim(pred) {
  return pred.feastPhase === 'eat' ? pred.feastBiteSpot : pred.feastFruit
}

/**
 * True while it shoots its head forward for a bite.
 * @param {Object} pred - Predator inst
 * @returns {boolean}
 */
export function isPredatorBiting(pred) {
  return pred.state === 'feast' && pred.feastPhase === 'eat' && pred.feastBitePhase === FEAST_BITE.LUNGE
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
  // The menu's centipede has no level round it till the menu's apples are made.
  //
  if (!pred || !levelInst) return
  releaseOrphanedFeastFruit(pred, levelInst)
  if (pred.obj?.hidden || pred.state === 'coast' || pred.state === 'flee') return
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
  //
  // The stick on its back is coming round with it: that turn moves its whole body itself, so it goes for the fruit after it.
  //
  if (levelInst.shoreFallTwigs?.rideTurnPending) return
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
  //
  // The hero has rolled the fruit on: it has its time to come up to it anew.
  //
  pred.feastApproachT = fruit.isSentOff ? 0 : (pred.feastApproachT ?? 0) + dt
  fruit.isSentOff = false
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
  const isLate = pred.feastApproachT >= FEAST_APPROACH_MAX_SEC
  const isAtIt = gap <= FEAST_APPROACH_SNAP_GAP || notice < FEAST_APPROACH_SNAP_DIST
  isAtIt && !fruit.carried && nudgeFruit(pred, fruit, gap)
  if (!fruit.carried && (isLate || (isAtIt && pred.feastNudged >= FEAST_NUDGES.length && !FruitBody.isRolling(fruit)))) {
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
// Its snout against the fruit: it knocks it on ahead (see FEAST_NUDGES).
//
function nudgeFruit(pred, fruit, gap) {
  const isClose = gap <= FEAST_NUDGE_GAP || Math.abs(feastApproachHeadX(pred, fruit) - pred.x) <= FEAST_CLOSEST
  if (!isClose || pred.feastNudged >= FEAST_NUDGES.length || FruitBody.isRolling(fruit)) return
  FruitBody.push(fruit, pred.dir * FEAST_NUDGES[pred.feastNudged])
  pred.feastNudged++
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
  isPassing && dragFruit(pred, fruit)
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
// The fruit under it as it runs over it (see FEAST_DRAG).
//
function dragFruit(pred, fruit) {
  const drag = FEAST_DRAG[pred.feastDragged]
  if (!drag || fruit.x - pred.x < drag.at) return
  FruitBody.push(fruit, pred.dir * drag.pace)
  pred.feastDragged++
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
  pred.feastBitesDone = 0
  pred.feastTotalBites = pred.feastTotalBites ?? FEAST_BITE_COUNT
  dropFeastRound(pred)
  pred.vx = 0
  pred.speedTarget = 0
  fruit.eatProgress = 0
  keepForestFruitRestingOnFloor(fruit)
  facePredatorTowardFruit(pred, fruit)
  pred.feastMealX = fruit.x
  aimFeastBite(pred, fruit)
  startFeastBitePhase(pred, FEAST_BITE.OPEN)
  pred.feastApproachT = 0
}

function tickFeastEating(pred, fruit, levelInst, dt) {
  pred.vx = 0
  pred.speedTarget = 0
  const phase = pred.feastBitePhase
  const was = pred.feastBitePhaseT / FEAST_BITE_SEC[phase]
  pred.feastBitePhaseT += dt
  const t = Math.min(1, pred.feastBitePhaseT / FEAST_BITE_SEC[phase])
  //
  // The jaws open and shot forward go for the fruit where it is by now.
  //
  const isReaching = phase === FEAST_BITE.OPEN || phase === FEAST_BITE.LUNGE
  isReaching && aimFeastBite(pred, fruit)
  phase === FEAST_BITE.LUNGE && was < FEAST_JAWS_CLOSE_FROM && t >= FEAST_JAWS_CLOSE_FROM && FruitBody.push(fruit, pred.dir * FEAST_SHOVE)
  moveFeastHead(pred, phase, t)
  pred.stretch = 1.02 + (phase === FEAST_BITE.LUNGE ? 0.08 * (1 - t) : 0)
  if (t < 1) return
  if (phase === FEAST_BITE.LUNGE) {
    applyFeastBiteChunk(pred, fruit)
    if (fruit.eatProgress >= 1) {
      finishFeastCluster(pred, levelInst)
      return
    }
  }
  startFeastBitePhase(pred, FEAST_BITE_NEXT[phase])
}
//
// Each part of a bite takes the head on from wherever it is.
//
function startFeastBitePhase(pred, phase) {
  pred.feastBitePhase = phase
  pred.feastBitePhaseT = 0
  pred.feastFromPose = { x: pred.x, headLift: pred.headLift }
}

function applyFeastBiteChunk(pred, fruit) {
  const bitesLeft = pred.feastTotalBites - pred.feastBitesDone
  pred.feastBitesDone++
  fruit.eatProgress = Math.min(1, pred.feastBitesDone / pred.feastTotalBites)
  pushFruitBiteMark(fruit, facingAngle(pred), bitesLeft)
  jerkFruit(pred, fruit)
}
//
// The piece torn off it, the fruit is jerked round (see FEAST_JERK).
//
function jerkFruit(pred, fruit) {
  const drift = (fruit.x - pred.feastMealX) * pred.dir
  const isAway = drift > FEAST_DRIFT ? false : drift < -FEAST_DRIFT || Math.random() < FEAST_JERK.away
  FruitBody.push(fruit, (isAway ? 1 : -1) * pred.dir * (FEAST_JERK.least + Math.random() * FEAST_JERK.range))
}
//
// Direction from the fruit toward the centipede (radians: PI = left).
//
function facingAngle(pred) {
  return pred.dir > 0 ? Math.PI : 0
}

function moveFeastHead(pred, phase, t) {
  const from = pred.feastFromPose
  const isLunge = phase === FEAST_BITE.LUNGE
  const to = isLunge ? pred.feastBitePose : pred.feastRestPose
  const share = smoothstep(isLunge ? t / FEAST_LUNGE_THERE : t)
  pred.x = from.x + (to.x - from.x) * share
  pred.headLift = from.headLift + (to.headLift - from.headLift) * share
}
//
// Where the jaws' tips meet at the next bite, and the head's two places for it:
// with its tips there, and pulled back.
//
function aimFeastBite(pred, fruit) {
  const line = FruitBody.biteLine(fruit, facingAngle(pred), pred.feastTotalBites - pred.feastBitesDone)
  const spot = { x: fruit.x - pred.dir * line, y: FruitBody.middleY(fruit) }
  const reach = Math.hypot(pred.segments[0].radius + SNOUT_REACH, SNOUT_DROP)
  pred.feastBiteSpot = spot
  pred.feastBitePose = feastHeadPose(pred, spot, reach)
  pred.feastRestPose = feastHeadPose(pred, spot, reach + FEAST_BITE_PULL)
}
function feastHeadPose(pred, spot, away) {
  const x = spot.x - pred.dir * Math.cos(FEAST_BITE_AIM) * away
  const headY = spot.y - Math.sin(FEAST_BITE_AIM) * away
  const lift = pred.groundAt(x) - HEAD_RIDE - pred.bodyClear - headY
  return { x, headLift: Math.max(-FEAST_BOW_MOST, Math.min(FEAST_LIFT_MAX, lift)) }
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
  pred.feastApproachT = 0
  pred.feastNudged = 0
  pred.feastDragged = 0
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
  pred.feastBiteSpot = null
  pred.feastRestPose = null
  pred.feastBitePose = null
  pred.feastFromPose = null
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
  FruitBody.bite(fruit, facing, bitesLeft, rng)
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
