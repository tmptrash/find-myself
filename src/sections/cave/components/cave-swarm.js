import { createSeededRandom } from '../../../utils/seeded-random.js'
import { getRGB } from '../../../utils/helper.js'
import { CAVE_CFG } from '../cfg.js'
import * as Glow from '../utils/cave-glow.js'
import * as FireflyPicture from '../../forest/utils/forest-firefly-picture.js'
import * as Surface from '../utils/cave-surface.js'
import * as Layout from '../utils/cave-layout.js'
//
// The lantern mushroom's fireflies. They live in its holes: when the
// hero lands on its cap they fly out of them one after another — each
// starts as a spark deep in its hole (the hole lighting up round it) and
// comes out of it to the right (a little up), growing to full size — and
// gather into a small swarm right of the mushroom, never higher than the
// hero's head: over any ground a firefly at large keeps under HEAD_HEIGHT
// px above it (the ground under the swarm's middle, found by a ray). That
// height only ever rises with the ground: driven off a ledge the swarm
// keeps its height (a push from the side moves it along, never down); only
// a hero dropping onto it sends it down (see SCATTER_*), and once it has
// sunk the height is that of the ground it came down to.
//
// The swarm keeps together round its middle, but no two of them fly
// alike: each weaves round the middle on its own looping path (sums of
// slow sines, its own sizes and speeds), chases it on its own spring, and
// gets small random shoves now and then. The middle itself drifts a
// little round where the swarm stays.
//
// The hero bumps them on as a ball: when he moves at the swarm — its
// middle within SCARE_R px of him, ahead of him the way he moves and no
// more than HIT_HALF px off his line (running under it or over it, or
// away from it, he lets it be), or he is in it (its middle within
// SPREAD_X px of him: any way he moves is at it) — its middle goes on
// ahead of him the way
// he moves, level as he runs, up as he jumps up into it, as far as there
// is open air that way, never faster than it must to keep ahead of him;
// at the soil it stops. As it takes fright its fireflies start out from
// its middle a little (STARTLE_SPEED), each its own way, and gather again
// on their springs — the swarm keeps its loose, round, every-which-way
// shape all the while; it never flattens. A hero standing still they let
// be (they may fly through him). A hero coming down onto it from over its
// middle sends it down: it scatters and sinks slowly to the lake's left
// edge (see SCATTER_*) — and shies away from him on its way down too.
// There it stays; once the hero has let it be for REST_TIME s (counted
// from when it has come down) it flies home and every firefly goes back
// into a hole of the mushroom, fading into it.
//
const COUNT = 16
const SEED = 6100
//
// Coming out: the next one leaves EMERGE_GAP s after the last (plus up to
// EMERGE_JITTER), out of its hole at EMERGE_SPEED..+RANGE px/s, growing
// over EMERGE_TIME s while its hole glows HOLE_FLASH_R px wide and fades;
// it leaves rightward, EMERGE_UP up for every px right, turned by up to
// EMERGE_SPREAD rad. The swarm gathers HOME_ASIDE px right of the mushroom
// (toward the open ledge and the lake), its loops reaching up to the
// head's height over the mushroom's foot. The ground under the swarm is
// looked for GROUND_LOOK px down.
//
const EMERGE_GAP = 0.06
const EMERGE_JITTER = 0.05
const EMERGE_SPEED = 85
const EMERGE_SPEED_RANGE = 45
const EMERGE_UP = 0.35
const EMERGE_SPREAD = 0.35
const EMERGE_TIME = 0.55
const EMERGE_DRAG = 3
const HOLE_FLASH_R = 9
const HOLE_FLASH_OPACITY = 0.9
const HOME_ASIDE = 70
const HEAD_HEIGHT = 62
const GROUND_LOOK = 900
//
// Keeping together: each one's loop round the middle (SPREAD_X / SPREAD_Y
// px at most, its two pairs of sines at LOOP_W..+RANGE rad/s). The loops
// keep their round shape whatever room there is between the head's height
// and the ground or the water: where the swarm's middle sits too near one
// of them the loops' own middle moves in between the two, and only a band
// narrower than the loops squeezes them — evenly over and under, never
// below ROUND_MIN of their height (they never line up along an edge); its
// spring (stiffness and damping, each with its spread), its shoves
// (JITTER_ACC px/s² every JITTER_EVERY..+RANGE s) and its top speed. One
// that strays over the head's height or down to the water is eased back
// (EDGE_RATE per s of how far it is out), never set back at once. They
// fly round the middle in its own frame: as the middle moves they are
// carried along with it (as far as they keep together), so a moving swarm
// keeps its shape instead of trailing out in a streak.
//
const SPREAD_X = 28
const SPREAD_Y = 22
const ROUND_MIN = 0.7
const LOOP_W = 0.6
const LOOP_W_RANGE = 1.3
const SPRING = 12
const SPRING_RANGE = 12
const DAMP = 3
const DAMP_RANGE = 2.5
const JITTER_ACC = 160
const JITTER_EVERY = 0.15
const JITTER_EVERY_RANGE = 0.3
const MAX_SPEED = 420
const EDGE_RATE = 4
//
// A firefly a fish snaps at dodges it: shoved DODGE_SPEED..+RANGE px/s up
// and aside (up to DODGE_SPREAD rad off straight up), then back to the
// swarm on its spring — never gone.
//
const DODGE_SPEED = 160
const DODGE_SPEED_RANGE = 80
const DODGE_SPREAD = 0.9
//
// The middle: drifts WANDER_X / WANDER_Y px round where it stays (at
// WANDER_WX / WANDER_WY rad/s); moves at most HOVER_SPEED px/s while it
// stays, while it shies away AVOID_PACE times the hero's closing speed
// (at least HOVER_SPEED, at most FLEE_SPEED), RETURN_SPEED on its way home
// (slowing over the last SLOW_WITHIN px), its speed changing by no more
// than CENTER_ACCEL px/s² (so it never starts or stops at once).
//
const WANDER_X = 14
const WANDER_Y = 9
const WANDER_WX = 0.45
const WANDER_WY = 0.7
const HOVER_SPEED = 60
const FLEE_SPEED = 300
const AVOID_PACE = 1.5
const CENTER_ACCEL = 1600
const RETURN_SPEED = 90
const SLOW_WITHIN = 40
//
// Fear: not before FEAR_DELAY s after they came out (they are seen coming
// out first); the hero within SCARE_R px of the middle, no more than
// HIT_HALF px off his line; a hero moving slower than HERO_MOVING px/s
// counts as standing; how far ahead the middle aims as it goes on
// (FLEE_DIST), how close to soil (WALL_CLEAR px); its way is looked for
// anew every AVOID_GAP s. Taking
// fright, each firefly is shoved off the middle at STARTLE_SPEED..+RANGE
// px/s (straight out from it, turned by up to STARTLE_SPREAD rad). The
// hero's motion is eased over
// HERO_VEL_EASE per second; a jump of more than HERO_JUMP_PX in a frame
// (he came back to life elsewhere) is no motion.
//
const FEAR_DELAY = 1.2
const SCARE_R = 170
const HIT_HALF = 60
const HERO_MOVING = 80
const FLEE_DIST = 120
const WALL_CLEAR = 36
const AVOID_GAP = 0.1
const STARTLE_SPEED = 70
const STARTLE_SPEED_RANGE = 60
const STARTLE_SPREAD = 0.6
const HERO_VEL_EASE = 10
const HERO_JUMP_PX = 100
const WORLD_MARGIN = 40
//
// Bounced off him as it shies away: the middle shoved at once to
// BOUNCE_PACE times his speed his way (no more than BOUNCE_MOST px/s, nor
// so fast that it cannot stop short of the soil ahead; it eases off from
// there to its flight's pace), and every firefly within BOUNCE_R px of
// him shoved straight off him at BOUNCE_FLY..+RANGE px/s.
//
const BOUNCE_PACE = 2
const BOUNCE_MOST = 520
const BOUNCE_R = 90
const BOUNCE_FLY = 160
const BOUNCE_FLY_RANGE = 120
//
// The water's level is a floor for all of it: no firefly at large comes
// within WATER_CLEAR px of the lake's surface height (eased back up
// there; never within WATER_TOUCH px: its glow never touches the water),
// and the middle stays SPREAD_Y px higher still — over the lake, where the
// ground under the swarm lies deep under the water, as anywhere. So is
// the ground under the head's height it keeps to: a firefly at large
// stays GROUND_CLEAR px over it.
// Over the lake it keeps within the fish's leap: shoved up, its middle
// goes no higher than LAKE_HIGH px over the water, and the head's height
// it keeps under sinks back to the water's own at LAKE_SINK px/s (it
// settles back down slowly).
//
const WATER_CLEAR = 18
const WATER_TOUCH = 12
const LAKE_HIGH = 150
const LAKE_SINK = 18
const GROUND_CLEAR = 8
const WATER_FLOOR = Layout.LAKE_SURFACE_Y - WATER_CLEAR
const CENTER_FLOOR = WATER_FLOOR - SPREAD_Y
//
// Jumped on (the hero in the air within JUMP_R px of its middle and
// JUMP_ABOVE px or more over it — not a hop off a bump of the ground
// beside it — rising or falling, run as fast as he may): its fireflies
// scatter — each shoved SCATTER_SPEED..+RANGE px/s its own way, left or
// right, from SCATTER_UP rad above level to SCATTER_DOWN below it (a
// round burst, not a level streak) — and for SCATTER_TIME s keep together
// less (SCATTER_PULL of their pull), gathering again over REGROUP_TIME s, while
// the swarm sinks at SINK_SPEED px/s to rest LAKE_EDGE_OUT px past the
// lake's left edge, low over the water (where the lake's fish come for
// it): along at its height to the open shaft LAKE_SHAFT_IN px short of
// the lake's left edge, down it, then along over the water (the ledge
// over the lake's edge shuts the straight way). Its way home goes back up
// the same shaft. It shies away again once it has gathered (SCATTER_TIME
// and REGROUP_TIME on) — on its way down too: then it is done sinking.
//
const LAKE_SHAFT_IN = 60
const JUMP_R = 95
const JUMP_ABOVE = 20
const SCATTER_SPEED = 90
const SCATTER_SPEED_RANGE = 80
const SCATTER_UP = 0.9
const SCATTER_DOWN = 0.7
const SCATTER_TIME = 0.35
const SCATTER_PULL = 0.35
const REGROUP_TIME = 0.9
const SINK_SPEED = 110
const LAKE_EDGE_OUT = 70
const SHAFT_X = Layout.LAKE_X1 - LAKE_SHAFT_IN
const ARRIVE_PX = 2
//
// A stroll: STROLL of them out for a while of their own accord, home again
// after STROLL_TIME s.
//
const STROLL = 6
const STROLL_TIME = 8
//
// Home: after REST_TIME s left alone; the swarm counts as home within
// HOME_ARRIVE px. Then each firefly goes in at its own moment (up to
// HOME_STAGGER s after the swarm arrives, flying with it till then) and
// its own pace — pulled to its hole on its own spring (HOME_SPRING times
// HOME_PACE..+RANGE, damped HOME_DAMP times HOME_DAMP_MIN..+RANGE) — and,
// within ENTER_R px of it, settles right in it (no spring left to swing
// it out again) and fades there over VANISH_TIME..+RANGE s.
//
const REST_TIME = 10
const HOME_ARRIVE = 24
const ENTER_R = 3
const HOME_STAGGER = 3
const VANISH_TIME = 0.2
const VANISH_TIME_RANGE = 0.4
const HOME_SPRING = 30
const HOME_PACE = 0.3
const HOME_PACE_RANGE = 0.9
const HOME_DAMP = 7
const HOME_DAMP_MIN = 0.6
const HOME_DAMP_RANGE = 0.6
//
// Look: as the cave's other fireflies (forest-firefly-picture.js) — FLY_SIZE of that picture's size, times each one's own
// (SIZE..+RANGE) —, its light flickering (speed, depth); it faces the way it goes once over TURN_FROM px/s.
//
const FLY_SIZE = 1.9
const TURN_FROM = 12
const SIZE = 0.75
const SIZE_RANGE = 0.5
const FLICKER_W = 3
const FLICKER_W_RANGE = 4
const FLICKER_DEPTH = 0.45
const HALF = 0.5
const FULL_TURN = Math.PI * 2
const STATE = { IDLE: 'idle', OUT: 'out', RETURN: 'return', ENTER: 'enter' }
const PHASE = { WAIT: 'wait', EMERGE: 'emerge', FLY: 'fly', HOME: 'home', GONE: 'gone' }

