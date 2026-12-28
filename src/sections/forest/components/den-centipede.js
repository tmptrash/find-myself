import * as Body from './predator-body.js'
import * as Predator from './predator.js'
import * as Sound from '../../../utils/sound.js'
import * as DenNest from '../utils/forest-den-nest.js'
import { drawStaticDecorSprite } from '../utils/forest-static-bake.js'
//
// The centipede that lives in the forest's cave (forest-cave.js): it lies curled round its eggs
// (forest-den-nest.js), as the scolopendra mothers do, its head before them to the way out. Whoever comes to the
// mouth makes it run out up the burrow, rear up there and hiss till he is gone; the hero it bites as well. Then it
// goes back in and curls up again.
//
// It looks and sounds as the forest's own centipede (predator.js), but is led by its head's trail: every part of
// it goes just where the head went, round the eggs, up the burrow and round its bends. The head keeps a heading (`yaw`: 0 to
// the right, PI to the left, PI / 2 at the viewer) and a place across (`z`, px nearer to the viewer): behind the eggs
// it goes at z LANES.far, bends round, and comes back before them at LANES.near.
//
const STEP = 2
const TRAIL_PX = 220
const TRAIL_COUNT = Math.ceil(TRAIL_PX / STEP) + 1
//
// How wide it bends round (px): in the nest, elsewhere. How far (px) it takes to come over to another z. What lies z nearer is drawn TILT.nest
// lower in the nest (the heap is seen a little from above) and TILT.out up on the ground, going over from one to the other
// within the last TILT.over px of the way down; never more than TILT.most px lower, or a bend on the slope would go into the soil.
//
const BEND = { nest: 14, out: 25 }
const LANES = { far: -20, near: 8 }
const CROSS_PX = 34
const TILT = { nest: 0.62, out: 0.17, over: 90, most: 8 }
//
// Where it goes, from the nest's middle (px): it bends round BEHIND it, lies with its head at HEAD; from ROUND on, going in,
// it rather goes round the eggs than turns on its way. No farther right than WALL.
//
const BEHIND = 28
const HEAD = -31
const ROUND = -60
const WALL = 52
//
// From the mouth's lip to the left (px): how far out its head goes to hiss, how far at the most after the hero, and
// how near to its place it brakes.
//
const OUT = { hiss: 74, leash: 104 }
const BRAKE_PX = 60
//
// Whom it hears: the hero within HERO of the mouth's middle and no higher over the ground than HERO_HIGH, another animal within
// OTHERS, no higher than OTHERS_HIGH and no lower than OTHERS_LOW. The hero nearer than LUNGE to its head it throws itself at.
//
const HERO = 330
const HERO_HIGH = 170
const OTHERS = 190
const OTHERS_HIGH = 185
const OTHERS_LOW = 20
const LUNGE = 105
const HERO_UP = 24
//
// It hisses HISS_LEAST s at the least and goes in once nobody has been there for CALM s; back round its eggs it lies still for
// REST s before it minds the next one (the hero it minds at once). A bite leaves it FED s without a wish to hunt.
//
const HISS_LEAST = 1.6
const CALM = 1.1
const REST = 4
const FED = 2.5
//
// Paces (px/s): out, throwing itself at the hero, home, round the eggs; the least it bends round at. It gathers pace at PACE_EASE a second and
// slows down at PACE_BRAKE. Standing, it turns round only for what is TURN_FROM px off to its other side.
//
const PACE = { out: 430, lunge: 580, home: 135, curl: 70, bend: 150 }
const PACE_EASE = 9
const PACE_BRAKE = 30
const TURN_FROM = 40
//
// Its head thrown up as it hisses, as it runs (px), and how high it goes on its legs, lying and up (px).
//
const LIFT = { hiss: 26, run: 5, rest: 0 }
const CLEAR = { up: 7, lie: 1.5 }
const CLEAR_EASE = 5
const DOING = { REST: 'rest', OUT: 'out', HOME: 'home', CURL: 'curl' }
const FACE = { calm: 'search', run: 'stalk', hiss: 'hunt', lunge: 'lunge' }
const NEAR = 6
const TURNED = 0.02
const SLOPE_PX = 6
const LEFT = Math.PI
const RIGHT = 0

