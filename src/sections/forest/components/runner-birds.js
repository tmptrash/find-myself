import { CFG } from '../../../cfg.js'
import { getRGB } from '../../../utils/helper.js'
import * as Ants from './ants.js'
import * as BirdBody from '../utils/forest-bird-body.js'
import * as RunnerBird from '../utils/forest-runner-bird.js'
//
// The spotted birds that run about the forest's ground and never fly (drawn by forest-runner-bird.js). They live as the
// greater roadrunner does (Geococcyx californianus): walk about briskly, stop dead with the head up and look round, walk on; an
// ant ahead is dashed at and pecked up, then the ones next to it, one after another, and swallowed with the beak thrown up. On the run the body and the head lie
// flat along the ground. Now and then one stands in the sun, its feathers ruffled and its eyes half shut.
//
// Every animal, the hero and the bombs scare them. One runs off to where it is quiet, faster than any of them; driven to the lake or
// to the level's end it runs right past whoever drove it there — over the low ones with a leap — and stops only where it
// is calm. The ants eaten come out of their nest anew (Ants.catchAnt), and they leave off while many are missing.
//
const BIRDS = 2
const SIZE_STRAY = 0.06
const TAU = Math.PI * 2
const STATE = { STAND: 'stand', WALK: 'walk', DASH: 'dash', SEEK: 'seek', PECK: 'peck', GULP: 'gulp', SUN: 'sun', FLEE: 'flee' }
//
// Px/s: walking, dashing at an ant, running away (the centipede at its fastest makes 640). How fast it gets
// to its pace (a second).
//
const PACE = { walk: 78, dash: 400, flee: 760 }
const HASTE = { walk: 6, dash: 9, flee: 9, stop: 13 }
const FULL_RUN = 380
const GOING_FULL = 45
const STEP_FROM = 20
//
// Fear (px): it runs from what is within FEAR of it across and FEAR_HIGH up or down, keeps an eye on what is within WATCH, is calm where nothing is
// within CALM. A place is worth how far the nearest animal is from it (no more than ENOUGH), less WAY of the way there, less PASS if
// it has to run past one, less TOGETHER if the other bird goes there too.
//
const FEAR = 175
const FEAR_HIGH = 150
const WATCH = 320
const CALM = 330
const ENOUGH = 620
const WAY = 0.12
const PASS = 210
const TOGETHER = { near: 90, by: 160 }
const PLACE_STEP = 45
const RETHINK = 0.3
const BURST_REACH = 1000
const BURST_RUN = 420
const THERE = 8
//
// A leap over the burrow's mouth and over a low animal in its way: from FROM px before it to as far behind, HIGH px up. An animal
// up to LOW px over the ground is low. It never leaps but at a run: it takes off at LEAP.least px/s or faster, so before a hole it speeds up
// to LEAP.pace over the last LEAP.runUp px; with too little room left for that it first runs back for more. In the air it neither slows down
// nor turns. It comes to rest no nearer to a hole than that run-up.
//
const LEAP = { from: 34, high: 30, animal: 52, reach: 95, low: 40, pace: 430, least: 330, runUp: 50 }
const REST = LEAP.from + LEAP.runUp
//
// Standing, a walk (px), how often it dashes on instead of walking, the sun bath (s).
//
const STAND = { least: 0.7, range: 2.6 }
const WALK = { least: 50, range: 260 }
const SUN = { chance: 0.1, least: 3.5, range: 4 }
const ALERT = { least: 0.9, range: 1.2 }
//
// Hunting: an ant within SIGHT px, no higher than UP over the ground, not sooner than HUNGRY.least..+range s after the last meal, and
// only while fewer than MISSING ants are being eaten or waited for. Its beak is BEAK px before its feet as it pecks. A peck lasts
// PECK.lasts s: the head is thrown back for PECK.back of it, strikes down and takes the ant at PECK.at. A meal is MEAL.least..+range
// ants: with its head low it steps (MEAL.pace) from one to the next nearest within MEAL.reach px, turning if it is behind, and pecks
// at the ground again where it missed; it is MEAL.wait s after the ants at the most. Then it swallows for PECK.gulp s.
//
const SIGHT = 170
const UP = 12
const HUNGRY = { least: 4, range: 6 }
const MISSING = 16
const BEAK = 23
const PECK = { lasts: 0.34, back: 0.3, at: 0.6, gulp: 0.45 }
const MEAL = { least: 3, range: 4, reach: 120, pace: 130, wait: 1.6, near: 7 }
//
// Poses: beak down is positive (rad), `down` how much lower the body is (px).
//
const POSE = {
  stand: { pitch: -0.2, nod: 0, down: 0 },
  alert: { pitch: -0.4, nod: 0.08, down: -1 },
  walk: { pitch: -0.05, nod: 0, down: 0 },
  run: { pitch: 0.12, nod: -0.06, down: 2.5 },
  peck: { pitch: 1, nod: 0.6, down: 4.5 },
  back: { pitch: 0.5, nod: -0.15, down: 3 },
  seek: { pitch: 0.62, nod: 0.25, down: 3.5 },
  gulp: { pitch: -0.5, nod: -0.35, down: 0 },
  sun: { pitch: -0.32, nod: 0.12, down: 3 }
}
const BOB = { walk: 0.09, run: 1.6 }
const LOOK = { least: 0.35, range: 1.3, yaw: 1.1, back: 0.25, nod: 0.2 }
const BLINK = { least: 1.4, range: 3.4, lasts: 0.13 }
const SUN_LIDS = 0.55
const GAZE = 0.9
const BREATH = { hz: 0.6, by: 0.1 }
const TURN = { calm: 0.24, flee: 0.13 }
const RATE = { body: 14, head: 13, peck: 34, ground: 22, leap: 34, puff: 5, slope: 12, lids: 40 }
const SLOPE_STEP = 9
const VIEW_PAD = 60