/**
 * Creates the (empty) swarm of the lantern mushroom.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @returns {Object} Swarm instance
 */
export function create(cfg) {
  const { k } = cfg
  Glow.create(k)
  return {
    k,
    rng: createSeededRandom(SEED),
    state: STATE.IDLE,
    flies: [],
    nest: null,
    home: { x: 0, y: 0 },
    center: { x: 0, y: 0 },
    centerV: { x: 0, y: 0 },
    flow: { x: 0, y: 0 },
    anchor: { x: 0, y: 0 },
    t: 0,
    ceilY: -Infinity,
    calm: 0,
    fearIn: 0,
    avoidIn: 0,
    fleeing: false,
    fleeSpeed: HOVER_SPEED,
    sinking: false,
    path: [],
    scatterT: null,
    heroLast: null,
    heroVel: { x: 0, y: 0 },
    look: FireflyPicture.create(k),
    glowRgb: getRGB(k, CAVE_CFG.colors.swarm)
  }
}

/**
 * The hero landed on the mushroom: its fireflies come out of its holes;
 * if they are out already (wherever they are — sunk to the lake, driven
 * off), the swarm flies back over the mushroom and any of them gone into
 * it come out again. So a bounce always shows them: they are never lost.
 * @param {Object} inst - Swarm instance
 * @param {{holes: Array<{x: number, y: number}>, x: number, top: number, foot: number}} nest - The mushroom's holes (Lantern.holes)
 */