/**
 * Creates the centipede, curled round its eggs.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {number} cfg.z - Draw z
 * @param {number} cfg.mouthX - World X of the mouth's lip, where the ground ends
 * @param {number} cfg.rockX - World X of the mouth's other side
 * @param {number} cfg.groundY - The ground line's Y
 * @param {{x: number, y: number}} cfg.nest - The nest's middle on the floor
 * @param {(x: number) => number} cfg.floorAt - The way under it: the ground's line and past the lip the cave's floor
 * @param {(x: number, fromY: number, depth: number) => number|null} cfg.surfaceRay - The uneven surface under a foot
 * @param {Object} cfg.sfx - Shared Sound inst
 * @returns {Object} Den centipede inst (`body`: the centipede, as predator.js has it; `hear(x, y)`: tells it of an animal by the cave this frame, before onUpdate — it minds the nearest of them)
 */
export function create(cfg) {
  const { k, z, mouthX, rockX, groundY, nest, floorAt, surfaceRay, sfx } = cfg
  const x = nest.x + ROUND
  const heard = { hero: null, other: null, far: Infinity, at: { x: 0, y: 0 } }
  const body = Predator.createLed({ k, z, x, groundAt: floorAt, surfaceRay, sfx: Sound.ownCentipede(sfx), dir: 1, drawAmid: drawNest.bind(null, k, DenNest.bake(k, nest.x, nest.y)) })
  const inst = {
    k,
    body,
    mouthX,
    middleX: (mouthX + rockX) / 2,
    groundY,
    nest,
    doing: DOING.HOME,
    goal: { x, yaw: RIGHT, z: LANES.far },
    pace: 0,
    head: { x, z: LANES.far, yaw: RIGHT },
    trail: { x: new Float32Array(TRAIL_COUNT), z: new Float32Array(TRAIL_COUNT), yaw: new Float32Array(TRAIL_COUNT), rest: 0 },
    heard,
    hear: null,
    aim: { x: 0, y: 0 },
    warned: { x: (mouthX + rockX) / 2, y: groundY },
    hissLeft: 0,
    calmFor: 0,
    restLeft: 0,
    fedLeft: 0
  }
  inst.hear = hearAnimal.bind(null, inst)
  curlUp(inst)
  body.legs.forEach(leg => {
    leg.footX = body.segments[leg.seg].x
    leg.plantX = leg.footX
  })
  return inst
}

/**
 * Tells it where the hero is this frame, before onUpdate.
 * @param {Object} inst - Den centipede inst
 * @param {{x: number, y: number}|null} pos - His middle; null: he is not to be seen
 * @param {boolean} isInside - He is down in the cave
 */
export function hearHero(inst, pos, isInside) {
  const isNear = Boolean(pos) && (isInside || (Math.abs(pos.x - inst.middleX) < HERO && pos.y > inst.groundY - HERO_HIGH))
  inst.heard.hero = isNear && inst.fedLeft <= 0 ? pos : null
}

/**
 * Lives it on.
 * @param {Object} inst - Den centipede inst
 * @param {number} dt - Seconds
 */
export function onUpdate(inst, dt) {
  if (dt <= 0) return
  const { heard, body } = inst
  inst.fedLeft = Math.max(0, inst.fedLeft - dt)
  inst.restLeft = Math.max(0, inst.restLeft - dt)
  LIVES[inst.doing](inst, dt)
  const isBending = Math.abs(inst.head.yaw - inst.goal.yaw) > TURNED
  const pace = isBending ? Math.max(PACE.bend, paceTo(inst)) : paceTo(inst)
  inst.pace += (pace - inst.pace) * Math.min(1, dt * (pace < inst.pace ? PACE_BRAKE : PACE_EASE))
  go(inst, isBending ? inst.pace * dt : Math.min(inst.pace * dt, Math.abs(inst.goal.x - inst.head.x)))
  const lies = inst.doing === DOING.REST
  body.isLying = lies
  body.bodyClear += ((lies || inst.doing === DOING.CURL ? CLEAR.lie : CLEAR.up) - body.bodyClear) * Math.min(1, dt * CLEAR_EASE)
  body.headLift = isHissing(inst) ? LIFT.hiss : inst.doing === DOING.OUT ? LIFT.run : LIFT.rest
  body.slopePitch = slopeUnder(inst)
  body.aimAt = heard.hero || heard.other ? target(inst) : null
  body.idleTime = inst.pace < 1 ? body.idleTime + dt : 0
  body.turnPace = inst.pace
  Predator.updateLed(body, dt, layBody.bind(null, inst))
  heard.other = null
  heard.far = Infinity
}

/**
 * Lists what the birds are afraid of by it: all of it while it is out, and the mouth it hisses at.
 * @param {Object} inst - Den centipede inst
 * @param {Array<{x: number, y: number}>} list - Dangers so far
 * @param {number} every - Which joints of it: every such one
 */