/**
 * Lets the runners out.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay inst
 * @param {number} cfg.x1 - The ground they run about on: from the lake
 * @param {number} cfg.x2 - to the cave's mouth
 * @param {Array<{x1: number, x2: number}>} cfg.gaps - Holes in it they leap over
 * @param {(x: number) => number} cfg.groundAt - The ground's top at an X
 * @param {Object} cfg.ants - The forest's ants (ants.js)
 * @param {(x: number, y: number, run: number) => void} [cfg.onStep] - A foot of one comes down at a world point; run: 0 walking … 1 at full run
 * @returns {Object|null} Runners inst, null if their picture is not there
 */
export function create({ k, x1, x2, gaps, groundAt, ants, onStep }) {
  const body = RunnerBird.create(k)
  if (!body) return null
  const inst = { k, ...roomyGround(x1, x2, gaps), gaps, groundAt, ants, onStep, body, hidden: false, birds: [] }
  const tints = CFG.visual.colors.palette.forestBird.tints
  for (let i = 0; i < BIRDS; i++) inst.birds.push(newBird(inst, placeBy((i + 0.3 + Math.random() * 0.4) / BIRDS, inst), getRGB(k, tints[i])))
  return inst
}

/**
 * Lives them on.
 * @param {Object|null} inst - Runners inst
 * @param {number} dt - Frame delta
 * @param {Array<{x: number, y: number}>} dangers - World points of all they are afraid of
 */
export function onUpdate(inst, dt, dangers) {
  if (!inst || inst.hidden || dt <= 0) return
  inst.birds.forEach(bird => {
    beAfraid(inst, bird, dt, dangers)
    LIVES[bird.state](inst, bird, dt, dangers)
    move(inst, bird, dt, dangers)
    settlePose(inst, bird, dt)
  })
}

/**
 * Something burst: every one near enough runs from it.
 * @param {Object|null} inst - Runners inst
 * @param {number} x - World X of it
 */
export function startle(inst, x) {
  inst?.birds.forEach(bird => {
    if (Math.abs(bird.x - x) > BURST_REACH) return
    bird.state === STATE.FLEE || startFlight(bird)
    bird.goalX = clearOfGaps(Math.max(inst.x1, Math.min(inst.x2, bird.x + (bird.x < x ? -BURST_RUN : BURST_RUN))), inst.gaps)
    bird.think = RETHINK
  })
}

/**
 * Draws them.
 * @param {Object|null} inst - Runners inst
 * @param {{x1: number, x2: number}} view - The world X span that shows
 */