export function release(inst, nest) {
  if (inst.state !== STATE.IDLE) {
    recall(inst, nest)
    return
  }
  const rng = inst.rng
  inst.nest = nest
  inst.home.x = nest.x + HOME_ASIDE
  inst.home.y = nest.foot - HEAD_HEIGHT + SPREAD_Y
  inst.center.x = nest.x
  inst.center.y = nest.top
  inst.anchor.x = inst.home.x
  inst.anchor.y = inst.home.y
  inst.state = STATE.OUT
  inst.calm = REST_TIME
  inst.fearIn = FEAR_DELAY
  inst.fleeing = false
  inst.path = []
  inst.flies = Array.from({ length: COUNT }, (_, i) => newFly(rng, i, nest))
}

/**
 * A few of its fireflies come out of the mushroom of their own accord, hang
 * by it for a while and go back in (nothing while any are out).
 * @param {Object} inst - Swarm instance
 * @param {Object} nest - The mushroom's holes (Lantern.holes)
 */
export function stroll(inst, nest) {
  if (inst.state !== STATE.IDLE) return
  release(inst, nest)
  inst.calm = STROLL_TIME
  inst.flies.forEach((fly, i) => i >= STROLL && eat(fly))
}

/**
 * Runs the swarm on: its flies coming out, keeping together, shying away
 * from the hero, going home.
 * @param {Object} inst - Swarm instance
 * @param {{x: number, y: number}|null} heroPos - The hero's centre (null: none)
 * @param {boolean} [airborne=false] - The hero is in the air (jumping or falling)
 */