export function addDangers(inst, list, every) {
  if (!isUp(inst)) return
  const { segments } = inst.body
  for (let i = 0; i < segments.length; i += every) list.push(segments[i])
  isHissing(inst) && list.push(inst.warned)
}

/**
 * It has bitten the hero: it lets him be and goes home.
 * @param {Object} inst - Den centipede inst
 */
export function onBite(inst) {
  inst.fedLeft = FED
  inst.heard.hero = null
  goHome(inst)
}

/**
 * Whether its body touches the hero.
 * @param {Object} inst - Den centipede inst
 * @param {number} heroX - His X
 * @param {number} heroFootY - His feet's Y
 * @returns {boolean}
 */
export function isTouchingHero({ body, fedLeft }, heroX, heroFootY) {
  return fedLeft <= 0 && Predator.isTouchingHero(body, heroX, heroFootY)
}

/**
 * Lets go of its sounds as the level is left.
 * @param {Object} inst - Den centipede inst
 */
export function release(inst) {
  Sound.freeCentipede(inst.body.sfx)
}
//
// An animal by the cave: it minds the nearest of all it is told of in a frame.
//
function hearAnimal({ heard, middleX, groundY }, x, y) {
  const far = Math.abs(x - middleX)
  if (far > OTHERS || far > heard.far || y < groundY - OTHERS_HIGH || y > groundY + OTHERS_LOW) return
  heard.far = far
  heard.other = heard.at
  heard.at.x = x
  heard.at.y = y
}
//
// What it does, by `doing`. Lying round its eggs.
//
function rest(inst) {
  inst.body.state = FACE.calm
  const { hero, other } = inst.heard
  ;(hero || (other && inst.restLeft <= 0)) && comeOut(inst)
}
function comeOut(inst) {
  inst.doing = DOING.OUT
  inst.hissLeft = HISS_LEAST
  inst.calmFor = 0
}
//
// Out to the mouth, or after the hero wherever he is within its reach; there it hisses.
//
function guard(inst, dt) {
  const { heard, head, goal, body, mouthX, nest } = inst
  const { hero } = heard
  const least = mouthX - (hero ? OUT.leash : OUT.hiss)
  goal.x = hero ? Math.max(least, Math.min(nest.x + WALL, hero.x)) : least
  goal.z = 0
  const off = goal.x - head.x
  Math.abs(off) > TURN_FROM && (goal.yaw = off > 0 ? RIGHT : LEFT)
  const isThere = isUp(inst)
  const isClose = hero && Math.hypot(hero.x - head.x, hero.y - body.segments[0].y) < LUNGE
  body.state = isClose ? FACE.lunge : isThere || (hero && inst.hissLeft < HISS_LEAST) ? FACE.hiss : FACE.run
  isThere && (inst.hissLeft = Math.max(0, inst.hissLeft - dt))
  inst.calmFor = hero || heard.other ? 0 : inst.calmFor + dt
  if (inst.calmFor < CALM || (inst.hissLeft > 0 && isThere)) return
  goHome(inst)
}
function goHome(inst) {
  const { head, nest, goal } = inst
  inst.doing = head.yaw > LEFT / 2 && head.x > nest.x ? DOING.CURL : DOING.HOME
  inst.hissLeft = 0
  goal.yaw = inst.doing === DOING.CURL ? LEFT : RIGHT
}
//
// In, down the burrow and on behind its eggs.
//
function home(inst) {
  const { head, nest, goal, heard, body } = inst
  body.state = FACE.calm
  goal.x = nest.x + BEHIND + BRAKE_PX
  goal.z = LANES.far
  goal.yaw = RIGHT
  if ((heard.hero || heard.other) && head.x < nest.x + ROUND) return comeOut(inst)
  if (head.x < nest.x + BEHIND) return
  inst.doing = DOING.CURL
}
//
// Round them, till its head lies before them.
//
function curl(inst) {
  const { head, nest, goal, heard, body } = inst
  body.state = FACE.calm
  goal.x = nest.x + HEAD
  goal.z = LANES.near
  goal.yaw = LEFT
  if (head.yaw < LEFT - TURNED) return
  if (heard.hero) return comeOut(inst)
  if (head.x > goal.x + NEAR) return
  inst.doing = DOING.REST
  inst.restLeft = REST
}
const LIVES = { [DOING.REST]: rest, [DOING.OUT]: guard, [DOING.HOME]: home, [DOING.CURL]: curl }
//
// Its head is up at the mouth.
//
function isUp({ head, mouthX }) {
  return head.x < mouthX - OUT.hiss / 2
}
function isHissing({ body }) {
  return body.state === FACE.hiss || body.state === FACE.lunge
}
function target({ heard, aim }) {
  const at = heard.hero ?? heard.other
  aim.x = at.x
  aim.y = at.y - (heard.hero ? HERO_UP : 0)
  return aim
}
//
// How fast it goes now, braking as it comes to its place.
//
function paceTo({ doing, body, goal, head }) {
  if (doing === DOING.REST) return 0
  const left = Math.abs(goal.x - head.x)
  const most = doing === DOING.OUT ? (body.state === FACE.lunge ? PACE.lunge : PACE.out) : doing === DOING.CURL ? PACE.curl : PACE.home
  return left < NEAR / 2 ? 0 : most * Math.min(1, left / BRAKE_PX + NEAR / BRAKE_PX)
}
//
// Its head goes `way` px on, its trail left behind it every STEP px.
//
function go(inst, way) {
  const { head, trail } = inst
  let left = way
  while (left > 0) {
    const step = Math.min(left, STEP - trail.rest)
    advance(inst, step)
    trail.rest += step
    left -= step
    if (trail.rest < STEP) continue
    trail.rest = 0
    for (const key of ['x', 'z', 'yaw']) {
      trail[key].copyWithin(1, 0, TRAIL_COUNT - 1)
      trail[key][0] = head[key]
    }
  }
}
//
// A step of the head along the ground: round its bend, or straight on and over to the z it is to go at.
//
function advance(inst, step) {
  const { head, goal, nest, body } = inst
  const wide = inst.doing === DOING.CURL || head.x > nest.x + ROUND ? BEND.nest : BEND.out
  const turn = Math.max(-step / wide, Math.min(step / wide, goal.yaw - head.yaw))
  head.yaw += turn
  const slope = (body.landAt(head.x + SLOPE_PX) - body.landAt(head.x - SLOPE_PX)) / (SLOPE_PX * 2)
  head.x = Math.min(nest.x + WALL, head.x + Math.cos(head.yaw) * step / Math.hypot(1, slope * Math.cos(head.yaw)))
  if (Math.abs(turn) > 0) head.z += Math.sin(head.yaw) * step
  else head.z += (goal.z - head.z) * Math.min(1, step / CROSS_PX)
}
//
// As it is made: in from the burrow and round its eggs at one go.
//
function curlUp(inst) {
  const { trail, head } = inst
  for (let i = 0; i < TRAIL_COUNT; i++) {
    trail.x[i] = head.x - i * STEP
    trail.z[i] = head.z
  }
  while (inst.doing !== DOING.REST) {
    LIVES[inst.doing](inst)
    go(inst, STEP)
  }
  inst.restLeft = 0
  inst.body.bodyClear = CLEAR.lie
  layBody(inst, inst.body, 0)
}
function layBody(inst, body, dt) {
  body.dir = Math.cos(inst.head.yaw) < 0 ? -1 : 1
  body.x = inst.head.x
  body.vx = Math.cos(inst.head.yaw) * inst.pace
  Body.layOnTrail(body, dt, trailAt.bind(null, inst))
}
//
// Where its head was `gone` px ago.
//
function trailAt(inst, gone, out) {
  const { trail, head } = inst
  const at = (gone - trail.rest) / STEP
  const i = Math.min(TRAIL_COUNT - 2, Math.floor(at))
  const u = at < 0 ? gone / Math.max(trail.rest, 1e-6) : Math.min(1, at - i)
  const from = at < 0 ? head : null
  out.x = from ? mix(from.x, trail.x[0], u) : mix(trail.x[i], trail.x[i + 1], u)
  out.yaw = from ? mix(from.yaw, trail.yaw[0], u) : mix(trail.yaw[i], trail.yaw[i + 1], u)
  const z = from ? mix(from.z, trail.z[0], u) : mix(trail.z[i], trail.z[i + 1], u)
  const down = Math.max(0, Math.min(1, 1 - (inst.nest.y - inst.body.landAt(out.x)) / TILT.over))
  const lane = z * mix(TILT.out, TILT.nest, down)
  out.lane = lane > 0 ? TILT.most * (1 - Math.exp(-lane / TILT.most)) : lane
  return out
}
function mix(a, b, u) {
  return a + (b - a) * u
}
//
// How the way under its head goes (rad, down positive as it goes).
//
function slopeUnder({ head, body }) {
  const way = Math.cos(head.yaw)
  return Math.atan((body.landAt(head.x + SLOPE_PX) - body.landAt(head.x - SLOPE_PX)) / (SLOPE_PX * 2)) * way
}
function drawNest(k, nest) {
  drawStaticDecorSprite(k, nest)
}