export function onDraw(inst, view) {
  if (!inst || inst.hidden) return
  BirdBody.clear(inst.body)
  inst.birds.forEach(({ pose }) => pose.x > view.x1 - VIEW_PAD && pose.x < view.x2 + VIEW_PAD && RunnerBird.lay(inst.body, pose))
  BirdBody.onDraw(inst.body)
}
const LIVES = {
  [STATE.STAND]: stand,
  [STATE.WALK]: walk,
  [STATE.DASH]: dash,
  [STATE.SEEK]: seek,
  [STATE.PECK]: peck,
  [STATE.GULP]: gulp,
  [STATE.SUN]: sun,
  [STATE.FLEE]: flee
}
function newBird(inst, x, tint) {
  const way = Math.random() < 0.5 ? -1 : 1
  const yaw = way > 0 ? 0 : Math.PI
  return {
    state: STATE.STAND, x, vx: 0, pace: 0, haste: HASTE.stop, goalX: x, way, left: laterOf(STAND), hungry: laterOf(HUNGRY), prey: null, mealLeft: 0, hasEaten: false, think: 0, isAlert: false, isBacking: false, high: 0, nod: 0,
    turnT: 1, turnSec: TURN.calm, yawFrom: yaw, leap: null, ground: inst.groundAt(x), aim: { ...POSE.stand }, lookLeft: 0, blinkLeft: laterOf(BLINK), age: Math.random() * TAU,
    pose: { x, y: inst.groundAt(x), size: 1 + (Math.random() - 0.5) * 2 * SIZE_STRAY, yaw, pitch: POSE.stand.pitch, lift: 0, headYaw: 0, nod: 0, gaze: { x: 0, y: 0 }, shut: 0, puff: 0, tint, pale: 0, phase: Math.random(), going: 0, rush: 0, leap: 0, slope: 0 },
    wantYaw: 0, wantNod: 0, down: 0
  }
}
function laterOf({ least, range }) {
  return least + Math.random() * range
}
function placeBy(share, { x1, x2, gaps }) {
  return clearOfGaps(x1 + (x2 - x1) * share, gaps)
}
//
// The ground without a strip at its end cut off by a hole and too short for a run-up.
//
function roomyGround(x1, x2, gaps) {
  gaps.forEach(gap => {
    if (gap.x1 - REST < x1) x1 = Math.max(x1, gap.x2 + REST)
    if (gap.x2 + REST > x2) x2 = Math.min(x2, gap.x1 - REST)
  })
  return { x1, x2 }
}
//
// No stopping in a hole's mouth, nor so near to it that there is no room for a run-up.
//
function clearOfGaps(x, gaps) {
  const gap = gapBy(x, gaps)
  if (!gap) return x
  return x < (gap.x1 + gap.x2) / 2 ? gap.x1 - REST : gap.x2 + REST
}
function gapBy(x, gaps) {
  return gaps.find(({ x1, x2 }) => x > x1 - REST && x < x2 + REST)
}
//
// Something is too near: off to where it is calm. On the run it thinks again now and then.
//
function beAfraid(inst, bird, dt, dangers) {
  const near = nearestOf(inst, bird.x, bird.ground, dangers)
  bird.isAlert = near < WATCH
  bird.think -= dt
  if (bird.state === STATE.FLEE ? bird.think > 0 || quietAt(inst, bird.goalX, dangers) >= CALM : near > FEAR) return
  bird.state === STATE.FLEE || startFlight(bird)
  bird.goalX = calmPlace(inst, bird, dangers)
  bird.think = RETHINK
}
function startFlight(bird) {
  bird.state = STATE.FLEE
  bird.prey = null
}
function isOnLevel(danger, y) {
  return Math.abs(danger.y - y) < FEAR_HIGH
}
function nearestOf(inst, x, y, dangers) {
  return dangers.reduce((least, danger) => (isOnLevel(danger, y) ? Math.min(least, Math.abs(danger.x - x)) : least), Infinity)
}
function quietAt(inst, x, dangers) {
  return nearestOf(inst, x, inst.groundAt(x), dangers)
}
//
// The best place of all the ground: far from every animal, not far to run, not past one if it can be helped.
//
function calmPlace(inst, bird, dangers) {
  let best = bird.goalX
  let most = -Infinity
  for (let at = inst.x1; at <= inst.x2; at += PLACE_STEP) {
    const x = clearOfGaps(at, inst.gaps)
    const worth = Math.min(ENOUGH, quietAt(inst, x, dangers)) - Math.abs(x - bird.x) * WAY - (hasToPass(bird, x, dangers) ? PASS : 0) - (isGoalOfOther(inst, bird, x) ? TOGETHER.by : 0)
    if (worth <= most) continue
    most = worth
    best = x
  }
  return best
}
function hasToPass(bird, x, dangers) {
  return dangers.some(danger => isOnLevel(danger, bird.ground) && (danger.x - bird.x) * (danger.x - x) < 0)
}
function isGoalOfOther({ birds }, bird, x) {
  return birds.some(other => other !== bird && Math.abs(other.goalX - x) < TOGETHER.near)
}
function stopFor(bird, state, left) {
  bird.state = state
  bird.left = left
  bird.pace = 0
  bird.haste = HASTE.stop
}
//
// Standing with its head up, looking round; then on: after an ant, a walk, a sun bath.
//
function stand(inst, bird, dt) {
  bird.pace = 0
  bird.haste = HASTE.stop
  setAim(bird, bird.isAlert ? POSE.alert : POSE.stand)
  bird.left -= dt
  bird.hungry -= dt
  if (bird.left > 0 || bird.isAlert) return
  if (seesPrey(inst, bird)) return
  if (Math.random() < SUN.chance) {
    stopFor(bird, STATE.SUN, laterOf(SUN))
    return
  }
  startWalk(inst, bird)
}
function startWalk(inst, bird) {
  const way = Math.random() < 0.65 ? bird.way : -bird.way
  const far = laterOf(WALK)
  const ahead = bird.x + way * far
  const x = ahead < inst.x1 || ahead > inst.x2 ? bird.x - way * far : ahead
  bird.goalX = clearOfGaps(Math.max(inst.x1, Math.min(inst.x2, x)), inst.gaps)
  bird.state = STATE.WALK
}
function walk(inst, bird, dt) {
  setAim(bird, POSE.walk)
  bird.hungry -= dt
  const isByGap = Boolean(gapBy(bird.x, inst.gaps))
  if (!isByGap && seesPrey(inst, bird)) return
  if ((bird.isAlert && !isByGap) || isThere(bird)) {
    stopFor(bird, STATE.STAND, laterOf(STAND))
    return
  }
  bird.pace = PACE.walk
  bird.haste = HASTE.walk
}
//
// The nearest ant on the ground within reach, ahead of it or behind, no hole between.
//
function seesPrey(inst, bird) {
  const { ants } = inst
  if (bird.hungry > 0 || bird.isAlert || ants.ants.filter(({ isCaught }) => isCaught).length >= MISSING) return false
  bird.prey = nearestAnt(inst, bird, SIGHT)
  if (!bird.prey) return false
  bird.mealLeft = Math.round(laterOf(MEAL))
  bird.state = STATE.DASH
  bird.left = SIGHT / PACE.walk
  return true
}
function nearestAnt(inst, bird, reach) {
  let nearest = null
  Ants.freeNear(inst.ants, bird.x, reach).forEach(ant => {
    if (canPeck(inst, bird, ant) && (!nearest || Math.abs(ant.x - bird.x) < Math.abs(nearest.x - bird.x))) nearest = ant
  })
  return nearest
}
function canPeck(inst, bird, ant) {
  if (ant.isCaught || ant.isTaken || ant.isFlying || ant.home.isNest || inst.birds.some(other => other !== bird && other.prey === ant)) return false
  const isOnGround = ant.x > inst.x1 && ant.x < inst.x2 && Math.abs(ant.y - inst.groundAt(ant.x)) < UP
  return isOnGround && !inst.gaps.some(({ x1, x2 }) => Math.max(ant.x, bird.x) > x1 - REST - BEAK && Math.min(ant.x, bird.x) < x2 + REST + BEAK)
}
function dash(inst, bird, dt) {
  setAim(bird, POSE.run)
  goForPrey(inst, bird, dt, PACE.dash, HASTE.dash)
}
//
// From one ant to the next, its head low over the ground.
//
function seek(inst, bird, dt) {
  setAim(bird, POSE.seek)
  goForPrey(inst, bird, dt, MEAL.pace, HASTE.dash)
}
function goForPrey(inst, bird, dt, pace, haste) {
  const { prey } = bird
  bird.left -= dt
  if (bird.left < 0 || !canPeck(inst, bird, prey)) {
    goOnEating(inst, bird)
    return
  }
  bird.goalX = prey.x - (Math.sign(prey.x - bird.x) || bird.way) * BEAK
  bird.pace = pace
  bird.haste = haste
  if (!isThere(bird) || (prey.x - bird.x) * bird.way < 0) return
  bird.hasEaten = false
  stopFor(bird, STATE.PECK, PECK.lasts)
}
//
// The head thrown back, down on the ant, and up again. The ant may have run off from under the beak: then it is pecked at anew.
//
function peck(inst, bird, dt) {
  bird.left -= dt
  const gone = 1 - bird.left / PECK.lasts
  setAim(bird, gone < PECK.back ? POSE.back : gone < PECK.at + (1 - PECK.at) / 2 ? POSE.peck : POSE.seek)
  if (!bird.hasEaten && gone > PECK.at) {
    bird.hasEaten = true
    const { prey } = bird
    if (canPeck(inst, bird, prey) && Math.abs(prey.x - bird.x - bird.way * BEAK) < MEAL.near + THERE) {
      Ants.catchAnt(prey)
      bird.mealLeft--
      bird.hungry = laterOf(HUNGRY)
    }
  }
  bird.left > 0 || goOnEating(inst, bird)
}
function goOnEating(inst, bird) {
  bird.prey = bird.mealLeft > 0 && !bird.isAlert ? nearestAnt(inst, bird, MEAL.reach) : null
  if (!bird.prey) {
    bird.hungry = Math.max(bird.hungry, HUNGRY.least)
    stopFor(bird, STATE.GULP, PECK.gulp)
    return
  }
  bird.state = STATE.SEEK
  bird.left = MEAL.wait
}
function gulp(inst, bird, dt) {
  setAim(bird, POSE.gulp)
  bird.left -= dt
  bird.left > 0 || stopFor(bird, STATE.STAND, laterOf(STAND))
}
function sun(inst, bird, dt) {
  setAim(bird, POSE.sun)
  bird.left -= dt
  if (bird.left <= 0 || bird.isAlert) stopFor(bird, STATE.STAND, STAND.least)
}
function flee(inst, bird) {
  setAim(bird, POSE.run)
  bird.pace = PACE.flee
  bird.haste = HASTE.flee
  isThere(bird) && stopFor(bird, STATE.STAND, laterOf(ALERT))
}
function isThere({ x, vx, goalX }) {
  return Math.abs(goalX - x) < THERE + Math.abs(vx) / HASTE.stop
}
function setAim({ aim }, { pitch, nod, down }) {
  aim.pitch = pitch
  aim.nod = nod
  aim.down = down
}
//
// Along the ground at the pace it is meant to go; the way it goes is the way it looks.
//
function move(inst, bird, dt, dangers) {
  if (bird.leap) {
    flyOn(inst, bird, dt)
    return
  }
  const gap = bird.pace > 0 ? gapOnWay(inst.gaps, bird) : null
  gap ? runUp(bird, gap) : (bird.isBacking = false)
  const way = (Math.sign(bird.goalX - bird.x) || bird.way) * (bird.isBacking ? -1 : 1)
  bird.vx += (bird.pace * way - bird.vx) * follow(bird.haste, dt)
  bird.x = Math.max(inst.x1, Math.min(inst.x2, bird.x + bird.vx * dt))
  bird.pace > 0 && turnTo(bird, way)
  takeOff(inst, bird, gap, dangers)
}
//
// The hole between it and where it goes.
//
function gapOnWay(gaps, { x, goalX }) {
  const way = Math.sign(goalX - x)
  return gaps.find(({ x1, x2 }) => way > 0 ? x < x2 && goalX > x2 : x > x1 && goalX < x1) ?? null
}
//
// Before a hole: speeding up for the leap, or back for more room if there is too little to get up to it.
//
function runUp(bird, gap) {
  const way = Math.sign(bird.goalX - bird.x)
  const room = (edgeOf(gap, way) - bird.x) * way
  if (room > LEAP.runUp) {
    bird.isBacking = false
    return
  }
  bird.pace = Math.max(bird.pace, LEAP.pace)
  bird.haste = HASTE.flee
  const speed = bird.vx * way
  bird.isBacking ||= speed < LEAP.least && room < roomToSpeedUp(speed, bird.pace, bird.haste)
}
//
// Where it takes off for a hole, going that way.
//
function edgeOf({ x1, x2 }, way) {
  return way > 0 ? x1 - LEAP.from : x2 + LEAP.from
}
//
// How far it goes till it is at LEAP.least px/s, as move() speeds it up.
//
function roomToSpeedUp(speed, pace, haste) {
  return (pace * Math.log((pace - speed) / (pace - LEAP.least)) - LEAP.least + speed) / haste
}
function turnTo(bird, way) {
  if (way === bird.way) return
  bird.yawFrom = bird.pose.yaw
  bird.way = way
  bird.turnT = 0
  bird.turnSec = bird.state === STATE.FLEE ? TURN.flee : TURN.calm
}
//
// Off over a hole; over a low animal in its way while it runs from them: at a run only.
//
function takeOff(inst, bird, gap, dangers) {
  const { x, vx, way } = bird
  if (vx * way < LEAP.least) return
  if (gap && (x - edgeOf(gap, way)) * way >= 0) {
    bird.leap = { x1: gap.x1 - LEAP.from, x2: gap.x2 + LEAP.from, high: LEAP.high, isGap: true }
    return
  }
  const low = bird.state === STATE.FLEE ? dangers.find(danger => isLowAhead(bird, danger)) : null
  if (low) bird.leap = { x1: way > 0 ? x : Math.max(inst.x1, low.x - LEAP.reach), x2: way > 0 ? Math.min(inst.x2, low.x + LEAP.reach) : x, high: LEAP.animal, isGap: false }
}
//
// In the air: on the way it took off, as fast, whatever it is after now. Over an animal beside a hole it leaps on over the hole.
//
function flyOn({ x1, x2, gaps }, bird, dt) {
  const { leap, way } = bird
  bird.vx = way * Math.max(LEAP.least, Math.abs(bird.vx))
  bird.x = Math.max(x1, Math.min(x2, bird.x + bird.vx * dt))
  const isDown = way > 0 ? bird.x >= leap.x2 : bird.x <= leap.x1
  if (!isDown) return
  const gap = leap.isGap ? null : gaps.find(hole => (bird.x - edgeOf(hole, way)) * way >= 0 && (way > 0 ? bird.x < hole.x2 : bird.x > hole.x1))
  bird.leap = gap ? { x1: gap.x1 - LEAP.from, x2: gap.x2 + LEAP.from, high: LEAP.high, isGap: true } : null
  if (!bird.leap && (bird.goalX - bird.x) * way < 0) bird.goalX = clearOfGaps(bird.x, gaps)
}
function isLowAhead({ x, way, ground, goalX }, danger) {
  const ahead = (danger.x - x) * way
  const up = ground - danger.y
  return ahead > 0 && ahead < LEAP.reach && (goalX - danger.x) * way > 0 && up > -LEAP.low && up < LEAP.low
}
//
// How high in its leap it is now: 0 … 1.
//
function leapShare({ leap, x }) {
  if (!leap) return 0
  const gone = Math.max(0, Math.min(1, (x - leap.x1) / (leap.x2 - leap.x1)))
  return 4 * gone * (1 - gone)
}
//
// The ground under it; over a hole, a line from the one edge to the other.
//
function groundUnder({ groundAt }, { leap, x }) {
  if (!leap?.isGap) return groundAt(x)
  const gone = (x - leap.x1) / (leap.x2 - leap.x1)
  return groundAt(leap.x1) * (1 - gone) + groundAt(leap.x2) * gone
}
//
// Every part of it goes over to where it is meant to be by and by: nothing of it ever jumps.
//
function settlePose(inst, bird, dt) {
  const { pose, aim } = bird
  const pace = Math.abs(bird.vx)
  const isIdle = bird.state === STATE.STAND || bird.state === STATE.SUN
  pose.rush = Math.max(0, Math.min(1, (pace - PACE.walk) / (FULL_RUN - PACE.walk)))
  pose.going = Math.min(1, pace / GOING_FULL)
  const wasPhase = pose.phase
  pose.phase = (pose.phase + dt * Math.max(pace, pace && GOING_FULL) / (RunnerBird.strideOf(pose.rush) * pose.size)) % 1
  Math.floor(wasPhase * 2) !== Math.floor(pose.phase * 2) && pace > STEP_FROM && !bird.leap && inst.onStep?.(bird.x, bird.ground, pose.rush)
  look(bird, isIdle, dt)
  const step = Math.cos(pose.phase * 2 * TAU) * pose.going
  const share = leapShare(bird)
  bird.high += (share * (bird.leap?.high ?? 0) - bird.high) * follow(RATE.leap, dt)
  pose.leap += (Math.min(1, share * 2) - pose.leap) * follow(RATE.leap, dt)
  bird.ground += (groundUnder(inst, bird) - bird.ground) * follow(RATE.ground, dt)
  pose.slope += ((bird.leap ? 0 : slopeAt(inst, bird)) - pose.slope) * follow(RATE.slope, dt)
  const isPecking = bird.state === STATE.PECK
  const quick = follow(isPecking ? RATE.peck : RATE.body, dt)
  bird.down += (aim.down - bird.down) * quick
  bird.nod += (aim.nod + bird.wantNod - bird.nod) * (isPecking ? quick : follow(RATE.head, dt))
  pose.pitch += (aim.pitch - pose.pitch) * quick
  pose.headYaw += (bird.wantYaw - pose.headYaw) * follow(RATE.head, dt)
  pose.nod = bird.nod + step * BOB.walk * (1 - pose.rush)
  pose.lift = step * BOB.run * pose.rush - bird.down
  bird.age += dt
  const puff = (bird.state === STATE.SUN ? 1 : 0) + BREATH.by * (1 + Math.sin(bird.age * BREATH.hz * TAU))
  pose.puff += (puff - pose.puff) * follow(RATE.puff, dt)
  bird.turnT = Math.min(1, bird.turnT + dt / bird.turnSec)
  const turned = bird.turnT * bird.turnT * (3 - 2 * bird.turnT)
  pose.yaw = bird.yawFrom + ((bird.way > 0 ? 0 : Math.PI) - bird.yawFrom) * turned
  pose.x = bird.x
  pose.y = bird.ground - bird.high
}
//
// Its head: about while it stands, straight ahead while it goes; its lids.
//
function look(bird, isIdle, dt) {
  const { pose } = bird
  bird.blinkLeft -= dt
  const isBlinking = bird.blinkLeft < BLINK.lasts
  bird.blinkLeft < 0 && (bird.blinkLeft = laterOf(BLINK))
  const lids = isBlinking ? 1 : bird.state === STATE.SUN ? SUN_LIDS : 0
  pose.shut += (lids - pose.shut) * follow(RATE.lids, dt)
  if (!isIdle) {
    bird.wantYaw = 0
    bird.wantNod = 0
    bird.lookLeft = LOOK.least
    return
  }
  bird.lookLeft -= dt
  if (bird.lookLeft > 0) return
  bird.lookLeft = laterOf(LOOK)
  bird.wantYaw = Math.random() * (LOOK.yaw + LOOK.back) - LOOK.back
  bird.wantNod = (Math.random() - 0.5) * 2 * LOOK.nod
  pose.gaze.x = (Math.random() - 0.3) * GAZE
  pose.gaze.y = (Math.random() - 0.5) * GAZE
}
function slopeAt({ groundAt }, { x, way }) {
  return (groundAt(x + way * SLOPE_STEP) - groundAt(x - way * SLOPE_STEP)) / SLOPE_STEP / 2
}
function follow(rate, dt) {
  return 1 - Math.exp(-rate * dt)
}