export function onUpdate(inst, heroPos, airborne = false) {
  if (inst.state === STATE.IDLE) return
  const dt = inst.k.dt()
  inst.t += dt
  trackHero(inst, heroPos, dt)
  inst.fearIn -= dt
  inst.avoidIn -= dt
  inst.scatterT !== null && (inst.scatterT += dt) >= SCATTER_TIME + REGROUP_TIME && (inst.scatterT = null)
  const ready = Boolean(heroPos) && inst.fearIn <= 0
  ready && !inst.sinking && airborne && jumpedOn(inst, heroPos) && scatterDown(inst)
  ready && inst.avoidIn <= 0 && near(inst.center, heroPos, SCARE_R) && shyAway(inst, heroPos)
  updateState(inst, dt)
  updateCeiling(inst, dt)
  const cx = inst.center.x
  const cy = inst.center.y
  moveCenter(inst, dt)
  inst.flow.x = dt > 0 ? (inst.center.x - cx) / dt : 0
  inst.flow.y = dt > 0 ? (inst.center.y - cy) / dt : 0
  inst.flies.forEach(fly => updateFly(inst, fly, dt))
  inst.flies.every(fly => fly.phase === PHASE.GONE) && (inst.state = STATE.IDLE)
}

/**
 * Calls fn with every firefly flying at large (out of its hole, not on
 * its way back into it).
 * @param {Object} inst - Swarm instance
 * @param {(fly: {x: number, y: number}) => void} fn - Called per firefly
 */
export function forEachFlying(inst, fn) {
  inst.state === STATE.IDLE || inst.flies.forEach(fly => fly.phase === PHASE.FLY && fn(fly))
}

/**
 * A fish leaps at a firefly and misses it: it dodges, shoved up and aside,
 * and flies back to the swarm.
 * @param {Object} inst - Swarm instance
 * @param {Object} fly - The firefly (from forEachFlying)
 */
export function dodge(inst, fly) {
  const a = -Math.PI / 2 + (inst.rng() * 2 - 1) * DODGE_SPREAD
  const speed = DODGE_SPEED + inst.rng() * DODGE_SPEED_RANGE
  fly.vx += Math.cos(a) * speed
  fly.vy += Math.sin(a) * speed
}

/**
 * A fish has caught one of its fireflies: it is gone — the swarm the
 * thinner for it (all gone, it is no more) till the hero lands on the
 * mushroom again: then every one gone comes out of its hole anew
 * (release).
 * @param {Object} fly - The firefly (from forEachFlying)
 */
export function eat(fly) {
  fly.phase = PHASE.GONE
}

/**
 * The swarm's middle while it is out (null while its fireflies are home).
 * @param {Object} inst - Swarm instance
 * @returns {{x: number, y: number}|null}
 */
export function center(inst) {
  return inst.state === STATE.IDLE ? null : inst.center
}

/**
 * Draws the fireflies (and the glow of a hole one comes out of) in the
 * additive lights pass.
 * @param {Object} inst - Swarm instance
 */
export function onDraw(inst) {
  if (inst.state === STATE.IDLE) return
  inst.flies.forEach(fly => isOut(fly) && drawLight(inst, fly))
  inst.flies.forEach(fly => isOut(fly) && drawBody(inst, fly))
}
//
// Out already: back over the mushroom (round the soil where it must),
// unafraid for a moment; the ones gone into it come out again.
//
function recall(inst, nest) {
  inst.state = STATE.OUT
  inst.anchor.x = inst.home.x
  inst.anchor.y = inst.home.y
  inst.path = routeTo(inst.center, inst.home)
  inst.sinking = false
  inst.fleeing = false
  inst.calm = REST_TIME
  inst.fearIn = FEAR_DELAY
  inst.flies.forEach((fly, i) => {
    fly.phase === PHASE.HOME && (fly.phase = PHASE.FLY)
    fly.phase === PHASE.GONE && (inst.flies[i] = newFly(inst.rng, i, nest))
  })
}
//
// One firefly waiting in its hole, with its own loop, spring, flicker and
// size.
//
function newFly(rng, i, nest) {
  const hole = nest.holes[Math.floor(rng() * nest.holes.length)]
  const out = turned(unit(1, -EMERGE_UP), (rng() * 2 - 1) * EMERGE_SPREAD)
  const loop = () => LOOP_W + rng() * LOOP_W_RANGE
  return {
    phase: PHASE.WAIT,
    delay: i * EMERGE_GAP + rng() * EMERGE_JITTER,
    hole,
    out,
    x: hole.x,
    y: hole.y,
    vx: 0,
    vy: 0,
    age: 0,
    show: 0,
    ax: SPREAD_X * (HALF + rng() * HALF),
    bx: SPREAD_X * rng() * HALF,
    ay: SPREAD_Y * (HALF + rng() * HALF),
    by: SPREAD_Y * rng() * HALF,
    w: [loop(), loop(), loop(), loop()],
    p: [rng() * FULL_TURN, rng() * FULL_TURN, rng() * FULL_TURN, rng() * FULL_TURN],
    spring: SPRING + rng() * SPRING_RANGE,
    damp: DAMP + rng() * DAMP_RANGE,
    jx: 0,
    jy: 0,
    jitterIn: 0,
    emergeSpeed: EMERGE_SPEED + rng() * EMERGE_SPEED_RANGE,
    size: SIZE + rng() * SIZE_RANGE,
    facing: 1,
    flickerW: FLICKER_W + rng() * FLICKER_W_RANGE,
    flickerP: rng() * FULL_TURN,
    rng
  }
}
//
// The hero's motion, eased over a few frames — forgotten while he is gone
// and when he jumps to a new place (a comeback, spat out): his pace from
// before (a fall to his death) once read as him dropping onto the swarm.
//
function trackHero(inst, heroPos, dt) {
  if (!heroPos || dt <= 0) {
    inst.heroLast = null
    forgetHeroPace(inst)
    return
  }
  const last = inst.heroLast
  inst.heroLast = { x: heroPos.x, y: heroPos.y }
  if (!last || !near(last, heroPos, HERO_JUMP_PX)) {
    forgetHeroPace(inst)
    return
  }
  const ease = Math.min(1, dt * HERO_VEL_EASE)
  inst.heroVel.x += ((heroPos.x - last.x) / dt - inst.heroVel.x) * ease
  inst.heroVel.y += ((heroPos.y - last.y) / dt - inst.heroVel.y) * ease
}
function forgetHeroPace(inst) {
  inst.heroVel.x = 0
  inst.heroVel.y = 0
}
//
// The hero coming down onto it: in the air close over its middle,
// falling.
//
function jumpedOn(inst, heroPos) {
  return near(inst.center, heroPos, JUMP_R) && heroPos.y < inst.center.y - JUMP_ABOVE && inst.heroVel.y > HERO_MOVING
}
//
// The hero close and moving at it, it on his line (see HIT_HALF) or him
// in it: the middle goes on ahead of him the way he moves, as far as the
// air is open that way, as fast as it must to keep ahead; bumped up, the
// head's height it keeps under rises with it.
//
function shyAway(inst, heroPos) {
  const v = inst.heroVel
  const speed = Math.hypot(v.x, v.y)
  if (speed < HERO_MOVING) return
  const way = { x: v.x / speed, y: v.y / speed }
  const ox = inst.center.x - heroPos.x
  const oy = inst.center.y - heroPos.y
  const inside = Math.hypot(ox, oy) < SPREAD_X
  if (!inside && (ox * way.x + oy * way.y <= 0 || Math.abs(ox * way.y - oy * way.x) > HIT_HALF)) return
  inst.avoidIn = AVOID_GAP
  inst.sinking = false
  const room = openRoom(inst.center, way)
  inst.anchor.x = inst.center.x + way.x * room
  inst.anchor.y = inst.center.y + way.y * room
  overLake(inst.anchor) && (inst.anchor.y = Math.max(inst.anchor.y, Layout.LAKE_SURFACE_Y - LAKE_HIGH))
  const reach = Math.hypot(inst.anchor.x - inst.center.x, inst.anchor.y - inst.center.y)
  way.y < 0 && inst.ceilY !== -Infinity && (inst.ceilY = Math.min(inst.ceilY, inst.anchor.y - SPREAD_Y))
  inst.path = []
  inst.state = STATE.OUT
  inst.calm = REST_TIME
  inst.fleeing || startle(inst)
  inst.fleeing = true
  inst.fleeSpeed = Math.min(FLEE_SPEED, Math.max(HOVER_SPEED, speed * AVOID_PACE))
  inst.flies.forEach(fly => fly.phase === PHASE.HOME && (fly.phase = PHASE.FLY))
  bounce(inst, heroPos, way, Math.min(speed * BOUNCE_PACE, BOUNCE_MOST, Math.sqrt(2 * CENTER_ACCEL * reach)))
}
//
// Bounced off him (see BOUNCE_PACE): the middle shoved his way to `kick`
// px/s (never slowed by it), the fireflies near him straight off him.
//
function bounce(inst, heroPos, way, kick) {
  const add = Math.max(0, kick - (inst.centerV.x * way.x + inst.centerV.y * way.y))
  inst.centerV.x += way.x * add
  inst.centerV.y += way.y * add
  inst.flies.forEach(fly => {
    if (fly.phase !== PHASE.FLY || !near(fly, heroPos, BOUNCE_R)) return
    const off = unit(fly.x - heroPos.x, fly.y - heroPos.y)
    const speed = BOUNCE_FLY + inst.rng() * BOUNCE_FLY_RANGE
    fly.vx += off.x * speed
    fly.vy += off.y * speed
  })
}
//
// Taking fright: every firefly at large starts out from the middle a
// little, its own way.
//
function startle(inst) {
  inst.flies.forEach(fly => {
    if (fly.phase !== PHASE.FLY) return
    const out = turned(unit(fly.x - inst.center.x, fly.y - inst.center.y), (inst.rng() * 2 - 1) * STARTLE_SPREAD)
    const speed = STARTLE_SPEED + inst.rng() * STARTLE_SPEED_RANGE
    fly.vx += out.x * speed
    fly.vy += out.y * speed
  })
}
//
// Dropped on from above: its fireflies scatter every way, and the swarm
// sinks to the lake's left edge (round the soil where it must).
//
function scatterDown(inst) {
  const rng = inst.rng
  const ground = headCeiling({ x: SHAFT_X, y: inst.center.y })
  const target = { x: Layout.LAKE_X1 + LAKE_EDGE_OUT, y: Math.min(CENTER_FLOOR, ground === -Infinity ? inst.center.y : ground + SPREAD_Y) }
  inst.path = routeTo(inst.center, target)
  inst.anchor.x = target.x
  inst.anchor.y = target.y
  inst.state = STATE.OUT
  inst.calm = REST_TIME
  inst.fleeing = false
  inst.sinking = true
  inst.scatterT = 0
  inst.avoidIn = SCATTER_TIME + REGROUP_TIME
  inst.flies.forEach(fly => {
    if (fly.phase !== PHASE.FLY && fly.phase !== PHASE.HOME) return
    fly.phase = PHASE.FLY
    const a = -SCATTER_UP + rng() * (SCATTER_UP + SCATTER_DOWN)
    const side = rng() < HALF ? -1 : 1
    const speed = SCATTER_SPEED + rng() * SCATTER_SPEED_RANGE
    fly.vx = Math.cos(a) * side * speed
    fly.vy = Math.sin(a) * speed
  })
}
//
// How far the swarm can fly from p along dir: up to FLEE_DIST, short of
// the soil by WALL_CLEAR and inside the world.
//
function openRoom(p, dir) {
  const hit = Surface.raycast(p.x, p.y, dir.x, dir.y, FLEE_DIST + WALL_CLEAR)
  let room = hit ? Math.max(0, hit.dist - WALL_CLEAR) : FLEE_DIST
  const x = p.x + dir.x * room
  const y = p.y + dir.y * room
  const inside = x > WORLD_MARGIN && x < Layout.WORLD_W - WORLD_MARGIN && y > WORLD_MARGIN && y < Layout.WORLD_H - WORLD_MARGIN
  inside || (room = 0)
  return room
}
//
// Left alone long enough it heads home; at home its fireflies go in.
//
function updateState(inst, dt) {
  if (inst.state === STATE.OUT) {
    inst.calm -= inst.sinking ? 0 : dt
    if (inst.calm > 0) return
    inst.state = STATE.RETURN
    inst.fleeing = false
    inst.anchor.x = inst.home.x
    inst.anchor.y = inst.home.y
    inst.path = routeTo(inst.center, inst.home)
    return
  }
  if (inst.state !== STATE.RETURN || !near(inst.center, inst.home, HOME_ARRIVE)) return
  inst.state = STATE.ENTER
  const rng = inst.rng
  inst.flies.forEach(fly => {
    fly.homeIn = rng() * HOME_STAGGER
    fly.homeSpring = HOME_SPRING * (HOME_PACE + rng() * HOME_PACE_RANGE)
    fly.homeDamp = HOME_DAMP * (HOME_DAMP_MIN + rng() * HOME_DAMP_RANGE)
    fly.vanishTime = VANISH_TIME + rng() * VANISH_TIME_RANGE
  })
}
//
// The middle moves toward where the swarm is to be (drifting round it),
// fast while it bolts, slowing as it gets there.
//
function moveCenter(inst, dt) {
  if (inst.path.length || inst.sinking) {
    followPath(inst, dt, inst.sinking ? SINK_SPEED : RETURN_SPEED)
    inst.centerV.x = 0
    inst.centerV.y = 0
    return
  }
  const settled = inst.state === STATE.OUT && !inst.fleeing
  const tx = inst.anchor.x + (settled ? Math.sin(inst.t * WANDER_WX) * WANDER_X : 0)
  const ty = Math.min(floorY(inst) - SPREAD_Y, Math.max(inst.ceilY + SPREAD_Y, inst.anchor.y + (settled ? Math.sin(inst.t * WANDER_WY + 1) * WANDER_Y : 0)))
  const dx = tx - inst.center.x
  const dy = ty - inst.center.y
  const dist = Math.hypot(dx, dy)
  if (dist < 1 && Math.hypot(inst.centerV.x, inst.centerV.y) < 1) {
    inst.fleeing = false
    inst.centerV.x = 0
    inst.centerV.y = 0
    return
  }
  const top = inst.fleeing ? inst.fleeSpeed : inst.state === STATE.OUT ? HOVER_SPEED : RETURN_SPEED
  const want = top * Math.min(1, dist / SLOW_WITHIN)
  const along = dist > 0 ? want / dist : 0
  const wx = dx * along - inst.centerV.x
  const wy = dy * along - inst.centerV.y
  const dv = Math.hypot(wx, wy)
  const k = dv > 0 ? Math.min(1, CENTER_ACCEL * dt / dv) : 0
  inst.centerV.x += wx * k
  inst.centerV.y += wy * k
  inst.center.x += inst.centerV.x * dt
  inst.center.y += inst.centerV.y * dt
  inst.fleeing && dist < SLOW_WITHIN * HALF && (inst.fleeing = false)
}
//
// The middle along its way, point by point, at `speed` (sinking to the
// lake's edge, or going home).
//
function followPath(inst, dt, speed) {
  const to = inst.path[0]
  if (!to) {
    inst.sinking = false
    return
  }
  const dx = to.x - inst.center.x
  const dy = to.y - inst.center.y
  const dist = Math.hypot(dx, dy)
  if (dist < ARRIVE_PX) {
    inst.path.shift()
    return
  }
  const step = Math.min(dist, speed * dt)
  inst.center.x += dx / dist * step
  inst.center.y += dy / dist * step
}
//
// A way from one point to another through open air: straight, or round the
// soil in two legs — up or down first, then along, or along first — or in
// three by the open shaft left of the lake (along, down or up it, along);
// the first that is clear (straight if none is).
//
function routeTo(from, to) {
  const end = { x: to.x, y: to.y }
  if (isClear(from, to)) return [end]
  const ways = [{ x: from.x, y: to.y }, { x: to.x, y: from.y }]
  const bend = ways.find(p => isClear(from, p) && isClear(p, to))
  if (bend) return [bend, end]
  const top = { x: SHAFT_X, y: from.y }
  const foot = { x: SHAFT_X, y: to.y }
  return isClear(from, top) && isClear(top, foot) && isClear(foot, to) ? [top, foot, end] : [end]
}
function isClear(a, b) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const dist = Math.hypot(dx, dy)
  return dist < 1 || !Surface.raycast(a.x, a.y, dx / dist, dy / dist, dist)
}
//
// How hard the fireflies keep together: hardly at all right after a
// scatter, gathering again over REGROUP_TIME.
//
function cohesion(inst) {
  const s = inst.scatterT
  if (s === null) return 1
  if (s < SCATTER_TIME) return SCATTER_PULL
  return Math.min(1, SCATTER_PULL + (s - SCATTER_TIME) / REGROUP_TIME * (1 - SCATTER_PULL))
}
//
// One firefly: waiting in its hole, coming out of it, flying with the
// swarm, or going back in.
//
function updateFly(inst, fly, dt) {
  if (fly.phase === PHASE.GONE) return
  if (fly.phase === PHASE.WAIT) {
    fly.delay -= dt
    if (fly.delay > 0) return
    fly.phase = PHASE.EMERGE
    fly.vx = fly.out.x * fly.emergeSpeed
    fly.vy = fly.out.y * fly.emergeSpeed
    return
  }
  fly.age += dt
  if (fly.phase === PHASE.EMERGE) {
    fly.show = Math.min(1, fly.age / EMERGE_TIME)
    const drag = Math.exp(-EMERGE_DRAG * dt)
    fly.vx *= drag
    fly.vy *= drag
    steer(inst, fly, dt, fly.show)
    keepOverGround(inst, fly)
    fly.age >= EMERGE_TIME && (fly.phase = PHASE.FLY)
    return
  }
  if (fly.phase === PHASE.FLY) {
    //
    // One called out of its hole while it was fading in there (recall,
    // shyAway, scatterDown) lights up again as it does coming out: dim, it
    // still went for prey and later jumped back into its hole.
    //
    fly.show = Math.min(1, fly.show + dt / EMERGE_TIME)
    steer(inst, fly, dt, cohesion(inst))
    keepUnderHead(inst, fly)
    keepOverGround(inst, fly)
    inst.state === STATE.ENTER && (fly.homeIn -= dt) <= 0 && (fly.phase = PHASE.HOME)
    return
  }
  homeIn(fly, dt)
}
//
// Toward its point on its loop round the middle, on its own spring, with
// its shoves, carried along with the middle; `pull` eases the spring (and
// the carry) in as it comes out of its hole and after a scatter.
//
function steer(inst, fly, dt, pull) {
  const t = inst.t
  const tx = inst.center.x + fly.ax * Math.sin(fly.w[0] * t + fly.p[0]) + fly.bx * Math.sin(fly.w[1] * t + fly.p[1])
  const ty = loopY(inst, fly.ay * Math.cos(fly.w[2] * t + fly.p[2]) + fly.by * Math.sin(fly.w[3] * t + fly.p[3]))
  fly.jitterIn -= dt
  if (fly.jitterIn <= 0) {
    const a = fly.rng() * FULL_TURN
    fly.jx = Math.cos(a) * JITTER_ACC
    fly.jy = Math.sin(a) * JITTER_ACC
    fly.jitterIn = JITTER_EVERY + fly.rng() * JITTER_EVERY_RANGE
  }
  fly.vx += (((tx - fly.x) * fly.spring - fly.vx * fly.damp) * pull + fly.jx) * dt
  fly.vy += (((ty - fly.y) * fly.spring - fly.vy * fly.damp) * pull + fly.jy) * dt
  move(fly, dt)
  fly.x += inst.flow.x * pull * dt
  fly.y += inst.flow.y * pull * dt
}
//
// The head's height the swarm keeps under: over the ground under its
// middle while it is out (not while it sinks or goes home); it rises with
// higher ground and never lowers on its own — but over the lake, slowly
// (LAKE_SINK).
//
function updateCeiling(inst, dt) {
  const want = inst.state === STATE.OUT && !inst.sinking ? headCeiling(inst.center) : -Infinity
  if (want === -Infinity || inst.ceilY === -Infinity || want < inst.ceilY) {
    inst.ceilY = want
    return
  }
  overLake(inst.center) && (inst.ceilY = Math.min(want, inst.ceilY + LAKE_SINK * dt))
}
//
// Where a loop's point `oy` px off its middle lies: the loops' middle is
// the swarm's, moved in between the head's height and the ground (or the
// water) where it sits too near one of them; the loops are squeezed, evenly
// over and under, only where the band between the two is narrower than
// they are.
//
function loopY(inst, oy) {
  const bottom = floorY(inst)
  if (inst.ceilY === -Infinity) return Math.min(inst.center.y, bottom - SPREAD_Y) + oy
  const scale = Math.min(1, Math.max(ROUND_MIN, (bottom - inst.ceilY) / (SPREAD_Y * 2)))
  const reach = SPREAD_Y * scale
  return Math.max(inst.ceilY + reach, Math.min(bottom - reach, inst.center.y)) + oy * scale
}
//
// A firefly at large over the head's height is eased back down.
//
function keepUnderHead(inst, fly) {
  if (fly.y >= inst.ceilY) return
  fly.vy = Math.max(fly.vy, (inst.ceilY - fly.y) * EDGE_RATE)
}
//
// A firefly at large down at the ground or the water is eased back up; it
// never goes into the water.
//
function keepOverGround(inst, fly) {
  const floor = floorY(inst)
  if (fly.y <= floor) return
  fly.vy = Math.min(fly.vy, (floor - fly.y) * EDGE_RATE)
  fly.y = Math.min(fly.y, Layout.LAKE_SURFACE_Y - WATER_TOUCH)
}
//
// How low a firefly at large flies: over the ground under the head's
// height it keeps to, never down to the water.
//
function floorY(inst) {
  return inst.ceilY === -Infinity ? WATER_FLOOR : Math.min(WATER_FLOOR, inst.ceilY + HEAD_HEIGHT - GROUND_CLEAR)
}
//
// The height of a hero's head over the ground under a point (none where
// no ground lies within GROUND_LOOK px under it); over the lake the water
// is the ground.
//
function headCeiling(p) {
  const hit = Surface.raycast(p.x, p.y, 0, 1, GROUND_LOOK)
  const ground = overLake(p) ? Math.min(hit ? hit.y : Infinity, Layout.LAKE_SURFACE_Y) : hit?.y
  return ground === undefined ? -Infinity : ground - HEAD_HEIGHT
}
function overLake(p) {
  return p.x > Layout.LAKE_X1 && p.x < Layout.LAKE_X2 && p.y < Layout.LAKE_SURFACE_Y
}
//
// Back into its hole on a stiff spring; once there it sits right in it
// and fades out.
//
function homeIn(fly, dt) {
  if (fly.show >= 1 && !near(fly, fly.hole, ENTER_R)) {
    fly.vx += ((fly.hole.x - fly.x) * fly.homeSpring - fly.vx * fly.homeDamp) * dt
    fly.vy += ((fly.hole.y - fly.y) * fly.homeSpring - fly.vy * fly.homeDamp) * dt
    move(fly, dt)
    return
  }
  fly.x = fly.hole.x
  fly.y = fly.hole.y
  fly.vx = 0
  fly.vy = 0
  fly.show = Math.max(0, fly.show - dt / fly.vanishTime)
  fly.show <= 0 && (fly.phase = PHASE.GONE)
}
function move(fly, dt) {
  const speed = Math.hypot(fly.vx, fly.vy)
  if (speed > MAX_SPEED) {
    fly.vx *= MAX_SPEED / speed
    fly.vy *= MAX_SPEED / speed
  }
  fly.x += fly.vx * dt
  fly.y += fly.vy * dt
}
function isOut({ phase }) {
  return phase !== PHASE.WAIT && phase !== PHASE.GONE
}
//
// A firefly's light (flickering), and while it comes out the glow of its hole; its body.
//
function drawLight(inst, fly) {
  fly.phase === PHASE.EMERGE && Glow.drawGlow(inst.k, fly.hole.x, fly.hole.y, HOLE_FLASH_R, inst.glowRgb, HOLE_FLASH_OPACITY * (1 - fly.show))
  FireflyPicture.drawGlow(inst.look, fly.x, fly.y, FLY_SIZE * fly.size, litOf(inst, fly) * fly.show)
}
function drawBody(inst, fly) {
  Math.abs(fly.vx) > TURN_FROM && (fly.facing = Math.sign(fly.vx))
  FireflyPicture.drawBody(inst.look, fly.x, fly.y, FLY_SIZE * fly.size, fly.facing, inst.t + fly.flickerP, litOf(inst, fly), fly.show)
}
function litOf(inst, fly) {
  return 1 - FLICKER_DEPTH * (HALF + HALF * Math.sin(inst.t * fly.flickerW + fly.flickerP))
}
function near(a, b, r) {
  const dx = a.x - b.x
  const dy = a.y - b.y
  return dx * dx + dy * dy < r * r
}
function unit(x, y) {
  const len = Math.hypot(x, y)
  return len > 0 ? { x: x / len, y: y / len } : { x: 0, y: -1 }
}
function turned(v, a) {
  const c = Math.cos(a)
  const s = Math.sin(a)
  return { x: v.x * c - v.y * s, y: v.x * s + v.y * c }
}
